"""
Judge Worker — ядро проверки решений.

Цепочка:
1. Проверка запрещённых функций (лексический анализ)
2. Компиляция gcc с forbidden.h
3. Запуск на каждом тесте с лимитами по времени/памяти
4. Формирование вердикта
5. Начисление наград (только за первое AC по задаче)
6. Обновление стрика
7. Проверка достижений
"""
import os
import re
import subprocess
import tempfile
import signal

from celery import Celery
from app.core.config import get_settings

settings = get_settings()

celery_app = Celery("judge", broker=settings.REDIS_URL, backend=settings.REDIS_URL)
celery_app.conf.task_serializer = "json"
celery_app.conf.result_serializer = "json"

GLOBAL_FORBIDDEN = {"system", "exec", "execl", "execlp", "execle", "execv",
                     "execvp", "execvpe", "popen", "fork", "gets"}


def check_forbidden_tokens(source_code: str, extra_forbidden: list[str]) -> str | None:
    all_forbidden = GLOBAL_FORBIDDEN | set(extra_forbidden)
    tokens = re.findall(r'\b([a-zA-Z_]\w*)\s*\(', source_code)
    for token in tokens:
        if token in all_forbidden:
            return token
    return None


def generate_forbidden_h(extra_forbidden: list[str]) -> str:
    all_forbidden = GLOBAL_FORBIDDEN | set(extra_forbidden)
    if not all_forbidden:
        return ""
    return f"#pragma GCC poison {' '.join(sorted(all_forbidden))}\n"


def compile_solution(source_path, output_path, forbidden_h_path):
    cmd = ["gcc", "-include", forbidden_h_path, "-O2", "-std=c11",
           "-Wall", "-Wextra", "-lm", "-o", output_path, source_path]
    result = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
    return result.returncode == 0, result.stderr[:5000]


def run_test(binary_path, input_data, expected_output, time_limit_ms, memory_limit_mb):
    time_limit_sec = max(time_limit_ms / 1000.0, 1.0)

    try:
        proc = subprocess.Popen(
            [binary_path],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            preexec_fn=os.setsid,
        )
        try:
            stdout, stderr = proc.communicate(
                input=input_data.encode(),
                timeout=time_limit_sec,
            )
        except subprocess.TimeoutExpired:
            os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
            proc.wait()
            return {"status": "TLE", "time_ms": time_limit_ms}
    except Exception:
        return {"status": "RE", "time_ms": 0}

    if proc.returncode != 0:
        return {"status": "RE", "time_ms": 0}

    actual = stdout.decode(errors="replace").strip()
    expected = expected_output.strip()

    if actual == expected:
        return {"status": "AC", "time_ms": 0}
    else:
        return {"status": "WA", "time_ms": 0}


@celery_app.task(name="judge.check_submission")
def judge_submission(submission_id: int):
    import time
    from datetime import date, timedelta
    from sqlalchemy import create_engine
    from sqlalchemy.orm import Session
    from app.models.submission import Submission, SubmissionStatus
    from app.models.task import Task, TestCase, ForbiddenFunction
    from app.models.gamification import UserProfile, Achievement, UserAchievement

    sync_url = settings.DATABASE_URL.replace("+asyncpg", "")
    engine = create_engine(sync_url)

    with Session(engine) as db:
        submission = db.get(Submission, submission_id)
        if not submission:
            time.sleep(1)
            db.expire_all()
            submission = db.get(Submission, submission_id)
            if not submission:
                print(f"[JUDGE] submission {submission_id} not found!")
                return

        task = db.get(Task, submission.task_id)
        if not task:
            print(f"[JUDGE] task {submission.task_id} not found!")
            return

        test_cases = (
            db.query(TestCase)
            .filter(TestCase.task_id == task.id)
            .order_by(TestCase.sort_order)
            .all()
        )
        forbidden = (
            db.query(ForbiddenFunction)
            .filter(
                (ForbiddenFunction.task_id == task.id)
                | (ForbiddenFunction.task_id.is_(None))
            )
            .all()
        )
        extra_names = [f.function_name for f in forbidden]

        print(f"[JUDGE] checking submission {submission_id}, task={task.id}, tests={len(test_cases)}")

        # 1. Запрещённые функции
        bad_func = check_forbidden_tokens(submission.source_code, extra_names)
        if bad_func:
            submission.status = SubmissionStatus.FF
            submission.compile_log = f"Запрещённая функция: {bad_func}"
            db.commit()
            print(f"[JUDGE] {submission_id} -> FF ({bad_func})")
            return

        # 2. Компиляция
        with tempfile.TemporaryDirectory() as tmpdir:
            src = os.path.join(tmpdir, "solution.c")
            out = os.path.join(tmpdir, "solution")
            fh = os.path.join(tmpdir, "forbidden.h")

            with open(src, "w") as f:
                f.write(submission.source_code)
            with open(fh, "w") as f:
                f.write(generate_forbidden_h(extra_names))

            ok, log = compile_solution(src, out, fh)
            if not ok:
                submission.status = SubmissionStatus.CE
                submission.compile_log = log
                db.commit()
                print(f"[JUDGE] {submission_id} -> CE")
                return

            # 3. Тесты
            submission.tests_total = len(test_cases)
            passed = 0
            max_time = 0

            for i, tc in enumerate(test_cases):
                result = run_test(
                    out, tc.input_data, tc.expected_output,
                    task.time_limit_ms, task.memory_limit_mb,
                )
                print(f"[JUDGE] {submission_id} test {i+1}: {result['status']}")

                if result["status"] == "AC":
                    passed += 1
                    max_time = max(max_time, result["time_ms"])
                else:
                    submission.status = SubmissionStatus(result["status"])
                    submission.tests_passed = passed
                    submission.execution_time_ms = max_time
                    db.commit()
                    print(f"[JUDGE] {submission_id} -> {result['status']} on test {i+1}")
                    return

            # Всё пройдено!
            submission.status = SubmissionStatus.AC
            submission.tests_passed = passed
            submission.execution_time_ms = max_time
            db.commit()

            # ===== ГЕЙМИФИКАЦИЯ =====
            profile = db.get(UserProfile, submission.user_id)
            if not profile:
                print(f"[JUDGE] {submission_id} -> AC, but no profile")
                return

            # Стрик — обновляем при любом AC
            today = date.today()
            if profile.last_activity_date is None:
                profile.current_streak = 1
            elif profile.last_activity_date == today - timedelta(days=1):
                profile.current_streak += 1
            elif profile.last_activity_date < today - timedelta(days=1):
                profile.current_streak = 1
            # Если today == last_activity_date — не меняем

            profile.max_streak = max(profile.max_streak, profile.current_streak)
            profile.last_activity_date = today

            # Награда — только за первое AC по задаче
            prev_ac = (
                db.query(Submission)
                .filter(
                    Submission.user_id == submission.user_id,
                    Submission.task_id == submission.task_id,
                    Submission.status == SubmissionStatus.AC,
                    Submission.id != submission.id,
                )
                .first()
            )

            if not prev_ac:
                profile.xp += task.xp_reward
                profile.coins += task.coin_reward
                print(f"[JUDGE] rewarded: +{task.xp_reward}XP +{task.coin_reward} coins")
            else:
                print(f"[JUDGE] task {task.id} already solved, no reward")

            # Level-up — всегда проверяем
            xp_for_next = profile.level * 100
            while profile.xp >= xp_for_next:
                profile.xp -= xp_for_next
                profile.level += 1
                xp_for_next = profile.level * 100
                print(f"[JUDGE] LEVEL UP! Now level {profile.level}")

            db.commit()

            # ===== ДОСТИЖЕНИЯ =====
            # Считаем статистику
            solved_count = (
                db.query(Submission.task_id)
                .filter(
                    Submission.user_id == submission.user_id,
                    Submission.status == SubmissionStatus.AC,
                )
                .distinct()
                .count()
            )

            # Общий XP = текущий + уже потраченный на уровни
            total_xp = profile.xp
            for lvl in range(1, profile.level):
                total_xp += lvl * 100

            # Уже полученные достижения
            earned_ids = set(
                row[0] for row in
                db.query(UserAchievement.achievement_id)
                .filter(UserAchievement.user_id == submission.user_id)
                .all()
            )

            # Проверяем все достижения
            all_achievements = db.query(Achievement).all()
            new_achievements = []

            for ach in all_achievements:
                if ach.id in earned_ids:
                    continue

                earned = False
                if ach.condition_type == "tasks_solved" and solved_count >= ach.condition_value:
                    earned = True
                elif ach.condition_type == "streak" and profile.current_streak >= ach.condition_value:
                    earned = True
                elif ach.condition_type == "xp" and total_xp >= ach.condition_value:
                    earned = True

                if earned:
                    db.add(UserAchievement(user_id=submission.user_id, achievement_id=ach.id))
                    new_achievements.append(ach.name)

            if new_achievements:
                db.commit()
                print(f"[JUDGE] new achievements: {', '.join(new_achievements)}")

            print(f"[JUDGE] {submission_id} -> AC ({passed}/{len(test_cases)}), streak={profile.current_streak}")
