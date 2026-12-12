import React, { useEffect, useState } from 'react'
import { X, ZoomIn, ZoomOut } from 'lucide-react'
import type { Figure } from '../lib/types'

export function Lightbox({ fig, onClose }: { fig: Figure; onClose: () => void }) {
  const [zoom, setZoom] = useState(1)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-navy-950/90 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="flex items-center justify-between gap-2 px-4 py-3 text-white">
        <div className="flex items-center gap-2">
          <button className="rounded-lg bg-white/10 p-2 hover:bg-white/20" onClick={() => setZoom(z => Math.max(1, z - 0.5))} aria-label="Zoom out"><ZoomOut size={18} /></button>
          <span className="w-14 text-center text-sm font-semibold">{Math.round(zoom * 100)}%</span>
          <button className="rounded-lg bg-white/10 p-2 hover:bg-white/20" onClick={() => setZoom(z => Math.min(4, z + 0.5))} aria-label="Zoom in"><ZoomIn size={18} /></button>
        </div>
        <button className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/20" onClick={onClose} aria-label="Close"><X size={18} /></button>
      </div>
      <div className="flex-1 overflow-auto p-4" onClick={() => setZoom(z => (z === 1 ? 2 : 1))}>
        <img src={fig.src} alt={fig.alt || ''} className="mx-auto block rounded-lg" style={{ width: `${zoom * 100}%`, maxWidth: zoom === 1 ? '100%' : 'none' }} />
      </div>
      {(fig.caption || fig.credit) && (
        <p className="px-4 pb-4 text-center text-xs text-white/70">
          {fig.caption}{' '}
          {!fig.ai && fig.credit && <>{fig.credit}, {fig.licence}. {fig.url && <a className="underline" href={fig.url} target="_blank" rel="noreferrer">Source</a>}</>}
        </p>
      )}
    </div>
  )
}
