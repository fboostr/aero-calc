import { useMemo, useState } from 'react'
import type { Data } from 'plotly.js'
import { useGas } from '../../store/gasStore'
import { normalShock } from '../../lib/normalShock'
import { fmt } from '../../lib/format'
import { ModuleShell, InputCard } from '../common/ModuleShell'
import { NumberInput } from '../common/NumberInput'
import { ResultTable } from '../common/ResultTable'
import { PlotCard } from '../common/PlotCard'
import { line, markers } from '../../charts/traces'

export default function NormalShock() {
  const gas = useGas()
  const [M1, setM1] = useState(2)
  const valid = M1 >= 1
  const r = normalShock(Math.max(M1, 1), gas)

  const curve = useMemo(() => {
    const x: number[] = []
    const M2: number[] = []
    const p: number[] = []
    const rho: number[] = []
    const T: number[] = []
    const p0: number[] = []
    for (let m = 1; m <= 5.0001; m += 0.05) {
      const s = normalShock(m, gas)
      x.push(m)
      M2.push(s.M2)
      p.push(s.p2_p1)
      rho.push(s.rho2_rho1)
      T.push(s.T2_T1)
      p0.push(s.p02_p01)
    }
    return { x, M2, p, rho, T, p0 }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gas.gamma])

  const data: Data[] = [
    line(curve.x, curve.p, 'p₂/p₁'),
    line(curve.x, curve.T, 'T₂/T₁'),
    line(curve.x, curve.rho, 'ρ₂/ρ₁'),
    line(curve.x, curve.M2, 'M₂'),
    line(curve.x, curve.p0, 'p₀₂/p₀₁'),
    ...(valid ? [markers([M1], [r.p2_p1], '当前', { marker: { size: 9, color: '#ef4444' } })] : []),
  ]

  return (
    <ModuleShell title="正激波关系 · Normal Shock" refs="NACA Report 1135；要求 M₁≥1，γ 取自全局配置">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <InputCard>
            <NumberInput
              label="上游马赫数 M₁"
              value={M1}
              onChange={setM1}
              step={0.1}
              min={1}
              error={!valid ? 'M₁ 需 ≥ 1（超声速来流）' : undefined}
            />
          </InputCard>
          <ResultTable
            rows={[
              { label: '波后马赫数 M₂', value: fmt(r.M2) },
              { label: '静压比 p₂/p₁', value: fmt(r.p2_p1) },
              { label: '密度比 ρ₂/ρ₁', value: fmt(r.rho2_rho1) },
              { label: '静温比 T₂/T₁', value: fmt(r.T2_T1) },
              { label: '总压比 p₀₂/p₀₁', value: fmt(r.p02_p01), hint: '总压损失' },
              { label: '皮托比 p₀₂/p₁', value: fmt(r.p02_p1) },
            ]}
          />
        </div>
        <PlotCard
          title="激波比值 vs M₁"
          data={data}
          layout={{ xaxis: { title: '上游马赫数 M₁' }, yaxis: { title: '比值（对数）', type: 'log' } }}
          height={460}
        />
      </div>
    </ModuleShell>
  )
}
