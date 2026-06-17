/**
 * 飞行/流动条件综合计算：马赫数、动压、雷诺数、总温/总压、空速换算。
 * 把标准大气、等熵流、正激波（皮托）串联为一个常用工程工具。
 * 参考：NACA Report 1135；空速定义见 Anderson《Fundamentals of Aerodynamics》。
 */
import { Gas, soundSpeed } from './gas'
import { isentropicFromMach, totalTempRatio } from './isentropic'
import { normalShock } from './normalShock'
import { dynamicViscosity } from './viscosity'
import { bisection } from './rootfind'

/** 海平面标准（US Std Atmosphere 1976） */
export const RHO_SL = 1.225
export const P_SL = 101325
export const T_SL = 288.15

export interface FlowConditionsResult {
  /** 声速 a [m/s] */
  a: number
  /** 马赫数 M */
  mach: number
  /** 动压 q = ½ρV² [Pa] */
  q: number
  /** 雷诺数 Re = ρVL/μ */
  Re: number
  /** 动力粘度 μ [Pa·s] */
  mu: number
  /** 总温 T0 [K] */
  T0: number
  /** 总压 p0 [Pa]（亚声速等熵；超声速取正激波后皮托压力） */
  p0: number
  /** 冲击压 qc = p0 − p [Pa] */
  qc: number
  /** 真空速 TAS [m/s]（= V） */
  tas: number
  /** 当量空速 EAS [m/s] */
  eas: number
  /** 校准空速 CAS [m/s] */
  cas: number
}

/**
 * 由冲击压比 qc/p 反算马赫数。
 * 亚声速用等熵关系；qc/p 超过 M=1 临界值时用 Rayleigh 皮托公式（管外正激波）。
 */
export function machFromImpactPressure(qcOverP: number, gas: Gas): number {
  if (qcOverP <= 0) return 0
  const g = gas.gamma
  const sonic = Math.pow((g + 1) / 2, g / (g - 1)) - 1 // M=1 时的 qc/p
  if (qcOverP <= sonic) {
    const T0T = Math.pow(qcOverP + 1, (g - 1) / g)
    return Math.sqrt(((T0T - 1) * 2) / (g - 1))
  }
  const f = (M: number) => normalShock(M, gas).p02_p1 - 1 - qcOverP
  return bisection(f, 1, 50)
}

/** 综合流动条件。V、T、p、ρ、L 为 SI 单位。 */
export function flowConditions(
  V: number,
  T: number,
  p: number,
  rho: number,
  L: number,
  gas: Gas,
): FlowConditionsResult {
  const a = soundSpeed(T, gas)
  const mach = V / a
  const q = 0.5 * rho * V * V
  const mu = dynamicViscosity(T)
  const Re = (rho * V * L) / mu
  const T0 = T * totalTempRatio(mach, gas.gamma)

  let p0: number
  let qc: number
  if (mach <= 1) {
    const p0p = isentropicFromMach(mach, gas).p0_p
    p0 = p * p0p
    qc = p * (p0p - 1)
  } else {
    const p02p1 = normalShock(mach, gas).p02_p1
    p0 = p * p02p1
    qc = p * (p02p1 - 1)
  }

  const eas = V * Math.sqrt(rho / RHO_SL)
  const cas = machFromImpactPressure(qc / P_SL, gas) * soundSpeed(T_SL, gas)

  return { a, mach, q, Re, mu, T0, p0, qc, tas: V, eas, cas }
}
