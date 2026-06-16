import { describe, it, expect } from 'vitest'
import { AIR } from './gas'
import { normalShock, machFromPressureRatio } from './normalShock'

describe('正激波（M1=2, γ=1.4）', () => {
  const r = normalShock(2, AIR)

  it('M2≈0.5774', () => expect(r.M2).toBeCloseTo(0.5774, 4))
  it('p2/p1=4.5', () => expect(r.p2_p1).toBeCloseTo(4.5, 6))
  it('ρ2/ρ1≈2.6667', () => expect(r.rho2_rho1).toBeCloseTo(2.6667, 4))
  it('T2/T1=1.6875', () => expect(r.T2_T1).toBeCloseTo(1.6875, 4))
  it('p02/p01≈0.7209', () => expect(r.p02_p01).toBeCloseTo(0.7209, 4))

  it('M1=1 为无强度激波（各比值=1）', () => {
    const s = normalShock(1, AIR)
    expect(s.p2_p1).toBeCloseTo(1, 6)
    expect(s.M2).toBeCloseTo(1, 6)
  })

  it('由 p2/p1 反算 M1', () => {
    expect(machFromPressureRatio(4.5, 1.4)).toBeCloseTo(2, 6)
  })
})
