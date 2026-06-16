import { describe, it, expect } from 'vitest'
import { AIR } from './gas'
import {
  deflectionFromBeta,
  obliqueShockFromTheta,
  obliqueShockFromBeta,
  thetaMaxFor,
} from './obliqueShock'

const D2R = Math.PI / 180

describe('斜激波（M1=2, γ=1.4）', () => {
  it('θ=20° 弱解 β≈53.4°，且自洽', () => {
    const r = obliqueShockFromTheta(2, 20 * D2R, AIR, 'weak')
    expect(r.detached).toBe(false)
    expect(r.beta).toBeCloseTo(53.42, 0)
    // β 反推 θ 自洽
    expect(deflectionFromBeta(2, r.beta * D2R, 1.4) / D2R).toBeCloseTo(20, 3)
    // 法向分量套正激波，M2>0
    expect(r.M1n).toBeCloseTo(2 * Math.sin(r.beta * D2R), 6)
    expect(r.M2).toBeGreaterThan(0)
  })

  it('θ=20° 强解 β≈74.3°', () => {
    const r = obliqueShockFromTheta(2, 20 * D2R, AIR, 'strong')
    expect(r.beta).toBeCloseTo(74.3, 0)
    expect(deflectionFromBeta(2, r.beta * D2R, 1.4) / D2R).toBeCloseTo(20, 3)
  })

  it('θ_max≈22.97°', () => {
    expect(thetaMaxFor(2, 1.4).thetaRad / D2R).toBeCloseTo(22.97, 1)
  })

  it('θ 超过 θ_max 时脱体', () => {
    const r = obliqueShockFromTheta(2, 30 * D2R, AIR, 'weak')
    expect(r.detached).toBe(true)
    expect(Number.isNaN(r.beta)).toBe(true)
  })

  it('由 β 求解与由 θ 求解互逆', () => {
    const byBeta = obliqueShockFromBeta(2, 53.42 * D2R, AIR)
    expect(byBeta.theta).toBeCloseTo(20, 1)
    expect(byBeta.p2_p1).toBeGreaterThan(1)
  })
})
