import { describe, it, expect } from 'vitest'
import { dynamicViscosity, kinematicViscosity, AIR_SUTHERLAND } from './viscosity'

describe('Sutherland 粘性', () => {
  it('参考温度处 μ = μ_ref', () => {
    expect(dynamicViscosity(AIR_SUTHERLAND.Tref)).toBeCloseTo(AIR_SUTHERLAND.muRef, 10)
  })

  it('T=300K 时 μ≈1.846e-5 Pa·s', () => {
    expect(dynamicViscosity(300)).toBeCloseTo(1.846e-5, 7)
  })

  it('运动粘度 ν=μ/ρ', () => {
    const mu = dynamicViscosity(300)
    expect(kinematicViscosity(300, 1.1768)).toBeCloseTo(mu / 1.1768, 12)
  })
})
