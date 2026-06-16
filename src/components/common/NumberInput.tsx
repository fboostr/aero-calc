import { useEffect, useState } from 'react'

export interface NumberInputProps {
  label: string
  value: number
  onChange: (v: number) => void
  unit?: string
  step?: number
  min?: number
  max?: number
  /** 校验错误信息，非空时高亮显示 */
  error?: string
  /** 灰色提示文字 */
  hint?: string
}

/**
 * 受控数值输入框：内部维持文本态以支持输入 “-”、“1.” 等中间态，
 * 解析为有限数时才回调 onChange。
 */
export function NumberInput({
  label,
  value,
  onChange,
  unit,
  step,
  min,
  max,
  error,
  hint,
}: NumberInputProps) {
  const [text, setText] = useState<string>(() => String(value))

  useEffect(() => {
    // 外部 value 改变且与当前文本解析值不一致时，同步文本
    if (parseFloat(text) !== value) {
      setText(Number.isFinite(value) ? String(value) : '')
    }
    // 仅依赖 value：用户输入时不应被打断
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  const handle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const t = e.target.value
    setText(t)
    const n = parseFloat(t)
    if (Number.isFinite(n)) onChange(n)
  }

  return (
    <label className="block">
      <span className="block text-sm font-medium text-gray-700">{label}</span>
      <div className="mt-1 flex items-stretch">
        <input
          type="number"
          inputMode="decimal"
          value={text}
          step={step}
          min={min}
          max={max}
          onChange={handle}
          className={`w-full rounded-l border px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300 ${
            error ? 'border-red-400' : 'border-gray-300'
          } ${unit ? '' : 'rounded-r'}`}
        />
        {unit && (
          <span className="inline-flex items-center rounded-r border border-l-0 border-gray-300 bg-gray-50 px-2 text-xs text-gray-500">
            {unit}
          </span>
        )}
      </div>
      {error ? (
        <span className="mt-0.5 block text-xs text-red-500">{error}</span>
      ) : hint ? (
        <span className="mt-0.5 block text-xs text-gray-400">{hint}</span>
      ) : null}
    </label>
  )
}
