# Rancangan Lengkap: Website Undangan Pernikahan Digital

Dokumen ini berisi skema dari database sampai frontend untuk website undangan wedding dengan **template + page builder**, **import tamu dari Excel**, dan **broadcast lewat link WhatsApp manual**, di-host di **Cloudflare Pages**.

---

## 0. Ringkasan Keputusan

| Hal | Keputusan |
|---|---|
| Hosting | Cloudflare Pages (+ Pages Functions) |
| Database, Auth, Storage | Supabase (Postgres) |
| Frontend | Vite + React + TypeScript + Tailwind |
| Halaman undangan | Dirender dari JSON (template + daftar section) |
| Page builder | Berbasis section (drag urutan, toggle, edit properti, preview HP) |
| Tamu | Import Excel, link personal per tamu |
| Broadcast | Link `wa.me` manual + tombol "Kirim berikutnya" |
| RSVP | Belum dibuat (skema disiapkan di Bagian 10) |
| Multi-undangan | Sudah didukung dari awal lewat `owner_id` |

---

## 1. Arsitektur

```
ADMIN (login)                                      TAMU (tanpa login)
   │                                                      │
   ▼                                                      ▼
Cloudflare Pages ── static: Vite build (React SPA)   domain.com/{inv}/{guest}
   │                                                      │
   │                                         Pages Function (functions/[[path]].ts)
   │                                          └─ ambil data publik → inject tag OG
   │                                             (preview link WhatsApp)
   ▼                                                      ▼
Supabase JS (anon key + sesi admin)  ◄──────────  SPA memanggil RPC publik
   │
   ▼
Supabase
 ├─ Postgres: templates, invitations, guests (+ RLS + RPC)
 ├─ Auth: login admin
 └─ Storage: bucket invitation-assets (foto, musik)
```

### Alur utama

**A. Admin membuat undangan**
1. Login → pilih template → sistem membuat baris `invitations` dari `templates.default_sections`.
2. Edit di builder (autosave ke kolom `sections`, `theme`, `meta`).
3. Toggle "Publikasikan" (`is_published = true`).

**B. Admin menyiapkan tamu**
1. Download template Excel → isi → upload.
2. Preview + validasi → insert massal ke `guests` (nomor dinormalisasi, slug acak dibuat).

**C. Admin mengirim undangan**
1. Halaman Tamu → klik "Kirim WA" (atau "Kirim berikutnya").
2. Browser membuka `wa.me/{nomor}?text={pesan}`; `wa_sent_at` diisi.

**D. Tamu membuka undangan**
1. Membuka `domain.com/{inv}/{guest}`.
2. Pages Function menyisipkan tag OG, SPA memanggil RPC `get_public_invitation`.
3. Halaman tampil dengan "Kepada Yth. {nama tamu}", RPC `mark_guest_opened` menandai `opened_at`.

---

## 2. Stack dan Dependensi

| Kategori | Paket |
|---|---|
| Build | `vite`, `@vitejs/plugin-react`, `typescript` |
| UI | `react`, `react-dom`, `tailwindcss` (v4) + `@tailwindcss/vite`, `lucide-react`, `clsx` |
| Routing | `react-router-dom` |
| State | `zustand` |
| Validasi | `zod` |
| Drag and drop | `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` |
| Backend client | `@supabase/supabase-js` |
| ID acak | `nanoid` |
| Excel | SheetJS (lihat catatan di bawah) |
| Cloudflare | `wrangler`, `@cloudflare/workers-types` (dev) |

**Catatan SheetJS:** paket `xlsx` di npm registry versinya sudah lama. SheetJS merekomendasikan instal dari CDN mereka, misalnya:

```bash
npm i https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz
```

Cek versi terbaru di situs SheetJS sebelum instal.

**`package.json` scripts**

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview:cf": "npm run build && wrangler pages dev dist",
    "deploy": "npm run build && wrangler pages deploy dist"
  }
}
```

---

## 3. Struktur Folder

```
wedding-invite/
├─ functions/
│  ├─ [[path]].ts                 # Pages Function: inject OG untuk /:inv dan /:inv/:guest
│  └─ tsconfig.json
├─ public/
│  ├─ _routes.json                # batasi path yang memicu Function
│  ├─ _headers
│  └─ favicon.svg
├─ supabase/
│  └─ migrations/
│     ├─ 0001_init.sql            # tabel, trigger, RLS, RPC
│     ├─ 0002_storage.sql         # bucket + policy storage
│     └─ 0003_seed_templates.sql
├─ src/
│  ├─ main.tsx
│  ├─ App.tsx                     # routing
│  ├─ index.css                   # tailwind + variabel tema
│  ├─ lib/
│  │  ├─ supabase.ts
│  │  ├─ phone.ts                 # normalisasi nomor
│  │  ├─ slug.ts
│  │  ├─ wa.ts                    # template pesan + link wa.me
│  │  ├─ excel.ts                 # parse + template Excel
│  │  ├─ image.ts                 # kompres + upload
│  │  └─ theme.ts                 # tema → CSS variables
│  ├─ types/
│  │  ├─ sections.ts              # zod schema semua section
│  │  └─ db.ts                    # tipe baris database
│  ├─ templates/
│  │  └─ index.ts                 # registry gaya visual per template
│  ├─ sections/
│  │  ├─ registry.ts              # type → {Render, Editor, defaultProps}
│  │  ├─ Cover.tsx  Couple.tsx  Quote.tsx  Event.tsx  Countdown.tsx
│  │  ├─ MapSection.tsx  Gallery.tsx  Story.tsx  Gift.tsx
│  │  ├─ Closing.tsx  Music.tsx
│  │  └─ fields/                  # TextField, DateField, ImageField, ListField, dll
│  ├─ components/
│  │  ├─ InvitationRenderer.tsx   # dipakai halaman publik DAN preview builder
│  │  ├─ PhoneFrame.tsx
│  │  └─ RequireAuth.tsx
│  ├─ stores/
│  │  └─ builderStore.ts
│  ├─ hooks/
│  │  └─ useSession.ts
│  └─ pages/
│     ├─ public/InvitationPage.tsx
│     ├─ NotFound.tsx
│     └─ admin/
│        ├─ LoginPage.tsx
│        ├─ InvitationsPage.tsx
│        ├─ NewInvitationPage.tsx # pilih template
│        ├─ BuilderPage.tsx
│        └─ GuestsPage.tsx
├─ index.html
├─ vite.config.ts
├─ wrangler.toml
├─ .env.example
└─ .dev.vars.example
```

---

## 4. Database (Supabase / Postgres)

### 4.1 ERD

```
auth.users ──1:N── invitations ──1:N── guests
                       │
                       └── N:1 ── templates
```

### 4.2 `0001_init.sql`

```sql
-- =========================================================
-- TABEL
-- =========================================================

-- Katalog template (metadata + default isi)
create table public.templates (
  id               text primary key,                 -- contoh: 'elegant-gold'
  name             text not null,
  description      text,
  thumbnail_url    text,
  default_theme    jsonb not null,
  default_sections jsonb not null,                   -- array section tanpa 'id'
  is_active        boolean not null default true,
  sort_order       int not null default 0,
  created_at       timestamptz not null default now()
);

-- Undangan (satu baris = satu website undangan)
create table public.invitations (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null references auth.users(id) on delete cascade,
  slug                text not null unique,
  title               text not null,                 -- contoh: 'Rani & Budi'
  template_id         text not null references public.templates(id),
  theme               jsonb not null default '{}'::jsonb,
  sections            jsonb not null default '[]'::jsonb,
  meta                jsonb not null default '{}'::jsonb,   -- ogTitle, ogDescription, ogImage
  wa_message_template text not null default
    E'Kepada Yth. {nama},\n\nKami mengundang Anda ke acara pernikahan kami. Silakan buka undangan digital di sini:\n{link}\n\nTerima kasih.\n{pasangan}',
  is_published        boolean not null default false,
  event_date          timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),

  constraint invitations_slug_format
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 60),
  constraint invitations_slug_reserved
    check (slug <> all (array['admin','assets','api','login','u','static','favicon','robots','functions']))
);

-- Tamu
create table public.guests (
  id            uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  name          text not null check (char_length(name) between 1 and 120),
  phone         text check (phone is null or phone ~ '^[0-9]{9,15}$'),   -- format 628xxxx
  slug          text not null,
  group_name    text,
  wa_sent_at    timestamptz,
  opened_at     timestamptz,
  open_count    int not null default 0,
  created_at    timestamptz not null default now(),

  unique (invitation_id, slug)
);

-- =========================================================
-- INDEX
-- =========================================================
create index invitations_owner_idx   on public.invitations (owner_id);
create index guests_invitation_idx   on public.guests (invitation_id);
create index guests_sent_idx         on public.guests (invitation_id, wa_sent_at);

-- =========================================================
-- TRIGGER updated_at
-- =========================================================
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger trg_invitations_updated
  before update on public.invitations
  for each row execute function public.set_updated_at();

-- =========================================================
-- ROW LEVEL SECURITY
-- =========================================================
alter table public.templates   enable row level security;
alter table public.invitations enable row level security;
alter table public.guests      enable row level security;

-- Template: siapa pun boleh baca yang aktif
create policy templates_read on public.templates
  for select to anon, authenticated
  using (is_active);

-- Undangan: hanya pemilik
create policy invitations_owner_all on public.invitations
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- Tamu: hanya pemilik undangan induknya
create policy guests_owner_all on public.guests
  for all to authenticated
  using (exists (
    select 1 from public.invitations i
    where i.id = guests.invitation_id and i.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.invitations i
    where i.id = guests.invitation_id and i.owner_id = (select auth.uid())
  ));

-- Pertahanan berlapis: anon tidak boleh menyentuh tabel sensitif sama sekali
revoke all on public.invitations from anon;
revoke all on public.guests      from anon;

-- =========================================================
-- RPC PUBLIK (akses tamu tanpa membuka tabel)
-- =========================================================

-- Data undangan publik + nama tamu (hanya kolom yang aman)
create or replace function public.get_public_invitation(
  p_slug       text,
  p_guest_slug text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_inv        public.invitations%rowtype;
  v_guest_name text;
begin
  select * into v_inv
  from public.invitations
  where slug = lower(p_slug) and is_published = true;

  if not found then
    return null;
  end if;

  if p_guest_slug is not null then
    select g.name into v_guest_name
    from public.guests g
    where g.invitation_id = v_inv.id and g.slug = p_guest_slug;
  end if;

  return jsonb_build_object(
    'id',          v_inv.id,
    'slug',        v_inv.slug,
    'title',       v_inv.title,
    'template_id', v_inv.template_id,
    'theme',       v_inv.theme,
    'sections',    v_inv.sections,
    'meta',        v_inv.meta,
    'event_date',  v_inv.event_date,
    'guest_name',  v_guest_name
  );
end $$;

-- Tandai tamu membuka undangan
create or replace function public.mark_guest_opened(
  p_slug       text,
  p_guest_slug text
)
returns void
language sql
security definer
set search_path = public
as $$
  update public.guests g
  set opened_at  = coalesce(g.opened_at, now()),
      open_count = g.open_count + 1
  from public.invitations i
  where i.id = g.invitation_id
    and i.slug = lower(p_slug)
    and i.is_published = true
    and g.slug = p_guest_slug;
$$;

-- Statistik untuk dashboard (security invoker → RLS berlaku, hanya data milik sendiri)
create or replace function public.get_guest_stats(p_invitation_id uuid)
returns table (total bigint, sent bigint, opened bigint)
language sql
security invoker
stable
as $$
  select count(*), count(wa_sent_at), count(opened_at)
  from public.guests
  where invitation_id = p_invitation_id;
$$;

revoke execute on function public.get_public_invitation(text, text) from public;
revoke execute on function public.mark_guest_opened(text, text)     from public;
grant  execute on function public.get_public_invitation(text, text) to anon, authenticated;
grant  execute on function public.mark_guest_opened(text, text)     to anon, authenticated;
grant  execute on function public.get_guest_stats(uuid)             to authenticated;
```

### 4.3 `0002_storage.sql`

```sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'invitation-assets', 'invitation-assets', true,
  10485760,  -- 10 MB
  array['image/jpeg','image/png','image/webp','audio/mpeg']
)
on conflict (id) do nothing;

-- Struktur path: {owner_id}/{invitation_id}/{nama-file}
-- Baca file lewat URL publik (bucket public). Policy di bawah untuk pemilik.

create policy "assets_owner_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'invitation-assets'
         and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "assets_owner_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'invitation-assets'
              and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "assets_owner_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'invitation-assets'
         and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "assets_owner_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'invitation-assets'
         and (storage.foldername(name))[1] = (select auth.uid())::text);
```

### 4.4 `0003_seed_templates.sql`

Tiga template awal memakai daftar section yang sama (isi placeholder) dengan tema berbeda. Visual detail per template ada di frontend (`src/templates/index.ts`).

```sql
with base as (
  select $json$[
    {"type":"cover","visible":true,"props":{"title":"Nama & Nama","subtitle":"The Wedding of","date":"2027-01-01T00:00:00+07:00","photoUrl":"","variant":"center"}},
    {"type":"couple","visible":true,"props":{
      "groom":{"nickname":"Budi","fullName":"Nama Lengkap Mempelai Pria","parents":"Putra dari Bapak ... & Ibu ...","photoUrl":"","instagram":""},
      "bride":{"nickname":"Rani","fullName":"Nama Lengkap Mempelai Wanita","parents":"Putri dari Bapak ... & Ibu ...","photoUrl":"","instagram":""}}},
    {"type":"quote","visible":true,"props":{"text":"Tulis kutipan atau ayat pilihan Anda di sini.","source":""}},
    {"type":"event","visible":true,"props":{"variant":"cards","events":[
      {"id":"akad","label":"Akad Nikah","date":"2027-01-01","timeStart":"08:00","timeEnd":"10:00","tz":"WIB","venue":"Nama Tempat","address":"Alamat lengkap","mapsUrl":""},
      {"id":"resepsi","label":"Resepsi","date":"2027-01-01","timeStart":"11:00","timeEnd":"14:00","tz":"WIB","venue":"Nama Tempat","address":"Alamat lengkap","mapsUrl":""}]}},
    {"type":"countdown","visible":true,"props":{"targetDate":"2027-01-01T08:00:00+07:00","label":"Menuju Hari Bahagia"}},
    {"type":"map","visible":true,"props":{"venue":"Nama Tempat","address":"Alamat lengkap","mapsUrl":"","embedUrl":""}},
    {"type":"gallery","visible":true,"props":{"variant":"grid","images":[]}},
    {"type":"story","visible":false,"props":{"items":[]}},
    {"type":"gift","visible":true,"props":{"intro":"Doa restu Anda adalah hadiah terindah. Bila berkenan, Anda dapat mengirim tanda kasih melalui:","accounts":[],"qrisUrl":"","address":""}},
    {"type":"closing","visible":true,"props":{"message":"Terima kasih atas doa dan kehadiran Anda.","signature":"Kami yang berbahagia"}},
    {"type":"music","visible":false,"props":{"url":"","title":"","autoplay":true}}
  ]$json$::jsonb as sections
)
insert into public.templates (id, name, description, default_theme, default_sections, sort_order)
select v.id, v.name, v.description, v.theme::jsonb, base.sections, v.sort_order
from base,
(values
  ('elegant-gold', 'Elegant Gold', 'Klasik, hangat, aksen emas',
   '{"primary":"#B8975A","secondary":"#8A6D3B","background":"#FBF7F0","surface":"#FFFFFF","text":"#3B3226","fontHeading":"Playfair Display","fontBody":"Lora","radius":"md","ornament":"floral"}', 1),
  ('rustic-green', 'Rustic Green', 'Natural, tenang, nuansa hijau sage',
   '{"primary":"#6B7F5E","secondary":"#A3B18A","background":"#F4F1EA","surface":"#FFFFFF","text":"#2F3A2A","fontHeading":"Cormorant Garamond","fontBody":"Poppins","radius":"lg","ornament":"wave"}', 2),
  ('minimal-white', 'Minimal White', 'Bersih, modern, banyak ruang kosong',
   '{"primary":"#222222","secondary":"#777777","background":"#FFFFFF","surface":"#F6F6F6","text":"#1A1A1A","fontHeading":"Cormorant Garamond","fontBody":"Poppins","radius":"none","ornament":"none"}', 3)
) as v(id, name, description, theme, sort_order);
```

---

## 5. Kontrak Data (TypeScript + Zod)

### 5.1 `src/types/sections.ts`

```ts
import { z } from 'zod'

const url = z.string().url().or(z.literal(''))

export const ThemeSchema = z.object({
  primary: z.string(),
  secondary: z.string(),
  background: z.string(),
  surface: z.string(),
  text: z.string(),
  fontHeading: z.string(),
  fontBody: z.string(),
  radius: z.enum(['none', 'sm', 'md', 'lg', 'full']).default('md'),
  ornament: z.enum(['none', 'floral', 'geometric', 'wave']).default('none'),
})
export type Theme = z.infer<typeof ThemeSchema>

export const MetaSchema = z.object({
  ogTitle: z.string().default(''),
  ogDescription: z.string().default(''),
  ogImage: url.default(''),
})
export type InvitationMeta = z.infer<typeof MetaSchema>

const person = z.object({
  nickname: z.string(),
  fullName: z.string(),
  parents: z.string().default(''),
  photoUrl: url.default(''),
  instagram: z.string().default(''),
})

const eventItem = z.object({
  id: z.string(),
  label: z.string(),
  date: z.string(),               // 'YYYY-MM-DD'
  timeStart: z.string(),          // 'HH:mm'
  timeEnd: z.string().default(''),
  tz: z.enum(['WIB', 'WITA', 'WIT']).default('WIB'),
  venue: z.string(),
  address: z.string(),
  mapsUrl: url.default(''),
})

// Helper agar tiap section punya bentuk {id, type, visible, props}
const sec = <T extends string, P extends z.ZodTypeAny>(type: T, props: P) =>
  z.object({
    id: z.string(),
    type: z.literal(type),
    visible: z.boolean().default(true),
    props,
  })

export const SectionSchema = z.discriminatedUnion('type', [
  sec('cover', z.object({
    title: z.string(),
    subtitle: z.string().default(''),
    date: z.string(),                       // ISO dengan offset
    photoUrl: url.default(''),
    variant: z.enum(['center', 'split', 'fullbleed']).default('center'),
  })),
  sec('couple', z.object({ groom: person, bride: person })),
  sec('quote', z.object({ text: z.string(), source: z.string().default('') })),
  sec('event', z.object({
    variant: z.enum(['cards', 'timeline']).default('cards'),
    events: z.array(eventItem),
  })),
  sec('countdown', z.object({ targetDate: z.string(), label: z.string().default('') })),
  sec('map', z.object({
    venue: z.string(),
    address: z.string(),
    mapsUrl: url.default(''),
    embedUrl: url.default(''),
  })),
  sec('gallery', z.object({
    variant: z.enum(['grid', 'masonry', 'carousel']).default('grid'),
    images: z.array(z.object({ url: z.string().url(), caption: z.string().default('') })),
  })),
  sec('story', z.object({
    items: z.array(z.object({ date: z.string(), title: z.string(), text: z.string() })),
  })),
  sec('gift', z.object({
    intro: z.string().default(''),
    accounts: z.array(z.object({ bank: z.string(), number: z.string(), holder: z.string() })),
    qrisUrl: url.default(''),
    address: z.string().default(''),
  })),
  sec('closing', z.object({ message: z.string(), signature: z.string().default('') })),
  sec('music', z.object({ url: url.default(''), title: z.string().default(''), autoplay: z.boolean().default(true) })),
])

export type Section = z.infer<typeof SectionSchema>
export type SectionType = Section['type']
export type PropsOf<T extends SectionType> = Extract<Section, { type: T }>['props']
export type DistributiveOmit<T, K extends keyof any> = T extends any ? Omit<T, K> : never
export type NewSection = DistributiveOmit<Section, 'id'>
```

### 5.2 `src/types/db.ts`

```ts
import type { Theme, InvitationMeta, Section, NewSection } from './sections'

export interface TemplateRow {
  id: string
  name: string
  description: string | null
  thumbnail_url: string | null
  default_theme: Theme
  default_sections: NewSection[]
  is_active: boolean
  sort_order: number
}

export interface InvitationRow {
  id: string
  owner_id: string
  slug: string
  title: string
  template_id: string
  theme: Theme
  sections: Section[]
  meta: InvitationMeta
  wa_message_template: string
  is_published: boolean
  event_date: string | null
  created_at: string
  updated_at: string
}

export interface GuestRow {
  id: string
  invitation_id: string
  name: string
  phone: string | null
  slug: string
  group_name: string | null
  wa_sent_at: string | null
  opened_at: string | null
  open_count: number
  created_at: string
}

// Hasil RPC get_public_invitation
export interface PublicInvitation {
  id: string
  slug: string
  title: string
  template_id: string
  theme: Theme
  sections: Section[]
  meta: InvitationMeta
  event_date: string | null
  guest_name: string | null
}
```

**Aturan:** setiap data `sections` yang dibaca dari database dilewatkan ke `SectionSchema.array().safeParse()` sebelum dirender. Section yang gagal validasi dilewati (jangan membuat halaman crash).

---

## 6. Backend: Cloudflare Pages Functions dan Konfigurasi

Backend "custom" hanya satu Function, karena logika data lain ditangani Supabase (RLS + RPC).

### 6.1 `functions/[[path]].ts`

Tugasnya: untuk URL `/{inv}` dan `/{inv}/{guest}`, ambil data publik lalu sisipkan tag Open Graph ke `index.html` agar preview link WhatsApp muncul benar (WhatsApp tidak menjalankan JavaScript).

```ts
interface Env {
  ASSETS: Fetcher
  SUPABASE_URL: string
  SUPABASE_ANON_KEY: string
}

const RESERVED = new Set(['admin', 'assets', 'api', 'login', 'u', 'static', 'favicon', 'robots', 'functions'])
const SLUG_RE = /^[a-z0-9-]+$/i

export const onRequestGet: PagesFunction<Env> = async ({ request, env, params }) => {
  const segs = ([] as string[]).concat((params.path as string | string[] | undefined) ?? [])

  // Bukan pola /{inv} atau /{inv}/{guest} → serahkan ke aset statis / SPA
  if (
    segs.length < 1 || segs.length > 2 ||
    RESERVED.has(segs[0].toLowerCase()) ||
    !segs.every((s) => SLUG_RE.test(s))
  ) {
    return env.ASSETS.fetch(request)
  }

  const [invSlug, guestSlug] = segs

  const rpc = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/get_public_invitation`, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ p_slug: invSlug, p_guest_slug: guestSlug ?? null }),
  })

  const inv = rpc.ok ? await rpc.json<any>() : null
  if (!inv) return env.ASSETS.fetch(request) // slug tidak dikenal → SPA menampilkan 404

  const title: string = inv.meta?.ogTitle || `Undangan Pernikahan ${inv.title}`
  const baseDesc: string = inv.meta?.ogDescription || 'Anda diundang ke acara pernikahan kami.'
  const description = inv.guest_name ? `Kepada Yth. ${inv.guest_name}. ${baseDesc}` : baseDesc
  const image: string = inv.meta?.ogImage || ''
  const pageUrl = new URL(request.url).toString()

  // Ambil index.html (SPA shell)
  const shell = await env.ASSETS.fetch(new Request(new URL('/', request.url).toString()))

  const setContent = (v: string) => ({
    element(el: Element) { el.setAttribute('content', v) },
  })

  let rw = new HTMLRewriter()
    .on('title', { element(el) { el.setInnerContent(title) } })
    .on('meta[name="description"]', setContent(description))
    .on('meta[property="og:title"]', setContent(title))
    .on('meta[property="og:description"]', setContent(description))
    .on('meta[property="og:url"]', setContent(pageUrl))
    .on('meta[name="twitter:title"]', setContent(title))
    .on('meta[name="twitter:description"]', setContent(description))

  if (image) {
    rw = rw
      .on('meta[property="og:image"]', setContent(image))
      .on('meta[name="twitter:image"]', setContent(image))
  }

  const out = new Response(rw.transform(shell).body, shell)
  out.headers.set('Cache-Control', 'public, max-age=0, must-revalidate')
  return out
}
```

### 6.2 `functions/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "moduleResolution": "Bundler",
    "lib": ["ES2022"],
    "types": ["@cloudflare/workers-types"],
    "strict": true,
    "noEmit": true
  },
  "include": ["./**/*.ts"]
}
```

### 6.3 `public/_routes.json`

Agar Function hanya berjalan untuk halaman undangan (hemat kuota), bukan untuk aset dan halaman admin.

```json
{
  "version": 1,
  "include": ["/*"],
  "exclude": ["/admin", "/admin/*", "/assets/*", "/favicon.svg", "/favicon.ico", "/robots.txt"]
}
```

### 6.4 `public/_headers`

```
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/assets/*
  Cache-Control: public, max-age=31536000, immutable
```

### 6.5 `wrangler.toml`

```toml
name = "wedding-invite"
pages_build_output_dir = "dist"
compatibility_date = "2025-11-01"
```

### 6.6 Environment variables

| Variabel | Dipakai oleh | Contoh |
|---|---|---|
| `VITE_SUPABASE_URL` | Frontend (build time) | `https://xxxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Frontend (build time) | `eyJ...` (anon/publishable key) |
| `SUPABASE_URL` | Pages Function (runtime) | sama dengan di atas |
| `SUPABASE_ANON_KEY` | Pages Function (runtime) | sama dengan di atas |

`.env.example` (lokal untuk Vite) dan `.dev.vars.example` (lokal untuk `wrangler pages dev`) berisi variabel di atas. **Jangan pernah** memakai `service_role` key di frontend atau Function. Untuk skema ini tidak dibutuhkan.

---

## 7. Frontend

### 7.1 Konfigurasi dasar

**`vite.config.ts`**

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
})
```

**`index.html`** (placeholder OG ini yang diganti oleh Function)

```html
<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Undangan Pernikahan</title>
    <meta name="description" content="Anda diundang ke acara pernikahan kami." />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="Undangan Pernikahan" />
    <meta property="og:description" content="Anda diundang ke acara pernikahan kami." />
    <meta property="og:url" content="" />
    <meta property="og:image" content="" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="Undangan Pernikahan" />
    <meta name="twitter:description" content="Anda diundang ke acara pernikahan kami." />
    <meta name="twitter:image" content="" />
    <link rel="icon" href="/favicon.svg" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600&family=Cormorant+Garamond:wght@400;600&family=Lora:wght@400;600&family=Poppins:wght@300;400;600&family=Great+Vibes&display=swap"
      rel="stylesheet"
    />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

**`src/index.css`**

```css
@import "tailwindcss";

:root { color-scheme: light; }

/* Variabel tema di-set inline oleh InvitationRenderer */
.inv-root {
  background: var(--c-background);
  color: var(--c-text);
  font-family: var(--font-body);
}
.inv-heading { font-family: var(--font-heading); }
.inv-btn {
  background: var(--c-primary);
  color: #fff;
  border-radius: var(--radius);
}
```

**Prinsip desain undangan:** mobile-first dengan lebar maksimum `max-w-[480px]` di tengah layar, **tanpa breakpoint viewport (`md:`, `lg:`)** di dalam section. Dengan begitu preview 390px di builder identik dengan tampilan sebenarnya.

### 7.2 Library utilitas (`src/lib`)

**`supabase.ts`**

```ts
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)
```

**`phone.ts`**

```ts
/** Ubah berbagai format nomor menjadi 628xxxxxxxx. Return null jika tidak valid. */
export function normalizePhone(raw: unknown): string | null {
  const s = String(raw ?? '').trim()
  if (!s) return null
  const hasPlus = s.startsWith('+')
  let d = s.replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  else if (d.startsWith('0')) d = '62' + d.slice(1)
  else if (!hasPlus && d.startsWith('8')) d = '62' + d   // Excel sering menghapus angka 0 di depan
  return /^\d{9,15}$/.test(d) ? d : null
}
```

**`slug.ts`**

```ts
import { customAlphabet } from 'nanoid'

const rand = customAlphabet('abcdefghjkmnpqrstuvwxyz23456789', 4)

export const slugify = (s: string) =>
  s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)

/** Slug tamu: nama + 4 karakter acak, contoh 'budi-santoso-x7k2' (tidak mudah ditebak) */
export const guestSlug = (name: string) => `${slugify(name) || 'tamu'}-${rand()}`
```

**`wa.ts`**

```ts
export const DEFAULT_WA_TEMPLATE =
  'Kepada Yth. {nama},\n\nKami mengundang Anda ke acara pernikahan kami. Silakan buka undangan digital di sini:\n{link}\n\nTerima kasih.\n{pasangan}'

export const fillTemplate = (tpl: string, vars: Record<string, string>) =>
  tpl.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? `{${k}}`)

export const guestUrl = (invSlug: string, guestSlug: string) =>
  `${window.location.origin}/${invSlug}/${guestSlug}`

export const waLink = (phone: string, text: string) =>
  `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
```

**`excel.ts`**

```ts
import * as XLSX from 'xlsx'
import { normalizePhone } from './phone'

export interface ParsedGuest { name: string; phone: string | null; group: string | null }
export interface ParseResult {
  valid: ParsedGuest[]
  warnings: { row: number; reason: string }[]   // tetap diimpor, tapi perlu perhatian
  errors: { row: number; reason: string }[]     // dilewati
}

const KEYS = {
  name: ['nama', 'name', 'nama tamu'],
  phone: ['no wa', 'nomor wa', 'no whatsapp', 'whatsapp', 'wa', 'hp', 'no hp', 'phone', 'telepon'],
  group: ['grup', 'group', 'kategori'],
}
const pick = (row: Record<string, unknown>, keys: string[]) => {
  for (const k of Object.keys(row)) {
    if (keys.includes(k.trim().toLowerCase())) return String(row[k] ?? '').trim()
  }
  return ''
}

export async function parseGuestsFile(file: File): Promise<ParseResult> {
  const wb = XLSX.read(await file.arrayBuffer())
  const ws = wb.Sheets[wb.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '', raw: false })

  const res: ParseResult = { valid: [], warnings: [], errors: [] }
  const seen = new Set<string>()

  rows.forEach((r, i) => {
    const row = i + 2 // baris 1 = header
    const name = pick(r, KEYS.name)
    const rawPhone = pick(r, KEYS.phone)
    const group = pick(r, KEYS.group) || null

    if (!name) return void res.errors.push({ row, reason: 'Nama kosong' })

    const phone = normalizePhone(rawPhone)
    if (rawPhone && !phone) res.warnings.push({ row, reason: `Nomor tidak valid: "${rawPhone}" (tamu tetap diimpor tanpa nomor)` })
    if (!rawPhone) res.warnings.push({ row, reason: 'Nomor WA kosong' })

    const key = `${name.toLowerCase()}|${phone ?? ''}`
    if (seen.has(key)) return void res.errors.push({ row, reason: 'Duplikat (nama dan nomor sama)' })
    seen.add(key)

    res.valid.push({ name, phone, group })
  })
  return res
}

export function downloadGuestTemplate() {
  const ws = XLSX.utils.aoa_to_sheet([
    ['Nama', 'No WA', 'Grup'],
    ['Budi Santoso', '081234567890', 'Keluarga'],
    ['Siti Aminah', '+6281298765432', 'Teman Kantor'],
  ])
  ws['!cols'] = [{ wch: 28 }, { wch: 18 }, { wch: 18 }]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Tamu')
  XLSX.writeFile(wb, 'template-tamu.xlsx')
}
```

**`image.ts`**

```ts
import { nanoid } from 'nanoid'
import { supabase } from './supabase'

export async function compressImage(file: File, maxSide = 1600, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Kompres gambar gagal'))), 'image/webp', quality),
  )
}

export async function uploadImage(ownerId: string, invitationId: string, file: File): Promise<string> {
  const blob = await compressImage(file)
  const path = `${ownerId}/${invitationId}/${nanoid(10)}.webp`
  const { error } = await supabase.storage
    .from('invitation-assets')
    .upload(path, blob, { contentType: 'image/webp', cacheControl: '31536000' })
  if (error) throw error
  return supabase.storage.from('invitation-assets').getPublicUrl(path).data.publicUrl
}

// Musik (mp3) diunggah langsung tanpa kompres, batas 10 MB diatur di bucket.
export async function uploadAudio(ownerId: string, invitationId: string, file: File): Promise<string> {
  const path = `${ownerId}/${invitationId}/${nanoid(10)}.mp3`
  const { error } = await supabase.storage
    .from('invitation-assets')
    .upload(path, file, { contentType: 'audio/mpeg', cacheControl: '31536000' })
  if (error) throw error
  return supabase.storage.from('invitation-assets').getPublicUrl(path).data.publicUrl
}
```

**`theme.ts`**

```ts
import type { CSSProperties } from 'react'
import type { Theme } from '@/types/sections'

const RADIUS = { none: '0', sm: '0.25rem', md: '0.75rem', lg: '1.25rem', full: '9999px' } as const

export const themeToCssVars = (t: Theme): CSSProperties =>
  ({
    '--c-primary': t.primary,
    '--c-secondary': t.secondary,
    '--c-background': t.background,
    '--c-surface': t.surface,
    '--c-text': t.text,
    '--font-heading': `'${t.fontHeading}', serif`,
    '--font-body': `'${t.fontBody}', sans-serif`,
    '--radius': RADIUS[t.radius],
  }) as CSSProperties
```

### 7.3 Routing, Auth, Guard

**`src/App.tsx`**

```tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import RequireAuth from '@/components/RequireAuth'
import LoginPage from '@/pages/admin/LoginPage'
import InvitationsPage from '@/pages/admin/InvitationsPage'
import NewInvitationPage from '@/pages/admin/NewInvitationPage'
import BuilderPage from '@/pages/admin/BuilderPage'
import GuestsPage from '@/pages/admin/GuestsPage'
import InvitationPage from '@/pages/public/InvitationPage'
import NotFound from '@/pages/NotFound'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Admin */}
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/admin" element={<Navigate to="/admin/invitations" replace />} />
        <Route path="/admin/invitations" element={<RequireAuth><InvitationsPage /></RequireAuth>} />
        <Route path="/admin/invitations/new" element={<RequireAuth><NewInvitationPage /></RequireAuth>} />
        <Route path="/admin/invitations/:id/builder" element={<RequireAuth><BuilderPage /></RequireAuth>} />
        <Route path="/admin/invitations/:id/guests" element={<RequireAuth><GuestsPage /></RequireAuth>} />

        {/* Publik */}
        <Route path="/:invSlug" element={<InvitationPage />} />
        <Route path="/:invSlug/:guestSlug" element={<InvitationPage />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}
```

**`src/hooks/useSession.ts`**

```ts
import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

export function useSession() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  return { session, loading }
}
```

**`src/components/RequireAuth.tsx`**

```tsx
import { Navigate } from 'react-router-dom'
import { useSession } from '@/hooks/useSession'

export default function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session, loading } = useSession()
  if (loading) return <div className="p-8 text-sm text-neutral-500">Memuat…</div>
  if (!session) return <Navigate to="/admin/login" replace />
  return <>{children}</>
}
```

**Login:** `supabase.auth.signInWithPassword({ email, password })`. Matikan pendaftaran publik di pengaturan Supabase Auth bila hanya dipakai sendiri, lalu buat user admin manual lewat dashboard Supabase.

### 7.4 Sistem Template dan Section

**Konsep:** isi dan tampilan dipisah. `sections` (JSON) menyimpan isi. `template_id` + `theme` menentukan tampilan. Mengganti template tidak menghapus isi.

**`src/templates/index.ts`** (gaya visual per template)

```ts
import type { SectionType } from '@/types/sections'

export interface TemplateStyle {
  /** varian default tiap section jika props.variant tidak diisi */
  variants: Partial<Record<SectionType, string>>
  /** class tambahan pada wrapper (mis. ornamen, tekstur) */
  rootClass?: string
}

export const templateStyles: Record<string, TemplateStyle> = {
  'elegant-gold':  { variants: { cover: 'center',    event: 'cards',    gallery: 'masonry' },  rootClass: 'tpl-elegant' },
  'rustic-green':  { variants: { cover: 'split',     event: 'timeline', gallery: 'grid' },     rootClass: 'tpl-rustic' },
  'minimal-white': { variants: { cover: 'fullbleed', event: 'cards',    gallery: 'carousel' }, rootClass: 'tpl-minimal' },
}

export const styleOf = (id: string): TemplateStyle =>
  templateStyles[id] ?? { variants: {} }
```

**`src/sections/registry.ts`**

```tsx
import type { LucideIcon } from 'lucide-react'
import { Image, Heart, Quote, CalendarDays, Timer, MapPin, Images, BookHeart, Gift, Sparkles, Music, Users } from 'lucide-react'
import type { SectionType, PropsOf } from '@/types/sections'
import Cover, { CoverEditor } from './Cover'
// ... import Render + Editor tiap section lainnya

export interface SectionDef<T extends SectionType = SectionType> {
  type: T
  label: string
  icon: LucideIcon
  singleton?: boolean                      // hanya boleh 1 per undangan
  defaultProps: PropsOf<T>
  Render: React.FC<{ props: PropsOf<T> }>
  Editor: React.FC<{ props: PropsOf<T>; onChange: (patch: Partial<PropsOf<T>>) => void }>
}

export const sectionRegistry: { [K in SectionType]: SectionDef<K> } = {
  cover: {
    type: 'cover', label: 'Cover', icon: Image, singleton: true,
    defaultProps: { title: 'Nama & Nama', subtitle: 'The Wedding of', date: new Date().toISOString(), photoUrl: '', variant: 'center' },
    Render: Cover, Editor: CoverEditor,
  },
  // couple: { label: 'Mempelai', icon: Users, ... },
  // quote: { label: 'Kutipan', icon: Quote, ... },
  // event: { label: 'Acara', icon: CalendarDays, ... },
  // countdown: { label: 'Hitung Mundur', icon: Timer, ... },
  // map: { label: 'Lokasi', icon: MapPin, ... },
  // gallery: { label: 'Galeri', icon: Images, ... },
  // story: { label: 'Kisah Cinta', icon: BookHeart, ... },
  // gift: { label: 'Amplop Digital', icon: Gift, ... },
  // closing: { label: 'Penutup', icon: Sparkles, ... },
  // music: { label: 'Musik', icon: Music, singleton: true, ... },
} as any
```

**Spesifikasi tiap section**

| Type | Render (publik) | Field di Editor |
|---|---|---|
| `cover` | Layar penuh, "Kepada Yth. {nama tamu}", tombol **Buka Undangan** (membuka konten + memutar musik) | title, subtitle, date, foto, varian |
| `couple` | Dua kartu mempelai (foto, nama panggilan, nama lengkap, orang tua, IG) | dua grup field `person` |
| `quote` | Teks kutipan tengah halaman + sumber | text, source |
| `event` | Kartu atau timeline untuk akad/resepsi/dll, tombol "Simpan ke Kalender" (membuat file `.ics` di browser) dan "Buka Maps" | daftar acara (tambah/hapus/urut) |
| `countdown` | Hitung mundur hari/jam/menit/detik dengan `setInterval` | targetDate, label |
| `map` | Tombol "Buka Google Maps" + iframe embed opsional | venue, address, mapsUrl, embedUrl |
| `gallery` | Grid/masonry/carousel + lightbox saat diklik | upload banyak foto, caption |
| `story` | Timeline kisah cinta | daftar item (tanggal, judul, teks) |
| `gift` | Daftar rekening dengan tombol **Salin nomor**, QRIS, alamat kado | intro, rekening, QRIS, alamat |
| `closing` | Ucapan penutup + tanda tangan | message, signature |
| `music` | Tombol musik mengambang (play/pause), autoplay setelah "Buka Undangan" | upload mp3, judul, autoplay |

**Aturan keamanan render:** tidak ada `dangerouslySetInnerHTML`. Semua teks dirender sebagai teks biasa. Link eksternal memakai `rel="noopener noreferrer" target="_blank"`. `embedUrl` hanya di-render bila diawali `https://www.google.com/maps/embed`.

### 7.5 Renderer (dipakai halaman publik dan preview builder)

**`src/components/InvitationRenderer.tsx`**

```tsx
import { createContext, useContext, useMemo, useState } from 'react'
import clsx from 'clsx'
import type { Theme, Section } from '@/types/sections'
import { themeToCssVars } from '@/lib/theme'
import { sectionRegistry, type SectionDef } from '@/sections/registry'
import { styleOf } from '@/templates'

interface Ctx {
  guestName: string | null
  opened: boolean
  open: () => void
  preview: boolean
  templateId: string
}
const InvitationCtx = createContext<Ctx>(null as never)
export const useInvitation = () => useContext(InvitationCtx)

interface Props {
  templateId: string
  theme: Theme
  sections: Section[]
  guestName?: string | null
  preview?: boolean           // true di builder: langsung terbuka, tanpa gerbang cover
}

export default function InvitationRenderer({ templateId, theme, sections, guestName = null, preview = false }: Props) {
  const [opened, setOpened] = useState(preview)
  const style = useMemo(() => themeToCssVars(theme), [theme])
  const { rootClass } = styleOf(templateId)

  // Sebelum dibuka: hanya cover yang tampil. Setelah dibuka: semua section yang visible.
  const list = sections.filter((s) => s.visible && (opened || s.type === 'cover'))

  return (
    <InvitationCtx.Provider
      value={{ guestName, opened, open: () => setOpened(true), preview, templateId }}
    >
      <div
        data-template={templateId}
        style={style}
        className={clsx('inv-root mx-auto w-full max-w-[480px] min-h-dvh', rootClass, !opened && 'overflow-hidden')}
      >
        {list.map((s) => {
          const def = sectionRegistry[s.type] as unknown as SectionDef
          return <def.Render key={s.id} props={s.props as never} />
        })}
      </div>
    </InvitationCtx.Provider>
  )
}
```

**Contoh Section Cover (`src/sections/Cover.tsx`)**

```tsx
import { useInvitation } from '@/components/InvitationRenderer'
import { styleOf } from '@/templates'
import type { PropsOf } from '@/types/sections'

export default function Cover({ props }: { props: PropsOf<'cover'> }) {
  const { guestName, open, opened, preview, templateId } = useInvitation()
  const variant = props.variant ?? styleOf(templateId).variants.cover ?? 'center'

  return (
    <section
      className="relative flex min-h-dvh flex-col items-center justify-center gap-4 p-8 text-center"
      style={props.photoUrl ? { backgroundImage: `linear-gradient(#0006,#0006),url(${props.photoUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
      data-variant={variant}
    >
      <p className="text-sm tracking-[0.3em] uppercase">{props.subtitle}</p>
      <h1 className="inv-heading text-5xl">{props.title}</h1>
      <p className="text-sm">
        {new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeZone: 'Asia/Jakarta' }).format(new Date(props.date))}
      </p>

      {guestName && (
        <div className="mt-6">
          <p className="text-xs opacity-80">Kepada Yth.</p>
          <p className="inv-heading text-2xl">{guestName}</p>
        </div>
      )}

      {!opened && !preview && (
        <button onClick={open} className="inv-btn mt-6 px-6 py-3 text-sm">Buka Undangan</button>
      )}
    </section>
  )
}
```

### 7.6 Halaman Publik

**`src/pages/public/InvitationPage.tsx`**

```tsx
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { SectionSchema } from '@/types/sections'
import type { PublicInvitation } from '@/types/db'
import InvitationRenderer from '@/components/InvitationRenderer'
import NotFound from '@/pages/NotFound'

export default function InvitationPage() {
  const { invSlug, guestSlug } = useParams()
  const [inv, setInv] = useState<PublicInvitation | null | undefined>(undefined)

  useEffect(() => {
    if (!invSlug) return
    supabase
      .rpc('get_public_invitation', { p_slug: invSlug, p_guest_slug: guestSlug ?? null })
      .then(({ data, error }) => {
        if (error || !data) return setInv(null)
        // Validasi section; yang rusak dibuang agar halaman tidak crash
        const sections = (data.sections as unknown[]).flatMap((s) => {
          const r = SectionSchema.safeParse(s)
          return r.success ? [r.data] : []
        })
        setInv({ ...data, sections })
      })
  }, [invSlug, guestSlug])

  // Tandai tamu membuka undangan (sekali per sesi tab)
  useEffect(() => {
    if (!inv || !invSlug || !guestSlug || !inv.guest_name) return
    const key = `opened:${invSlug}:${guestSlug}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    supabase.rpc('mark_guest_opened', { p_slug: invSlug, p_guest_slug: guestSlug })
  }, [inv, invSlug, guestSlug])

  if (inv === undefined) return <div className="p-8 text-center text-sm text-neutral-500">Memuat undangan…</div>
  if (inv === null) return <NotFound message="Undangan tidak ditemukan atau belum dipublikasikan." />

  return (
    <InvitationRenderer
      templateId={inv.template_id}
      theme={inv.theme}
      sections={inv.sections}
      guestName={inv.guest_name}
    />
  )
}
```

### 7.7 Page Builder

**Layout editor (tiga panel)**

```
┌───────────────┬──────────────────────────┬──────────────────────┐
│ KIRI          │ TENGAH                   │ KANAN                │
│ Daftar section│ Preview dalam frame HP   │ Editor properti      │
│ (drag, toggle,│ (InvitationRenderer      │ - section terpilih   │
│  hapus, tambah│  preview=true)           │ - tab Tema           │
│  section)     │                          │ - tab Template       │
│               │                          │ - tab SEO/Link (OG,  │
│               │                          │   slug, pesan WA)    │
├───────────────┴──────────────────────────┴──────────────────────┤
│ Bar atas: judul • status simpan • [Tamu] • [Publikasikan]        │
└──────────────────────────────────────────────────────────────────┘
```

Di layar kecil (HP admin), panel kiri dan kanan menjadi drawer; preview tetap di tengah.

**`src/stores/builderStore.ts`**

```ts
import { create } from 'zustand'
import { arrayMove } from '@dnd-kit/sortable'
import { nanoid } from 'nanoid'
import type { InvitationRow, TemplateRow } from '@/types/db'
import type { Section, SectionType, Theme, InvitationMeta } from '@/types/sections'
import { sectionRegistry } from '@/sections/registry'

export type Draft = Pick<
  InvitationRow,
  'id' | 'slug' | 'title' | 'template_id' | 'theme' | 'sections' | 'meta' | 'wa_message_template' | 'is_published' | 'event_date'
>

interface BuilderState {
  draft: Draft | null
  selectedId: string | null
  dirty: boolean
  saving: boolean
  load: (d: Draft) => void
  select: (id: string | null) => void
  reorder: (activeId: string, overId: string) => void
  toggle: (id: string) => void
  remove: (id: string) => void
  add: (type: SectionType) => void
  patchProps: (id: string, patch: Record<string, unknown>) => void
  patchTheme: (patch: Partial<Theme>) => void
  patchMeta: (patch: Partial<InvitationMeta>) => void
  patchDraft: (patch: Partial<Draft>) => void
  applyTemplate: (tpl: TemplateRow) => void
  setSaving: (v: boolean) => void
  markSaved: () => void
}

export const useBuilder = create<BuilderState>((set) => {
  const mutate = (fn: (d: Draft) => Draft) =>
    set((s) => (s.draft ? { draft: fn(s.draft), dirty: true } : s))

  return {
    draft: null, selectedId: null, dirty: false, saving: false,

    load: (draft) => set({ draft, selectedId: draft.sections[0]?.id ?? null, dirty: false }),
    select: (selectedId) => set({ selectedId }),

    reorder: (a, o) => mutate((d) => {
      const from = d.sections.findIndex((s) => s.id === a)
      const to = d.sections.findIndex((s) => s.id === o)
      return { ...d, sections: arrayMove(d.sections, from, to) }
    }),

    toggle: (id) => mutate((d) => ({
      ...d, sections: d.sections.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s)),
    })),

    remove: (id) => mutate((d) => ({ ...d, sections: d.sections.filter((s) => s.id !== id) })),

    add: (type) => mutate((d) => {
      const def = sectionRegistry[type]
      if (def.singleton && d.sections.some((s) => s.type === type)) return d
      const section = { id: nanoid(8), type, visible: true, props: structuredClone(def.defaultProps) } as Section
      return { ...d, sections: [...d.sections, section] }
    }),

    patchProps: (id, patch) => mutate((d) => ({
      ...d,
      sections: d.sections.map((s) => (s.id === id ? ({ ...s, props: { ...s.props, ...patch } } as Section) : s)),
    })),

    patchTheme: (patch) => mutate((d) => ({ ...d, theme: { ...d.theme, ...patch } })),
    patchMeta: (patch) => mutate((d) => ({ ...d, meta: { ...d.meta, ...patch } })),
    patchDraft: (patch) => mutate((d) => ({ ...d, ...patch })),

    // Ganti template: tema berganti, isi section TIDAK berubah
    applyTemplate: (tpl) => mutate((d) => ({ ...d, template_id: tpl.id, theme: tpl.default_theme })),

    setSaving: (saving) => set({ saving }),
    markSaved: () => set({ dirty: false, saving: false }),
  }
})
```

**Autosave (di `BuilderPage.tsx`)**

```tsx
useEffect(() => {
  if (!draft || !dirty) return
  const t = setTimeout(async () => {
    setSaving(true)
    const { error } = await supabase
      .from('invitations')
      .update({
        title: draft.title,
        template_id: draft.template_id,
        theme: draft.theme,
        sections: draft.sections,
        meta: draft.meta,
        wa_message_template: draft.wa_message_template,
        is_published: draft.is_published,
        event_date: draft.event_date,
        slug: draft.slug,
      })
      .eq('id', draft.id)
    if (error) { setSaving(false); toast.error(error.message) } else markSaved()
  }, 1500)
  return () => clearTimeout(t)
}, [draft, dirty])
```

**Daftar section dengan drag (dnd-kit)**

```tsx
import { DndContext, closestCenter, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

function SectionList() {
  const { draft, selectedId, select, reorder, toggle, remove } = useBuilder()
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
  )
  if (!draft) return null

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={(e) => {
        if (e.over && e.active.id !== e.over.id) reorder(String(e.active.id), String(e.over.id))
      }}
    >
      <SortableContext items={draft.sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
        {draft.sections.map((s) => (
          <SortableRow key={s.id} section={s} active={s.id === selectedId}
            onSelect={() => select(s.id)} onToggle={() => toggle(s.id)} onRemove={() => remove(s.id)} />
        ))}
      </SortableContext>
    </DndContext>
  )
}

function SortableRow({ section, active, onSelect, onToggle, onRemove }: RowProps) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: section.id })
  const def = sectionRegistry[section.type]
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
         className={clsx('flex items-center gap-2 rounded border p-2', active && 'border-black')}>
      <button {...attributes} {...listeners} aria-label="Geser">⠿</button>
      <button className="flex-1 text-left" onClick={onSelect}><def.icon size={16} /> {def.label}</button>
      <button onClick={onToggle}>{section.visible ? 'Tampil' : 'Sembunyi'}</button>
      <button onClick={onRemove} aria-label="Hapus">✕</button>
    </div>
  )
}
```

**Preview (tengah)**

```tsx
function Preview() {
  const draft = useBuilder((s) => s.draft)!
  return (
    <div className="mx-auto h-[780px] w-[390px] overflow-y-auto rounded-[2rem] border-8 border-black bg-white">
      <InvitationRenderer templateId={draft.template_id} theme={draft.theme} sections={draft.sections}
                          guestName="Nama Tamu" preview />
    </div>
  )
}
```

**Editor properti (kanan):** menampilkan `sectionRegistry[type].Editor` untuk section terpilih, dibungkus tab Tema / Template / SEO. Komponen field bersama di `src/sections/fields/`:

| Field | Fungsi |
|---|---|
| `TextField`, `TextAreaField` | input teks |
| `DateField`, `TimeField` | tanggal dan jam |
| `SelectField` | pilihan varian |
| `ColorField` | pilih warna tema |
| `ImageField` | pilih file → `uploadImage()` → simpan URL |
| `ListField` | daftar item (tambah/hapus/urut), dipakai acara, rekening, galeri, kisah |

**Tab Tema:** warna (primary, secondary, background, surface, text), font heading dan body (pilihan terbatas sesuai font yang dimuat di `index.html`), radius, ornamen.

**Tab Template:** grid kartu dari tabel `templates`. Klik → `applyTemplate(tpl)` (konfirmasi: "Tema akan diganti, isi tetap").

**Tab SEO/Link:** slug undangan (validasi regex + cek reserved + cek unik saat simpan), judul/deskripsi/gambar OG (rekomendasi gambar 1200×630), pesan WhatsApp default.

### 7.8 Membuat Undangan Baru

**`NewInvitationPage.tsx`:** ambil `templates` aktif, tampilkan kartu pilihan, lalu:

```ts
async function createInvitation(tpl: TemplateRow, title: string, slug: string) {
  const { data: { user } } = await supabase.auth.getUser()
  const sections = tpl.default_sections.map((s) => ({ ...s, id: nanoid(8) }))

  const { data, error } = await supabase
    .from('invitations')
    .insert({
      owner_id: user!.id,
      slug,
      title,
      template_id: tpl.id,
      theme: tpl.default_theme,
      sections,
      meta: { ogTitle: '', ogDescription: '', ogImage: '' },
    })
    .select('id')
    .single()

  if (error) throw error            // 23505 = slug sudah dipakai
  navigate(`/admin/invitations/${data.id}/builder`)
}
```

### 7.9 Halaman Tamu dan Kirim WA

**Fitur halaman**

- Kartu statistik: total, terkirim, dibuka (`rpc('get_guest_stats')`).
- Tombol **Download template Excel** dan **Upload Excel** (preview + daftar peringatan/error sebelum konfirmasi impor).
- Tabel tamu: nama, nomor, grup, status kirim, status dibuka, aksi (Kirim WA, Salin link, Edit, Hapus).
- Filter: grup, belum dikirim, sudah dikirim, belum dibuka. Pencarian nama.
- Tombol besar **Kirim berikutnya** (membuka tamu pertama yang belum dikirim dan punya nomor).
- Tambah tamu manual dan ekspor daftar ke Excel.

**Impor massal**

```ts
export async function importGuests(invitationId: string, rows: ParsedGuest[]) {
  const make = () =>
    rows.map((r) => ({
      invitation_id: invitationId,
      name: r.name,
      phone: r.phone,
      group_name: r.group,
      slug: guestSlug(r.name),
    }))

  const CHUNK = 500
  const payload = make()
  for (let i = 0; i < payload.length; i += CHUNK) {
    let chunk = payload.slice(i, i + CHUNK)
    for (let attempt = 0; attempt < 3; attempt++) {
      const { error } = await supabase.from('guests').insert(chunk)
      if (!error) break
      // 23505 = bentrok slug (sangat jarang) → buat ulang slug lalu coba lagi
      if (error.code === '23505' && attempt < 2) {
        chunk = chunk.map((c) => ({ ...c, slug: guestSlug(c.name) }))
        continue
      }
      throw error
    }
  }
}
```

**Kirim WA**

```tsx
async function sendTo(g: GuestRow) {
  if (!g.phone) return
  const text = fillTemplate(inv.wa_message_template, {
    nama: g.name,
    link: guestUrl(inv.slug, g.slug),
    pasangan: inv.title,
  })
  // window.open harus dipanggil langsung di dalam event klik (sebelum await) agar tidak diblokir popup blocker
  window.open(waLink(g.phone, text), '_blank', 'noopener')

  const now = new Date().toISOString()
  const { error } = await supabase.from('guests').update({ wa_sent_at: now }).eq('id', g.id)
  if (!error) setGuests((gs) => gs.map((x) => (x.id === g.id ? { ...x, wa_sent_at: now } : x)))
}

function sendNext() {
  const next = guests.find((g) => g.phone && !g.wa_sent_at)
  if (next) sendTo(next)
}
```

**Placeholder pesan WA:** `{nama}`, `{link}`, `{pasangan}`. Admin bebas menambah salam pembuka sesuai kebutuhan.

**Catatan penggunaan:** karena pengiriman memakai klik manual per tamu, risiko pemblokiran nomor jauh lebih kecil dibanding kirim otomatis massal.

---

## 8. Keamanan dan Privasi

| Risiko | Penanganan |
|---|---|
| Nomor WA tamu bocor | `guests` tidak bisa dibaca anon (RLS + `revoke`). Publik hanya lewat RPC yang mengembalikan **nama tamu saja** |
| Menebak link tamu | Slug tamu mengandung 4 karakter acak; RPC hanya mengembalikan nama untuk slug yang cocok persis |
| Orang lain mengubah data | RLS `owner_id = auth.uid()` untuk `invitations` dan `guests` |
| Upload file berbahaya | Bucket membatasi MIME (jpeg/png/webp/mp3) dan ukuran 10 MB; gambar dikompres ke WebP di browser |
| XSS dari isi undangan | Tidak memakai `dangerouslySetInnerHTML`; validasi zod; URL embed dibatasi domain Google Maps |
| Kunci rahasia bocor | Hanya anon key yang dipakai; tidak ada `service_role` di frontend/Function |
| Undangan terindeks mesin pencari | `noindex, nofollow` pada `index.html` |
| Slug bentrok dengan route sistem | Constraint `invitations_slug_reserved` + daftar `RESERVED` di Function |
| Data pribadi setelah acara | Sediakan tombol "Hapus semua tamu" dan hapus data setelah acara selesai |

---

## 9. Setup dan Deployment

### 9.1 Supabase

1. Buat project baru di Supabase.
2. Jalankan `0001_init.sql`, `0002_storage.sql`, `0003_seed_templates.sql` lewat SQL Editor (atau Supabase CLI).
3. Authentication → buat user admin (email + password). Matikan pendaftaran publik bila hanya dipakai sendiri.
4. Catat Project URL dan anon/publishable key.

### 9.2 Cloudflare Pages

1. Push repo ke GitHub, lalu Cloudflare → Workers & Pages → Create → Pages → Connect to Git.
2. Build command: `npm run build`. Output directory: `dist`.
3. Settings → Variables: isi `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`.
4. Custom domain: tambahkan domain sendiri (link undangan lebih rapi dan tepercaya).

### 9.3 Pengembangan lokal

```bash
npm install
cp .env.example .env              # untuk Vite
cp .dev.vars.example .dev.vars    # untuk wrangler
npm run dev                       # frontend saja (tanpa Function)
npm run preview:cf                # frontend + Function (uji preview OG)
```

### 9.4 Menguji preview WhatsApp

Setelah deploy, kirim satu link tamu ke chat sendiri di WhatsApp. Cek judul, deskripsi ("Kepada Yth. …"), dan gambar. Bila gambar tidak muncul, pastikan `meta.ogImage` berupa URL absolut publik dan ukurannya wajar (disarankan 1200×630, kurang dari sekitar 300 KB). Bila preview lama masih muncul, itu cache WhatsApp, uji dengan slug tamu lain.

---

## 10. Roadmap dan Skema yang Disiapkan untuk Nanti

### Fase 1: Fondasi
- Setup repo, Supabase, Cloudflare Pages.
- Login admin, buat undangan dari template.
- Halaman tamu: import Excel, Kirim WA, "Kirim berikutnya", statistik.
- Halaman publik dengan 1 template (cover, mempelai, acara, lokasi, penutup).

### Fase 2: Builder
- Store builder, daftar section dengan drag, editor properti, preview HP.
- Upload gambar/musik. Section lengkap (galeri, amplop digital, kisah, countdown, musik).
- 3 sampai 5 template dan tab Tema.

### Fase 3: Poles
- Pages Function untuk OG, tombol "Simpan ke Kalender" (.ics), lightbox galeri.
- Optimasi gambar, aksesibilitas, uji di berbagai HP.

### Nanti: RSVP dan ucapan (skema siap pakai)

```sql
-- 0004_rsvp.sql (belum dijalankan; jalankan saat RSVP dibutuhkan)
create table public.rsvps (
  id            uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_id      uuid not null references public.guests(id) on delete cascade,
  attending     boolean not null,
  pax           int not null default 1 check (pax between 0 and 20),
  message       text check (message is null or char_length(message) <= 500),
  created_at    timestamptz not null default now(),
  unique (guest_id)
);
alter table public.rsvps enable row level security;
revoke all on public.rsvps from anon;

create policy rsvps_owner_select on public.rsvps
  for select to authenticated
  using (exists (select 1 from public.invitations i
                 where i.id = rsvps.invitation_id and i.owner_id = (select auth.uid())));

-- Tamu mengirim RSVP lewat RPC security definer (validasi slug tamu), bukan insert langsung
create or replace function public.submit_rsvp(
  p_slug text, p_guest_slug text, p_attending boolean, p_pax int, p_message text
) returns void language plpgsql security definer set search_path = public as $$
declare v_guest public.guests%rowtype;
begin
  select g.* into v_guest
  from public.guests g join public.invitations i on i.id = g.invitation_id
  where i.slug = lower(p_slug) and i.is_published and g.slug = p_guest_slug;
  if not found then raise exception 'tamu tidak ditemukan'; end if;

  insert into public.rsvps (invitation_id, guest_id, attending, pax, message)
  values (v_guest.invitation_id, v_guest.id, p_attending, greatest(p_pax, 0), left(p_message, 500))
  on conflict (guest_id) do update
    set attending = excluded.attending, pax = excluded.pax, message = excluded.message;
end $$;

revoke execute on function public.submit_rsvp(text, text, boolean, int, text) from public;
grant  execute on function public.submit_rsvp(text, text, boolean, int, text) to anon, authenticated;
```

Fitur lanjutan lain: guestbook ucapan, QR check-in hari-H, kirim otomatis lewat WA gateway (butuh job antrean + jeda acak), multi-user/klien dengan paket langganan.

---

## 11. Checklist QA

- [ ] `anon` tidak bisa `select` dari `guests` dan `invitations` (coba lewat REST langsung dengan anon key).
- [ ] RPC `get_public_invitation` mengembalikan `null` untuk undangan yang belum dipublikasikan.
- [ ] Import Excel: nomor `0812…`, `+62812…`, `812…`, dan angka tanpa nol di depan semuanya menjadi `62812…`.
- [ ] Duplikat nama+nomor ditolak; baris tanpa nama dilewati; peringatan nomor kosong tampil.
- [ ] Link tamu menampilkan "Kepada Yth. {nama}" dan `opened_at` terisi setelah dibuka.
- [ ] Preview link di WhatsApp menampilkan judul, deskripsi, gambar.
- [ ] Builder: drag urutan, toggle sembunyi, hapus, tambah section, ganti template (isi tidak hilang), autosave berjalan.
- [ ] Preview builder identik dengan halaman publik di HP (tidak ada breakpoint viewport di section).
- [ ] Musik baru diputar setelah tombol "Buka Undangan" ditekan.
- [ ] Slug reserved (`admin`, `assets`, dst.) ditolak.
- [ ] Uji di Android Chrome, iOS Safari, dan koneksi lambat.
