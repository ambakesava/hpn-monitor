import { fireEvent, render, screen } from '@testing-library/react'
import Beranda from './Beranda'

vi.mock('../lib/supabase', () => ({ supabase: null }))

describe('Beranda lonjakan', () => {
  it('menyembunyikan banner pada batas 10% dan menampilkannya bila batas diturunkan', async () => {
    render(<Beranda />)
    expect(await screen.findByText('Tidak ada lonjakan di atas batas pada data yang ada.')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Batas kenaikan'), { target: { value: '1' } })
    expect(await screen.findByRole('status')).toHaveTextContent(/Naik di atas batas:/)
    expect(screen.getByRole('table', { name: 'Lonjakan harga per provinsi' })).toBeInTheDocument()
    expect(screen.getAllByText('Beras Medium').length).toBeGreaterThan(0)
  })

  it('menolak batas yang bukan angka', async () => {
    render(<Beranda />)
    expect(await screen.findByLabelText('Batas kenaikan')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Batas kenaikan'), { target: { value: '-5' } })
    expect(screen.getByText('Batas kenaikan tidak boleh negatif.')).toBeInTheDocument()
  })
})
