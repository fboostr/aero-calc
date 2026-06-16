import { useGasStore } from '../../store/gasStore'
import { AIR } from '../../lib/gas'

/** 顶栏的全局 γ/R 配置控件。 */
export function GasConfig() {
  const { gamma, R, setGamma, setR, reset } = useGasStore()
  const dirty = gamma !== AIR.gamma || R !== AIR.R

  return (
    <div className="flex items-center gap-3 text-sm">
      <label className="flex items-center gap-1">
        <span className="text-gray-300">γ</span>
        <input
          type="number"
          step={0.01}
          value={gamma}
          onChange={(e) => {
            const v = parseFloat(e.target.value)
            if (Number.isFinite(v) && v > 1) setGamma(v)
          }}
          className="w-16 rounded border border-gray-600 bg-gray-700 px-1.5 py-0.5 text-white"
        />
      </label>
      <label className="flex items-center gap-1">
        <span className="text-gray-300">R</span>
        <input
          type="number"
          step={1}
          value={R}
          onChange={(e) => {
            const v = parseFloat(e.target.value)
            if (Number.isFinite(v) && v > 0) setR(v)
          }}
          className="w-24 rounded border border-gray-600 bg-gray-700 px-1.5 py-0.5 text-white"
        />
        <span className="text-xs text-gray-400">J/(kg·K)</span>
      </label>
      {dirty && (
        <button
          type="button"
          onClick={reset}
          className="rounded border border-gray-600 px-2 py-0.5 text-xs text-gray-300 hover:bg-gray-700"
        >
          重置为空气
        </button>
      )}
    </div>
  )
}
