import { fireEvent, render, screen } from '@testing-library/react'
import { komoditas } from '../mocks/harga'
import InputHarga from './Input'

const { simpanHargaHarian } = vi.hoisted(() => ({
  simpanHargaHarian: vi.fn(),
}))

vi.mock('../lib/api', async () => {
  const mock = await import('../mocks/harga')
  return {
    getKomoditas: vi.fn(async () => mock.komoditas.map((item) => ({ ...item }))),
    getProvinsi: vi.fn(async () => mock.provinsi.map((item) => ({ ...item }))),
    getPasar: vi.fn(async () => [{ id: 4, nama: 'Pasar uji', provinsi_id: 1, kota: null }]),
    simpanHargaHarian,
  }
})

async function isiFormValid() {
  render(<InputHarga />)
  expect(await screen.findByRole('option', { name: komoditas[0].nama })).toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('Komoditas'), { target: { value: '1' } })
  fireEvent.change(screen.getByLabelText('Provinsi'), { target: { value: '1' } })
  expect(await screen.findByRole('option', { name: 'Pasar uji' })).toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('Pasar'), { target: { value: '4' } })
  fireEvent.change(screen.getByLabelText('Tanggal'), { target: { value: '2020-01-15' } })
  fireEvent.change(screen.getByLabelText('Harga'), { target: { value: '13.500' } })
}

describe('InputHarga', () => {
  beforeEach(() => {
    simpanHargaHarian.mockReset()
    simpanHargaHarian.mockResolvedValue(undefined)
  })

  it('menunjukkan pesan untuk isian yang kosong', async () => {
    render(<InputHarga />)
    expect(await screen.findByRole('button', { name: 'Simpan harga' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Tanggal'), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan harga' }))

    expect(screen.getByText('Pilih komoditas.')).toBeInTheDocument()
    expect(screen.getByText('Pilih provinsi.')).toBeInTheDocument()
    expect(screen.getByText('Pilih pasar.')).toBeInTheDocument()
    expect(screen.getByText('Isi tanggal.')).toBeInTheDocument()
    expect(screen.getByText('Isi harga dalam rupiah.')).toBeInTheDocument()
    expect(simpanHargaHarian).not.toHaveBeenCalled()
  })

  it('menolak harga nol dan tanggal masa depan sebelum menyimpan', async () => {
    await isiFormValid()
    fireEvent.change(screen.getByLabelText('Tanggal'), { target: { value: '2099-01-01' } })
    fireEvent.change(screen.getByLabelText('Harga'), { target: { value: '0' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan harga' }))

    expect(screen.getByText('Tanggal tidak boleh lewat dari hari ini (waktu WIT).')).toBeInTheDocument()
    expect(screen.getByText('Harga harus lebih dari 0.')).toBeInTheDocument()
    expect(simpanHargaHarian).not.toHaveBeenCalled()
  })

  it('menyimpan harga terurai lalu menampilkan hasil', async () => {
    await isiFormValid()
    fireEvent.click(screen.getByRole('button', { name: 'Simpan harga' }))

    expect(simpanHargaHarian).toHaveBeenCalledWith({
      komoditasId: 1,
      provinsiId: 1,
      pasarId: 4,
      tanggal: '2020-01-15',
      harga: 13500,
    })
    expect((await screen.findByRole('status')).textContent?.replace(/\s/g, ' ')).toBe('Harga Rp 13.500 tersimpan.')
    expect(screen.getByLabelText('Harga')).toHaveValue('')
  })

  it('menampilkan pesan gagal bila simpan ditolak', async () => {
    simpanHargaHarian.mockRejectedValue({ code: '23505', message: 'duplicate key' })
    await isiFormValid()
    fireEvent.click(screen.getByRole('button', { name: 'Simpan harga' }))

    expect(
      await screen.findByText('Harga untuk komoditas, pasar, dan tanggal ini sudah tercatat. Tidak disimpan ulang.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
