import React from 'react'

export function Ring({ value, size = 116, stroke = 11, label, sub }: { value: number; size?: number; stroke?: number; label?: string; sub?: string }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(1, value))
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-navy-100 dark:stroke-navy-800" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
          className="stroke-med-500 transition-[stroke-dashoffset] duration-700"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
        />
      </svg>
      <div className="absolute text-center">
        <div className="text-xl font-extrabold tracking-tight text-navy-900 dark:text-white">{label ?? `${Math.round(pct * 100)}%`}</div>
        {sub && <div className="text-[11px] font-medium text-navy-500 dark:text-navy-400">{sub}</div>}
      </div>
    </div>
  )
}

export function AreaChart({ data, height = 132 }: { data: { day: string; count: number; correct: number }[]; height?: number }) {
  const w = 640
  const h = height
  const pad = 6
  const max = Math.max(1, ...data.map(d => d.count))
  const step = data.length > 1 ? (w - pad * 2) / (data.length - 1) : 0
  const pts = data.map((d, i) => {
    const x = pad + i * step
    const y = h - pad - (d.count / max) * (h - pad * 2)
    return [x, y] as const
  })
  const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = `${line} L${pts[pts.length - 1][0]},${h - pad} L${pts[0][0]},${h - pad} Z`
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" preserveAspectRatio="none" style={{ height }}>
      <defs>
        <linearGradient id="g-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3b9bf6" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#3b9bf6" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#g-area)" />
      <path d={line} fill="none" stroke="#3b9bf6" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3" fill="#fff" stroke="#3b9bf6" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  )
}

export function Bar({ value, tone = 'med' }: { value: number; tone?: 'med' | 'ok' | 'bad' | 'navy' }) {
  const colors: Record<string, string> = {
    med: 'bg-med-500', ok: 'bg-ok-500', bad: 'bg-bad-500', navy: 'bg-navy-800 dark:bg-navy-300',
  }
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-navy-100 dark:bg-navy-800">
      <div className={`h-full rounded-full ${colors[tone]} transition-[width] duration-700`} style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  )
}
