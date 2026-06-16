import { describe, it, expect } from 'vitest'
import {
  atmosphere,
  atmosphereAtGeopotential,
  geopotentialHeight,
  geometricHeight,
} from './atmosphere'

describe('US Standard Atmosphere 1976', () => {
  it('海平面：T=288.15K, p=101325Pa, ρ≈1.225', () => {
    const s = atmosphereAtGeopotential(0)
    expect(s.T).toBeCloseTo(288.15, 2)
    expect(s.p).toBeCloseTo(101325, 0)
    expect(s.rho).toBeCloseTo(1.225, 3)
  })

  it('位势高度 11km（对流层顶）：T=216.65K, p≈22632Pa, ρ≈0.3639', () => {
    const s = atmosphereAtGeopotential(11000)
    expect(s.T).toBeCloseTo(216.65, 2)
    expect(s.p).toBeCloseTo(22632.06, 0)
    expect(s.rho).toBeCloseTo(0.3639, 3)
  })

  it('位势高度 20km：T=216.65K, p≈5474.9Pa', () => {
    const s = atmosphereAtGeopotential(20000)
    expect(s.T).toBeCloseTo(216.65, 2)
    expect(s.p).toBeCloseTo(5474.889, 0)
  })

  it('几何高度↔位势高度互逆', () => {
    const H = geopotentialHeight(11000)
    expect(H).toBeCloseTo(10980.98, 1)
    expect(geometricHeight(H)).toBeCloseTo(11000, 3)
  })

  it('几何高度入口在海平面与位势口径一致', () => {
    const s = atmosphere(0)
    expect(s.T).toBeCloseTo(288.15, 2)
    expect(s.geopotential).toBeCloseTo(0, 6)
  })
})
