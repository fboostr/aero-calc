import { CopyButton } from './CopyButton'

export interface ResultRow {
  label: string
  /** 已格式化的显示值 */
  value: string
  unit?: string
  /** 备注/说明 */
  hint?: string
}

/** 结果数值表，支持一键复制为 TSV。 */
export function ResultTable({ title, rows }: { title?: string; rows: ResultRow[] }) {
  const tsv = rows
    .map((r) => `${r.label}\t${r.value}${r.unit ? ' ' + r.unit : ''}`)
    .join('\n')

  return (
    <div className="rounded-lg border border-gray-200 bg-white">
      <div className="flex items-center justify-between border-b border-gray-100 px-3 py-2">
        <h3 className="text-sm font-semibold text-gray-700">{title ?? '计算结果'}</h3>
        <CopyButton text={tsv} label="复制结果" />
      </div>
      <table className="w-full text-sm">
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-gray-50 last:border-0">
              <td className="px-3 py-1.5 text-gray-500">
                {r.label}
                {r.hint && <span className="ml-1 text-xs text-gray-400">{r.hint}</span>}
              </td>
              <td className="px-3 py-1.5 text-right font-mono tabular-nums text-gray-900">
                {r.value}
                {r.unit && <span className="ml-1 text-xs text-gray-400">{r.unit}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
