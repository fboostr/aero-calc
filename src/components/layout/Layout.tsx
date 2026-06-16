import { NavLink, Outlet } from 'react-router-dom'
import { NAV } from '../../nav'
import { GasConfig } from './GasConfig'

/** 整体布局：顶栏（标题 + 全局 γ/R）+ 左侧模块导航 + 内容区。 */
export default function Layout() {
  return (
    <div className="flex h-full flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 bg-gray-800 px-4 py-2.5 text-white">
        <div className="flex items-baseline gap-2">
          <span className="text-lg font-semibold">aero-calc</span>
          <span className="text-xs text-gray-400">气动 / 流体力学计算器</span>
        </div>
        <GasConfig />
      </header>
      <div className="flex min-h-0 flex-1">
        <nav className="w-44 shrink-0 overflow-y-auto border-r border-gray-200 bg-gray-50 py-2">
          {NAV.map((n) => (
            <NavLink
              key={n.path}
              to={n.path}
              className={({ isActive }) =>
                `block border-l-2 px-3 py-2 text-sm ${
                  isActive
                    ? 'border-sky-500 bg-white font-medium text-sky-700'
                    : 'border-transparent text-gray-600 hover:bg-gray-100'
                }`
              }
            >
              <div>{n.label}</div>
              <div className="text-xs text-gray-400">{n.desc}</div>
            </NavLink>
          ))}
        </nav>
        <main className="min-w-0 flex-1 overflow-y-auto bg-gray-100 p-4">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
