import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

const SPEED_CARDS_PER_SEC = 0.28
const GAP_PX = 22

/**
 * Carousel melingkar 3D tanpa tumpang-tindih.
 *
 * Posisi tiap kartu dihitung dari jarak `offset` (satuan: lebar kartu) terhadap pusat,
 * sehingga jarak horizontal antar kartu SELALU >= lebar kartu + celah, di semua ukuran layar.
 * Kedalaman (scale, rotateY, y) hanya hiasan dan tidak memperlebar/memperkecil jarak tersebut.
 */
export default function Carousel3D({ cards }: { cards: ReactNode[] }) {
  const stageRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const total = cards.length

  useEffect(() => {
    const stage = stageRef.current
    if (!stage || total === 0) return
    const els = cardRefs.current.filter(Boolean) as HTMLDivElement[]
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let stageW = stage.clientWidth
    let spacing = (els[0]?.offsetWidth ?? 200) + GAP_PX
    let maxOff = 3
    let position = 0 // posisi kartu di pusat (satuan kartu)
    let last = performance.now()
    let raf = 0
    let running = false

    const measure = () => {
      stageW = stage.clientWidth
      spacing = (els[0]?.offsetWidth ?? 200) + GAP_PX
      // Kartu menghilang sebelum tepi stage; batas atas mencegah "lompat" saat wrap-around.
      maxOff = Math.min(stageW / 2 / spacing + 0.9, total / 2 - 0.6)
    }

    const render = () => {
      for (let i = 0; i < els.length; i++) {
        const el = els[i]
        // offset bertanda dalam rentang [-total/2, total/2)
        let off = (i - position) % total
        if (off < -total / 2) off += total
        else if (off >= total / 2) off -= total
        const abs = Math.abs(off)

        if (abs > maxOff) {
          el.style.visibility = 'hidden'
          el.style.opacity = '0'
          continue
        }

        const depth = Math.min(abs, 2.5)
        const x = off * spacing
        const y = Math.min(abs * abs * 6, 36)
        const rotY = Math.max(-38, Math.min(38, -off * 14))
        const scale = 1 - depth * 0.07
        const fade = Math.min(1, Math.max(0, maxOff - abs)) // memudar di 1 kartu terakhir

        el.style.visibility = 'visible'
        el.style.opacity = fade.toFixed(3)
        el.style.zIndex = String(Math.round(100 - abs * 10))
        el.style.transform =
          `translate(-50%, -50%) perspective(1200px) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) ` +
          `rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`
      }
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      position = (position + SPEED_CARDS_PER_SEC * dt) % total
      render()
      raf = requestAnimationFrame(tick)
    }

    const start = () => {
      if (running || reduceMotion) return
      running = true
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }

    measure()
    render()

    const ro = new ResizeObserver(() => {
      measure()
      render()
    })
    ro.observe(stage)

    // Hanya animasi saat terlihat di layar
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()), {
      threshold: 0.05,
    })
    io.observe(stage)

    return () => {
      stop()
      ro.disconnect()
      io.disconnect()
    }
  }, [total])

  return (
    <div
      ref={stageRef}
      className="relative h-[300px] w-full overflow-hidden select-none sm:h-[330px]"
      aria-label="Contoh fitur SAISFI"
    >
      {cards.map((card, i) => (
        <div
          key={i}
          ref={(el) => {
            cardRefs.current[i] = el
          }}
          className="pointer-events-none invisible absolute top-1/2 left-1/2 h-[180px] w-[170px] overflow-hidden rounded-[20px] opacity-0 will-change-transform sm:h-[210px] sm:w-[200px] sm:rounded-[22px]"
        >
          {card}
        </div>
      ))}
    </div>
  )
}
