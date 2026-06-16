import { useState } from 'react'

/** 复制文本到剪贴板的小按钮，复制后短暂提示。 */
export function CopyButton({ text, label = '复制' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch {
      // 忽略剪贴板权限失败
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="rounded border border-gray-300 px-2 py-0.5 text-xs text-gray-600 hover:bg-gray-50"
    >
      {copied ? '已复制' : label}
    </button>
  )
}
