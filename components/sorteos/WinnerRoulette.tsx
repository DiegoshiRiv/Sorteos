'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import type { Participant } from '@/lib/types'

const SPIN_MS = 5500

function teamColor(team: string) {
  if (team === 'blue') return '#549BE7'
  if (team === 'yellow') return '#F7D548'
  return '#E74C3C'
}

export function WinnerRoulette({
  players,
  canSpin,
  onWinner,
}: {
  players: Participant[]
  canSpin: boolean
  onWinner: (winner: Participant) => Promise<void> | void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [winner, setWinner] = useState<Participant | null>(null)

  const slices = useMemo(() => players.filter((p) => p.status === 'active'), [players])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const size = canvas.width
    const cx = size / 2
    const cy = size / 2
    const r = size / 2 - 8

    ctx.clearRect(0, 0, size, size)
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate((rotation * Math.PI) / 180)

    if (slices.length === 0) {
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.fillStyle = '#e2e8f0'
      ctx.fill()
      ctx.fillStyle = '#64748b'
      ctx.font = '16px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('Sin participantes', 0, 4)
      ctx.restore()
      return
    }

    const arc = (Math.PI * 2) / slices.length
    slices.forEach((p, i) => {
      const start = i * arc - Math.PI / 2
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.arc(0, 0, r, start, start + arc)
      ctx.closePath()
      ctx.fillStyle = teamColor(p.team)
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'
      ctx.lineWidth = 2
      ctx.stroke()

      ctx.save()
      ctx.rotate(start + arc / 2)
      ctx.fillStyle = '#0f172a'
      ctx.font = `bold ${Math.max(10, Math.min(14, 180 / slices.length))}px sans-serif`
      ctx.textAlign = 'right'
      ctx.fillText(p.username.slice(0, 14), r - 16, 4)
      ctx.restore()
    })

    ctx.beginPath()
    ctx.arc(0, 0, 28, 0, Math.PI * 2)
    ctx.fillStyle = '#fff'
    ctx.fill()
    ctx.strokeStyle = '#0ea5e9'
    ctx.lineWidth = 3
    ctx.stroke()

    ctx.restore()
  }, [rotation, slices])

  async function spin() {
    if (!canSpin || spinning || slices.length === 0) return
    setWinner(null)
    setSpinning(true)

    const index = Math.floor(Math.random() * slices.length)
    const arcDeg = 360 / slices.length
    // Pointer at top; slice i center ends under pointer
    const target =
      360 * 6 + (360 - (index * arcDeg + arcDeg / 2))

    const start = rotation % 360
    const delta = target - start
    const t0 = performance.now()

    await new Promise<void>((resolve) => {
      function frame(now: number) {
        const t = Math.min(1, (now - t0) / SPIN_MS)
        const eased = 1 - Math.pow(1 - t, 3)
        setRotation(start + delta * eased)
        if (t < 1) requestAnimationFrame(frame)
        else resolve()
      }
      requestAnimationFrame(frame)
    })

    const chosen = slices[index]
    setWinner(chosen)
    setSpinning(false)
    void confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } })
    await onWinner(chosen)
  }

  return (
    <div className="card-surface p-5">
      <div className="relative mx-auto w-full max-w-md">
        <div
          className="absolute left-1/2 top-0 z-10 -translate-x-1/2"
          style={{
            width: 0,
            height: 0,
            borderLeft: '12px solid transparent',
            borderRight: '12px solid transparent',
            borderTop: '22px solid var(--org-primary)',
          }}
        />
        <canvas
          ref={canvasRef}
          width={420}
          height={420}
          className="mx-auto h-auto w-full"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        <p className="text-sm text-slate-600">{slices.length} en juego</p>
        {canSpin && (
          <button type="button" className="btn-primary" disabled={spinning || !slices.length} onClick={() => void spin()}>
            {spinning ? 'Girando…' : 'Girar ruleta'}
          </button>
        )}
      </div>

      {winner && (
        <div className="mt-6 rounded-xl bg-gradient-to-r from-amber-100 to-yellow-50 p-4 text-center">
          <p className="text-sm uppercase tracking-wide text-amber-800">Ganador</p>
          <p className="text-2xl font-bold text-slate-900">{winner.username}</p>
        </div>
      )}
    </div>
  )
}
