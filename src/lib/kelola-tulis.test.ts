import { hapusKomoditas, hapusPasar, ubahKomoditas, ubahPasar } from './api'
import { pesanDariKesalahan } from './kelola'

const jawaban = vi.hoisted(() => ({
  data: [] as { id: number }[] | null,
  error: null as { code?: string; message?: string } | null,
}))

vi.mock('./supabase', () => ({
  supabase: {
    from: () => ({
      update: () => ({
        eq: () => ({
          select: () => Promise.resolve({ data: jawaban.data, error: jawaban.error }),
        }),
      }),
      delete: () => ({
        eq: () => ({
          select: () => Promise.resolve({ data: jawaban.data, error: jawaban.error }),
        }),
      }),
    }),
  },
}))

const pesanIzin = 'Perubahan belum tersimpan. Masuk sebagai admin yang sudah punya profil, lalu coba lagi.'

const operasi = [
  ['ubah komoditas', () => ubahKomoditas(1, { nama: 'Beras Medium', satuan: 'kg' })],
  ['hapus komoditas', () => hapusKomoditas(1)],
  ['ubah pasar', () => ubahPasar(1, { nama: 'Pasar uji', provinsiId: 1, kota: null })],
  ['hapus pasar', () => hapusPasar(1)],
] as const

describe('update dan delete kelola saat RLS mengembalikan 0 baris', () => {
  beforeEach(() => {
    jawaban.data = []
    jawaban.error = null
  })

  it.each(operasi)('%s menolak array kosong', async (_nama, jalankan) => {
    await expect(jalankan()).rejects.toSatisfy((error: unknown) => pesanDariKesalahan(error) === pesanIzin)
  })

  it.each(operasi)('%s menolak data null', async (_nama, jalankan) => {
    jawaban.data = null
    await expect(jalankan()).rejects.toSatisfy((error: unknown) => pesanDariKesalahan(error) === pesanIzin)
  })

  it.each(operasi)('%s berhasil bila ada baris yang berubah', async (_nama, jalankan) => {
    jawaban.data = [{ id: 1 }]
    await expect(jalankan()).resolves.toBeUndefined()
  })
})
