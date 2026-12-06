import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlignLeft, MessageCircle, RotateCcw, X } from 'lucide-react'
import { appUrl, isSplitDomainMode } from '@/lib/domains'
import { ADMIN_WA, AUTO_OPEN_SECONDS, CHAT_TREE, TYPING_MS, type ChatOption } from './chatTree'

interface Msg {
  id: number
  role: 'bot' | 'user'
  text: string
}

const SEEN_KEY = 'saisfi_help_auto_opened'
const BACK_TO_MENU: ChatOption = { label: 'Kembali ke menu awal', next: 'start' }

/** Chat bantuan statis (tanpa AI) untuk halaman landing SAISFI. */
export default function HelpChat() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [teaser, setTeaser] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 0, role: 'bot', text: CHAT_TREE.start.text }])
  const [nodeKey, setNodeKey] = useState('start')
  const [typing, setTyping] = useState(false)
  const idRef = useRef(1)
  const timerRef = useRef<number | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const interactedRef = useRef(false)

  // Buka otomatis sekali per sesi setelah beberapa detik; selanjutnya cukup ikon di pojok
  useEffect(() => {
    if (sessionStorage.getItem(SEEN_KEY)) return
    const t1 = window.setTimeout(() => setTeaser(true), Math.max(0, AUTO_OPEN_SECONDS - 2) * 1000)
    const t2 = window.setTimeout(() => {
      if (!interactedRef.current) setOpen(true)
      setTeaser(false)
      sessionStorage.setItem(SEEN_KEY, '1')
    }, AUTO_OPEN_SECONDS * 1000)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [])

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current)
  }, [])

  // Gulir otomatis ke pesan terbaru
  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [msgs, typing, open])

  const close = useCallback(() => {
    setOpen(false)
    sessionStorage.setItem(SEEN_KEY, '1')
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, close])

  const toggle = () => {
    interactedRef.current = true
    setTeaser(false)
    sessionStorage.setItem(SEEN_KEY, '1')
    setOpen((v) => !v)
  }

  const push = (role: Msg['role'], text: string) =>
    setMsgs((m) => [...m, { id: idRef.current++, role, text }])

  const restart = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current)
    setTyping(false)
    setNodeKey('start')
    setMsgs([{ id: idRef.current++, role: 'bot', text: CHAT_TREE.start.text }])
  }

  const openWhatsApp = (message: string) =>
    window.open(`https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer')

  const pick = (opt: ChatOption) => {
    if (typing) return
    if ('next' in opt) {
      const node = CHAT_TREE[opt.next]
      if (!node) return
      push('user', opt.label)
      setTyping(true)
      timerRef.current = window.setTimeout(() => {
        setTyping(false)
        push('bot', node.text)
        setNodeKey(opt.next)
      }, TYPING_MS)
      return
    }
    if (opt.action === 'whatsapp') return openWhatsApp(opt.message)
    if (opt.action === 'route') {
      navigate(opt.path)
      if (window.innerWidth < 640) close()
      return
    }
    // action === 'app': dashboard/login (subdomain app di produksi, /admin di localhost)
    const legacy = opt.path === '/' ? '/admin' : `/admin${opt.path}`
    window.location.href = isSplitDomainMode() ? appUrl(opt.path) : legacy
  }

  const node = CHAT_TREE[nodeKey] ?? CHAT_TREE.start
  const options = nodeKey === 'start' ? node.options : [...node.options, BACK_TO_MENU]

  return (
    <div
      className="pointer-events-none fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex flex-col items-end gap-3 font-['Plus_Jakarta_Sans',sans-serif] sm:right-6"
    >
      {open && (
        <section
          role="dialog"
          aria-label="Bantuan SAISFI"
          className="pointer-events-auto flex max-h-[min(80vh,640px)] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[28px] border border-slate-200/70 bg-white shadow-[0_20px_60px_rgba(11,17,21,0.22)] sm:w-[360px]"
        >
          {/* Header */}
          <header className="flex shrink-0 items-center justify-between gap-2 px-4 pt-4 pb-2">
            <button
              type="button"
              onClick={restart}
              aria-label="Kembali ke menu awal"
              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
            >
              <AlignLeft size={18} />
            </button>
            <h2 className="flex-1 text-[15px] font-extrabold tracking-tight text-[#0B1115]">
              SAISFI <span className="font-semibold text-slate-400">Bantuan</span>
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label="Tutup chat"
              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
            >
              <X size={18} />
            </button>
          </header>

          {/* Percakapan */}
          <div
            ref={listRef}
            aria-live="polite"
            className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-4 pt-2 pb-3"
          >
            {msgs.map((m) => (
              <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <p
                  className={`max-w-[86%] rounded-[20px] px-3.5 py-2.5 text-[13px] leading-relaxed ${
                    m.role === 'user'
                      ? 'rounded-br-md bg-[#0A74DA] text-white'
                      : 'rounded-bl-md bg-slate-100 text-slate-800'
                  }`}
                >
                  {m.text}
                </p>
              </div>
            ))}

            {typing && (
              <div className="flex justify-start" aria-label="Sedang mengetik">
                <span className="flex gap-1 rounded-[20px] rounded-bl-md bg-slate-100 px-4 py-3.5">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400"
                      style={{ animationDelay: `${i * 140}ms` }}
                    />
                  ))}
                </span>
              </div>
            )}

            {!typing && (
              <div className="pt-1">
                <p className="mb-2 text-xs font-semibold text-slate-500">Pertanyaan populer</p>
                <div className="flex flex-col items-start gap-2">
                  {options.map((o) => (
                    <button
                      key={o.label}
                      type="button"
                      onClick={() => pick(o)}
                      className="min-h-10 rounded-full bg-slate-100 px-4 py-2 text-left text-[13px] font-semibold text-[#0A74DA] transition hover:bg-sky-100 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none active:scale-[0.98]"
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <footer className="shrink-0 space-y-2 border-t border-slate-100 p-3">
            <input
              disabled
              placeholder="Pilih pertanyaan di atas"
              aria-label="Kolom pesan (nonaktif, pilih pertanyaan di atas)"
              className="h-10 w-full rounded-full bg-slate-100 px-4 text-[13px] text-slate-500 placeholder:text-slate-400"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={restart}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-slate-100 px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
              >
                <RotateCcw size={13} /> Mulai ulang
              </button>
              <button
                type="button"
                onClick={() => openWhatsApp('Halo Admin SAISFI, saya ingin bertanya seputar layanan SAISFI.')}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#D2F865] px-4 text-xs font-bold text-[#0B1115] transition hover:bg-[#C4EE4E] focus-visible:ring-2 focus-visible:ring-[#0B1115] focus-visible:outline-none"
              >
                <MessageCircle size={14} /> Hubungi via WhatsApp
              </button>
            </div>
          </footer>
        </section>
      )}

      {/* Teaser singkat sebelum chat terbuka otomatis */}
      {teaser && !open && (
        <p className="pointer-events-auto max-w-[220px] animate-[invFadeUp_.35s_ease] rounded-2xl rounded-br-md bg-white px-3.5 py-2.5 text-xs font-semibold text-[#0B1115] shadow-lg">
          Halo! Butuh bantuan membuat undangan atau halaman web?
        </p>
      )}

      {/* Tombol bubble */}
      <button
        type="button"
        onClick={toggle}
        aria-label={open ? 'Tutup chat bantuan' : 'Buka chat bantuan'}
        aria-expanded={open}
        className="pointer-events-auto relative flex h-14 w-14 items-center justify-center rounded-full bg-[#0B1115] text-[#D2F865] shadow-[0_8px_24px_rgba(11,17,21,0.35)] transition hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-[#D2F865] focus-visible:ring-offset-2 focus-visible:outline-none active:scale-95"
      >
        {open ? <X size={22} /> : <MessageCircle size={24} />}
        {!open && <span className="absolute top-1 right-1 h-3 w-3 rounded-full bg-[#D2F865] ring-2 ring-[#0B1115]" />}
      </button>
    </div>
  )
}
