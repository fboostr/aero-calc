import { useMemo, useState } from 'react'
import type { Data } from 'plotly.js'
import { useGas } from '../../store/gasStore'
import { flowConditions } from '../../lib/flowConditions'
import { soundSpeed } from '../../lib/gas'
import { dynamicViscosity } from '../../lib/viscosity'
import { atmosphere, Z_MAX } from '../../lib/atmosphere'
import { fmt } from '../../lib/format'
import { ModuleShell, InputCard } from '../common/ModuleShell'
import { NumberInput } from '../common/NumberInput'
import { ResultTable } from '../common/ResultTable'
import { PlotCard } from '../common/PlotCard'
import { line, markers } from '../../charts/traces'

export default function FlowConditions() {
  const gas = useGas()
  const [V, setV] = useState(250)
  const [L, setL] = useState(1)
  const [rho, setRho] = useState(1.225)
  const [T, setT] = useState(288.15)
  const [p, setP] = useState(101325)
  const [altKm, setAltKm] = useState(0)

  const valid = V >= 0 && L > 0 && rho > 0 && T > 0 && p > 0
  const r = flowConditions(
    Math.max(V, 0),
    Math.max(T, 1e-6),
    Math.max(p, 1e-6),
    Math.max(rho, 1e-9),
    Math.max(L, 1e-9),
    gas,
  )

  const fillFromAtmosphere = () => {
    const z = Math.min(Math.max(altKm, 0), Z_MAX / 1000) * 1000
    const a = atmosphere(z)
    setRho(Number(a.rho.toPrecision(6)))
    setT(Number(a.T.toPrecision(6)))
    setP(Number(a.p.toPrecision(6)))
  }

  // 固定 V、L，扫高度 0–30 km：M 与 Re 随高度变化
  const curve = useMemo(() => {
    const alts: number[] = []
    const machs: number[] = []
    const res: number[] = []
    for (let km = 0; km <= 30.0001; km += 0.5) {
      const a = atmosphere(km * 1000)
      const mu = dynamicViscosity(a.T)
      alts.push(km)
      machs.push(Math.max(V, 0) / soundSpeed(a.T, gas))
      res.push((a.rho * Math.max(V, 0) * Math.max(L, 1e-9)) / mu)
    }
    return { alts, machs, res }
  }, [V, L, gas])

  const data: Data[] = [
    line(curve.alts, curve.machs, 'M'),
    line(curve.alts, curve.res, 'Re', { yaxis: 'y2' }),
    markers([altKm], [Math.max(V, 0) / soundSpeed(atmosphere(altKm * 1000).T, gas)], '当前高度', {
      marker: { size: 9, color: '#ef4444' },
    }),
  ]

  return (
    <ModuleShell
      title="无量纲数与空速 · Flow Conditions"
      refs="M / 动压 / Re / 总温总压 / TAS-EAS-CAS；γ、R 取自全局配置"
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <InputCard>
            <NumberInput label="速度 V（TAS）" value={V} onChange={setV} unit="m/s" step={10} min={0} />
            <NumberInput label="特征长度 L" value={L} onChange={setL} unit="m" step={0.1} min={0} />
            <NumberInput label="密度 ρ" value={rho} onChange={setRho} unit="kg/m³" step={0.1} min={0} />
            <NumberInput label="温度 T" value={T} onChange={setT} unit="K" step={5} min={0} />
            <NumberInput label="静压 p" value={p} onChange={setP} unit="Pa" step={1000} min={0} />
            <div className="flex flex-wrap items-end gap-2 pt-1">
              <NumberInput label="标准大气高度" value={altKm} onChange={setAltKm} unit="km" step={1} min={0} />
              <button
                type="button"
                onClick={fillFromAtmosphere}
                className="rounded bg-sky-600 px-3 py-1.5 text-sm text-white hover:bg-sky-700"
              >
                填充 ρ/T/p
              </button>
            </div>
          </InputCard>
          {valid ? (
            <ResultTable
              rows={[
                { label: '声速 a', value: fmt(r.a), unit: 'm/s' },
                { label: '马赫数 M', value: fmt(r.mach) },
                { label: '动压 q = ½ρV²', value: fmt(r.q), unit: 'Pa' },
                { label: '雷诺数 Re', value: fmt(r.Re) },
                { label: '总温 T0', value: fmt(r.T0), unit: 'K' },
                {
                  label: '总压 p0',
                  value: fmt(r.p0),
                  unit: 'Pa',
                  hint: r.mach > 1 ? '皮托（正激波后）' : '等熵',
                },
                { label: '冲击压 qc = p0−p', value: fmt(r.qc), unit: 'Pa' },
                { label: 'TAS（真空速）', value: fmt(r.tas), unit: 'm/s' },
                { label: 'EAS（当量空速）', value: fmt(r.eas), unit: 'm/s' },
                { label: 'CAS（校准空速）', value: fmt(r.cas), unit: 'm/s' },
              ]}
            />
          ) : (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700">
              L、ρ、T、p 需为正，V 需 ≥ 0。
            </div>
          )}
        </div>
        <PlotCard
          title="固定 V、L 时 M 与 Re 随高度变化"
          data={data}
          layout={{
            xaxis: { title: '高度 [km]' },
            yaxis: { title: 'M' },
            yaxis2: { title: 'Re', overlaying: 'y', side: 'right', type: 'log' },
          }}
          height={480}
        />
      </div>
    </ModuleShell>
  )
}
