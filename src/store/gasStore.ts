import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { AIR, Gas } from '../lib/gas'

interface GasState {
  gamma: number
  R: number
  setGamma: (g: number) => void
  setR: (r: number) => void
  reset: () => void
}

/** 全局气体配置（γ、R），持久化到 localStorage。 */
export const useGasStore = create<GasState>()(
  persist(
    (set) => ({
      gamma: AIR.gamma,
      R: AIR.R,
      setGamma: (gamma) => set({ gamma }),
      setR: (R) => set({ R }),
      reset: () => set({ gamma: AIR.gamma, R: AIR.R }),
    }),
    { name: 'aero-calc-gas' },
  ),
)

/** 取出 Gas 对象（逐字段选择，避免每次渲染返回新对象）。 */
export function useGas(): Gas {
  const gamma = useGasStore((s) => s.gamma)
  const R = useGasStore((s) => s.R)
  return { gamma, R }
}
