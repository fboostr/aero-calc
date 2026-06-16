/**
 * 一维 Euler 方程黎曼问题的精确解（量热完全气体）。
 * 算法参考：E. F. Toro,《Riemann Solvers and Numerical Methods for Fluid
 * Dynamics》第 4 章（star 区压力的 Newton 迭代 + 波系采样）。
 */
import { newton } from './rootfind'

export interface State {
  /** 密度 ρ [kg/m³] */
  rho: number
  /** 速度 u [m/s] */
  u: number
  /** 压力 p [Pa] */
  p: number
}

export type WaveType = 'shock' | 'rarefaction'

export interface WaveSpeeds {
  /** 左波头（稀疏波头；激波时与 leftTail 相同，即激波速度） */
  leftHead: number
  /** 左波尾（稀疏波尾；激波时与 leftHead 相同） */
  leftTail: number
  /** 接触间断速度 = u* */
  contact: number
  /** 右波尾 */
  rightTail: number
  /** 右波头 */
  rightHead: number
}

export interface RiemannSolution {
  left: State
  right: State
  gamma: number
  /** star 区压力 p* */
  pStar: number
  /** star 区速度 u* */
  uStar: number
  leftWave: WaveType
  rightWave: WaveType
  /** 接触间断左侧密度 ρ*L */
  rhoStarL: number
  /** 接触间断右侧密度 ρ*R */
  rhoStarR: number
  /** 是否产生真空 */
  vacuum: boolean
  speeds: WaveSpeeds
  /** 自相似采样：给定 ξ=x/t 返回该处状态 */
  sample(xi: number): State
}

const TOL = 1e-10

/** 波函数 f_K(p)：连接 K 侧（left/right）状态与 star 区压力 p 的速度增量。 */
function fK(p: number, K: State, aK: number, g: number): number {
  if (p > K.p) {
    // 激波分支
    const AK = 2 / ((g + 1) * K.rho)
    const BK = ((g - 1) / (g + 1)) * K.p
    return (p - K.p) * Math.sqrt(AK / (p + BK))
  }
  // 稀疏波分支
  return ((2 * aK) / (g - 1)) * (Math.pow(p / K.p, (g - 1) / (2 * g)) - 1)
}

/** f_K(p) 对 p 的导数。 */
function dfK(p: number, K: State, aK: number, g: number): number {
  if (p > K.p) {
    const AK = 2 / ((g + 1) * K.rho)
    const BK = ((g - 1) / (g + 1)) * K.p
    return Math.sqrt(AK / (BK + p)) * (1 - (p - K.p) / (2 * (BK + p)))
  }
  return (1 / (K.rho * aK)) * Math.pow(p / K.p, -(g + 1) / (2 * g))
}

/** 接触间断处某侧的 star 密度（按波型）。 */
function starDensity(pStar: number, K: State, g: number): number {
  const r = pStar / K.p
  if (pStar > K.p) {
    // 激波：Rankine-Hugoniot
    const bgm = (g - 1) / (g + 1)
    return K.rho * ((r + bgm) / (bgm * r + 1))
  }
  // 稀疏波：等熵
  return K.rho * Math.pow(r, 1 / g)
}

/**
 * 求解黎曼问题。left/right 为界面两侧初始状态，gamma 为比热比。
 * 返回包含 star 区状态、波型、波速与自相似采样函数的解对象。
 */
export function solveRiemann(left: State, right: State, gamma: number): RiemannSolution {
  const g = gamma
  const { u: uL, p: pL } = left
  const { u: uR, p: pR } = right
  const aL = Math.sqrt((g * pL) / left.rho)
  const aR = Math.sqrt((g * pR) / right.rho)

  // 真空生成判据：(uR - uL) ≥ 2(aL+aR)/(γ-1)
  if (uR - uL >= (2 * (aL + aR)) / (g - 1)) {
    return vacuumSolution(left, right, g, aL, aR)
  }

  // Newton 迭代求 star 区压力（PVRS 初值，并保持压力为正）
  const pvrs =
    0.5 * (pL + pR) - 0.125 * (uR - uL) * (left.rho + right.rho) * (aL + aR)
  const p0 = Math.max(TOL, pvrs)
  const f = (p: number) => fK(p, left, aL, g) + fK(p, right, aR, g) + (uR - uL)
  const df = (p: number) => dfK(p, left, aL, g) + dfK(p, right, aR, g)
  let pStar = newton((p) => f(Math.max(TOL, p)), (p) => df(Math.max(TOL, p)), p0)
  pStar = Math.max(TOL, pStar)

  const uStar = 0.5 * (uL + uR) + 0.5 * (fK(pStar, right, aR, g) - fK(pStar, left, aL, g))
  const leftWave: WaveType = pStar > pL ? 'shock' : 'rarefaction'
  const rightWave: WaveType = pStar > pR ? 'shock' : 'rarefaction'
  const rhoStarL = starDensity(pStar, left, g)
  const rhoStarR = starDensity(pStar, right, g)

  // 左波速度
  let leftHead: number
  let leftTail: number
  if (leftWave === 'shock') {
    const SL = uL - aL * Math.sqrt(((g + 1) / (2 * g)) * (pStar / pL) + (g - 1) / (2 * g))
    leftHead = SL
    leftTail = SL
  } else {
    const aStarL = aL * Math.pow(pStar / pL, (g - 1) / (2 * g))
    leftHead = uL - aL
    leftTail = uStar - aStarL
  }
  // 右波速度
  let rightHead: number
  let rightTail: number
  if (rightWave === 'shock') {
    const SR = uR + aR * Math.sqrt(((g + 1) / (2 * g)) * (pStar / pR) + (g - 1) / (2 * g))
    rightHead = SR
    rightTail = SR
  } else {
    const aStarR = aR * Math.pow(pStar / pR, (g - 1) / (2 * g))
    rightHead = uR + aR
    rightTail = uStar + aStarR
  }

  const sample = (S: number): State => {
    if (S <= uStar) {
      // 接触间断左侧
      if (leftWave === 'shock') {
        return S <= leftHead ? left : { rho: rhoStarL, u: uStar, p: pStar }
      }
      if (S <= leftHead) return left
      if (S >= leftTail) return { rho: rhoStarL, u: uStar, p: pStar }
      // 左稀疏扇内
      const a = (2 / (g + 1)) * (aL + ((g - 1) / 2) * (uL - S))
      return {
        rho: left.rho * Math.pow(a / aL, 2 / (g - 1)),
        u: (2 / (g + 1)) * (aL + ((g - 1) / 2) * uL + S),
        p: pL * Math.pow(a / aL, (2 * g) / (g - 1)),
      }
    }
    // 接触间断右侧
    if (rightWave === 'shock') {
      return S >= rightHead ? right : { rho: rhoStarR, u: uStar, p: pStar }
    }
    if (S >= rightHead) return right
    if (S <= rightTail) return { rho: rhoStarR, u: uStar, p: pStar }
    // 右稀疏扇内
    const a = (2 / (g + 1)) * (aR - ((g - 1) / 2) * (uR - S))
    return {
      rho: right.rho * Math.pow(a / aR, 2 / (g - 1)),
      u: (2 / (g + 1)) * (-aR + ((g - 1) / 2) * uR + S),
      p: pR * Math.pow(a / aR, (2 * g) / (g - 1)),
    }
  }

  return {
    left,
    right,
    gamma: g,
    pStar,
    uStar,
    leftWave,
    rightWave,
    rhoStarL,
    rhoStarR,
    vacuum: false,
    speeds: { leftHead, leftTail, contact: uStar, rightTail, rightHead },
    sample,
  }
}

/** 真空解：两侧稀疏波之间出现真空区（Toro §4.6）。 */
function vacuumSolution(
  left: State,
  right: State,
  g: number,
  aL: number,
  aR: number,
): RiemannSolution {
  const { u: uL, p: pL } = left
  const { u: uR, p: pR } = right
  const SstarL = uL + (2 * aL) / (g - 1) // 左侧真空前沿速度
  const SstarR = uR - (2 * aR) / (g - 1) // 右侧真空前沿速度

  const sample = (S: number): State => {
    if (S <= uL - aL) return left
    if (S < SstarL) {
      const a = (2 / (g + 1)) * (aL + ((g - 1) / 2) * (uL - S))
      return {
        rho: left.rho * Math.pow(a / aL, 2 / (g - 1)),
        u: (2 / (g + 1)) * (aL + ((g - 1) / 2) * uL + S),
        p: pL * Math.pow(a / aL, (2 * g) / (g - 1)),
      }
    }
    if (S <= SstarR) return { rho: 0, u: 0, p: 0 } // 真空区
    if (S < uR + aR) {
      const a = (2 / (g + 1)) * (aR - ((g - 1) / 2) * (uR - S))
      return {
        rho: right.rho * Math.pow(a / aR, 2 / (g - 1)),
        u: (2 / (g + 1)) * (-aR + ((g - 1) / 2) * uR + S),
        p: pR * Math.pow(a / aR, (2 * g) / (g - 1)),
      }
    }
    return right
  }

  return {
    left,
    right,
    gamma: g,
    pStar: 0,
    uStar: NaN,
    leftWave: 'rarefaction',
    rightWave: 'rarefaction',
    rhoStarL: 0,
    rhoStarR: 0,
    vacuum: true,
    speeds: {
      leftHead: uL - aL,
      leftTail: SstarL,
      contact: NaN,
      rightTail: SstarR,
      rightHead: uR + aR,
    },
    sample,
  }
}

export interface Profile {
  x: number[]
  rho: number[]
  u: number[]
  p: number[]
}

/**
 * 在 [xmin, xmax] 上对解采样 n 个点，得到 t 时刻的 ρ/u/p 分布。
 * 界面位于 x0；t≤0 时退化为初始阶跃。
 */
export function sampleProfile(
  sol: RiemannSolution,
  t: number,
  x0: number,
  xmin: number,
  xmax: number,
  n: number,
): Profile {
  const x: number[] = []
  const rho: number[] = []
  const u: number[] = []
  const p: number[] = []
  for (let i = 0; i < n; i++) {
    const xi = xmin + ((xmax - xmin) * i) / (n - 1)
    const S = t > 0 ? (xi - x0) / t : xi < x0 ? -1e18 : 1e18
    const s = sol.sample(S)
    x.push(xi)
    rho.push(s.rho)
    u.push(s.u)
    p.push(s.p)
  }
  return { x, rho, u, p }
}
