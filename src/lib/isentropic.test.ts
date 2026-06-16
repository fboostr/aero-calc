import { describe, it, expect } from 'vitest'
import { AIR } from './gas'
import {
  isentropicFromMach,
  areaRatio,
  prandtlMeyer,
  machFromP0P,
  machFromT0T,
  machFromAreaRatio,
} from './isentropic'

describe('等熵流（M=2, γ=1.4）', () => {
  const r = isentropicFromMach(2, AIR)

  it('T0/T=1.8', () => expect(r.T0_T).toBeCloseTo(1.8, 6))
  it('p0/p≈7.8244', () => expect(r.p0_p).toBeCloseTo(7.8244, 3))
  it('ρ0/ρ≈4.3469', () => expect(r.rho0_rho).toBeCloseTo(4.3469, 3))
  it('A/A*=1.6875', () => expect(r.A_Astar).toBeCloseTo(1.6875, 4))
  it('Mach 角 μ=30°', () => expect(r.mu).toBeCloseTo(30, 4))
  it('Prandtl-Meyer ν≈26.38°', () => expect(r.nu).toBeCloseTo(26.3798, 3))
})

describe('等熵流反算', () => {
  it('p0/p→M', () => expect(machFromP0P(7.8244, 1.4)).toBeCloseTo(2, 3))
  it('T0/T→M', () => expect(machFromT0T(1.8, 1.4)).toBeCloseTo(2, 6))

  it('A/A*→M 超声速解', () => {
    expect(machFromAreaRatio(1.6875, 1.4, 'supersonic')).toBeCloseTo(2, 3)
  })

  it('A/A*→M 亚声速解（往返自洽）', () => {
    const m = machFromAreaRatio(1.6875, 1.4, 'subsonic')
    expect(m).toBeLessThan(1)
    expect(areaRatio(m, 1.4)).toBeCloseTo(1.6875, 4)
  })

  it('喉道 M=1 时 A/A*=1, ν=0', () => {
    expect(areaRatio(1, 1.4)).toBeCloseTo(1, 6)
    expect(prandtlMeyer(1, 1.4)).toBeCloseTo(0, 6)
  })
})
