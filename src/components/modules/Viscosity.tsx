import { useMemo, useState } from 'react'
import type { Data } from 'plotly.js'
import { dynamicViscosity, AIR_SUTHERLAND } from '../../lib/viscosity'
import { fmt } from '../../lib/format'
import { ModuleShell, InputCard } from '../common/ModuleShell'
import { NumberInput } from '../common/NumberInput'
import { ResultTable } from '../common/ResultTable'
import { PlotCard } from '../common/PlotCard'
import { line, markers } from '../../charts/traces'

export default function Viscosity() {
  const [T, setT] = useState(288.15)
  const [rho, setRho] = useState(1.225)
  const Tvalid = T > 0
  const mu = Tvalid ? dynamicViscosity(T) : NaN
  const nu = rho > 0 ? mu / rho : NaN

  const curve = useMemo(() => {
    const xs: number[] = []
    const ys: number[] = []
    for (let t = 100; t <= 2000; t += 20) {
      xs.push(t)
      ys.push(dynamicViscosity(t))
    }
    return { xs, ys }
  }, [])

  const data: Data[] = [
    line(curve.xs, curve.ys, 'μ(T)'),
    ...(Tvalid ? [markers([T], [mu], '当前', { marker: { size: 9, color: '#ef4444' } })] : []),
  ]

  return (
    <ModuleShell
      title="动力粘度 · Sutherland 公式"
      refs={`空气常数：μ_ref=${AIR_SUTHERLAND.muRef} Pa·s, T_ref=${AIR_SUTHERLAND.Tref} K, S=${AIR_SUTHERLAND.S} K`}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <InputCard>
            <NumberInput
              label="温度 T"
              value={T}
              onChange={setT}
              unit="K"
              step={10}
              min={0}
              error={!Tvalid ? '温度需为正' : undefined}
            />
            <NumberInput
              label="密度 ρ（用于运动粘度，可选）"
              value={rho}
              onChange={setRho}
              unit="kg/m³"
              step={0.1}
              min={0}
              hint="ν = μ / ρ"
            />
          </InputCard>
          <ResultTable
            rows={[
              { label: '动力粘度 μ', value: fmt(mu), unit: 'Pa·s' },
              { label: '运动粘度 ν', value: fmt(nu), unit: 'm²/s' },
            ]}
          />
        </div>
        <PlotCard
          title="μ–T 曲线"
          data={data}
          layout={{
            xaxis: { title: '温度 T (K)' },
            yaxis: { title: '动力粘度 μ (Pa·s)' },
          }}
        />
      </div>
    </ModuleShell>
  )
}
