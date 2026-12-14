import { bacaHarga, tanggalHariIniWit, validasiInputHarga, type InputHargaMentah } from './validasi-harga'

const dasar: InputHargaMentah = {
  komoditasId: '1',
  provinsiId: '2',
  pasarId: '3',
  tanggal: '2026-12-13',
  harga: '13500',
}

const siangWib = new Date('2026-12-14T02:00:00.000Z')
const malamMenujuWit = new Date('2026-12-14T20:00:00.000Z')

describe('tanggalHariIniWit', () => {
  it('memakai tanggal kalender Asia/Jayapura', () => {
    expect(tanggalHariIniWit(siangWib)).toBe('2026-12-14')
    expect(tanggalHariIniWit(malamMenujuWit)).toBe('2026-12-15')
  })
})

describe('validasiInputHarga', () => {
  it('menerima isian lengkap dengan harga bulat', () => {
    const hasil = validasiInputHarga(dasar, siangWib)
    expect(hasil).toEqual({
      ok: true,
      nilai: {
        komoditasId: 1,
        provinsiId: 2,
        pasarId: 3,
        tanggal: '2026-12-13',
        harga: 13500,
      },
    })
  })

  it('menolak semua field kosong sekaligus', () => {
    const hasil = validasiInputHarga(
      { komoditasId: '', provinsiId: ' ', pasarId: '', tanggal: '', harga: '' },
      siangWib,
    )
    expect(hasil.ok).toBe(false)
    if (!hasil.ok) {
      expect(hasil.galat).toEqual({
        komoditasId: 'Pilih komoditas.',
        provinsiId: 'Pilih provinsi.',
        pasarId: 'Pilih pasar.',
        tanggal: 'Isi tanggal.',
        harga: 'Isi harga dalam rupiah.',
      })
    }
  })

  it('menolak id yang bukan bilangan bulat positif', () => {
    const hasil = validasiInputHarga({ ...dasar, komoditasId: '0', provinsiId: '1.5', pasarId: 'abc' }, siangWib)
    expect(hasil.ok).toBe(false)
    if (!hasil.ok) {
      expect(hasil.galat.komoditasId).toBe('Pilih komoditas.')
      expect(hasil.galat.provinsiId).toBe('Pilih provinsi.')
      expect(hasil.galat.pasarId).toBe('Pilih pasar.')
    }
  })

  it('menolak tanggal yang bukan kalender', () => {
    for (const tanggal of ['13-12-2026', '2026/12/13', '2026-02-31', '2026-02-29', '2026-04-31']) {
      const hasil = validasiInputHarga({ ...dasar, tanggal }, siangWib)
      expect(hasil.ok).toBe(false)
      if (!hasil.ok) expect(hasil.galat.tanggal).toBe('Tanggal tidak valid. Pilih tanggal dari kalender.')
    }
  })

  it('menerima 29 Februari pada tahun kabisat', () => {
    const hasil = validasiInputHarga({ ...dasar, tanggal: '2024-02-29' }, siangWib)
    expect(hasil.ok).toBe(true)
  })

  it('menolak tanggal setelah hari ini di WIT', () => {
    const hasil = validasiInputHarga({ ...dasar, tanggal: '2026-12-15' }, siangWib)
    expect(hasil.ok).toBe(false)
    if (!hasil.ok) expect(hasil.galat.tanggal).toBe('Tanggal tidak boleh lewat dari hari ini (waktu WIT).')
  })

  it('menerima hari ini menurut WIT, termasuk saat WIB masih kemarin', () => {
    expect(validasiInputHarga({ ...dasar, tanggal: '2026-12-14' }, siangWib).ok).toBe(true)
    expect(validasiInputHarga({ ...dasar, tanggal: '2026-12-15' }, malamMenujuWit).ok).toBe(true)
    expect(validasiInputHarga({ ...dasar, tanggal: '2026-12-16' }, malamMenujuWit).ok).toBe(false)
  })

  it('menerima tanggal hari ini tanpa jam yang disuntik', () => {
    const sekarang = new Date()
    const hasil = validasiInputHarga({ ...dasar, tanggal: tanggalHariIniWit(sekarang) }, sekarang)
    expect(hasil.ok).toBe(true)
  })
})

describe('bacaHarga', () => {
  it('menerima rupiah bulat dan titik ribuan', () => {
    expect(bacaHarga('13500')).toEqual({ ok: true, nilai: 13500 })
    expect(bacaHarga(' 13.500 ')).toEqual({ ok: true, nilai: 13500 })
    expect(bacaHarga('1.350')).toEqual({ ok: true, nilai: 1350 })
    expect(bacaHarga('13.500.000')).toEqual({ ok: true, nilai: 13500000 })
  })

  it('menolak nol, negatif, desimal, dan teks', () => {
    expect(bacaHarga('0')).toEqual({ ok: false, pesan: 'Harga harus lebih dari 0.' })
    expect(bacaHarga('0.000')).toEqual({ ok: false, pesan: 'Harga harus lebih dari 0.' })
    expect(bacaHarga('-500')).toEqual({ ok: false, pesan: 'Harga harus lebih dari 0.' })
    expect(bacaHarga('13,5')).toEqual({ ok: false, pesan: 'Harga harus bilangan bulat rupiah, tanpa desimal.' })
    expect(bacaHarga('13.50')).toEqual({ ok: false, pesan: 'Harga harus bilangan bulat rupiah, tanpa desimal.' })
    expect(bacaHarga('abc')).toEqual({
      ok: false,
      pesan: 'Harga harus bilangan bulat rupiah. Contoh: 13500 atau 13.500.',
    })
    expect(bacaHarga('013500')).toEqual({
      ok: false,
      pesan: 'Harga harus bilangan bulat rupiah. Contoh: 13500 atau 13.500.',
    })
  })

  it('menolak harga di atas batas integer Postgres', () => {
    expect(bacaHarga('2147483647')).toEqual({ ok: true, nilai: 2147483647 })
    expect(bacaHarga('2147483648').ok).toBe(false)
    expect(bacaHarga('99999999999')).toEqual({ ok: false, pesan: 'Harga terlalu besar untuk disimpan.' })
  })
})
