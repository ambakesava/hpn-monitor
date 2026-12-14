import { jalankanHapus, kunciNama, pesanGagalKelola, validasiKomoditas, validasiPasar } from './kelola'

const komoditas = [
  { id: 1, nama: 'Beras Medium' },
  { id: 2, nama: 'Gula Pasir' },
]

const pasar = [
  { id: 4, nama: 'Pasar uji', provinsi_id: 1 },
  { id: 5, nama: 'Pasar uji', provinsi_id: 2 },
]

describe('validasiKomoditas', () => {
  it('menerima nama dan satuan yang belum dipakai', () => {
    expect(validasiKomoditas({ nama: ' Kedelai ', satuan: ' kg ' }, komoditas)).toEqual({
      ok: true,
      nilai: { nama: 'Kedelai', satuan: 'kg' },
    })
  })

  it('menolak nama kosong, satuan kosong, dan duplikat tanpa membedakan huruf', () => {
    expect(validasiKomoditas({ nama: '  ', satuan: '' }, komoditas)).toEqual({
      ok: false,
      galat: { nama: 'Isi nama komoditas.', satuan: 'Isi satuan, misalnya kg atau liter.' },
    })
    const duplikat = validasiKomoditas({ nama: ' beras medium ', satuan: 'kg' }, komoditas)
    expect(duplikat.ok).toBe(false)
    if (!duplikat.ok) expect(duplikat.galat.nama).toBe('Nama ini sudah dipakai. Gunakan nama lain.')
  })

  it('mengizinkan nama yang sama saat mengubah baris itu sendiri', () => {
    expect(validasiKomoditas({ nama: 'Beras Medium', satuan: 'kg' }, komoditas, 1).ok).toBe(true)
  })
})

describe('validasiPasar', () => {
  it('menolak nama kosong dan provinsi kosong', () => {
    const hasil = validasiPasar({ nama: '', provinsiId: '', kota: '' }, pasar)
    expect(hasil.ok).toBe(false)
    if (!hasil.ok) {
      expect(hasil.galat.nama).toBe('Isi nama pasar.')
      expect(hasil.galat.provinsiId).toBe('Pilih provinsi.')
    }
  })

  it('menolak duplikat hanya di provinsi yang sama', () => {
    const sama = validasiPasar({ nama: 'pasar uji', provinsiId: '1', kota: '' }, pasar)
    expect(sama.ok).toBe(false)
    if (!sama.ok) expect(sama.galat.nama).toBe('Nama pasar ini sudah ada di provinsi yang sama.')

    expect(validasiPasar({ nama: 'Pasar baru', provinsiId: '1', kota: '  ' }, pasar)).toEqual({
      ok: true,
      nilai: { nama: 'Pasar baru', provinsiId: 1, kota: null },
    })
  })

  it('mengizinkan nama yang sama di provinsi lain dan saat ubah', () => {
    expect(validasiPasar({ nama: 'Pasar uji', provinsiId: '2', kota: 'Kota uji' }, pasar, 5)).toEqual({
      ok: true,
      nilai: { nama: 'Pasar uji', provinsiId: 2, kota: 'Kota uji' },
    })
  })
})

describe('kunciNama', () => {
  it('mengabaikan spasi tepi dan huruf besar', () => {
    expect(kunciNama('  Beras Medium ')).toBe(kunciNama('beras medium'))
  })
})

describe('jalankanHapus', () => {
  it('tidak memanggil hapus bila belum dikonfirmasi', async () => {
    const hapus = vi.fn(async () => undefined)
    await expect(jalankanHapus(false, hapus)).resolves.toEqual({
      ok: false,
      pesan: 'Penghapusan dibatalkan.',
    })
    expect(hapus).not.toHaveBeenCalled()
  })

  it('menghapus setelah konfirmasi', async () => {
    const hapus = vi.fn(async () => undefined)
    await expect(jalankanHapus(true, hapus)).resolves.toEqual({ ok: true })
    expect(hapus).toHaveBeenCalledOnce()
  })

  it('menjelaskan gagal hapus karena data masih dipakai atau database kosong', async () => {
    expect(pesanGagalKelola({ code: '23503' })).toBe('Data ini masih dipakai harga, jadi belum bisa dihapus.')
    const masihDipakai = vi.fn(async () => {
      throw { code: '23503', message: 'violates foreign key constraint' }
    })
    await expect(jalankanHapus(true, masihDipakai)).resolves.toEqual({
      ok: false,
      pesan: 'Data ini masih dipakai harga, jadi belum bisa dihapus.',
    })

    const tanpaDatabase = vi.fn(async () => {
      throw { code: 'KONEKSI_KOSONG', message: 'Database belum terhubung' }
    })
    await expect(jalankanHapus(true, tanpaDatabase)).resolves.toEqual({
      ok: false,
      pesan: 'Perubahan belum tersimpan. Database belum terhubung.',
    })
  })
})
