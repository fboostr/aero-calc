import { describe, it, expect } from 'vitest'
import { AIR, soundSpeed } from './gas'

describe('gas', () => {
  it('海平面标准声速约 340.3 m/s', () => {
    expect(soundSpeed(288.15, AIR)).toBeCloseTo(340.29, 1)
  })
})
