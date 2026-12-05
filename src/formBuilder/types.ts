export type FormFieldType =
  | 'section'
  | 'text'
  | 'textarea'
  | 'email'
  | 'phone'
  | 'number'
  | 'date'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'image'
  | 'file'

export type FormStatusTag = 'Baru' | 'Diproses' | 'Selesai' | 'Ditolak'

export const STATUS_TAGS: FormStatusTag[] = ['Baru', 'Diproses', 'Selesai', 'Ditolak']

export const STATUS_TAG_STYLES: Record<FormStatusTag, string> = {
  Baru: 'bg-sky-100 text-sky-800 border-sky-200',
  Diproses: 'bg-amber-100 text-amber-800 border-amber-200',
  Selesai: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Ditolak: 'bg-rose-100 text-rose-700 border-rose-200',
}

export interface FormFieldDef {
  id: string
  label: string
  type: FormFieldType
  placeholder?: string
  required?: boolean
  options?: string[]
  width?: 'half' | 'full'
}

export interface FormSettings {
  submitLabel?: string
  successMessage?: string
  accentColor?: string
  googleSheetWebhookUrl?: string
  autoSyncSheet?: boolean
}

export interface CustomFormRow {
  id: string
  owner_id: string
  title: string
  slug: string
  description: string
  status: 'draft' | 'published' | 'closed'
  fields: FormFieldDef[]
  settings: FormSettings
  submission_count: number
  created_at: string
  updated_at: string
}

export interface CustomFormSubmissionRow {
  id: string
  form_id: string
  status_tag: FormStatusTag
  data: Record<string, string>
  notes: string
  created_at: string
  updated_at: string
}

export const FIELD_TYPE_LABELS: Record<FormFieldType, string> = {
  section: 'Pembatas Bagian',
  text: 'Teks Singkat',
  textarea: 'Paragraf / Alamat',
  email: 'Email',
  phone: 'Nomor WhatsApp',
  number: 'Angka',
  date: 'Tanggal',
  select: 'Dropdown Pilihan',
  radio: 'Pilihan Tunggal',
  checkbox: 'Centang (Ya/Tidak)',
  image: 'Upload Gambar (R2)',
  file: 'Upload File / PDF (R2)',
}

export const DEFAULT_FIELD_WIDTH: Record<FormFieldType, 'half' | 'full'> = {
  section: 'full',
  text: 'half',
  textarea: 'full',
  email: 'half',
  phone: 'half',
  number: 'half',
  date: 'half',
  select: 'half',
  radio: 'half',
  checkbox: 'half',
  image: 'half',
  file: 'half',
}

export interface FormPreset {
  id: string
  name: string
  description: string
  title: string
  formDescription: string
  fields: FormFieldDef[]
  settings: FormSettings
}

export const FORM_PRESETS: FormPreset[] = [
  {
    id: 'blank',
    name: 'Formulir Kosong',
    description: 'Mulai dari awal dengan field Nama & Nomor WhatsApp.',
    title: 'Formulir Baru',
    formDescription: 'Silakan isi data di bawah ini dengan lengkap.',
    fields: [
      { id: 'f_nama', label: 'Nama Lengkap', type: 'text', placeholder: 'Masukkan nama Anda', required: true },
      { id: 'f_wa', label: 'Nomor WhatsApp', type: 'phone', placeholder: '0812xxxxxxxx', required: true },
    ],
    settings: {
      submitLabel: 'Kirim Data',
      successMessage: 'Terima kasih! Data Anda sudah kami terima.',
      accentColor: '#1E7AD2',
    },
  },
  {
    id: 'event',
    name: 'Pendaftaran Event / Seminar',
    description: 'Cocok untuk registrasi peserta workshop, webinar, atau gathering.',
    title: 'Pendaftaran Peserta Event',
    formDescription: 'Daftarkan diri Anda sekarang. Konfirmasi tiket akan dikirim via WhatsApp.',
    fields: [
      { id: 'f_nama', label: 'Nama Lengkap', type: 'text', placeholder: 'Budi Santoso', required: true },
      { id: 'f_wa', label: 'Nomor WhatsApp', type: 'phone', placeholder: '0812xxxxxxxx', required: true },
      { id: 'f_email', label: 'Email Aktif', type: 'email', placeholder: 'budi@email.com', required: true },
      {
        id: 'f_sesi',
        label: 'Pilih Sesi',
        type: 'select',
        options: ['Sesi Pagi (09.00 WIB)', 'Sesi Siang (13.00 WIB)', 'Online Zoom'],
        required: true,
      },
      { id: 'f_catatan', label: 'Pertanyaan / Catatan', type: 'textarea', placeholder: 'Opsional', required: false },
    ],
    settings: {
      submitLabel: 'Daftar Sekarang',
      successMessage: 'Pendaftaran berhasil! Tim kami akan menghubungi Anda melalui WhatsApp.',
      accentColor: '#1E7AD2',
    },
  },
  {
    id: 'lead',
    name: 'Lead Bisnis & Konsultasi',
    description: 'Kumpulkan calon klien untuk agency, jasa kreatif, atau vendor.',
    title: 'Konsultasi Project Baru',
    formDescription: 'Ceritakan kebutuhan Anda dan tim kami akan segera menghubungi dalam 1x24 jam.',
    fields: [
      { id: 'f_nama', label: 'Nama / Brand', type: 'text', placeholder: 'Nama Anda atau Perusahaan', required: true },
      { id: 'f_wa', label: 'Nomor WhatsApp', type: 'phone', placeholder: '0812xxxxxxxx', required: true },
      {
        id: 'f_layanan',
        label: 'Layanan yang Dibutuhkan',
        type: 'radio',
        options: ['Website & Landing Page', 'Konten Sosial Media', 'Undangan Digital Custom'],
        required: true,
      },
      { id: 'f_budget', label: 'Estimasi Budget', type: 'select', options: ['< Rp 1 Juta', 'Rp 1 - 5 Juta', '> Rp 5 Juta'], required: false },
      { id: 'f_brief', label: 'Ringkasan Kebutuhan', type: 'textarea', placeholder: 'Jelaskan singkat tujuan project Anda', required: true },
    ],
    settings: {
      submitLabel: 'Kirim Permintaan',
      successMessage: 'Terima kasih! Konsultasi Anda telah tercatat di sistem kami.',
      accentColor: '#111315',
    },
  },
  {
    id: 'preorder',
    name: 'Pre-Order Produk / Merchandise',
    description: 'Catat pesanan, varian, jumlah, dan alamat pengiriman secara rapi.',
    title: 'Form Pre-Order Produk',
    formDescription: 'Isi detail pesanan Anda dengan benar untuk diproses oleh tim kami.',
    fields: [
      { id: 'f_nama', label: 'Nama Penerima', type: 'text', placeholder: 'Nama lengkap penerima', required: true },
      { id: 'f_wa', label: 'Nomor WhatsApp', type: 'phone', placeholder: '0812xxxxxxxx', required: true },
      { id: 'f_varian', label: 'Pilihan Varian', type: 'select', options: ['Paket Reguler', 'Paket Bundling', 'Edisi Terbatas'], required: true },
      { id: 'f_qty', label: 'Jumlah Pesanan', type: 'number', placeholder: '1', required: true },
      { id: 'f_alamat', label: 'Alamat Pengiriman Lengkap', type: 'textarea', placeholder: 'Jalan, Kecamatan, Kota, Kode Pos', required: true },
    ],
    settings: {
      submitLabel: 'Buat Pesanan',
      successMessage: 'Pesanan Anda tercatat! Admin kami akan mengirim detail pembayaran via WhatsApp.',
      accentColor: '#059669',
    },
  },
]

export const GOOGLE_APPS_SCRIPT_TEMPLATE = `// Tempel kode ini di Google Sheet -> Extensions -> Apps Script -> Deploy as Web App (Anyone)
function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var payload = JSON.parse(e.postData.contents);
  var fields = payload.fields || [];
  var rows = payload.rows || [];

  // Buat header otomatis jika baris 1 masih kosong
  if (sheet.getLastRow() === 0) {
    var headers = ['ID', 'Waktu', 'Status', 'Catatan'].concat(fields);
    sheet.appendRow(headers);
  }

  var existingHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var existingIds = {};
  if (sheet.getLastRow() > 1) {
    var idCol = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < idCol.length; i++) existingIds[String(idCol[i][0])] = i + 2;
  }

  for (var r = 0; r < rows.length; r++) {
    var item = rows[r];
    var rowVals = [
      item.id || '',
      item.created_at || new Date().toISOString(),
      item.status_tag || 'Baru',
      item.notes || ''
    ];
    for (var c = 4; c < existingHeaders.length; c++) {
      var key = existingHeaders[c];
      rowVals.push((item.data && item.data[key] !== undefined) ? String(item.data[key]) : '');
    }
    if (existingIds[item.id]) {
      sheet.getRange(existingIds[item.id], 1, 1, rowVals.length).setValues([rowVals]);
    } else {
      sheet.appendRow(rowVals);
    }
  }

  return ContentService.createTextOutput(JSON.stringify({ ok: true, count: rows.length }))
    .setMimeType(ContentService.MimeType.JSON);
}`
