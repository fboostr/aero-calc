import type { Data } from 'plotly.js'

/** 折线 trace 构造器（统一类型，避免字面量推断问题）。 */
export function line(
  x: number[],
  y: number[],
  name?: string,
  extra: Record<string, unknown> = {},
): Data {
  return { x, y, name, type: 'scatter', mode: 'lines', ...extra } as Data
}

/** 标记点 trace 构造器。 */
export function markers(
  x: number[],
  y: number[],
  name?: string,
  extra: Record<string, unknown> = {},
): Data {
  return { x, y, name, type: 'scatter', mode: 'markers', ...extra } as Data
}
