import { useMemo, useState } from 'react'
import type { Data } from 'plotly.js'
import { useGas } from '../../store/gasStore'
import { nozzleFlow, nozzlePressureProfile, type NozzleRegime } from '../../lib/nozzle'
import { isentropicFromMach } from '../../lib/isentropic'
import { fmt } from '../../lib/format'
import { ModuleShell, InputCard } from '../common/ModuleShell'
import { NumberInput } from '../common/NumberInput'
import { ResultTable } from '../common/ResultTable'
import { PlotCard } from '../common/PlotCard'
import { line, markers } from '../../charts/traces'

const REGIME_LABEL: Record<NozzleRegime, string> = {
  subsonic: '亚声速（文丘里，喉道未壅塞）',
  'shock-in-nozzle': '扩张段内正激波',
  overexpanded: '过膨胀（管外斜激波）',
  design: '设计工况（完全膨胀）',
  underexpanded: '欠膨胀（管外膨胀扇）',
}

export default function Nozzle() {
  const gas = useGas()
  const [areaRatio, setAreaRatio] = useState(1.6875)
  const [pbp0, setPbp0] = useState(0.5)

  const areaValid = areaRatio >= 1
  const pbValid = pbp0 > 0 && pbp0 < 1
  const valid = areaValid && pbValid

  const ae = Math.max(areaRatio, 1.000001)
  const pb = Math.min(Math.max(pbp0, 1e-6), 0.999999)
  const r = nozzleFlow(ae, pb, gas)

  const profile = useMemo(() => nozzlePressureProfile(r, gas), [r, gas])

  const rows = [
    { label: '工况', value: REGIME_LABEL[r.regime] },
    { label: '喉道壅塞', value: r.choked ? '是' : '否' },
    { label: '出口马赫数 Me', value: fmt(r.exitMach) },
    { label: '出口压力比 pe/p0', value: fmt(r.exitPressureRatio) },
  ]
  if (r.regime === 'shock-in-nozzle') {
    rows.push(
      { label: '激波位置 As/A*', value: fmt(r.shockAreaRatio!) },
      { label: '激波前 M₁', value: fmt(r.shockM1!) },
      { label: '激波后 M₂', value: fmt(r.shockM2!) },
      { label: '总压恢复 p₀₂/p₀₁', value: fmt(r.p02_p01!) },
    )
  }

  // 沿程压力分布 + 背压水平线 + 激波跳变标记
  const data: Data[] = [line(profile.x, profile.pp0, 'p/p0（管内）')]
  data.push(line([0, 1], [pb, pb], 'pb/p0', { line: { dash: 'dash', color: '#94a3b8' } }))
  if (r.regime === 'shock-in-nozzle') {
    const xShock = (r.shockAreaRatio! - 1) / (ae - 1)
    const pre = 1 / isentropicFromMach(r.shockM1!, gas).p0_p
    const post = r.p02_p01! / isentropicFromMach(r.shockM2!, gas).p0_p
    data.push(
      markers([xShock, xShock], [pre, post], '激波', {
        marker: { size: 9, color: '#ef4444' },
        line: { color: '#ef4444' },
        mode: 'lines+markers',
      }),
    )
  }

  return (
    <ModuleShell
      title="收缩-扩张喷管工况 · CD Nozzle"
      refs="Anderson《Modern Compressible Flow》第 5 章；γ 取自全局配置"
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <InputCard>
            <NumberInput
              label="出口面积比 Ae/A*"
              value={areaRatio}
              onChange={setAreaRatio}
              step={0.1}
              min={1}
              error={!areaValid ? 'Ae/A* 需 ≥ 1' : undefined}
            />
            <NumberInput
              label="背压比 pb/p0"
              value={pbp0}
              onChange={setPbp0}
              step={0.02}
              min={0}
              max={1}
              error={!pbValid ? 'pb/p0 需在 (0, 1) 之间' : undefined}
            />
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="text-xs text-gray-400">跳到临界背压比：</span>
              <button
                type="button"
                onClick={() => setPbp0(Number(r.rSubChoke.toPrecision(5)))}
                className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700 hover:bg-gray-200"
              >
                壅塞 {fmt(r.rSubChoke)}
              </button>
              <button
                type="button"
                onClick={() => setPbp0(Number(r.rShockExit.toPrecision(5)))}
                className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700 hover:bg-gray-200"
              >
                激波出口 {fmt(r.rShockExit)}
              </button>
              <button
                type="button"
                onClick={() => setPbp0(Number(r.rDesign.toPrecision(5)))}
                className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700 hover:bg-gray-200"
              >
                设计 {fmt(r.rDesign)}
              </button>
            </div>
          </InputCard>
          {valid ? (
            <>
              <ResultTable rows={rows} />
              <ResultTable
                title="临界背压比 pb/p0"
                rows={[
                  { label: '喉道壅塞上限', value: fmt(r.rSubChoke), hint: '≥此值为文丘里' },
                  { label: '激波恰在出口', value: fmt(r.rShockExit) },
                  { label: '设计（完全膨胀）', value: fmt(r.rDesign) },
                ]}
              />
            </>
          ) : (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700">
              请输入有效的 Ae/A*（≥1）与 pb/p0（0~1）。
            </div>
          )}
        </div>
        <PlotCard
          title="扩张段沿程压力分布（示意线性型面）"
          data={data}
          layout={{
            xaxis: { title: '相对轴向位置（喉道 0 → 出口 1）' },
            yaxis: { title: 'p / p0', rangemode: 'tozero' },
          }}
          height={480}
        />
      </div>
    </ModuleShell>
  )
}
