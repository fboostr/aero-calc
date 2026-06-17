import { useMemo, useState } from 'react'
import type { Data } from 'plotly.js'
import { boundaryLayer, type BLRegime } from '../../lib/boundaryLayer'
import { dynamicViscosity } from '../../lib/viscosity'
import { atmosphere, Z_MAX } from '../../lib/atmosphere'
import { fmt } from '../../lib/format'
import { ModuleShell, InputCard } from '../common/ModuleShell'
import { NumberInput } from '../common/NumberInput'
import { ResultTable } from '../common/ResultTable'
import { PlotCard } from '../common/PlotCard'
import { line, markers } from '../../charts/traces'

const RE_TRANSITION = 5e5

export default function BoundaryLayer() {
  const [regime, setRegime] = useState<BLRegime>('laminar')
  const [U, setU] = useState(50)
  const [x, setX] = useState(1)
  const [rho, setRho] = useState(1.225)
  const [T, setT] = useState(288.15)
  const [altKm, setAltKm] = useState(0)

  const valid = U > 0 && x > 0 && rho > 0 && T > 0
  const mu = dynamicViscosity(Math.max(T, 1e-6))
  const r = boundaryLayer(regime, U, Math.max(x, 1e-9), Math.max(rho, 1e-9), mu)

  const fillFromAtmosphere = () => {
    const z = Math.min(Math.max(altKm, 0), Z_MAX / 1000) * 1000
    const a = atmosphere(z)
    setRho(Number(a.rho.toPrecision(6)))
    setT(Number(a.T.toPrecision(6)))
  }

  // δ、δ*、θ 沿 x 增长曲线
  const curve = useMemo(() => {
    const xmax = Math.max(x, 1e-9) * 1.5
    const xs: number[] = []
    const d: number[] = []
    const ds: number[] = []
    const th: number[] = []
    const N = 120
    for (let i = 1; i <= N; i++) {
      const xi = (xmax * i) / N
      const b = boundaryLayer(regime, U, xi, Math.max(rho, 1e-9), mu)
      xs.push(xi)
      d.push(b.delta)
      ds.push(b.deltaStar)
      th.push(b.theta)
    }
    return { xs, d, ds, th }
  }, [regime, U, rho, mu, x])

  const data: Data[] = [
    line(curve.xs, curve.d, 'δ'),
    line(curve.xs, curve.ds, 'δ*'),
    line(curve.xs, curve.th, 'θ'),
    ...(valid
      ? [markers([x], [r.delta], '当前 x（δ）', { marker: { size: 9, color: '#ef4444' } })]
      : []),
  ]

  const overTransition = r.Rex > RE_TRANSITION

  return (
    <ModuleShell
      title="平板边界层 · Boundary Layer"
      refs="层流 Blasius 解 / 湍流 1/7 幂律；不可压缩"
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <InputCard>
            <div>
              <span className="block text-sm font-medium text-gray-700">流态</span>
              <select
                value={regime}
                onChange={(e) => setRegime(e.target.value as BLRegime)}
                className="mt-1 w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
              >
                <option value="laminar">层流（Blasius）</option>
                <option value="turbulent">湍流（1/7 幂律）</option>
              </select>
            </div>
            <NumberInput
              label="来流速度 U"
              value={U}
              onChange={setU}
              unit="m/s"
              step={5}
              min={0}
              error={U > 0 ? undefined : 'U 需为正'}
            />
            <NumberInput
              label="位置 x"
              value={x}
              onChange={setX}
              unit="m"
              step={0.1}
              min={0}
              error={x > 0 ? undefined : 'x 需为正'}
            />
            <NumberInput
              label="密度 ρ"
              value={rho}
              onChange={setRho}
              unit="kg/m³"
              step={0.1}
              min={0}
              error={rho > 0 ? undefined : 'ρ 需为正'}
            />
            <NumberInput
              label="温度 T（→μ via Sutherland）"
              value={T}
              onChange={setT}
              unit="K"
              step={5}
              min={0}
              error={T > 0 ? undefined : 'T 需为正'}
              hint={`μ = ${fmt(mu)} Pa·s`}
            />
            <div className="flex flex-wrap items-end gap-2 pt-1">
              <NumberInput label="标准大气高度" value={altKm} onChange={setAltKm} unit="km" step={1} min={0} />
              <button
                type="button"
                onClick={fillFromAtmosphere}
                className="rounded bg-sky-600 px-3 py-1.5 text-sm text-white hover:bg-sky-700"
              >
                填充 ρ/T
              </button>
            </div>
          </InputCard>
          {valid ? (
            <ResultTable
              rows={[
                {
                  label: 'Re_x',
                  value: fmt(r.Rex),
                  hint: overTransition ? '已超层流转捩区间 5×10⁵' : undefined,
                },
                { label: 'δ（99% 厚度）', value: fmt(r.delta), unit: 'm' },
                { label: 'δ*（位移厚度）', value: fmt(r.deltaStar), unit: 'm' },
                { label: 'θ（动量厚度）', value: fmt(r.theta), unit: 'm' },
                { label: 'cf（当地）', value: fmt(r.Cf) },
                { label: 'C_F（平均）', value: fmt(r.CF) },
                { label: 'τ_w（壁面切应力）', value: fmt(r.tauW), unit: 'Pa' },
                { label: 'H（形状因子）', value: fmt(r.H) },
              ]}
            />
          ) : (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700">
              U、x、ρ、T 均需为正值。
            </div>
          )}
        </div>
        <PlotCard
          title="边界层厚度沿 x 增长"
          data={data}
          layout={{ xaxis: { title: 'x [m]' }, yaxis: { title: '厚度 [m]' } }}
          height={480}
        />
      </div>
    </ModuleShell>
  )
}
