import { describe, it, expect } from 'vitest'
import { AIR } from './gas'
import { nozzleFlow } from './nozzle'

// Ae/A* = 1.6875 ⇒ 设计超声速出口 M=2（与等熵流 textbook 锚点一致）。
const AE = 1.6875

describe('喷管工况（Ae/A*=1.6875, γ=1.4）', () => {
  it('设计出口马赫数 ≈ 2，亚声速出口 < 1', () => {
    const r = nozzleFlow(AE, 0.5, AIR)
    expect(r.MeSup).toBeCloseTo(2, 3)
    expect(r.MeSub).toBeLessThan(1)
  })

  it('临界背压比有序：rDesign < rShockExit < rSubChoke', () => {
    const r = nozzleFlow(AE, 0.5, AIR)
    expect(r.rDesign).toBeCloseTo(0.1278, 3)
    expect(r.rShockExit).toBeCloseTo(0.575, 2)
    expect(r.rDesign).toBeLessThan(r.rShockExit)
    expect(r.rShockExit).toBeLessThan(r.rSubChoke)
    expect(r.rSubChoke).toBeLessThan(1)
  })

  it('pb/p0=0.95 → 文丘里（未壅塞，全程亚声速）', () => {
    const r = nozzleFlow(AE, 0.95, AIR)
    expect(r.regime).toBe('subsonic')
    expect(r.choked).toBe(false)
    expect(r.exitMach).toBeLessThan(1)
    expect(r.exitPressureRatio).toBeCloseTo(0.95, 6)
  })

  it('pb/p0=0.7 → 管内正激波（1<M1<2，往返自洽）', () => {
    const r = nozzleFlow(AE, 0.7, AIR)
    expect(r.regime).toBe('shock-in-nozzle')
    expect(r.choked).toBe(true)
    expect(r.shockM1).toBeGreaterThan(1)
    expect(r.shockM1!).toBeLessThan(2)
    // 激波处面积比应在 (1, Ae/A*] 之间
    expect(r.shockAreaRatio!).toBeGreaterThan(1)
    expect(r.shockAreaRatio!).toBeLessThanOrEqual(AE + 1e-6)
    // 出口压力比等于背压比
    expect(r.exitPressureRatio).toBeCloseTo(0.7, 4)
    expect(r.exitMach).toBeLessThan(1)
  })

  it('pb/p0=0.3 → 过膨胀（出口超声速、管内等熵）', () => {
    const r = nozzleFlow(AE, 0.3, AIR)
    expect(r.regime).toBe('overexpanded')
    expect(r.exitMach).toBeCloseTo(2, 3)
    expect(r.exitPressureRatio).toBeCloseTo(r.rDesign, 6)
  })

  it('pb/p0=rDesign → 设计工况', () => {
    const design = nozzleFlow(AE, 0.5, AIR).rDesign
    const r = nozzleFlow(AE, design, AIR)
    expect(r.regime).toBe('design')
    expect(r.exitMach).toBeCloseTo(2, 3)
  })

  it('pb/p0=0.05 → 欠膨胀（管外膨胀扇）', () => {
    const r = nozzleFlow(AE, 0.05, AIR)
    expect(r.regime).toBe('underexpanded')
    expect(r.exitMach).toBeCloseTo(2, 3)
    expect(r.exitPressureRatio).toBeCloseTo(r.rDesign, 6)
  })
})
