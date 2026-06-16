/**
 * 量热完全气体的斜激波关系式（θ-β-M）。
 * 参考：NACA Report 1135。
 *
 * 约定角度单位：函数内部用弧度，公开结果用角度（deg）。
 */
import { Gas } from './gas'
import { normalShock } from './normalShock'
import { bisection } from './rootfind'

const DEG = 180 / Math.PI

/** Mach 角 μ = asin(1/M)（弧度） */
export function machAngleRad(M1: number): number {
  return Math.asin(1 / M1)
}

/**
 * θ-β-M 关系：由激波角 β 求气流偏转角 θ（均为弧度）。
 * tanθ = 2 cotβ (M1² sin²β − 1) / (M1²(γ + cos2β) + 2)
 */
export function deflectionFromBeta(M1: number, betaRad: number, gamma: number): number {
  const s = Math.sin(betaRad)
  const num = M1 * M1 * s * s - 1
  const den = M1 * M1 * (gamma + Math.cos(2 * betaRad)) + 2
  return Math.atan((2 / Math.tan(betaRad)) * (num / den))
}

export interface ThetaMax {
  /** 最大偏转角对应的激波角 β [rad] */
  betaRad: number
  /** 最大偏转角 θ_max [rad] */
  thetaRad: number
}

/**
 * 求给定 M1 的最大偏转角 θ_max 及对应 β。
 * 在 (μ, π/2) 上对 θ(β) 做黄金分割搜索（θ 关于 β 单峰）。
 */
export function thetaMaxFor(M1: number, gamma: number): ThetaMax {
  const lo0 = machAngleRad(M1)
  const hi0 = Math.PI / 2
  const phi = (Math.sqrt(5) - 1) / 2 // 0.618...
  let lo = lo0
  let hi = hi0
  let c = hi - phi * (hi - lo)
  let d = lo + phi * (hi - lo)
  let fc = deflectionFromBeta(M1, c, gamma)
  let fd = deflectionFromBeta(M1, d, gamma)
  for (let i = 0; i < 200; i++) {
    if (fc < fd) {
      lo = c
      c = d
      fc = fd
      d = lo + phi * (hi - lo)
      fd = deflectionFromBeta(M1, d, gamma)
    } else {
      hi = d
      d = c
      fd = fc
      c = hi - phi * (hi - lo)
      fc = deflectionFromBeta(M1, c, gamma)
    }
    if (hi - lo < 1e-12) break
  }
  const betaRad = 0.5 * (lo + hi)
  return { betaRad, thetaRad: deflectionFromBeta(M1, betaRad, gamma) }
}

/**
 * 由偏转角 θ 求激波角 β（弧度）。branch 选弱解/强解。
 * 若 θ 超过 θ_max（脱体），返回 null。
 */
export function betaFromTheta(
  M1: number,
  thetaRad: number,
  gamma: number,
  branch: 'weak' | 'strong',
): number | null {
  if (thetaRad <= 0) return branch === 'weak' ? machAngleRad(M1) : Math.PI / 2
  const tm = thetaMaxFor(M1, gamma)
  if (thetaRad > tm.thetaRad + 1e-9) return null // 脱体
  const f = (b: number) => deflectionFromBeta(M1, b, gamma) - thetaRad
  return branch === 'weak'
    ? bisection(f, machAngleRad(M1) + 1e-9, tm.betaRad)
    : bisection(f, tm.betaRad, Math.PI / 2 - 1e-9)
}

export interface ObliqueShockResult {
  M1: number
  /** 偏转角 θ [deg] */
  theta: number
  /** 激波角 β [deg] */
  beta: number
  /** 上游法向马赫数 M1n */
  M1n: number
  /** 下游法向马赫数 M2n */
  M2n: number
  /** 波后马赫数 M2 */
  M2: number
  p2_p1: number
  rho2_rho1: number
  T2_T1: number
  p02_p01: number
  /** 最大偏转角 θ_max [deg] */
  thetaMax: number
  /** 是否脱体（θ>θ_max） */
  detached: boolean
}

/**
 * 由 M1 与偏转角 θ（弧度）求斜激波全部关系量。
 * detached=true 时其余量为 NaN。
 */
export function obliqueShockFromTheta(
  M1: number,
  thetaRad: number,
  gas: Gas,
  branch: 'weak' | 'strong' = 'weak',
): ObliqueShockResult {
  const g = gas.gamma
  const tm = thetaMaxFor(M1, g)
  const beta = betaFromTheta(M1, thetaRad, g, branch)
  const base = {
    M1,
    theta: thetaRad * DEG,
    thetaMax: tm.thetaRad * DEG,
  }
  if (beta === null) {
    return {
      ...base,
      beta: NaN,
      M1n: NaN,
      M2n: NaN,
      M2: NaN,
      p2_p1: NaN,
      rho2_rho1: NaN,
      T2_T1: NaN,
      p02_p01: NaN,
      detached: true,
    }
  }
  return { ...base, ...solveAtBeta(M1, beta, thetaRad, gas), detached: false }
}

/** 由 M1 与激波角 β（弧度）求斜激波关系量（θ 由 β 反推）。 */
export function obliqueShockFromBeta(M1: number, betaRad: number, gas: Gas): ObliqueShockResult {
  const g = gas.gamma
  const thetaRad = deflectionFromBeta(M1, betaRad, g)
  const tm = thetaMaxFor(M1, g)
  return {
    M1,
    theta: thetaRad * DEG,
    thetaMax: tm.thetaRad * DEG,
    ...solveAtBeta(M1, betaRad, thetaRad, gas),
    detached: false,
  }
}

function solveAtBeta(M1: number, betaRad: number, thetaRad: number, gas: Gas) {
  const M1n = M1 * Math.sin(betaRad)
  const ns = normalShock(M1n, gas)
  const M2 = ns.M2 / Math.sin(betaRad - thetaRad)
  return {
    beta: betaRad * DEG,
    M1n,
    M2n: ns.M2,
    M2,
    p2_p1: ns.p2_p1,
    rho2_rho1: ns.rho2_rho1,
    T2_T1: ns.T2_T1,
    p02_p01: ns.p02_p01,
  }
}
