import { describe, expect, it } from 'vitest'
import {
  isSafeHttpOrRelativeUrl,
  neutralizeSpreadsheetCell,
  safeExternalUrl,
  safeYouTubeEmbedUrl,
} from './safeUrl'

describe('safeUrl security helpers', () => {
  it('allows safe http/https/relative URLs and rejects unsafe schemes', () => {
    expect(isSafeHttpOrRelativeUrl('https://maps.google.com/?q=Jakarta')).toBe(true)
    expect(isSafeHttpOrRelativeUrl('/images/couple.jpg')).toBe(true)
    expect(isSafeHttpOrRelativeUrl('')).toBe(true)

    expect(isSafeHttpOrRelativeUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeHttpOrRelativeUrl('data:text/html,<script>alert(1)</script>')).toBe(false)
    expect(isSafeHttpOrRelativeUrl('//evil.example/phish')).toBe(false)

    expect(safeExternalUrl('javascript:void(0)')).toBeNull()
    expect(safeExternalUrl('https://maps.google.com/')).toBe('https://maps.google.com/')
  })

  it('strictly validates YouTube embed URLs and rejects lookalike hostnames', () => {
    expect(safeYouTubeEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(
      'https://www.youtube.com/embed/dQw4w9WgXcQ',
    )
    expect(safeYouTubeEmbedUrl('https://youtu.be/dQw4w9WgXcQ')).toBe(
      'https://www.youtube.com/embed/dQw4w9WgXcQ',
    )
    expect(safeYouTubeEmbedUrl('https://www.youtube.com/live/dQw4w9WgXcQ')).toBe(
      'https://www.youtube.com/embed/dQw4w9WgXcQ',
    )

    // Reject lookalike domains & non-https & invalid IDs
    expect(safeYouTubeEmbedUrl('https://youtube.com.evil.example/embed/dQw4w9WgXcQ')).toBeNull()
    expect(safeYouTubeEmbedUrl('http://www.youtube.com/embed/dQw4w9WgXcQ')).toBeNull()
    expect(safeYouTubeEmbedUrl('https://www.youtube.com/embed/../../evil')).toBeNull()
  })

  it('neutralizes spreadsheet formula prefixes', () => {
    expect(neutralizeSpreadsheetCell('=SUM(A1:A5)')).toBe("'=SUM(A1:A5)")
    expect(neutralizeSpreadsheetCell('+1234')).toBe("'+1234")
    expect(neutralizeSpreadsheetCell('-cmd')).toBe("'-cmd")
    expect(neutralizeSpreadsheetCell('@admin')).toBe("'@admin")
    expect(neutralizeSpreadsheetCell('Budi Santoso')).toBe('Budi Santoso')
  })
})
