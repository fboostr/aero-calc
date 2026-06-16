/** 一维求根工具：二分法与 Newton 法，供各模块反算使用。 */

export interface RootOptions {
  tol?: number
  maxIter?: number
}

/**
 * 二分法求根，要求 f(a) 与 f(b) 异号。
 * 稳健但收敛较慢，用于反算单调函数（如 A/A*→M、θ→β）。
 */
export function bisection(
  f: (x: number) => number,
  a: number,
  b: number,
  opts: RootOptions = {},
): number {
  const tol = opts.tol ?? 1e-12
  const maxIter = opts.maxIter ?? 200
  let lo = a
  let hi = b
  let flo = f(lo)
  const fhi = f(hi)
  if (flo === 0) return lo
  if (fhi === 0) return hi
  if (flo * fhi > 0) {
    throw new Error('bisection: f(a) 与 f(b) 必须异号')
  }
  for (let i = 0; i < maxIter; i++) {
    const mid = 0.5 * (lo + hi)
    const fm = f(mid)
    if (fm === 0 || 0.5 * (hi - lo) < tol) return mid
    if (flo * fm < 0) {
      hi = mid
    } else {
      lo = mid
      flo = fm
    }
  }
  return 0.5 * (lo + hi)
}

/**
 * Newton 法求根（需解析导数）。用于黎曼问题 star 压力等光滑方程。
 * 不收敛时返回最后一次迭代值，调用方可自行校验。
 */
export function newton(
  f: (x: number) => number,
  df: (x: number) => number,
  x0: number,
  opts: RootOptions = {},
): number {
  const tol = opts.tol ?? 1e-12
  const maxIter = opts.maxIter ?? 100
  let x = x0
  for (let i = 0; i < maxIter; i++) {
    const fx = f(x)
    const dfx = df(x)
    if (Math.abs(dfx) < 1e-300) break
    const dx = fx / dfx
    x -= dx
    if (Math.abs(dx) < tol * Math.abs(x) + tol) return x
  }
  return x
}
