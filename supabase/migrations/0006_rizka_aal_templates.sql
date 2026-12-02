-- Jalankan file ini di Supabase SQL Editor untuk memperbarui template lama
-- dan menambahkan template baru 'dusty-blue' (gaya Rizka & Aal)
with base as (
  select $json$[
    {"type":"cover","visible":true,"props":{"title":"Rani & Budi","subtitle":"Undangan Pernikahan","date":"2027-01-01T10:00:00+07:00","photoUrl":"","variant":"center"}},
    {"type":"quote","visible":true,"props":{
      "greeting":"Assalamu'alaikum Warahmatullahi Wabarakatuh",
      "intro":"Dengan memohon rahmat dan ridha Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dalam acara pernikahan kami.",
      "arabicText":"وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً ۚ إِنَّ فِي ذَٰلِكَ لَآيَاتٍ لِّقَوْمٍ يَتَفَكَّرُونَ",
      "text":"Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang. Sungguh, pada yang demikian itu benar-benar terdapat tanda-tanda (kebesaran Allah) bagi kaum yang berpikir.",
      "source":"QS. Ar-Rum: 21"
    }},
    {"type":"couple","visible":true,"props":{
      "groom":{"nickname":"Budi","fullName":"Budi Santoso, S.T.","parents":"Putra Sulung dari Bapak Ahmad & Ibu Siti","photoUrl":"","instagram":""},
      "bride":{"nickname":"Rani","fullName":"Rani Rahmawati, S.Pd.","parents":"Putri Bungsu dari Bapak Hendra & Ibu Dewi","photoUrl":"","instagram":""}}},
    {"type":"event","visible":true,"props":{"variant":"cards","events":[
      {"id":"akad","label":"Akad Nikah","date":"2027-01-01","timeStart":"08:00","timeEnd":"10:00","tz":"WIB","venue":"Kediaman Mempelai Wanita","address":"Jl. Melati No. 12, Jakarta Selatan","mapsUrl":""},
      {"id":"resepsi","label":"Resepsi","date":"2027-01-01","timeStart":"11:00","timeEnd":"14:00","tz":"WIB","venue":"Kediaman Mempelai Wanita","address":"Jl. Melati No. 12, Jakarta Selatan","mapsUrl":""}]}},
    {"type":"countdown","visible":true,"props":{"targetDate":"2027-01-01T08:00:00+07:00","label":"Menuju Hari Bahagia"}},
    {"type":"map","visible":true,"props":{"venue":"Kediaman Mempelai Wanita","address":"Jl. Melati No. 12, Jakarta Selatan","mapsUrl":"","embedUrl":""}},
    {"type":"gallery","visible":true,"props":{"variant":"grid","images":[]}},
    {"type":"story","visible":false,"props":{"items":[]}},
    {"type":"gift","visible":true,"props":{"intro":"Doa restu Anda adalah hadiah terindah. Bila berkenan, Anda dapat mengirim tanda kasih melalui:","accounts":[],"qrisUrl":"","address":""}},
    {"type":"closing","visible":true,"props":{
      "message":"Merupakan kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.",
      "arabicDoa":"بَارَكَ اللهُ لَكَ وَبَارَكَ عَلَيْكَ وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ",
      "closingGreeting":"Wassalamu'alaikum Warahmatullahi Wabarakatuh",
      "signature":"Kami yang berbahagia",
      "familyNote":"Beserta keluarga besar"
    }},
    {"type":"music","visible":false,"props":{"url":"","title":"","autoplay":true}}
  ]$json$::jsonb as sections
)
insert into public.templates (id, name, description, default_theme, default_sections, sort_order)
select v.id, v.name, v.description, v.theme::jsonb, base.sections, v.sort_order
from base,
(values
  ('dusty-blue', 'Dusty Blue Floral', 'Klasik botani biru lembut & krem, terinspirasi undangan Rizka & Aal',
   '{"primary":"#4A6580","secondary":"#8FA7C4","background":"#F4EFE4","surface":"#E8EEF5","text":"#34506B","fontHeading":"Parisienne","fontBody":"Cormorant Garamond","radius":"sm","ornament":"floral"}', 1),
  ('elegant-gold', 'Elegant Gold', 'Klasik hangat dengan aksen emas dan ilustrasi peony',
   '{"primary":"#B8975A","secondary":"#8A6D3B","background":"#FBF7F0","surface":"#F4EDE1","text":"#3B3226","fontHeading":"Parisienne","fontBody":"Cormorant Garamond","radius":"md","ornament":"floral"}', 2),
  ('rustic-green', 'Rustic Green', 'Natural tenang dengan ilustrasi daun eucalyptus & sage',
   '{"primary":"#6B7F5E","secondary":"#A3B18A","background":"#F4F1EA","surface":"#E9EFE5","text":"#2F3A2A","fontHeading":"Cormorant Garamond","fontBody":"Lora","radius":"lg","ornament":"wave"}', 3),
  ('minimal-white', 'Minimal White', 'Bersih modern dengan bingkai garis arsitektural',
   '{"primary":"#222222","secondary":"#777777","background":"#FFFFFF","surface":"#F6F6F6","text":"#1A1A1A","fontHeading":"Cormorant Garamond","fontBody":"Poppins","radius":"none","ornament":"geometric"}', 4)
) as v(id, name, description, theme, sort_order)
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  default_theme = excluded.default_theme,
  default_sections = excluded.default_sections,
  sort_order = excluded.sort_order;
