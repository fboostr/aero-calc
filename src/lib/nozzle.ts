/**
 * 收缩-扩张（CD）喷管工况分析。
 * 给定出口面积比 Ae/A* 与背压比 pb/p0，判别工况并定位扩张段内正激波。
 * 参考：Anderson《Modern Compressible Flow》第 5 章；NACA Report 1135。
 */
import { Gas } from './gas'
import { areaRatio, totalTempRatio, machFromAreaRatio, machFromP0P } from './isentropic'
import { normalShock } from './normalShock'
import { bisection } from './rootfind'

export type NozzleRegime =
  | 'subsonic' // 文丘里：喉道未壅塞，全程亚声速
  | 'shock-in-nozzle' // 扩张段内有正激波
  | 'overexpanded' // 过膨胀：出口超声速、管外斜激波
  | 'design' // 设计工况：完全膨胀
  | 'underexpanded' // 欠膨胀：管外膨胀扇

export interface NozzleResult {
  /** 出口面积比 Ae/A*（输入，≥1） */
  areaRatioExit: number
  /** 背压比 pb/p0（输入，0<·<1） */
  pbp0: number
  /** 亚声速等熵出口马赫数 */
  MeSub: number
  /** 超声速等熵出口（设计）马赫数 */
  MeSup: number
  /** 喉道恰好壅塞的背压比（亚声速完全等熵上限） */
  rSubChoke: number
  /** 激波恰在出口平面时的背压比 */
  rShockExit: number
  /** 设计背压比（完全膨胀） */
  rDesign: number
  regime: NozzleRegime
  /** 喉道是否壅塞（达到 M=1） */
  choked: boolean
  /** 出口马赫数 */
  exitMach: number
  /** 出口静压比 pe/p0 */
  exitPressureRatio: number
  /** 激波处面积比 As/A*（仅 shock-in-nozzle） */
  shockAreaRatio?: number
  /** 激波前马赫数（仅 shock-in-nozzle） */
  shockM1?: number
  /** 激波后马赫数（仅 shock-in-nozzle） */
  shockM2?: number
  /** 总压恢复 p02/p01（仅 shock-in-nozzle） */
  p02_p01?: number
}

/** 等熵总静压比 p0/p */
function p0pRatio(M: number, g: number): number {
  return Math.pow(totalTempRatio(M, g), g / (g - 1))
}

/**
 * 给定激波前马赫数 M1s（激波位于 areaRatio(M1s) 处），
 * 返回该激波位置对应的出口背压比 pe/p0 及波后亚声速出口马赫数。
 * 激波后总压下降使等效喉道面积增大：Ae/A*₂ = (Ae/A*₁)·(p02/p01)。
 */
function exitRatioForShockAt(
  M1s: number,
  areaRatioExit: number,
  gas: Gas,
): { pep0: number; Me2: number; p02_p01: number } {
  const ns = normalShock(M1s, gas)
  const AeAstar2 = areaRatioExit * ns.p02_p01
  const Me2 = machFromAreaRatio(AeAstar2, gas.gamma, 'subsonic')
  const pep0 = ns.p02_p01 / p0pRatio(Me2, gas.gamma)
  return { pep0, Me2, p02_p01: ns.p02_p01 }
}

/** 判别 CD 喷管工况。areaRatioExit≥1，pbp0∈(0,1)。 */
export function nozzleFlow(areaRatioExit: number, pbp0: number, gas: Gas): NozzleResult {
  const g = gas.gamma
  const MeSub = machFromAreaRatio(areaRatioExit, g, 'subsonic')
  const MeSup = machFromAreaRatio(areaRatioExit, g, 'supersonic')
  const rSubChoke = 1 / p0pRatio(MeSub, g)
  const rDesign = 1 / p0pRatio(MeSup, g)
  const rShockExit = exitRatioForShockAt(MeSup, areaRatioExit, gas).pep0

  const base = { areaRatioExit, pbp0, MeSub, MeSup, rSubChoke, rShockExit, rDesign }
  const r = pbp0
  const TOL = 1e-4

  // 文丘里：喉道未壅塞，全程亚声速，出口静压 = pb
  if (r >= rSubChoke) {
    return {
      ...base,
      regime: 'subsonic',
      choked: false,
      exitMach: machFromP0P(1 / r, g),
      exitPressureRatio: r,
    }
  }

  // 扩张段内正激波：求激波前马赫数 M1s∈(1, MeSup) 使 pe/p0 = r
  if (r > rShockExit + TOL) {
    const f = (M1s: number) => exitRatioForShockAt(M1s, areaRatioExit, gas).pep0 - r
    const M1s = bisection(f, 1 + 1e-9, MeSup)
    const sol = exitRatioForShockAt(M1s, areaRatioExit, gas)
    const ns = normalShock(M1s, gas)
    return {
      ...base,
      regime: 'shock-in-nozzle',
      choked: true,
      exitMach: sol.Me2,
      exitPressureRatio: r,
      shockAreaRatio: areaRatio(M1s, g),
      shockM1: M1s,
      shockM2: ns.M2,
      p02_p01: ns.p02_p01,
    }
  }

  // 设计工况：完全膨胀
  if (Math.abs(r - rDesign) <= TOL) {
    return { ...base, regime: 'design', choked: true, exitMach: MeSup, exitPressureRatio: rDesign }
  }

  // 过膨胀：rDesign < r ≤ rShockExit，管内等熵超声速，管外斜激波
  if (r > rDesign) {
    return {
      ...base,
      regime: 'overexpanded',
      choked: true,
      exitMach: MeSup,
      exitPressureRatio: rDesign,
    }
  }

  // 欠膨胀：r < rDesign，管外膨胀扇
  return {
    ...base,
    regime: 'underexpanded',
    choked: true,
    exitMach: MeSup,
    exitPressureRatio: rDesign,
  }
}

/**
 * 沿扩张段（示意线性型面，喉道 x=0 → 出口 x=1）的 p/p0 分布，仅供可视化。
 * 按当前工况逐点取相应分支：超声速等熵 / 激波后亚声速 / 文丘里亚声速。
 */
export function nozzlePressureProfile(
  res: NozzleResult,
  gas: Gas,
  n = 120,
): { x: number[]; pp0: number[] } {
  const g = gas.gamma
  const AR0 = res.areaRatioExit
  const x: number[] = []
  const pp0: number[] = []
  // 文丘里工况喉道未壅塞，用相对虚拟声速面积 A*_v 的面积比
  const astarV = res.regime === 'subsonic' ? AR0 / areaRatio(res.exitMach, g) : 1
  for (let i = 0; i <= n; i++) {
    const xi = i / n
    const A = 1 + (AR0 - 1) * xi // A/At
    let ratio: number
    if (res.regime === 'subsonic') {
      const M = machFromAreaRatio(A / astarV, g, 'subsonic')
      ratio = 1 / p0pRatio(M, g)
    } else if (res.regime === 'shock-in-nozzle' && A > (res.shockAreaRatio ?? Infinity)) {
      const M = machFromAreaRatio(A * (res.p02_p01 ?? 1), g, 'subsonic')
      ratio = (res.p02_p01 ?? 1) / p0pRatio(M, g)
    } else {
      const M = machFromAreaRatio(A, g, 'supersonic')
      ratio = 1 / p0pRatio(M, g)
    }
    x.push(xi)
    pp0.push(ratio)
  }
  return { x, pp0 }
}
