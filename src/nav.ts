export interface NavItem {
  path: string
  label: string
  desc: string
}

/** 模块导航元数据，驱动侧栏与路由。 */
export const NAV: NavItem[] = [
  { path: 'atmosphere', label: '标准大气', desc: 'US Std Atmosphere 1976' },
  { path: 'viscosity', label: '粘性系数', desc: 'Sutherland 公式' },
  { path: 'isentropic', label: '等熵流', desc: '等熵关系 / Prandtl-Meyer' },
  { path: 'normal-shock', label: '正激波', desc: '法向激波关系' },
  { path: 'oblique-shock', label: '斜激波', desc: 'θ-β-M 关系' },
  { path: 'riemann', label: '一维黎曼', desc: 'Sod 激波管精确解' },
]
