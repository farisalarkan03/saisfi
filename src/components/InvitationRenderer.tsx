import { useMemo, useState } from 'react'
import clsx from 'clsx'
import { InvitationCtx } from '@/components/InvitationContext'
import { themeToCssVars } from '@/lib/theme'
import { sectionRegistry, type SectionDef } from '@/sections/registry'
import { styleOf } from '@/templates'
import type { Section, Theme } from '@/types/sections'

interface Props {
  templateId: string
  theme: Theme
  sections: Section[]
  coupleTitle?: string
  guestName?: string | null
  preview?: boolean // true di builder: langsung terbuka, tanpa gerbang cover
}

export default function InvitationRenderer({
  templateId,
  theme,
  sections,
  coupleTitle,
  guestName = null,
  preview = false,
}: Props) {
  const [opened, setOpened] = useState(preview)
  const style = useMemo(() => themeToCssVars(theme), [theme])
  const { rootClass } = styleOf(templateId)

  const hasVisibleCover = sections.some((s) => s.visible && s.type === 'cover')
  const effectiveOpened = opened || !hasVisibleCover

  const coverSection = sections.find((s) => s.type === 'cover')
  const resolvedCoupleTitle =
    coupleTitle || (coverSection?.type === 'cover' ? coverSection.props.title : '') || 'Kami'

  const list = sections.filter((s) => s.visible)

  return (
    <InvitationCtx.Provider
      value={{
        guestName,
        opened: effectiveOpened,
        open: () => setOpened(true),
        preview,
        templateId,
        ornament: theme.ornament ?? 'none',
        coupleTitle: resolvedCoupleTitle,
      }}
    >
      <div
        data-template={templateId}
        style={style}
        className={clsx(
          'inv-root relative mx-auto w-full max-w-[480px] shadow-sm',
          rootClass,
          effectiveOpened ? 'min-h-dvh' : 'h-dvh overflow-hidden',
        )}
      >
        {list.map((s) => {
          const def = sectionRegistry[s.type] as unknown as SectionDef
          if (!def) return null
          return <def.Render key={s.id} props={s.props as never} />
        })}
      </div>
    </InvitationCtx.Provider>
  )
}
