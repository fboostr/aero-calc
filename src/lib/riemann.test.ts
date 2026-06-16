import { describe, it, expect } from 'vitest'
import { solveRiemann, sampleProfile } from './riemann'

describe('一维黎曼精确解 — Sod 激波管', () => {
  const sol = solveRiemann({ rho: 1, u: 0, p: 1 }, { rho: 0.125, u: 0, p: 0.1 }, 1.4)

  it('star 区压力 p*≈0.30313', () => expect(sol.pStar).toBeCloseTo(0.30313, 4))
  it('star 区速度 u*≈0.92745', () => expect(sol.uStar).toBeCloseTo(0.92745, 4))
  it('ρ*L≈0.42632（左稀疏波）', () => {
    expect(sol.leftWave).toBe('rarefaction')
    expect(sol.rhoStarL).toBeCloseTo(0.42632, 4)
  })
  it('ρ*R≈0.26557（右激波）', () => {
    expect(sol.rightWave).toBe('shock')
    expect(sol.rhoStarR).toBeCloseTo(0.26557, 4)
  })

  it('采样 ξ=0 落在接触左侧 star 区', () => {
    const s = sol.sample(0)
    expect(s.p).toBeCloseTo(0.30313, 4)
    expect(s.u).toBeCloseTo(0.92745, 4)
    expect(s.rho).toBeCloseTo(0.42632, 4)
  })

  it('远场两端回到初始状态', () => {
    expect(sol.sample(-1e6).rho).toBeCloseTo(1, 6)
    expect(sol.sample(1e6).rho).toBeCloseTo(0.125, 6)
  })

  it('profile 在 t=0 为初始阶跃', () => {
    const prof = sampleProfile(sol, 0, 0.5, 0, 1, 5)
    expect(prof.rho[0]).toBeCloseTo(1, 6)
    expect(prof.rho[prof.rho.length - 1]).toBeCloseTo(0.125, 6)
  })
})

describe('一维黎曼 — 真空生成', () => {
  it('强烈反向膨胀产生真空区', () => {
    const sol = solveRiemann({ rho: 1, u: -10, p: 1 }, { rho: 1, u: 10, p: 1 }, 1.4)
    expect(sol.vacuum).toBe(true)
    const mid = sol.sample(0)
    expect(mid.rho).toBeCloseTo(0, 6)
    expect(mid.p).toBeCloseTo(0, 6)
  })
})
