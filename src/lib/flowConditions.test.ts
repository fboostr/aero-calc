import { describe, it, expect } from 'vitest'
import { AIR } from './gas'
import { isentropicFromMach } from './isentropic'
import { flowConditions, machFromImpactPressure, RHO_SL, T_SL } from './flowConditions'

describe('流动条件 · 海平面标准', () => {
  it('V=a 时 M≈1', () => {
    const a = Math.sqrt(AIR.gamma * AIR.R * T_SL) // ≈340.29
    const r = flowConditions(a, T_SL, 101325, RHO_SL, 1, AIR)
    expect(r.a).toBeCloseTo(340.294, 1)
    expect(r.mach).toBeCloseTo(1, 6)
  })

  it('V=100 时动压 q=½ρV²=6125', () => {
    const r = flowConditions(100, T_SL, 101325, RHO_SL, 1, AIR)
    expect(r.q).toBeCloseTo(6125, 0)
  })

  it('海平面（V=TAS）时 EAS=TAS、CAS≈TAS', () => {
    const r = flowConditions(100, T_SL, 101325, RHO_SL, 1, AIR)
    expect(r.eas).toBeCloseTo(100, 6) // ρ=ρ_SL ⇒ EAS=TAS
    expect(r.cas).toBeCloseTo(100, 0) // 海平面标准 ⇒ CAS≈TAS
  })
})

describe('流动条件 · 雷诺数与冲击压', () => {
  it('Re=ρVL/μ', () => {
    const r = flowConditions(50, T_SL, 101325, RHO_SL, 2, AIR)
    expect(r.Re).toBeCloseTo((RHO_SL * 50 * 2) / r.mu, 4)
  })

  it('亚声速 qc=p(p0/p−1) 与等熵自洽', () => {
    const r = flowConditions(170, T_SL, 101325, RHO_SL, 1, AIR) // M≈0.5
    const p0p = isentropicFromMach(r.mach, AIR).p0_p
    expect(r.qc).toBeCloseTo(101325 * (p0p - 1), 2)
  })
})

describe('冲击压反算马赫数（往返自洽）', () => {
  it('亚声速 M=0.6', () => {
    const qcOverP = isentropicFromMach(0.6, AIR).p0_p - 1
    expect(machFromImpactPressure(qcOverP, AIR)).toBeCloseTo(0.6, 4)
  })
  it('超声速 M=2（Rayleigh 皮托）', () => {
    const qcOverP = normalShockP02P1(2) - 1
    expect(machFromImpactPressure(qcOverP, AIR)).toBeCloseTo(2, 3)
  })
})

// 局部辅助：正激波后总压/波前静压比（避免额外 import）
function normalShockP02P1(M1: number): number {
  const g = AIR.gamma
  const M1sq = M1 * M1
  return (
    Math.pow(((g + 1) * (g + 1) * M1sq) / (4 * g * M1sq - 2 * (g - 1)), g / (g - 1)) *
    ((1 - g + 2 * g * M1sq) / (g + 1))
  )
}
