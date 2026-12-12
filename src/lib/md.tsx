import React from 'react'

/* Small, safe markdown renderer: escapes HTML first, then applies a fixed subset. */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function inline(s: string): string {
  let t = esc(s)
  t = t.replace(/`([^`]+)`/g, '<code class="rounded bg-navy-100 px-1 py-0.5 text-[12.5px] dark:bg-navy-800">$1</code>')
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-bold">$1</strong>')
  t = t.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
  t = t.replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a class="underline text-med-700 dark:text-med-300" href="$2" target="_blank" rel="noreferrer">$1</a>')
  return t
}

function tableFrom(lines: string[]): React.ReactNode {
  const rows = lines.map(l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()))
  const head = rows[0]
  const body = rows.slice(rows[1] && /^[-\s|:]+$/.test(lines[1]) ? 2 : 1)
  return (
    <div className="my-3 overflow-x-auto">
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr>{head.map((h, i) => <th key={i} className="border border-navy-200 bg-navy-50 px-2.5 py-1.5 text-left font-bold dark:border-navy-700 dark:bg-navy-800" dangerouslySetInnerHTML={{ __html: inline(h) }} />)}</tr>
        </thead>
        <tbody>
          {body.map((r, ri) => (
            <tr key={ri}>{r.map((c, ci) => <td key={ci} className="border border-navy-200 px-2.5 py-1.5 align-top dark:border-navy-700" dangerouslySetInnerHTML={{ __html: inline(c) }} />)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Markdown({ text }: { text: string }) {
  const lines = text.replace(/\r/g, '').split('\n')
  const out: React.ReactNode[] = []
  let i = 0
  let key = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }

    if (/^\s*\|.*\|\s*$/.test(line)) {
      const block: string[] = []
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { block.push(lines[i]); i++ }
      out.push(<div key={key++}>{tableFrom(block)}</div>)
      continue
    }

    const h = line.match(/^(#{1,4})\s+(.*)$/)
    if (h) {
      const level = h[1].length
      const cls = level <= 2 ? 'mt-3 mb-1.5 text-[15px] font-extrabold' : 'mt-3 mb-1 text-[13.5px] font-bold'
      out.push(<p key={key++} className={cls} dangerouslySetInnerHTML={{ __html: inline(h[2]) }} />)
      i++; continue
    }

    if (/^\s*([-*•])\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\s*([-*•])\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*([-*•])\s+/, '')); i++ }
      out.push(<ul key={key++} className="my-1.5 list-disc space-y-1 pl-5">{items.map((it, j) => <li key={j} dangerouslySetInnerHTML={{ __html: inline(it) }} />)}</ul>)
      continue
    }

    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+[.)]\s+/, '')); i++ }
      out.push(<ol key={key++} className="my-1.5 list-decimal space-y-1 pl-5">{items.map((it, j) => <li key={j} dangerouslySetInnerHTML={{ __html: inline(it) }} />)}</ol>)
      continue
    }

    if (/^\s*(---|___)\s*$/.test(line)) { out.push(<hr key={key++} className="my-3 border-navy-200 dark:border-navy-700" />); i++; continue }

    const para: string[] = []
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|\s*[-*•]\s|\s*\d+[.)]\s|\s*\|)/.test(lines[i])) { para.push(lines[i]); i++ }
    out.push(<p key={key++} className="my-1.5 leading-7" dangerouslySetInnerHTML={{ __html: inline(para.join(' ')) }} />)
  }
  return <div className="text-[14.5px] text-navy-800 dark:text-navy-200">{out}</div>
}
