import { ReactNode } from 'react'

/** 模块页统一外壳：标题 + 参考出处 + 内容。 */
export function ModuleShell({
  title,
  refs,
  children,
}: {
  title: string
  refs?: string
  children: ReactNode
}) {
  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-4">
        <h1 className="text-xl font-semibold text-gray-800">{title}</h1>
        {refs && <p className="mt-1 text-xs text-gray-400">{refs}</p>}
      </div>
      {children}
    </div>
  )
}

/** 输入区卡片容器。 */
export function InputCard({ children }: { children: ReactNode }) {
  return <div className="space-y-3 rounded-lg border border-gray-200 bg-white p-3">{children}</div>
}
