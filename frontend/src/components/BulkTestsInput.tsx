import { useState } from 'react'
import { FileUp, Plus, X } from 'lucide-react'

interface TestCaseForm {
  input_data: string
  expected_output: string
  is_sample: boolean
  sort_order: number
}

interface Props {
  onAdd: (tests: TestCaseForm[]) => void
}

export default function BulkTestsInput({ onAdd }: Props) {
  const [open, setOpen] = useState(false)
  const [raw, setRaw] = useState('')
  const [mode, setMode] = useState<'inputs' | 'pairs'>('inputs')

  const handleAdd = () => {
    const blocks = raw.split(/^---$/m).map(b => b.trim()).filter(Boolean)

    if (blocks.length === 0) return

    let tests: TestCaseForm[]

    if (mode === 'inputs') {
      // Только входы — выводы потом через эталон
      tests = blocks.map(input => ({
        input_data: input,
        expected_output: '',
        is_sample: false,
        sort_order: 0,
      }))
    } else {
      // Пары вход/выход разделены пустой строкой внутри блока
      tests = blocks.map(block => {
        const parts = block.split(/\n\n/)
        const input = (parts[0] || '').trim()
        const output = (parts[1] || '').trim()
        return {
          input_data: input,
          expected_output: output,
          is_sample: false,
          sort_order: 0,
        }
      })
    }

    onAdd(tests)
    setRaw('')
    setOpen(false)
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="btn-secondary text-xs flex items-center gap-1.5 py-1.5 px-3"
      >
        <FileUp size={14} /> Добавить пачку
      </button>
    )
  }

  return (
    <div className="bg-surface-950 rounded-lg p-4 border border-surface-700 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Массовое добавление тестов</h3>
        <button onClick={() => setOpen(false)} className="text-surface-500 hover:text-white">
          <X size={16} />
        </button>
      </div>

      {/* Режим */}
      <div className="flex gap-2">
        <button
          onClick={() => setMode('inputs')}
          className={`px-3 py-1.5 rounded-lg text-xs transition-colors ${
            mode === 'inputs' ? 'bg-brand-600 text-white' : 'bg-surface-800 text-surface-400'
          }`}
        >
          Только входы (выводы через эталон)
        </button>
        <button
          onClick={() => setMode('pairs')}
          className={`px-3 py-1.5 rounded-lg text-xs transition-colors ${
            mode === 'pairs' ? 'bg-brand-600 text-white' : 'bg-surface-800 text-surface-400'
          }`}
        >
          Пары вход + выход
        </button>
      </div>

      {/* Подсказка формата */}
      <div className="text-xs text-surface-500 bg-surface-900 rounded p-2 font-mono">
        {mode === 'inputs' ? (
          <>
            <span className="text-surface-300">Формат: каждый вход через разделитель ---</span>
            <pre className="mt-1 text-surface-400">{`1 2\n---\n5 10\n---\n-3 7`}</pre>
          </>
        ) : (
          <>
            <span className="text-surface-300">Формат: вход и выход через пустую строку, тесты через ---</span>
            <pre className="mt-1 text-surface-400">{`1 2\n\n3\n---\n5 10\n\n15\n---\n-3 7\n\n4`}</pre>
          </>
        )}
      </div>

      <textarea
        className="input-field font-mono text-sm min-h-[200px]"
        placeholder={mode === 'inputs'
          ? "Вставьте входы, разделённые строкой ---"
          : "Вставьте пары вход/выход, разделённые строкой ---"
        }
        value={raw}
        onChange={e => setRaw(e.target.value)}
      />

      <div className="flex items-center justify-between">
        <span className="text-xs text-surface-500">
          {raw.split(/^---$/m).map(b => b.trim()).filter(Boolean).length} тестов
        </span>
        <button onClick={handleAdd} className="btn-primary text-sm flex items-center gap-2 py-2">
          <Plus size={14} /> Добавить тесты
        </button>
      </div>
    </div>
  )
}
