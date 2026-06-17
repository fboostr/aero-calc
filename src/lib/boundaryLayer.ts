/**
 * 平板边界层（不可压缩）。
 * 层流：Blasius 精确解；湍流：1/7 幂律光滑平板经验关系。
 * 参考：White《Viscous Fluid Flow》；Schlichting《Boundary-Layer Theory》。
 */

export interface BLResult {
  /** 当地雷诺数 Re_x = ρUx/μ */
  Rex: number
  /** 99% 速度边界层厚度 δ [m] */
  delta: number
  /** 位移厚度 δ* [m] */
  deltaStar: number
  /** 动量厚度 θ [m] */
  theta: number
  /** 当地摩擦系数 cf */
  Cf: number
  /** 平均摩擦系数 C_F（0..x） */
  CF: number
  /** 壁面切应力 τ_w [Pa] */
  tauW: number
  /** 形状因子 H = 位移厚度 / 动量厚度 */
  H: number
}

/** 当地雷诺数 Re_x = ρUx/μ。 */
export function reynoldsX(U: number, x: number, rho: number, mu: number): number {
  return (rho * U * x) / mu
}

/** 层流平板 Blasius 解。 */
export function blasiusLaminar(U: number, x: number, rho: number, mu: number): BLResult {
  const Rex = reynoldsX(U, x, rho, mu)
  const s = Math.sqrt(Rex)
  const deltaStar = (1.7208 * x) / s
  const theta = (0.664 * x) / s
  const Cf = 0.664 / s
  return {
    Rex,
    delta: (5.0 * x) / s,
    deltaStar,
    theta,
    Cf,
    CF: 1.328 / s,
    tauW: Cf * 0.5 * rho * U * U,
    H: deltaStar / theta,
  }
}

/** 湍流平板 1/7 幂律解（光滑壁，Re_x 约 5×10⁵–10⁷ 适用）。 */
export function turbulentFlatPlate(U: number, x: number, rho: number, mu: number): BLResult {
  const Rex = reynoldsX(U, x, rho, mu)
  const p = Math.pow(Rex, 0.2)
  const delta = (0.37 * x) / p
  const deltaStar = delta / 8 // 1/7 律：δ*/δ = 1/8
  const theta = (delta * 7) / 72 // 1/7 律：θ/δ = 7/72 ⇒ H = 9/7
  const Cf = 0.0592 / p
  return {
    Rex,
    delta,
    deltaStar,
    theta,
    Cf,
    CF: 0.074 / p,
    tauW: Cf * 0.5 * rho * U * U,
    H: deltaStar / theta,
  }
}

export type BLRegime = 'laminar' | 'turbulent'

/** 按流态分派。 */
export function boundaryLayer(
  regime: BLRegime,
  U: number,
  x: number,
  rho: number,
  mu: number,
): BLResult {
  return regime === 'laminar'
    ? blasiusLaminar(U, x, rho, mu)
    : turbulentFlatPlate(U, x, rho, mu)
}
