/** 数值格式化工具（展示用）。 */

/** 按有效数字格式化，过大/过小用科学计数法；非有限值返回占位符。 */
export function fmt(x: number, sig = 6): string {
  if (!Number.isFinite(x)) return '—'
  if (x === 0) return '0'
  const a = Math.abs(x)
  if (a >= 1e5 || a < 1e-3) return x.toExponential(4)
  return Number(x.toPrecision(sig)).toString()
}

/** 固定小数位格式化。 */
export function fixed(x: number, digits = 4): string {
  if (!Number.isFinite(x)) return '—'
  return x.toFixed(digits)
}
