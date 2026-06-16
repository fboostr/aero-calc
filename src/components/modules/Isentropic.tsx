import { useMemo, useState } from 'react'
import type { Data } from 'plotly.js'
import { useGas } from '../../store/gasStore'
import {
  isentropicFromMach,
  areaRatio,
  totalTempRatio,
  machFromP0P,
  machFromT0T,
  machFromAreaRatio,
} from '../../lib/isentropic'
import { fmt } from '../../lib/format'
import { ModuleShell, InputCard } from '../common/ModuleShell'
import { NumberInput } from '../common/NumberInput'
import { ResultTable } from '../common/ResultTable'
import { PlotCard } from '../common/PlotCard'
import { line, markers } from '../../charts/traces'

type Known = 'p0p' | 'T0T' | 'AAstar'
type Branch = 'subsonic' | 'supersonic'

export default function Isentropic() {
  const gas = useGas()
  const [M, setM] = useState(2)
  const valid = M > 0
  const r = isentropicFromMach(Math.max(M, 1e-6), gas)

  const [known, setKnown] = useState<Known>('p0p')
  const [knownVal, setKnownVal] = useState(7.8244)
  const [branch, setBranch] = useState<Branch>('supersonic')

  const invert = () => {
    let m = NaN
    if (known === 'p0p') m = machFromP0P(knownVal, gas.gamma)
    else if (known === 'T0T') m = machFromT0T(knownVal, gas.gamma)
    else m = machFromAreaRatio(knownVal, gas.gamma, branch)
    if (Number.isFinite(m)) setM(Number(m.toPrecision(6)))
  }

  const curve = useMemo(() => {
    const g = gas.gamma
    const xs: number[] = []
    const p: number[] = []
    const T: number[] = []
    const rho: number[] = []
    const A: number[] = []
    for (let m = 0.1; m <= 5.0001; m += 0.05) {
      const t = totalTempRatio(m, g)
      xs.push(m)
      p.push(Math.pow(t, g / (g - 1)))
      T.push(t)
      rho.push(Math.pow(t, 1 / (g - 1)))
      A.push(areaRatio(m, g))
    }
    return { xs, p, T, rho, A }
  }, [gas.gamma])

  const data: Data[] = [
    line(curve.xs, curve.p, 'p₀/p'),
    line(curve.xs, curve.T, 'T₀/T'),
    line(curve.xs, curve.rho, 'ρ₀/ρ'),
    line(curve.xs, curve.A, 'A/A*'),
    ...(valid ? [markers([M], [r.p0_p], '当前 M', { marker: { size: 9, color: '#ef4444' } })] : []),
  ]

  return (
    <ModuleShell title="等熵流关系 · Isentropic Flow" refs="NACA Report 1135；γ 取自全局配置">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <InputCard>
            <NumberInput
              label="马赫数 M"
              value={M}
              onChange={setM}
              step={0.1}
              min={0}
              error={!valid ? 'M 需为正' : undefined}
            />
          </InputCard>
          <ResultTable
            rows={[
              { label: 'T₀/T', value: fmt(r.T0_T) },
              { label: 'p₀/p', value: fmt(r.p0_p) },
              { label: 'ρ₀/ρ', value: fmt(r.rho0_rho) },
              { label: 'A/A*', value: fmt(r.A_Astar) },
              { label: 'Mach 角 μ', value: fmt(r.mu), unit: '°', hint: 'M≥1' },
              { label: 'Prandtl-Meyer ν', value: fmt(r.nu), unit: '°', hint: 'M≥1' },
            ]}
          />
          <InputCard>
            <div className="text-sm font-medium text-gray-700">由已知量反算 M</div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={known}
                onChange={(e) => setKnown(e.target.value as Known)}
                className="rounded border border-gray-300 px-2 py-1 text-sm"
              >
                <option value="p0p">p₀/p</option>
                <option value="T0T">T₀/T</option>
                <option value="AAstar">A/A*</option>
              </select>
              <input
                type="number"
                value={knownVal}
                onChange={(e) => {
                  const v = parseFloat(e.target.value)
                  if (Number.isFinite(v)) setKnownVal(v)
                }}
                className="w-28 rounded border border-gray-300 px-2 py-1 text-sm"
              />
              {known === 'AAstar' && (
                <select
                  value={branch}
                  onChange={(e) => setBranch(e.target.value as Branch)}
                  className="rounded border border-gray-300 px-2 py-1 text-sm"
                >
                  <option value="subsonic">亚声速</option>
                  <option value="supersonic">超声速</option>
                </select>
              )}
              <button
                type="button"
                onClick={invert}
                className="rounded bg-sky-600 px-3 py-1 text-sm text-white hover:bg-sky-700"
              >
                → M
              </button>
            </div>
          </InputCard>
        </div>
        <PlotCard
          title="等熵比值 vs 马赫数"
          data={data}
          layout={{ xaxis: { title: '马赫数 M' }, yaxis: { title: '比值（对数）', type: 'log' } }}
          height={480}
        />
      </div>
    </ModuleShell>
  )
}
