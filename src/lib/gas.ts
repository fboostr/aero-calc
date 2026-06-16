/**
 * 量热完全气体模型（calorically perfect gas）。
 * γ、R 由全局配置提供，供等熵流、激波、黎曼等模块共用。
 */
export interface Gas {
  /** 比热比 γ = cp/cv，空气默认 1.4 */
  gamma: number
  /** 气体常数 R [J/(kg·K)]，空气默认 287.05287 */
  R: number
}

/** 标准空气参数（US Standard Atmosphere 1976 采用值） */
export const AIR: Gas = { gamma: 1.4, R: 287.05287 }

/** 声速 a = sqrt(γ R T) [m/s] */
export function soundSpeed(T: number, gas: Gas): number {
  return Math.sqrt(gas.gamma * gas.R * T)
}
