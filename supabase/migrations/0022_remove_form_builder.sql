-- 0022_remove_form_builder.sql
-- Hapus tabel & RPC Form Builder / Form Database karena SAISFI berfokus penuh pada Invitation & Page Builder.

drop function if exists public.submit_custom_form(text, jsonb);
drop function if exists public.get_public_custom_form(text);
drop function if exists public.check_custom_form_slug(text, uuid);

drop table if exists public.custom_form_submissions cascade;
drop table if exists public.custom_forms cascade;
