import { describe, it, expect } from 'vitest'
import { blasiusLaminar, turbulentFlatPlate, reynoldsX } from './boundaryLayer'

// 构造 Re_x = 1e5：ρ=1, μ=1e-5, U=1, x=1。
const U = 1
const x = 1
const rho = 1
const mu = 1e-5

describe('边界层 · 层流 Blasius（Re_x=1e5）', () => {
  const r = blasiusLaminar(U, x, rho, mu)
  it('Re_x=1e5', () => expect(r.Rex).toBeCloseTo(1e5, 0))
  it('cf=0.664/√Re_x≈2.10e-3', () => expect(r.Cf).toBeCloseTo(0.664 / Math.sqrt(1e5), 8))
  it('C_F=1.328/√Re_x', () => expect(r.CF).toBeCloseTo(1.328 / Math.sqrt(1e5), 8))
  it('δ=5x/√Re_x', () => expect(r.delta).toBeCloseTo((5 * x) / Math.sqrt(1e5), 8))
  it('形状因子 H≈2.59', () => expect(r.H).toBeCloseTo(2.5916, 3))
  it('τ_w = cf·½ρU²', () => expect(r.tauW).toBeCloseTo(r.Cf * 0.5 * rho * U * U, 10))
})

describe('边界层 · 湍流 1/7 幂律（Re_x=1e5, Re^0.2=10）', () => {
  const r = turbulentFlatPlate(U, x, rho, mu)
  it('cf=0.0592/Re_x^0.2=5.92e-3', () => expect(r.Cf).toBeCloseTo(0.00592, 8))
  it('C_F=0.074/Re_x^0.2=7.4e-3', () => expect(r.CF).toBeCloseTo(0.0074, 8))
  it('δ=0.37x/Re_x^0.2=0.037', () => expect(r.delta).toBeCloseTo(0.037, 8))
  it('形状因子 H≈1.29', () => expect(r.H).toBeCloseTo(1.2857, 3))
})

describe('雷诺数', () => {
  it('Re_x=ρUx/μ', () => expect(reynoldsX(2, 3, 1.2, 1.8e-5)).toBeCloseTo((1.2 * 2 * 3) / 1.8e-5, 4))
})
