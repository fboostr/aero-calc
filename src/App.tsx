import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/layout/Layout'
import Atmosphere from './components/modules/Atmosphere'
import Viscosity from './components/modules/Viscosity'
import Isentropic from './components/modules/Isentropic'
import NormalShock from './components/modules/NormalShock'
import ObliqueShock from './components/modules/ObliqueShock'
import Riemann from './components/modules/Riemann'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/atmosphere" replace />} />
          <Route path="atmosphere" element={<Atmosphere />} />
          <Route path="viscosity" element={<Viscosity />} />
          <Route path="isentropic" element={<Isentropic />} />
          <Route path="normal-shock" element={<NormalShock />} />
          <Route path="oblique-shock" element={<ObliqueShock />} />
          <Route path="riemann" element={<Riemann />} />
          <Route path="*" element={<Navigate to="/atmosphere" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
