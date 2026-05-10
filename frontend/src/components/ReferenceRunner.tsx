import { useState } from 'react'
import Editor from '@monaco-editor/react'
import { Play, CheckCircle2, XCircle, AlertTriangle, Loader2, Wand2 } from 'lucide-react'
import { api } from '../api/client'

interface TestCaseForm {
  input_data: string
  expected_output: string
  is_sample: boolean
  sort_order: number
}

interface Props {
  testCases: TestCaseForm[]
  onUpdateTests: (tests: TestCaseForm[]) => void
  timeLimitMs: number
}

const DEFAULT_REF = `#include <stdio.h>

int main() {
    // Эталонное решение

    return 0;
}
`

export default function ReferenceRunner({ testCases, onUpdateTests, timeLimitMs }: Props) {
  const [refCode, setRefCode] = useState(DEFAULT_REF)
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<{
    success: boolean
    message: string
    filled: number
  } | null>(null)

  const handleGenerate = async () => {
    const inputs = testCases.map(tc => tc.input_data)

    if (inputs.length === 0) {
      setResult({ success: false, message: 'Добавьте хотя бы один тест со входными данными', filled: 0 })
      return
    }

    if (!refCode.trim()) {
      setResult({ success: false, message: 'Напишите эталонное решение', filled: 0 })
      return
    }

    setRunning(true)
    setResult(null)

    try {
      const res = await api.generateOutputs(refCode, inputs, timeLimitMs)

      if (res.compile_error) {
        setResult({ success: false, message: `Ошибка компиляции:\n${res.compile_error}`, filled: 0 })
        return
      }

      // Заполняем выводы
      let filled = 0
      const updated = testCases.map((tc, i) => {
        if (res.outputs[i] !== null && res.outputs[i] !== undefined) {
          filled++
          return { ...tc, expected_output: res.outputs[i]! }
        }
        return tc
      })

      onUpdateTests(updated)

      const failed = testCases.length - filled
      if (failed > 0) {
        setResult({
          success: false,
          message: `Заполнено ${filled} из ${testCases.length}. ${failed} тест(ов) упали (TLE/RE).`,
          filled,
        })
      } else {
        setResult({
          success: true,
          message: `Все ${filled} выводов сгенерированы!`,
          filled,
        })
      }
    } catch (err: any) {
      setResult({ success: false, message: err.message || 'Ошибка', filled: 0 })
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Wand2 size={18} className="text-brand-400" />
          <h2 className="font-display font-semibold">Эталонное решение</h2>
        </div>
        <button
          onClick={handleGenerate}
          disabled={running}
          className="btn-primary flex items-center gap-2 text-sm py-2"
        >
          {running ? (
            <><Loader2 size={14} className="animate-spin" /> Генерация...</>
          ) : (
            <><Play size={14} /> Сгенерировать выводы</>
          )}
        </button>
      </div>

      <p className="text-xs text-surface-500 mb-3">
        Напишите правильное решение. Система скомпилирует его и заполнит ожидаемые выводы для всех тестов автоматически.
      </p>

      <div className="rounded-lg overflow-hidden border border-surface-800">
        <Editor
          height="250px"
          defaultLanguage="c"
          theme="vs-dark"
          value={refCode}
          onChange={(v) => setRefCode(v || '')}
          options={{
            fontSize: 13,
            fontFamily: '"JetBrains Mono", "Fira Code", monospace',
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            padding: { top: 8 },
            lineNumbers: 'on',
            tabSize: 4,
          }}
        />
      </div>

      {result && (
        <div className={`mt-3 p-3 rounded-lg text-sm ${
          result.success
            ? 'bg-green-500/10 border border-green-500/20'
            : 'bg-red-500/10 border border-red-500/20'
        }`}>
          <div className="flex items-start gap-2">
            {result.success ? (
              <CheckCircle2 size={16} className="text-green-400 mt-0.5 flex-shrink-0" />
            ) : (
              <AlertTriangle size={16} className="text-red-400 mt-0.5 flex-shrink-0" />
            )}
            <pre className={`whitespace-pre-wrap font-mono text-xs ${
              result.success ? 'text-green-400' : 'text-red-400'
            }`}>
              {result.message}
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}
