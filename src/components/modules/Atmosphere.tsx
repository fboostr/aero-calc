import { useMemo, useState } from 'react'
import type { Data } from 'plotly.js'
import { atmosphere, Z_MAX } from '../../lib/atmosphere'
import { dynamicViscosity } from '../../lib/viscosity'
import { fmt } from '../../lib/format'
import { ModuleShell, InputCard } from '../common/ModuleShell'
import { NumberInput } from '../common/NumberInput'
import { ResultTable } from '../common/ResultTable'
import { PlotCard } from '../common/PlotCard'
import { line } from '../../charts/traces'

export default function Atmosphere() {
  const [altKm, setAltKm] = useState(11)
  const z = altKm * 1000
  const valid = z >= 0 && z <= Z_MAX
  const zc = Math.min(Math.max(z, 0), Z_MAX)

  const s = useMemo(() => atmosphere(zc), [zc])
  const mu = dynamicViscosity(s.T)
  const nu = mu / s.rho

  const profile = useMemo(() => {
    const s0 = atmosphere(0)
    const H: number[] = []
    const T: number[] = []
    const p: number[] = []
    const r: number[] = []
    for (let zk = 0; zk <= 86; zk += 0.5) {
      const a = atmosphere(zk * 1000)
      H.push(zk)
      T.push(a.T / s0.T)
      p.push(a.p / s0.p)
      r.push(a.rho / s0.rho)
    }
    return { H, T, p, r }
  }, [])

  const data: Data[] = [
    line(profile.T, profile.H, 'T/T₀'),
    line(profile.p, profile.H, 'p/p₀'),
    line(profile.r, profile.H, 'ρ/ρ₀'),
  ]

  return (
    <ModuleShell
      title="标准大气 · US Standard Atmosphere 1976"
      refs="有效范围 0–86 km（几何高度）；T/p/ρ 按标准模型定义计算"
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <InputCard>
            <NumberInput
              label="几何高度 z"
              value={altKm}
              onChange={setAltKm}
              unit="km"
              step={0.5}
              min={0}
              max={86}
              error={!valid ? '高度需在 0–86 km 之间' : undefined}
            />
          </InputCard>
          <ResultTable
            rows={[
              { label: '位势高度 H', value: fmt(s.geopotential / 1000), unit: 'km' },
              { label: '温度 T', value: fmt(s.T), unit: 'K' },
              { label: '压力 p', value: fmt(s.p), unit: 'Pa' },
              { label: '密度 ρ', value: fmt(s.rho), unit: 'kg/m³' },
              { label: '声速 a', value: fmt(s.a), unit: 'm/s' },
              { label: '动力粘度 μ', value: fmt(mu), unit: 'Pa·s', hint: '(Sutherland)' },
              { label: '运动粘度 ν', value: fmt(nu), unit: 'm²/s' },
            ]}
          />
        </div>
        <PlotCard
          title="无量纲廓线（相对海平面）"
          data={data}
          layout={{
            xaxis: { title: '比值（对数）', type: 'log' },
            yaxis: { title: '高度 (km)' },
            shapes: [
              {
                type: 'line',
                xref: 'paper',
                x0: 0,
                x1: 1,
                y0: altKm,
                y1: altKm,
                line: { dash: 'dot', color: '#888', width: 1 },
              },
            ],
          }}
          height={480}
        />
      </div>
    </ModuleShell>
  )
}
