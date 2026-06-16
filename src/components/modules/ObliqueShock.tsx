import { useMemo, useState } from 'react'
import type { Data } from 'plotly.js'
import { useGas } from '../../store/gasStore'
import {
  obliqueShockFromTheta,
  obliqueShockFromBeta,
  deflectionFromBeta,
  thetaMaxFor,
  machAngleRad,
} from '../../lib/obliqueShock'
import { fmt } from '../../lib/format'
import { ModuleShell, InputCard } from '../common/ModuleShell'
import { NumberInput } from '../common/NumberInput'
import { ResultTable } from '../common/ResultTable'
import { PlotCard } from '../common/PlotCard'
import { line, markers } from '../../charts/traces'

const D2R = Math.PI / 180
type Mode = 'theta' | 'beta'
type Branch = 'weak' | 'strong'

export default function ObliqueShock() {
  const gas = useGas()
  const [M1, setM1] = useState(2)
  const [mode, setMode] = useState<Mode>('theta')
  const [thetaDeg, setThetaDeg] = useState(20)
  const [betaDeg, setBetaDeg] = useState(45)
  const [branch, setBranch] = useState<Branch>('weak')
  const m1valid = M1 > 1

  const r = m1valid
    ? mode === 'theta'
      ? obliqueShockFromTheta(M1, thetaDeg * D2R, gas, branch)
      : obliqueShockFromBeta(M1, betaDeg * D2R, gas)
    : null

  const polar = useMemo(() => {
    if (!m1valid) return { th: [] as number[], be: [] as number[] }
    const th: number[] = []
    const be: number[] = []
    const muDeg = machAngleRad(M1) / D2R
    for (let b = muDeg; b <= 90; b += 0.25) {
      const tdeg = deflectionFromBeta(M1, b * D2R, gas.gamma) / D2R
      if (tdeg >= -1e-9) {
        th.push(Math.max(tdeg, 0))
        be.push(b)
      }
    }
    return { th, be }
  }, [M1, gas.gamma, m1valid])

  const tmax = m1valid ? thetaMaxFor(M1, gas.gamma) : null

  const data: Data[] = [
    line(polar.th, polar.be, 'θ-β 极线'),
    ...(r && !r.detached
      ? [markers([r.theta], [r.beta], '当前', { marker: { size: 10, color: '#ef4444' } })]
      : []),
  ]

  return (
    <ModuleShell
      title="斜激波关系 · Oblique Shock (θ-β-M)"
      refs="NACA Report 1135；要求 M₁>1，γ 取自全局配置"
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <InputCard>
            <NumberInput
              label="上游马赫数 M₁"
              value={M1}
              onChange={setM1}
              step={0.1}
              min={1}
              error={!m1valid ? 'M₁ 需 > 1（超声速来流）' : undefined}
            />
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-1">
                <input type="radio" checked={mode === 'theta'} onChange={() => setMode('theta')} />
                由偏转角 θ
              </label>
              <label className="flex items-center gap-1">
                <input type="radio" checked={mode === 'beta'} onChange={() => setMode('beta')} />
                由激波角 β
              </label>
            </div>
            {mode === 'theta' ? (
              <>
                <NumberInput
                  label="偏转角 θ"
                  value={thetaDeg}
                  onChange={setThetaDeg}
                  unit="°"
                  step={1}
                  min={0}
                  max={90}
                />
                <div className="flex gap-4 text-sm">
                  <label className="flex items-center gap-1">
                    <input type="radio" checked={branch === 'weak'} onChange={() => setBranch('weak')} />
                    弱解
                  </label>
                  <label className="flex items-center gap-1">
                    <input
                      type="radio"
                      checked={branch === 'strong'}
                      onChange={() => setBranch('strong')}
                    />
                    强解
                  </label>
                </div>
              </>
            ) : (
              <NumberInput
                label="激波角 β"
                value={betaDeg}
                onChange={setBetaDeg}
                unit="°"
                step={1}
                min={0}
                max={90}
              />
            )}
          </InputCard>

          {r && r.detached ? (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-700">
              θ = {fmt(thetaDeg)}° 超过最大偏转角 θ_max = {fmt(r.thetaMax)}°，激波脱体（弓形激波），无附体斜激波解。
            </div>
          ) : r ? (
            <ResultTable
              rows={[
                { label: '激波角 β', value: fmt(r.beta), unit: '°' },
                { label: '偏转角 θ', value: fmt(r.theta), unit: '°' },
                { label: '最大偏转角 θ_max', value: fmt(r.thetaMax), unit: '°' },
                { label: '上游法向 M₁ₙ', value: fmt(r.M1n) },
                { label: '下游法向 M₂ₙ', value: fmt(r.M2n) },
                { label: '波后马赫数 M₂', value: fmt(r.M2) },
                { label: '静压比 p₂/p₁', value: fmt(r.p2_p1) },
                { label: '密度比 ρ₂/ρ₁', value: fmt(r.rho2_rho1) },
                { label: '静温比 T₂/T₁', value: fmt(r.T2_T1) },
                { label: '总压比 p₀₂/p₀₁', value: fmt(r.p02_p01) },
              ]}
            />
          ) : null}
        </div>
        <PlotCard
          title={`θ-β 极线（M₁ = ${m1valid ? fmt(M1) : '—'}）`}
          data={data}
          layout={{
            xaxis: { title: '偏转角 θ (°)' },
            yaxis: { title: '激波角 β (°)', range: [0, 90] },
            shapes: tmax
              ? [
                  {
                    type: 'line',
                    x0: tmax.thetaRad / D2R,
                    x1: tmax.thetaRad / D2R,
                    y0: 0,
                    y1: 90,
                    line: { dash: 'dot', color: '#888', width: 1 },
                  },
                ]
              : [],
          }}
          height={480}
        />
      </div>
    </ModuleShell>
  )
}
