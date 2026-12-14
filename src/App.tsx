import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ImporHarga from './pages/Impor'
import Kelola from './pages/Kelola'
import InputHarga from './pages/Input'
import NotFound from './pages/NotFound'

function Placeholder({ judul, tiket }: { judul: string; tiket: number }) {
  return (
    <section>
      <h1 className="text-[28px] font-bold leading-tight">{judul}</h1>
      <p className="mt-2 text-tinta-redup">Halaman ini belum dibuat. Isinya dikerjakan di tiket #{tiket}.</p>
    </section>
  )
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Placeholder judul="Monitoring Harga Pangan Nasional" tiket={6} />} />
        <Route path="/provinsi" element={<Placeholder judul="Harga per Provinsi" tiket={9} />} />
        <Route path="/input" element={<InputHarga />} />
        <Route path="/kelola" element={<Kelola />} />
        <Route path="/kelola/import" element={<ImporHarga />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}
