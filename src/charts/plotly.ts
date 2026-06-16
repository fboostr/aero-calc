// 用 plotly.js-dist-min（精简打包）构建 React 组件，避免引入完整 plotly.js 构建。
import Plotly from 'plotly.js-dist-min'
import createPlotlyComponent from 'react-plotly.js/factory'

const Plot = createPlotlyComponent(Plotly)
export default Plot
