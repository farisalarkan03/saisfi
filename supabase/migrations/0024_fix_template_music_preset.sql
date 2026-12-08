-- 0024_fix_template_music_preset.sql
-- Memperbarui URL musik default pada template & undangan lama (/audio/*.m4a) ke preset Cloudflare R2 (/media/presets/audio/*.mp3)

update public.templates
set default_sections = (
  select coalesce(
    jsonb_agg(
      case
        when elem->>'type' = 'music' and (elem->'props'->>'url') in (
          '/audio/romantic-piano.m4a',
          '/audio/serenity-strings.m4a'
        ) then jsonb_set(
          jsonb_set(elem, '{props,url}', '"/media/presets/audio/barakah-harmony.mp3"'),
          '{props,title}', '"Barakah Harmony"'
        )
        when elem->>'type' = 'music' and (elem->'props'->>'url') in (
          '/audio/soft-harp.m4a',
          '/audio/garden-melody.m4a'
        ) then jsonb_set(
          jsonb_set(elem, '{props,url}', '"/media/presets/audio/timeless-waltz.mp3"'),
          '{props,title}', '"Timeless Waltz"'
        )
        else elem
      end
    ),
    default_sections
  )
  from jsonb_array_elements(default_sections) as elem
)
where default_sections::text like '%/audio/%.m4a%';

update public.invitations
set sections = (
  select coalesce(
    jsonb_agg(
      case
        when elem->>'type' = 'music' and (elem->'props'->>'url') in (
          '/audio/romantic-piano.m4a',
          '/audio/serenity-strings.m4a'
        ) then jsonb_set(
          jsonb_set(elem, '{props,url}', '"/media/presets/audio/barakah-harmony.mp3"'),
          '{props,title}',
          case
            when coalesce(elem->'props'->>'title', '') in ('', 'Romantic Piano', 'Serenity Strings')
              then '"Barakah Harmony"'::jsonb
            else coalesce(elem->'props'->'title', '"Barakah Harmony"'::jsonb)
          end
        )
        when elem->>'type' = 'music' and (elem->'props'->>'url') in (
          '/audio/soft-harp.m4a',
          '/audio/garden-melody.m4a'
        ) then jsonb_set(
          jsonb_set(elem, '{props,url}', '"/media/presets/audio/timeless-waltz.mp3"'),
          '{props,title}',
          case
            when coalesce(elem->'props'->>'title', '') in ('', 'Soft Harp Arpeggio', 'Garden Acoustic Melody')
              then '"Timeless Waltz"'::jsonb
            else coalesce(elem->'props'->'title', '"Timeless Waltz"'::jsonb)
          end
        )
        else elem
      end
    ),
    sections
  )
  from jsonb_array_elements(sections) as elem
)
where sections::text like '%/audio/%.m4a%';
