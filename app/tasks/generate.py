"""
Эндпоинт для генерации выводов по эталонному решению.
Преподаватель отправляет код + входные данные, сервер компилирует и запускает,
возвращает выводы.
"""
import os
import subprocess
import tempfile
import signal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.models.user import User, UserRole
from app.auth.dependencies import require_role

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


class GenerateRequest(BaseModel):
    source_code: str
    inputs: list[str]
    time_limit_ms: int = 2000


class GenerateResponse(BaseModel):
    outputs: list[str | None]
    compile_error: str | None = None


@router.post("/generate-outputs", response_model=GenerateResponse)
async def generate_outputs(
    body: GenerateRequest,
    user: User = Depends(require_role(UserRole.teacher, UserRole.admin)),
):
    """
    Компилирует эталонное решение и прогоняет его на каждом входе.
    Возвращает список выводов (или None если тест упал).
    """
    with tempfile.TemporaryDirectory() as tmpdir:
        src = os.path.join(tmpdir, "solution.c")
        out = os.path.join(tmpdir, "solution")

        with open(src, "w") as f:
            f.write(body.source_code)

        # Компиляция
        compile_result = subprocess.run(
            ["gcc", "-O2", "-std=c11", "-Wall", "-lm", "-o", out, src],
            capture_output=True, text=True, timeout=30,
        )

        if compile_result.returncode != 0:
            return GenerateResponse(
                outputs=[],
                compile_error=compile_result.stderr[:5000],
            )

        # Запуск на каждом входе
        time_limit_sec = max(body.time_limit_ms / 1000.0, 1.0)
        outputs: list[str | None] = []

        for input_data in body.inputs:
            try:
                proc = subprocess.Popen(
                    [out],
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
                    if proc.returncode == 0:
                        outputs.append(stdout.decode(errors="replace").strip())
                    else:
                        outputs.append(None)
                except subprocess.TimeoutExpired:
                    os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
                    proc.wait()
                    outputs.append(None)
            except Exception:
                outputs.append(None)

        return GenerateResponse(outputs=outputs)
