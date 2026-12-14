import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ImporHarga from './Impor'

const { simpanHargaHarian } = vi.hoisted(() => ({ simpanHargaHarian: vi.fn() }))

vi.mock('../lib/api', async () => {
  const mock = await import('../mocks/harga')
  return {
    getKomoditas: vi.fn(async () => mock.komoditas.map((item) => ({ ...item }))),
    getProvinsi: vi.fn(async () => mock.provinsi.map((item) => ({ ...item }))),
    getSemuaPasar: vi.fn(async () => []),
    simpanHargaHarian,
  }
})

const csv = [
  'tanggal,provinsi,komoditas,pasar,harga',
  '2026-12-07,DKI Jakarta,Beras Medium,,12690',
  '2026-12-07,DKI Jakarta,Beras Medium,,0',
].join('\n')

describe('ImporHarga', () => {
  beforeEach(() => {
    simpanHargaHarian.mockReset()
    simpanHargaHarian.mockResolvedValue(undefined)
  })

  it('menandai baris rusak di pratinjau dan hanya menyimpan yang valid', async () => {
    render(
      <MemoryRouter>
        <ImporHarga />
      </MemoryRouter>,
    )
    expect(await screen.findByLabelText('File CSV')).toBeInTheDocument()
    const file = new File([csv], 'harga.csv', { type: 'text/csv' })
    fireEvent.change(screen.getByLabelText('File CSV'), { target: { files: [file] } })

    expect(await screen.findByText('Siap disimpan')).toBeInTheDocument()
    expect(screen.getByText('Harga harus lebih dari 0.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Simpan baris valid' }))
    expect(simpanHargaHarian).toHaveBeenCalledOnce()
    expect(simpanHargaHarian).toHaveBeenCalledWith({
      komoditasId: 1,
      provinsiId: 1,
      pasarId: null,
      tanggal: '2026-12-07',
      harga: 12690,
    })
    expect(await screen.findByRole('status')).toHaveTextContent('1 baris tersimpan.')
  })
})
