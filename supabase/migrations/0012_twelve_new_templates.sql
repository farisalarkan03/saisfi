-- =========================================================
-- 0012: ROMBAK TOTAL -> 12 TEMPLATE BARU SAISFI (HAPUS 4 LAMA)
-- =========================================================

-- Helper function sementara untuk membentuk default_sections lengkap (pasangan Muslim berhijab)
create or replace function pg_temp.build_default_sections(
  p_cover_variant text,
  p_event_variant text,
  p_gallery_variant text,
  p_photo_url text
) returns jsonb language sql as $$
  select jsonb_build_array(
    jsonb_build_object(
      'type', 'cover',
      'visible', true,
      'props', jsonb_build_object(
        'title', 'Rizka & Aal',
        'subtitle', 'The Wedding of',
        'date', '2026-08-22T09:00:00+07:00',
        'photoUrl', p_photo_url,
        'variant', p_cover_variant
      )
    ),
    jsonb_build_object(
      'type', 'quote',
      'visible', true,
      'props', jsonb_build_object(
        'greeting', 'Assalamu''alaikum Warahmatullahi Wabarakatuh',
        'intro', 'Dengan memohon rahmat dan ridha Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dalam acara pernikahan kami.',
        'arabicText', 'وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً ۚ إِنَّ فِي ذَٰلِكَ لَآيَاتٍ لِّقَوْمٍ يَتَفَكَّرُونَ',
        'text', 'Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.',
        'source', 'QS. Ar-Rum: 21'
      )
    ),
    jsonb_build_object(
      'type', 'couple',
      'visible', true,
      'props', jsonb_build_object(
        'bride', jsonb_build_object(
          'nickname', 'Rizka',
          'fullName', 'Rizka Amalia Putri, S.Pd.',
          'parents', 'Putri dari Bapak H. Ahmad & Ibu Hj. Siti Aminah',
          'photoUrl', '',
          'instagram', '@rizkaamalia'
        ),
        'groom', jsonb_build_object(
          'nickname', 'Aal',
          'fullName', 'Muhammad Alfarizi, S.T.',
          'parents', 'Putra dari Bapak H. Hendra & Ibu Hj. Nurhayati',
          'photoUrl', '',
          'instagram', '@alfarizi'
        )
      )
    ),
    jsonb_build_object(
      'type', 'countdown',
      'visible', true,
      'props', jsonb_build_object(
        'targetDate', '2026-08-22T09:00:00+07:00',
        'label', 'Menuju Hari Bahagia'
      )
    ),
    jsonb_build_object(
      'type', 'event',
      'visible', true,
      'props', jsonb_build_object(
        'variant', p_event_variant,
        'events', jsonb_build_array(
          jsonb_build_object(
            'id', 'akad',
            'label', 'Akad Nikah',
            'date', '2026-08-22',
            'timeStart', '08:00',
            'timeEnd', '10:00',
            'tz', 'WIB',
            'venue', 'Masjid Agung Al-Ikhlas',
            'address', 'Jl. Kemerdekaan No. 12, Jakarta Selatan',
            'mapsUrl', 'https://maps.google.com'
          ),
          jsonb_build_object(
            'id', 'resepsi',
            'label', 'Resepsi Pernikahan',
            'date', '2026-08-22',
            'timeStart', '11:00',
            'timeEnd', '14:00',
            'tz', 'WIB',
            'venue', 'Grand Ballroom Lumiere',
            'address', 'Jl. Kemerdekaan No. 12, Jakarta Selatan',
            'mapsUrl', 'https://maps.google.com'
          )
        )
      )
    ),
    jsonb_build_object(
      'type', 'map',
      'visible', true,
      'props', jsonb_build_object(
        'venue', 'Grand Ballroom Lumiere',
        'address', 'Jl. Kemerdekaan No. 12, Jakarta Selatan',
        'mapsUrl', 'https://maps.google.com',
        'embedUrl', ''
      )
    ),
    jsonb_build_object(
      'type', 'gallery',
      'visible', true,
      'props', jsonb_build_object(
        'variant', p_gallery_variant,
        'images', jsonb_build_array(
          jsonb_build_object('url', '/images/couple-ivory.jpg', 'caption', 'Momen Lamaran'),
          jsonb_build_object('url', '/images/couple-formal.jpg', 'caption', 'Prewedding')
        )
      )
    ),
    jsonb_build_object(
      'type', 'gift',
      'visible', true,
      'props', jsonb_build_object(
        'intro', 'Doa restu Anda merupakan karunia yang sangat berarti bagi kami. Apabila berkenan memberikan tanda kasih, dapat melalui:',
        'accounts', jsonb_build_array(
          jsonb_build_object('bank', 'BCA', 'number', '1234567890', 'holder', 'Rizka Amalia Putri')
        ),
        'qrisUrl', '',
        'address', 'Jl. Melati Indah No. 25, Jakarta Selatan'
      )
    ),
    jsonb_build_object(
      'type', 'rsvp',
      'visible', true,
      'props', jsonb_build_object(
        'title', 'Konfirmasi Kehadiran & Ucapan',
        'subtitle', 'Mohon konfirmasi kehadiran serta kirimkan doa terbaik Anda untuk kami.',
        'enableStickers', true,
        'maxPax', 5
      )
    ),
    jsonb_build_object(
      'type', 'closing',
      'visible', true,
      'props', jsonb_build_object(
        'message', 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.',
        'arabicDoa', 'بَارَكَ اللهُ لَكَ وَبَارَكَ عَلَيْكَ وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ',
        'closingGreeting', 'Wassalamu''alaikum Warahmatullahi Wabarakatuh',
        'signature', 'Rizka & Aal',
        'familyNote', 'Beserta keluarga besar kedua mempelai'
      )
    ),
    jsonb_build_object(
      'type', 'music',
      'visible', true,
      'props', jsonb_build_object(
        'url', '/audio/romantic-piano.m4a',
        'title', 'Romantic Piano',
        'autoplay', true
      )
    )
  );
$$;

-- 1. Insert / Upsert 12 Template Baru
insert into public.templates (id, name, description, thumbnail_url, default_theme, default_sections, is_active, sort_order) values
(
  'burgundy-editorial',
  'Burgundy Editorial',
  'Ivory hangat & burgundy wine elegan bergaya majalah editorial dengan amplop lilin.',
  '/assets/templates/floral-burgundy.png',
  '{"primary":"#5A121A","secondary":"#9E3A44","background":"#F5F1E6","surface":"#FFFFFF","text":"#2A181A","fontHeading":"Playfair Display","fontBody":"Lora","radius":"sm","ornament":"floral"}'::jsonb,
  pg_temp.build_default_sections('center', 'cards', 'masonry', '/images/couple-formal.jpg'),
  true, 1
),
(
  'velvet-maroon',
  'Royal Velvet Maroon',
  'Beludru maroon mewah berpadu krem antik, segel lilin emas, dan buket mawar klasik.',
  '/assets/templates/envelope-burgundy.png',
  '{"primary":"#D4AF6A","secondary":"#7C1D28","background":"#3B0B11","surface":"#4E121A","text":"#F7EFE6","fontHeading":"Cormorant Garamond","fontBody":"Lora","radius":"md","ornament":"floral"}'::jsonb,
  pg_temp.build_default_sections('center', 'timeline', 'carousel', '/images/couple-formal.jpg'),
  true, 2
),
(
  'wine-rose',
  'Touch of Wine Rose',
  'Perpaduan foto dramatis, mawar merah-putih romantis, dan nuansa wine yang anggun.',
  '/assets/templates/floral-burgundy.png',
  '{"primary":"#64131E","secondary":"#B97A82","background":"#FAF6F2","surface":"#FFFFFF","text":"#2B1619","fontHeading":"Playfair Display","fontBody":"Poppins","radius":"md","ornament":"floral"}'::jsonb,
  pg_temp.build_default_sections('fullbleed', 'timeline', 'grid', '/images/couple-formal.jpg'),
  true, 3
),
(
  'blush-peony',
  'Blush Pink Peony',
  'Pastel merah muda lembut dengan lengkungan peony cat air dan pita satin romantis.',
  '/assets/templates/floral-blush.png',
  '{"primary":"#7D515E","secondary":"#D9A7B5","background":"#FAF0F3","surface":"#FFFFFF","text":"#3D272E","fontHeading":"Parisienne","fontBody":"Lora","radius":"lg","ornament":"floral"}'::jsonb,
  pg_temp.build_default_sections('center', 'cards', 'masonry', '/images/couple-ivory.jpg'),
  true, 4
),
(
  'mocha-envelope',
  'Mocha Envelope',
  'Tema amplop cokelat mocha hangat, krem linen, dan bunga putih mungil minimalis.',
  '/assets/templates/envelope-mocha.png',
  '{"primary":"#7D5E4A","secondary":"#B89B86","background":"#F8F5F0","surface":"#FFFFFF","text":"#34261E","fontHeading":"Cormorant Garamond","fontBody":"Lora","radius":"sm","ornament":"floral"}'::jsonb,
  pg_temp.build_default_sections('split', 'cards', 'grid', '/images/couple-ivory.jpg'),
  true, 5
),
(
  'olive-lace',
  'Olive Vintage Lace',
  'Hijau olive tenang dengan renda putih vintage, bingkai klasik, dan aksen botani.',
  '/assets/templates/floral-white-sage.png',
  '{"primary":"#4A5440","secondary":"#9AA58E","background":"#F6F5EE","surface":"#FFFFFF","text":"#282E22","fontHeading":"Great Vibes","fontBody":"Lora","radius":"md","ornament":"wave"}'::jsonb,
  pg_temp.build_default_sections('center', 'timeline', 'masonry', '/images/couple-ivory.jpg'),
  true, 6
),
(
  'espresso-silk',
  'Espresso Satin',
  'Cokelat espresso mewah berpadu krem lembut, bingkai lengkung, dan tipografi skrip.',
  '/assets/templates/envelope-mocha.png',
  '{"primary":"#3B2316","secondary":"#A68368","background":"#FBF7F0","surface":"#FFFFFF","text":"#2B1A11","fontHeading":"Cormorant Garamond","fontBody":"Lora","radius":"lg","ornament":"wave"}'::jsonb,
  pg_temp.build_default_sections('center', 'cards', 'carousel', '/images/couple-formal.jpg'),
  true, 7
),
(
  'white-rose-sage',
  'White Rose Sage',
  'Putih porselen bersih dengan mahkota mawar putih, kartu sage lengkung, & amplop hijau.',
  '/assets/templates/floral-white-sage.png',
  '{"primary":"#4F5D4A","secondary":"#A4B09E","background":"#F8F9F7","surface":"#FFFFFF","text":"#242B22","fontHeading":"Parisienne","fontBody":"Poppins","radius":"lg","ornament":"floral"}'::jsonb,
  pg_temp.build_default_sections('center', 'timeline', 'grid', '/images/couple-ivory.jpg'),
  true, 8
),
(
  'botanical-lily',
  'Botanical Lily Lace',
  'Bingkai oval renda vintage, bunga lili putih elegan, dan hijau hutan yang syahdu.',
  '/assets/templates/floral-white-sage.png',
  '{"primary":"#4A5A42","secondary":"#9CA894","background":"#F7F3E8","surface":"#FFFFFF","text":"#262E22","fontHeading":"Great Vibes","fontBody":"Lora","radius":"md","ornament":"floral"}'::jsonb,
  pg_temp.build_default_sections('split', 'timeline', 'masonry', '/images/couple-ivory.jpg'),
  true, 9
),
(
  'castle-garden',
  'Chateau Garden',
  'Putih gading bersih dengan bingkai daun olive cat air, nuansa taman klasik & segel lilin.',
  '/assets/templates/envelope-sage.png',
  '{"primary":"#717854","secondary":"#B4BA9B","background":"#FAF9F5","surface":"#FFFFFF","text":"#2D3022","fontHeading":"Playfair Display","fontBody":"Lora","radius":"sm","ornament":"geometric"}'::jsonb,
  pg_temp.build_default_sections('center', 'cards', 'grid', '/images/couple-ivory.jpg'),
  true, 10
),
(
  'sage-peach',
  'Sage & Peach Blossom',
  'Kombinasi hijau sage lembut, bunga mawar peach-krem, dan amplop bersegel emas.',
  '/assets/templates/floral-peach.png',
  '{"primary":"#728870","secondary":"#E3A486","background":"#FAF5F2","surface":"#FFFFFF","text":"#2C352B","fontHeading":"Parisienne","fontBody":"Poppins","radius":"md","ornament":"floral"}'::jsonb,
  pg_temp.build_default_sections('center', 'timeline', 'masonry', '/images/couple-ivory.jpg'),
  true, 11
),
(
  'terracotta-amber',
  'Terracotta Envelope',
  'Amplop terracotta karamel hangat dengan segel lilin krem dan ranting bunga persik.',
  '/assets/templates/envelope-terracotta.png',
  '{"primary":"#B86E38","secondary":"#E2A472","background":"#FFFDF9","surface":"#FAF4EC","text":"#382214","fontHeading":"Cormorant Garamond","fontBody":"Lora","radius":"md","ornament":"floral"}'::jsonb,
  pg_temp.build_default_sections('center', 'timeline', 'carousel', '/images/couple-ivory.jpg'),
  true, 12
)
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  thumbnail_url = excluded.thumbnail_url,
  default_theme = excluded.default_theme,
  default_sections = excluded.default_sections,
  is_active = true,
  sort_order = excluded.sort_order;

-- 2. Migrasikan undangan lama yang memakai 4 template lama agar tidak bentrok foreign key
update public.invitations set template_id = 'white-rose-sage' where template_id = 'dusty-blue';
update public.invitations set template_id = 'velvet-maroon'   where template_id = 'elegant-gold';
update public.invitations set template_id = 'olive-lace'      where template_id = 'rustic-green';
update public.invitations set template_id = 'castle-garden'   where template_id = 'minimal-white';

-- 3. Hapus 4 template lama secara permanen
delete from public.templates
where id in ('dusty-blue', 'elegant-gold', 'rustic-green', 'minimal-white');
