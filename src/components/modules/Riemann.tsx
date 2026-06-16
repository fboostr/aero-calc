import { useMemo, useState } from 'react'
import type { Data } from 'plotly.js'
import { useGas } from '../../store/gasStore'
import { solveRiemann, sampleProfile } from '../../lib/riemann'
import { fmt } from '../../lib/format'
import { ModuleShell, InputCard } from '../common/ModuleShell'
import { NumberInput } from '../common/NumberInput'
import { ResultTable } from '../common/ResultTable'
import { PlotCard } from '../common/PlotCard'
import { line } from '../../charts/traces'

type Triple = [number, number, number]
const PRESETS: Record<string, { L: Triple; R: Triple }> = {
  Sod: { L: [1, 0, 1], R: [0.125, 0, 0.1] },
  Lax: { L: [0.445, 0.698, 3.528], R: [0.5, 0, 0.571] },
  '强稀疏(123)': { L: [1, -2, 0.4], R: [1, 2, 0.4] },
}

const N = 400

export default function Riemann() {
  const gas = useGas()
  const [L, setL] = useState<Triple>([1, 0, 1])
  const [R, setR] = useState<Triple>([0.125, 0, 0.1])
  const [t, setT] = useState(0.2)
  const [x0, setX0] = useState(0.5)
  const [xmin, setXmin] = useState(0)
  const [xmax, setXmax] = useState(1)

  const okStates = L[0] > 0 && L[2] > 0 && R[0] > 0 && R[2] > 0

  const sol = useMemo(
    () =>
      okStates
        ? solveRiemann({ rho: L[0], u: L[1], p: L[2] }, { rho: R[0], u: R[1], p: R[2] }, gas.gamma)
        : null,
    [L, R, gas.gamma, okStates],
  )

  const prof = useMemo(
    () => (sol ? sampleProfile(sol, t, x0, xmin, xmax, N) : null),
    [sol, t, x0, xmin, xmax],
  )

  const distData: Data[] = prof
    ? [line(prof.x, prof.rho, 'ρ'), line(prof.x, prof.u, 'u'), line(prof.x, prof.p, 'p')]
    : []

  const tMax = t > 0 ? t : 0.25
  const ray = (speed: number, name: string, color: string, dash?: string): Data =>
    line([x0, x0 + speed * tMax], [0, tMax], name, {
      line: { color, width: 2, ...(dash ? { dash } : {}) },
    })
  const xtData: Data[] = sol
    ? [
        ray(sol.speeds.leftHead, '左波头', '#2563eb'),
        ...(sol.leftWave === 'rarefaction' ? [ray(sol.speeds.leftTail, '左波尾', '#60a5fa', 'dot')] : []),
        ...(!sol.vacuum ? [ray(sol.speeds.contact, '接触间断', '#16a34a', 'dash')] : []),
        ...(sol.rightWave === 'rarefaction'
          ? [ray(sol.speeds.rightTail, '右波尾', '#f87171', 'dot')]
          : []),
        ray(sol.speeds.rightHead, '右波头', '#dc2626'),
      ]
    : []

  const setLi = (i: number, v: number) =>
    setL((prev) => {
      const n = [...prev] as Triple
      n[i] = v
      return n
    })
  const setRi = (i: number, v: number) =>
    setR((prev) => {
      const n = [...prev] as Triple
      n[i] = v
      return n
    })

  return (
    <ModuleShell
      title="一维黎曼问题 · Exact Riemann Solver"
      refs="Toro《Riemann Solvers and Numerical Methods for Fluid Dynamics》Ch.4；γ 取自全局配置"
    >
      <div className="space-y-4">
        <InputCard>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-gray-500">预设：</span>
            {Object.keys(PRESETS).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setL(PRESETS[k].L)
                  setR(PRESETS[k].R)
                }}
                className="rounded border border-gray-300 px-2 py-0.5 text-xs hover:bg-gray-50"
              >
                {k}
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="text-sm font-medium text-gray-700">左状态（x &lt; x₀）</div>
              <NumberInput label="密度 ρ_L" value={L[0]} onChange={(v) => setLi(0, v)} step={0.1} min={0} />
              <NumberInput label="速度 u_L" value={L[1]} onChange={(v) => setLi(1, v)} step={0.1} />
              <NumberInput label="压力 p_L" value={L[2]} onChange={(v) => setLi(2, v)} step={0.1} min={0} />
            </div>
            <div className="space-y-2">
              <div className="text-sm font-medium text-gray-700">右状态（x &gt; x₀）</div>
              <NumberInput label="密度 ρ_R" value={R[0]} onChange={(v) => setRi(0, v)} step={0.1} min={0} />
              <NumberInput label="速度 u_R" value={R[1]} onChange={(v) => setRi(1, v)} step={0.1} />
              <NumberInput label="压力 p_R" value={R[2]} onChange={(v) => setRi(2, v)} step={0.1} min={0} />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <NumberInput label="时刻 t" value={t} onChange={setT} step={0.05} min={0} />
            <NumberInput label="界面 x₀" value={x0} onChange={setX0} step={0.1} />
            <NumberInput label="x 最小" value={xmin} onChange={setXmin} step={0.1} />
            <NumberInput label="x 最大" value={xmax} onChange={setXmax} step={0.1} />
          </div>
        </InputCard>

        {!okStates && (
          <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-600">
            密度与压力需为正值。
          </div>
        )}

        {sol && (
          <div className="grid gap-4 lg:grid-cols-2">
            <ResultTable
              title="star 区与波系"
              rows={[
                { label: 'star 压力 p*', value: fmt(sol.pStar) },
                { label: 'star 速度 u*', value: fmt(sol.uStar) },
                { label: '左波', value: sol.leftWave === 'shock' ? '激波' : '稀疏波' },
                { label: '右波', value: sol.rightWave === 'shock' ? '激波' : '稀疏波' },
                { label: 'ρ*_L', value: fmt(sol.rhoStarL) },
                { label: 'ρ*_R', value: fmt(sol.rhoStarR) },
                { label: '真空', value: sol.vacuum ? '是' : '否' },
                { label: '左波头速度', value: fmt(sol.speeds.leftHead) },
                { label: '接触速度', value: fmt(sol.speeds.contact) },
                { label: '右波头速度', value: fmt(sol.speeds.rightHead) },
              ]}
            />
            <PlotCard title="x-t 波系图" data={xtData} layout={{ xaxis: { title: 'x' }, yaxis: { title: 't' } }} />
          </div>
        )}
        {prof && (
          <PlotCard
            title={`t = ${fmt(t)} 时刻的 ρ / u / p 分布`}
            data={distData}
            layout={{ xaxis: { title: 'x' }, yaxis: { title: 'ρ, u, p' } }}
            height={380}
          />
        )}
      </div>
    </ModuleShell>
  )
}
