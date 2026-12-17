import { NavLink, Outlet } from 'react-router-dom'
import { supabase } from '../lib/supabase'

const menu = [
  { to: '/', label: 'Dashboard' },
  { to: '/provinsi', label: 'Provinsi' },
  { to: '/input', label: 'Input' },
  { to: '/kelola', label: 'Kelola' },
]

function menuClass({ isActive }: { isActive: boolean }) {
  const dasar =
    'flex min-h-11 flex-1 items-center justify-center border-b-2 px-2 text-center text-sm font-semibold leading-tight transition-colors duration-150 motion-reduce:transition-none sm:flex-none sm:px-3 sm:text-base'
  return isActive
    ? `${dasar} border-kunyit text-tinta`
    : `${dasar} border-transparent text-tinta-redup hover:text-nila active:text-nila`
}

export function Navbar() {
  return (
    <header className="border-b border-garis bg-permukaan">
      <div className="mx-auto flex max-w-[1200px] flex-col px-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <NavLink
          to="/"
          className="flex min-h-11 items-center gap-2 py-2 text-tinta hover:text-nila"
        >
          <span className="text-xl font-bold">HPN Monitor</span>
          <span className="hidden text-sm text-tinta-redup md:inline">Harga Pangan Nasional</span>
        </NavLink>
        <nav aria-label="Menu utama" className="-mx-4 border-t border-garis sm:mx-0 sm:border-t-0">
          <ul className="flex sm:gap-2">
            {menu.map((item) => (
              <li key={item.to} className="flex flex-1 sm:flex-none">
                <NavLink to={item.to} end={item.to === '/'} className={menuClass}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="border-t border-garis">
      <div className="mx-auto max-w-[1200px] px-4 py-6 text-sm text-tinta-redup sm:px-8">
        <p>HPN Monitor, pemantau harga pangan per provinsi.</p>
        {supabase ? (
          <p>Angka yang tampil dibaca dari database.</p>
        ) : (
          <p>Selama database belum terhubung, angka yang tampil adalah data contoh, bukan harga resmi.</p>
        )}
      </div>
    </footer>
  )
}

export default function Layout() {
  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-md focus:bg-nila focus:px-4 focus:py-3 focus:text-white"
      >
        Lewati ke konten
      </a>
      <Navbar />
      <main id="konten" className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-8">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
