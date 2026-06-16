/**
 * Sutherland 公式计算气体动力粘度。
 * 参考：Sutherland (1893)；空气常数取常用工程值。
 */

export interface SutherlandConstants {
  /** 参考温度下的动力粘度 μ_ref [Pa·s] */
  muRef: number
  /** 参考温度 T_ref [K] */
  Tref: number
  /** Sutherland 常数 S [K] */
  S: number
}

/** 空气的 Sutherland 常数（μ_ref=1.716e-5, T_ref=273.15K, S=110.4K） */
export const AIR_SUTHERLAND: SutherlandConstants = {
  muRef: 1.716e-5,
  Tref: 273.15,
  S: 110.4,
}

/** 动力粘度 μ(T) [Pa·s] */
export function dynamicViscosity(T: number, c: SutherlandConstants = AIR_SUTHERLAND): number {
  return c.muRef * Math.pow(T / c.Tref, 1.5) * (c.Tref + c.S) / (T + c.S)
}

/** 运动粘度 ν = μ/ρ [m²/s] */
export function kinematicViscosity(
  T: number,
  rho: number,
  c: SutherlandConstants = AIR_SUTHERLAND,
): number {
  return dynamicViscosity(T, c) / rho
}
