/**
 * 量热完全气体的正激波关系式。
 * 参考：NACA Report 1135。输入上游马赫数 M1>1。
 */
import { Gas } from './gas'

export interface NormalShockResult {
  M1: number
  /** 波后马赫数 M2 */
  M2: number
  /** 静压比 p2/p1 */
  p2_p1: number
  /** 密度比 ρ2/ρ1 */
  rho2_rho1: number
  /** 静温比 T2/T1 */
  T2_T1: number
  /** 总压比 p02/p01（总压损失） */
  p02_p01: number
  /** 波后总压与波前静压比 p02/p1（皮托管超声速公式，Rayleigh） */
  p02_p1: number
}

/** 正激波关系，要求 M1>1（M1≤1 时返回 NaN 结果由调用方校验）。 */
export function normalShock(M1: number, gas: Gas): NormalShockResult {
  const g = gas.gamma
  const M1sq = M1 * M1
  const M2 = Math.sqrt((1 + ((g - 1) / 2) * M1sq) / (g * M1sq - (g - 1) / 2))
  const p2_p1 = 1 + ((2 * g) / (g + 1)) * (M1sq - 1)
  const rho2_rho1 = ((g + 1) * M1sq) / ((g - 1) * M1sq + 2)
  const T2_T1 = p2_p1 / rho2_rho1
  const p02_p01 =
    Math.pow(rho2_rho1, g / (g - 1)) *
    Math.pow((g + 1) / (2 * g * M1sq - (g - 1)), 1 / (g - 1))
  const p02_p1 =
    Math.pow(((g + 1) * (g + 1) * M1sq) / (4 * g * M1sq - 2 * (g - 1)), g / (g - 1)) *
    ((1 - g + 2 * g * M1sq) / (g + 1))
  return { M1, M2, p2_p1, rho2_rho1, T2_T1, p02_p01, p02_p1 }
}

/** 由静压比 p2/p1 反算上游马赫数 M1。 */
export function machFromPressureRatio(p2_p1: number, gamma: number): number {
  if (p2_p1 < 1) return NaN
  return Math.sqrt(((p2_p1 - 1) * (gamma + 1)) / (2 * gamma) + 1)
}
