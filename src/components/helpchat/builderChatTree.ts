import type { ChatNode, ChatOption } from './chatTree'
import { ADMIN_WA } from './chatTree'

export { ADMIN_WA }

export const BUILDER_CHAT_TREE: Record<string, ChatNode> = {
  start: {
    text: 'Halo! Selamat datang di Invitation Builder. Mau dibantu bikin undangannya?',
    options: [
      { label: 'Buat sendiri', next: 'self' },
      {
        label: 'Dibuatin admin (Terima Beres)',
        action: 'whatsapp',
        message: 'Halo Admin SAISFI, saya baru mulai buat undangan dan ingin dibantu layanan Terima Beres (dibuatkan admin).',
      },
    ],
  },
  self: {
    text: 'Sip, kamu bisa buat sendiri di sini. Mau ikut tur singkat biar cepat paham menu-menunya?',
    options: [
      { label: 'Ikuti tur singkat', action: 'tour' },
      { label: 'Nanti saja, saya jelajahi sendiri', next: 'self_tips' },
    ],
  },
  self_tips: {
    text: 'Tips cepat: 1) Edit bagian/section di panel kiri. 2) Cek hasilnya di preview HP. 3) Tekan Publikasikan saat sudah siap. Butuh bantuan kapan pun, chat admin ya.',
    options: [
      { label: 'Ikuti tur singkat', action: 'tour' },
      { label: 'Tanya admin via WhatsApp', action: 'whatsapp', message: 'Halo Admin SAISFI, saya butuh bantuan saat mengedit undangan di builder.' },
    ],
  },
  need_admin: {
    text: 'Tenang, admin bisa bantu. Klik tombol di bawah untuk chat WhatsApp, jelaskan kendalamu ya.',
    options: [
      { label: 'Chat admin via WhatsApp', action: 'whatsapp', message: 'Halo Admin SAISFI, saya butuh bantuan saat membuat undangan di builder.' },
    ],
  },
}

export const BUILDER_HELP_START = 'start'
