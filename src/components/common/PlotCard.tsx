import { lazy, Suspense } from 'react'
import type { Data, Layout } from 'plotly.js'

// 懒加载 Plotly，使其打包为独立异步 chunk，首屏不阻塞。
const Plot = lazy(() => import('../../charts/plotly'))

export interface PlotCardProps {
  title?: string
  data: Data[]
  layout?: Partial<Layout>
  height?: number
}

/** 统一样式的图表卡片，封装 Plotly 的响应式与通用布局。 */
export function PlotCard({ title, data, layout, height = 360 }: PlotCardProps) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3">
      {title && <h3 className="mb-2 text-sm font-semibold text-gray-700">{title}</h3>}
      <Suspense
        fallback={
          <div
            className="flex items-center justify-center text-sm text-gray-400"
            style={{ height }}
          >
            图表加载中…
          </div>
        }
      >
        <Plot
        data={data}
        layout={{
          autosize: true,
          margin: { l: 56, r: 16, t: 12, b: 44 },
          legend: { orientation: 'h', y: -0.2 },
          font: { size: 12 },
          ...layout,
        }}
        config={{ displaylogo: false, responsive: true, displayModeBar: false }}
        useResizeHandler
        style={{ width: '100%', height }}
      />
      </Suspense>
    </div>
  )
}
