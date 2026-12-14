import { formatPersen, formatRupiah, formatTanggal } from './format'

describe('formatRupiah', () => {
  it('memformat angka ke Rupiah tanpa desimal', () => {
    expect(formatRupiah(13500).replace(/\s/g, ' ')).toBe('Rp 13.500')
  })
})

describe('formatPersen', () => {
  it('memakai koma desimal', () => {
    expect(formatPersen(2.1)).toBe('2,1%')
    expect(formatPersen(10)).toBe('10,0%')
  })
})

describe('formatTanggal', () => {
  it('menulis tanggal singkat', () => {
    expect(formatTanggal('2026-12-13')).toBe('13 Des 2026')
  })
})
