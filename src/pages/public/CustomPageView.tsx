import { useEffect, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { Eye, Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import NotFound from '@/pages/NotFound'
import PageRenderer from '@/pageBuilder/PageRenderer'
import type { DeviceMode, PageDocument, PageSeo, PageSettings } from '@/pageBuilder/types'

interface PublishedPagePayload {
  id: string
  title: string
  slug: string
  data: PageDocument
  seo?: PageSeo
  settings?: PageSettings
}

function detectViewportDevice(width: number): DeviceMode {
  if (width < 640) return 'mobile'
  if (width < 1024) return 'tablet'
  return 'desktop'
}

/**
 * Halaman publik ringan untuk menampilkan hasil Visual Page Builder di root `/:slug`.
 * Jika slug bukan halaman tayang, dialihkan ke `/invite/{slug}` (kompatibilitas link undangan lama).
 * Mendukung mode pratinjau draf (`?preview=1`) khusus pemilik halaman yang sedang login.
 */
export default function CustomPageView() {
  const { invSlug: pageSlug, guestSlug } = useParams<{ invSlug: string; guestSlug?: string }>()
  const [searchParams] = useSearchParams()
  const isPreviewQuery = searchParams.get('preview') === '1'

  const [payload, setPayload] = useState<PublishedPagePayload | null>(null)
  const [isDraftPreview, setIsDraftPreview] = useState(false)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [device, setDevice] = useState<DeviceMode>(() =>
    typeof window !== 'undefined' ? detectViewportDevice(window.innerWidth) : 'desktop',
  )

  useEffect(() => {
    const onResize = () => setDevice(detectViewportDevice(window.innerWidth))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    let active = true
    async function fetchPage() {
      // /{slug}/{tamu} selalu undangan
      if (guestSlug) {
        setNotFound(true)
        setLoading(false)
        return
      }
      if (!pageSlug) {
        setNotFound(true)
        setLoading(false)
        return
      }
      setLoading(true)
      setNotFound(false)

      // 1. Jika ?preview=1 dan pemilik sedang login, muat draft_data langsung
      if (isPreviewQuery) {
        const { data: draftRow } = await supabase
          .from('builder_pages')
          .select('id, title, slug, draft_data, seo, settings')
          .eq('slug', pageSlug.toLowerCase())
          .maybeSingle()

        if (active && draftRow) {
          setPayload({
            id: draftRow.id,
            title: draftRow.title,
            slug: draftRow.slug,
            data: (draftRow.draft_data as PageDocument) ?? { sections: [] },
            seo: (draftRow.seo as PageSeo) ?? {},
            settings: (draftRow.settings as PageSettings) ?? { showHeader: true, showFooter: true },
          })
          setIsDraftPreview(true)
          setLoading(false)
          return
        }
      }

      // 2. Muat data tayang publik melalui RPC cepat
      const { data, error } = await supabase.rpc('get_published_builder_page', {
        p_slug: pageSlug.toLowerCase(),
      })

      if (!active) return
      if (error || !data) {
        setNotFound(true)
        setLoading(false)
        return
      }

      setPayload(data as PublishedPagePayload)
      setIsDraftPreview(false)
      setLoading(false)
    }

    fetchPage()
    return () => {
      active = false
    }
  }, [pageSlug, guestSlug, isPreviewQuery])

  // Sinkronisasi SEO meta tags di client
  useEffect(() => {
    if (!payload) return
    const prevTitle = document.title
    document.title = payload.seo?.metaTitle?.trim() || `${payload.title} — SAISFI`

    let descEl = document.querySelector('meta[name="description"]')
    if (!descEl && payload.seo?.metaDescription) {
      descEl = document.createElement('meta')
      descEl.setAttribute('name', 'description')
      document.head.appendChild(descEl)
    }
    if (descEl && payload.seo?.metaDescription) {
      descEl.setAttribute('content', payload.seo.metaDescription)
    }

    let robotsEl = document.querySelector('meta[name="robots"]')
    if (payload.seo?.noindex || isDraftPreview) {
      if (!robotsEl) {
        robotsEl = document.createElement('meta')
        robotsEl.setAttribute('name', 'robots')
        document.head.appendChild(robotsEl)
      }
      robotsEl.setAttribute('content', 'noindex, nofollow')
    }

    return () => {
      document.title = prevTitle
    }
  }, [payload, isDraftPreview])

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F6F8FB]">
        <Loader2 size={28} className="animate-spin text-[#1E7AD2]" />
      </div>
    )
  }

  if (notFound || !payload) {
    // Bukan halaman → link undangan lama, alihkan ke /invite/{slug}
    return pageSlug ? <Navigate to={`/invite/${pageSlug}${searchParams.toString() ? `?${searchParams.toString()}` : ''}`} replace /> : <NotFound />
  }

  return (
    <>
      {isDraftPreview && (
        <div className="sticky top-0 z-50 flex items-center justify-between gap-3 bg-[#111315] px-4 py-2 text-xs text-white">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Eye size={14} className="text-[#D9F95F]" />
            Mode Pratinjau Draf — perubahan belum ditayangkan ke publik
          </span>
          <Link
            to={`/admin/pages/${payload.id}/editor`}
            className="rounded-full bg-[#D9F95F] px-3 py-1 text-[11px] font-bold text-[#111315] hover:brightness-95"
          >
            Kembali ke Editor
          </Link>
        </div>
      )}
      <PageRenderer
        doc={payload.data}
        settings={payload.settings}
        pageSlug={payload.slug}
        device={device}
        previewMode={isDraftPreview}
      />
    </>
  )
}
