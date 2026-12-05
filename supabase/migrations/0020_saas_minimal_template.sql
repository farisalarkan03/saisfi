-- 0020_saas_minimal_template.sql
-- Tambah template undangan baru: Obsidian Violet Minimal (Clean & Minimalist SaaS-inspired)

insert into public.templates (
  id,
  name,
  description,
  thumbnail_url,
  default_theme,
  default_sections,
  is_active,
  sort_order
)
values (
  'saas-minimal',
  'Obsidian Violet Minimal',
  'Minimalis modern berlatar putih-lavender bersih, kartu obsidian kontras, aksen ungu elektrik, dan tipografi sans-serif tajam.',
  '/images/couple-ivory.jpg',
  '{"primary":"#6D28D9","secondary":"#0F1123","background":"#F7F6FB","surface":"#FFFFFF","text":"#0F111A","fontHeading":"Plus Jakarta Sans","fontBody":"Inter","radius":"lg","ornament":"geometric"}'::jsonb,
  jsonb_build_array(
    jsonb_build_object(
      'type', 'cover',
      'visible', true,
      'props', jsonb_build_object(
        'title', 'Rizka & Aal',
        'subtitle', 'The Wedding of',
        'date', '2026-08-22T09:00:00+07:00',
        'photoUrl', '/images/couple-ivory.jpg',
        'variant', 'split'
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
        'variant', 'cards',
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
        'variant', 'grid',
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
    )
  ),
  true,
  13
)
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  thumbnail_url = excluded.thumbnail_url,
  default_theme = excluded.default_theme,
  default_sections = excluded.default_sections,
  is_active = true,
  sort_order = excluded.sort_order;
