-- =========================================================
-- 0016: CEK KETERSEDIAAN & SARAN SLUG UNDANGAN UNIK (ANTI BENTROK)
-- =========================================================

create or replace function public.check_invitation_slug(
  p_slug       text,
  p_exclude_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_clean     text;
  v_base      text;
  v_year      text := extract(year from now())::text;
  v_reserved  text[] := array[
    'admin','superadmin','share','assets','audio','images','api','login','u','static',
    'favicon','robots','functions','contoh','harga','syarat-ketentuan','kebijakan-privasi'
  ];
  v_available boolean := false;
  v_cand      text;
  v_cands     text[];
  v_alts      text[] := array[]::text[];
  v_i         int;
  v_rand      text;
begin
  if auth.uid() is null then
    raise exception 'Harus login terlebih dahulu';
  end if;

  -- Normalisasi slug dasar
  v_clean := regexp_replace(lower(trim(coalesce(p_slug, ''))), '[^a-z0-9]+', '-', 'g');
  v_clean := regexp_replace(v_clean, '^-+|-+$', '', 'g');
  v_clean := left(v_clean, 60);
  v_clean := regexp_replace(v_clean, '-+$', '', 'g');

  if char_length(v_clean) < 3 then
    v_clean := rpad(coalesce(nullif(v_clean, ''), 'undangan'), 3, 'x');
  end if;

  -- Cek apakah slug utama tersedia
  v_available := (v_clean <> all (v_reserved)) and not exists (
    select 1 from public.invitations i
    where i.slug = v_clean
      and (p_exclude_id is null or i.id <> p_exclude_id)
  );

  -- Siapkan kandidat alternatif yang tetap elegan untuk nama pasangan kembar (mis. Budi & Siti)
  v_base := left(v_clean, 44);
  v_base := regexp_replace(v_base, '-+$', '', 'g');

  v_cands := array[
    v_base || '-wedding',
    'the-wedding-of-' || left(v_base, 42),
    'nikahan-' || left(v_base, 48),
    v_base || '-' || v_year,
    v_base || '-2',
    v_base || '-3',
    v_base || '-4',
    v_base || '-5'
  ];

  foreach v_cand in array v_cands loop
    v_cand := regexp_replace(v_cand, '-+$', '', 'g');
    if char_length(v_cand) between 3 and 60
       and (v_cand <> all (v_reserved))
       and v_cand <> v_clean
       and not (v_cand = any (v_alts))
       and not exists (
         select 1 from public.invitations i
         where i.slug = v_cand
           and (p_exclude_id is null or i.id <> p_exclude_id)
       ) then
      v_alts := array_append(v_alts, v_cand);
      exit when coalesce(array_length(v_alts, 1), 0) >= 4;
    end if;
  end loop;

  -- Fallback kode pendek unik bila semua variasi populer juga sudah terpakai
  v_i := 0;
  while coalesce(array_length(v_alts, 1), 0) < 4 and v_i < 10 loop
    v_i := v_i + 1;
    v_rand := substr(translate(encode(gen_random_bytes(4), 'hex'), '01', 'ab'), 1, 4);
    v_cand := left(v_base, 54) || '-' || v_rand;
    if not (v_cand = any (v_alts)) and not exists (
      select 1 from public.invitations i where i.slug = v_cand
    ) then
      v_alts := array_append(v_alts, v_cand);
    end if;
  end loop;

  return jsonb_build_object(
    'available', v_available,
    'normalized', v_clean,
    'suggested', case when v_available then v_clean else v_alts[1] end,
    'alternatives', to_jsonb(v_alts)
  );
end $$;

revoke execute on function public.check_invitation_slug(text, uuid) from public, anon;
grant  execute on function public.check_invitation_slug(text, uuid) to authenticated;
