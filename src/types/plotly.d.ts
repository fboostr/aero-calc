// plotly.js-dist-min 复用 @types/plotly.js 的类型；
// react-plotly.js/factory 子路径补充类型声明。
declare module 'plotly.js-dist-min' {
  import Plotly from 'plotly.js'
  export = Plotly
}

declare module 'react-plotly.js/factory' {
  import { ComponentType } from 'react'
  import { PlotParams } from 'react-plotly.js'
  const createPlotlyComponent: (plotly: unknown) => ComponentType<PlotParams>
  export default createPlotlyComponent
}
