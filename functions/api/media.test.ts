type ExpectResult = {
  toBe(expected: unknown): void
  toBeNull(): void
}
type VitestModule = {
  describe: (name: string, fn: () => void) => void
  it: (name: string, fn: () => void) => void
  expect: (actual: unknown) => ExpectResult
}

const vitestPkg = 'vitest'
const { describe, expect, it } = (await import(/* @vite-ignore */ vitestPkg)) as VitestModule
import { detectAudioFormat, detectImageFormat } from './media'

function asciiBytes(text: string): Uint8Array {
  return new TextEncoder().encode(text)
}

describe('detectImageFormat', () => {
  it('detects PNG magic bytes', () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00])
    expect(detectImageFormat(png)).toBe('png')
  })

  it('detects JPEG magic bytes', () => {
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10])
    expect(detectImageFormat(jpg)).toBe('jpg')
  })

  it('detects WebP magic bytes (RIFF....WEBP)', () => {
    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, // RIFF
      0x24, 0x00, 0x00, 0x00, // size
      0x57, 0x45, 0x42, 0x50, // WEBP
      0x56, 0x50, 0x38, 0x20,
    ])
    expect(detectImageFormat(webp)).toBe('webp')
  })

  it('returns null for spoofed HTML or plain text', () => {
    expect(detectImageFormat(asciiBytes('<!DOCTYPE html><html></html>'))).toBeNull()
    expect(detectImageFormat(asciiBytes('<svg onload="alert(1)">'))).toBeNull()
    expect(detectImageFormat(asciiBytes('plain text payload'))).toBeNull()
  })

  it('returns null for empty, truncated, or audio bytes', () => {
    expect(detectImageFormat(new Uint8Array([]))).toBeNull()
    expect(detectImageFormat(new Uint8Array([0x89, 0x50, 0x4e]))).toBeNull()
    expect(detectImageFormat(asciiBytes('RIFF\x00\x00\x00\x00WAVE'))).toBeNull()
  })
})

describe('detectAudioFormat', () => {
  it('detects OGG magic bytes', () => {
    const ogg = new Uint8Array([0x4f, 0x67, 0x67, 0x53, 0x00, 0x02])
    expect(detectAudioFormat(ogg)).toBe('ogg')
  })

  it('detects WAV magic bytes (RIFF....WAVE)', () => {
    const wav = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, // RIFF
      0x24, 0x00, 0x00, 0x00, // size
      0x57, 0x41, 0x56, 0x45, // WAVE
      0x66, 0x6d, 0x74, 0x20,
    ])
    expect(detectAudioFormat(wav)).toBe('wav')
  })

  it('detects M4A magic bytes (ftyp at offset 4..7)', () => {
    const m4a = new Uint8Array([
      0x00, 0x00, 0x00, 0x20,
      0x66, 0x74, 0x79, 0x70, // ftyp
      0x4d, 0x34, 0x41, 0x20, // M4A
    ])
    expect(detectAudioFormat(m4a)).toBe('m4a')
  })

  it('detects MP3 with ID3 header or MPEG frame sync', () => {
    expect(detectAudioFormat(new Uint8Array([0x49, 0x44, 0x33, 0x03, 0x00]))).toBe('mp3')
    expect(detectAudioFormat(new Uint8Array([0xff, 0xfb, 0x90, 0x64]))).toBe('mp3')
    expect(detectAudioFormat(new Uint8Array([0xff, 0xf3, 0x80, 0x00]))).toBe('mp3')
    expect(detectAudioFormat(new Uint8Array([0xff, 0xf2, 0x80, 0x00]))).toBe('mp3')
    expect(detectAudioFormat(new Uint8Array([0xff, 0xe3, 0x80, 0x00]))).toBe('mp3')
  })

  it('returns null for spoofed HTML or plain text', () => {
    expect(detectAudioFormat(asciiBytes('<html><script>alert(1)</script></html>'))).toBeNull()
    expect(detectAudioFormat(asciiBytes('not an audio file'))).toBeNull()
  })

  it('returns null for empty, truncated, or image bytes', () => {
    expect(detectAudioFormat(new Uint8Array([]))).toBeNull()
    expect(detectAudioFormat(new Uint8Array([0xff]))).toBeNull()
    expect(detectAudioFormat(asciiBytes('RIFF\x00\x00\x00\x00WEBP'))).toBeNull()
  })
})
