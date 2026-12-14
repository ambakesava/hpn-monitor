import contohCsv from '../../public/contoh-import.csv?raw'
import { komoditas, provinsi } from '../mocks/harga'
import { parseCsv, simpanBarisValid, validasiCsv, type KonteksImpor } from './impor-csv'

const konteks: KonteksImpor = {
  komoditas,
  provinsi,
  pasar: [{ id: 9, nama: 'Pasar uji', provinsi_id: 1 }],
  sekarang: new Date('2026-12-14T03:00:00.000Z'),
}

const header = 'tanggal,provinsi,komoditas,pasar,harga'

describe('parseCsv', () => {
  it('memecah koma di dalam kutip dan kutip ganda', () => {
    expect(parseCsv('a,b\n"Jakarta, Pusat","kata ""kutip"""\n')).toEqual([
      ['a', 'b'],
      ['Jakarta, Pusat', 'kata "kutip"'],
    ])
  })

  it('mengabaikan baris kosong dan BOM', () => {
    expect(parseCsv('\uFEFFtanggal,harga\n\n2026-12-01,1000\r\n')).toEqual([
      ['tanggal', 'harga'],
      ['2026-12-01', '1000'],
    ])
  })
})

describe('validasiCsv', () => {
  it('menolak file kosong dan header yang tidak lengkap', () => {
    expect(validasiCsv('   ', konteks).galatFile).toBe('File CSV kosong.')
    expect(validasiCsv('nama,harga\nBeras,1', konteks).galatFile).toMatch(/kolom tanggal, provinsi, komoditas, dan harga/)
  })

  it('menerima baris lengkap dan menandai baris yang rusak tanpa menggagalkan yang lain', () => {
    const csv = [
      header,
      '2026-12-07,DKI Jakarta,Beras Medium,Pasar uji,13.500',
      '2026-12-07,DKI Jakarta,Beras Medium,,0',
      '2099-01-01,Tidak Ada,Kedelai,,1000',
      '2026-02-31,Bali,Gula Pasir,,18025',
      '2026-12-07,bali, gula pasir ,,18025',
    ].join('\n')

    const hasil = validasiCsv(csv, konteks)
    expect(hasil.galatFile).toBeUndefined()
    expect(hasil.baris.map((item) => item.ok)).toEqual([true, false, false, false, true])
    expect(hasil.baris[0].nilai).toEqual({
      komoditasId: 1,
      provinsiId: 1,
      pasarId: 9,
      tanggal: '2026-12-07',
      harga: 13500,
    })
    expect(hasil.baris[1].alasan).toContain('Harga harus lebih dari 0.')
    expect(hasil.baris[2].alasan).toEqual(
      expect.arrayContaining([
        'Provinsi tidak dikenal.',
        'Komoditas tidak dikenal.',
        'Tanggal tidak boleh lewat dari hari ini (waktu WIT).',
      ]),
    )
    expect(hasil.baris[3].alasan).toContain('Tanggal tidak valid. Pakai format YYYY-MM-DD.')
    expect(hasil.baris[4].nilai).toMatchObject({ provinsiId: 4, komoditasId: 5, pasarId: null, harga: 18025 })
  })

  it('menolak pasar yang tidak berada di provinsi baris itu', () => {
    const csv = `${header}\n2026-12-07,Bali,Gula Pasir,Pasar uji,18025`
    const hasil = validasiCsv(csv, konteks)
    expect(hasil.baris[0].ok).toBe(false)
    expect(hasil.baris[0].alasan).toContain('Pasar tidak ada di provinsi itu.')
  })

  it('contoh di public/ bisa divalidasi dengan data mock', () => {
    const csv = contohCsv
    const hasil = validasiCsv(csv, { ...konteks, pasar: [] })
    expect(hasil.galatFile).toBeUndefined()
    expect(hasil.baris.every((item) => item.ok)).toBe(true)
    expect(hasil.baris).toHaveLength(2)
  })
})

describe('simpanBarisValid', () => {
  it('hanya menyimpan baris valid dan melaporkan gagal simpan', async () => {
    const csv = `${header}\n2026-12-07,DKI Jakarta,Beras Medium,,12690\n2026-12-07,DKI Jakarta,Beras Medium,,0`
    const { baris } = validasiCsv(csv, konteks)
    const simpan = vi.fn(async () => {
      throw { code: 'KONEKSI_KOSONG', message: 'Database belum terhubung' }
    })
    const hasil = await simpanBarisValid(baris, simpan)
    expect(simpan).toHaveBeenCalledOnce()
    expect(simpan).toHaveBeenCalledWith(baris[0].nilai)
    expect(hasil).toEqual({
      tersimpan: 0,
      gagal: [{ nomor: 2, pesan: 'Harga belum tersimpan. Database belum terhubung.' }],
    })
  })
})
