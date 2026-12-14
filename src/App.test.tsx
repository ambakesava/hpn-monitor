import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from './App'

function renderDi(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  )
}

describe('AppRoutes', () => {
  it('menampilkan halaman utama', () => {
    renderDi('/')
    expect(screen.getByRole('heading', { name: /Monitoring Harga Pangan Nasional/ })).toBeInTheDocument()
  })

  it('navbar memuat menu Dashboard, Provinsi, Input, dan Kelola', () => {
    renderDi('/')
    const nav = screen.getByRole('navigation', { name: 'Menu utama' })
    const links = within(nav).getAllByRole('link')
    expect(links.map((link) => link.textContent)).toEqual(['Dashboard', 'Provinsi', 'Input', 'Kelola'])
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/', '/provinsi', '/input', '/kelola'])
  })

  it('menandai menu halaman yang sedang dibuka', () => {
    renderDi('/provinsi')
    const nav = screen.getByRole('navigation', { name: 'Menu utama' })
    expect(within(nav).getByRole('link', { name: 'Provinsi' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current')
  })

  it('pindah halaman saat menu diklik', () => {
    renderDi('/')
    const nav = screen.getByRole('navigation', { name: 'Menu utama' })

    fireEvent.click(within(nav).getByRole('link', { name: 'Input' }))
    expect(screen.getByRole('heading', { name: 'Input harga harian' })).toBeInTheDocument()

    fireEvent.click(within(nav).getByRole('link', { name: 'Provinsi' }))
    expect(screen.getByRole('heading', { name: 'Harga per Provinsi' })).toBeInTheDocument()
  })

  it('menampilkan halaman 404 untuk alamat yang tidak dikenal', () => {
    renderDi('/tidak-ada')
    expect(screen.getByRole('heading', { name: 'Halaman tidak ditemukan' })).toBeInTheDocument()
    expect(screen.getByText('/tidak-ada')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Menu utama' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: 'Buka Dashboard' }))
    expect(screen.getByRole('heading', { name: /Monitoring Harga Pangan Nasional/ })).toBeInTheDocument()
  })
})
