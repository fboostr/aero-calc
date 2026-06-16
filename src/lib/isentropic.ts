/**
 * 量热完全气体的等熵流关系式。
 * 参考：NACA Report 1135《Equations, Tables, and Charts for Compressible Flow》。
 */
import { Gas } from './gas'
import { bisection } from './rootfind'

const DEG = 180 / Math.PI

export interface IsentropicResult {
  M: number
  /** T0/T 总温比 */
  T0_T: number
  /** p0/p 总压比 */
  p0_p: number
  /** ρ0/ρ 总密度比 */
  rho0_rho: number
  /** A/A* 面积比 */
  A_Astar: number
  /** Prandtl-Meyer 角 ν(M) [deg]（M<1 时为 NaN） */
  nu: number
  /** Mach 角 μ = asin(1/M) [deg]（M<1 时为 NaN） */
  mu: number
}

/** 总温比 T0/T = 1 + (γ-1)/2 · M² */
export function totalTempRatio(M: number, gamma: number): number {
  return 1 + ((gamma - 1) / 2) * M * M
}

/** 面积比 A/A* */
export function areaRatio(M: number, gamma: number): number {
  if (M <= 0) return Infinity
  const g = gamma
  const t = (2 / (g + 1)) * (1 + ((g - 1) / 2) * M * M)
  return (1 / M) * Math.pow(t, (g + 1) / (2 * (g - 1)))
}

/** Prandtl-Meyer 函数 ν(M) [deg]，仅对 M≥1 有定义 */
export function prandtlMeyer(M: number, gamma: number): number {
  if (M < 1) return NaN
  const g = gamma
  const k = Math.sqrt((g + 1) / (g - 1))
  const m = Math.sqrt(M * M - 1)
  return (k * Math.atan(m / k) - Math.atan(m)) * DEG
}

/** 由马赫数计算全部等熵关系量 */
export function isentropicFromMach(M: number, gas: Gas): IsentropicResult {
  const g = gas.gamma
  const T0_T = totalTempRatio(M, g)
  const p0_p = Math.pow(T0_T, g / (g - 1))
  const rho0_rho = Math.pow(T0_T, 1 / (g - 1))
  return {
    M,
    T0_T,
    p0_p,
    rho0_rho,
    A_Astar: areaRatio(M, g),
    nu: prandtlMeyer(M, g),
    mu: M >= 1 ? Math.asin(1 / M) * DEG : NaN,
  }
}

/** 由 T0/T 反算马赫数 */
export function machFromT0T(T0_T: number, gamma: number): number {
  if (T0_T < 1) return NaN
  return Math.sqrt((T0_T - 1) * 2 / (gamma - 1))
}

/** 由 p0/p 反算马赫数 */
export function machFromP0P(p0_p: number, gamma: number): number {
  if (p0_p < 1) return NaN
  const T0_T = Math.pow(p0_p, (gamma - 1) / gamma)
  return machFromT0T(T0_T, gamma)
}

/**
 * 由 A/A* 反算马赫数。A/A*≥1 时有亚声速与超声速两个解，由 branch 指定。
 */
export function machFromAreaRatio(
  AAstar: number,
  gamma: number,
  branch: 'subsonic' | 'supersonic',
): number {
  if (AAstar < 1) return NaN
  if (AAstar === 1) return 1
  const f = (M: number) => areaRatio(M, gamma) - AAstar
  return branch === 'subsonic'
    ? bisection(f, 1e-6, 1)
    : bisection(f, 1, 1e6)
}
