import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { RegistrarSW } from './components/RegistrarSW';
import { AdminMesas } from './pages/AdminMesas';
import { AdminProductos } from './pages/AdminProductos';
import { Caja } from './pages/Caja';
import { Cocina } from './pages/Cocina';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { Mesa } from './pages/Mesa';
import { Mozos } from './pages/Mozos';
import './globals.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <RegistrarSW />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/mesa/:token" element={<Mesa />} />
        <Route path="/caja" element={<Caja />} />
        <Route path="/cocina" element={<Cocina />} />
        <Route path="/salon" element={<Mozos />} />
        <Route path="/admin/mesas" element={<AdminMesas />} />
        <Route path="/admin/productos" element={<AdminProductos />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
