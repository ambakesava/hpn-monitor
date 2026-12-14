import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { komoditas } from '../mocks/harga'
import Kelola from './Kelola'

const api = vi.hoisted(() => ({
  tambahKomoditas: vi.fn(),
  ubahKomoditas: vi.fn(),
  hapusKomoditas: vi.fn(),
  tambahPasar: vi.fn(),
  ubahPasar: vi.fn(),
  hapusPasar: vi.fn(),
}))

vi.mock('../lib/api', async () => {
  const mock = await import('../mocks/harga')
  return {
    getKomoditas: vi.fn(async () => mock.komoditas.map((item) => ({ ...item }))),
    getProvinsi: vi.fn(async () => mock.provinsi.map((item) => ({ ...item }))),
    getSemuaPasar: vi.fn(async () => []),
    tambahKomoditas: api.tambahKomoditas,
    ubahKomoditas: api.ubahKomoditas,
    hapusKomoditas: api.hapusKomoditas,
    tambahPasar: api.tambahPasar,
    ubahPasar: api.ubahPasar,
    hapusPasar: api.hapusPasar,
  }
})

describe('Kelola', () => {
  beforeEach(() => {
    for (const fn of Object.values(api)) {
      fn.mockReset()
      fn.mockResolvedValue(undefined)
    }
  })

  it('menolak komoditas tanpa nama dan yang namanya duplikat', async () => {
    render(
      <MemoryRouter>
        <Kelola />
      </MemoryRouter>,
    )
    expect(await screen.findByText(komoditas[0].nama)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Tambah komoditas' }))
    fireEvent.click(screen.getByRole('button', { name: 'Simpan komoditas' }))
    expect(screen.getByText('Isi nama komoditas.')).toBeInTheDocument()
    expect(screen.getByText('Isi satuan, misalnya kg atau liter.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Nama'), { target: { value: ' beras medium ' } })
    fireEvent.change(screen.getByLabelText('Satuan'), { target: { value: 'kg' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan komoditas' }))
    expect(screen.getByText('Nama ini sudah dipakai. Gunakan nama lain.')).toBeInTheDocument()
    expect(api.tambahKomoditas).not.toHaveBeenCalled()
  })

  it('tidak menghapus sebelum konfirmasi, lalu menghapus setelahnya', async () => {
    render(
      <MemoryRouter>
        <Kelola />
      </MemoryRouter>,
    )
    expect(await screen.findByRole('button', { name: 'Hapus Beras Medium' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Hapus Beras Medium' }))
    expect(screen.getByRole('heading', { name: 'Hapus Beras Medium?' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Batalkan' }))
    expect(api.hapusKomoditas).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Hapus Beras Medium' }))
    fireEvent.click(screen.getByRole('button', { name: 'Hapus' }))
    expect(api.hapusKomoditas).toHaveBeenCalledWith(1)
    expect(await screen.findByRole('status')).toHaveTextContent('Komoditas dihapus.')
  })
})
