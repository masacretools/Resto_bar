import { ChefHat, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthGuard } from '@/components/AuthGuard';
import {
  aFormulario,
  EditorProducto,
  type FormularioProducto,
} from '@/components/EditorProducto';
import { PanelHeader } from '@/components/PanelHeader';
import { api } from '@/lib/api';
import type { Categoria, ProductoAdmin } from '@/lib/types';

const plantilla: FormularioProducto = {
  categoriaId: 1,
  nombre: '',
  descripcion: '',
  ingredientes: '',
  precio: '0.00',
  alergenos: '',
  imagenUrl: '',
  disponible: true,
};

function Productos() {
  const [productos, setProductos] = useState<ProductoAdmin[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [creando, setCreando] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    try {
      const [lista, cats] = await Promise.all([api.listarProductos(), api.getCarta()]);
      setProductos(lista);
      setCategorias(cats);
      if (cats[0]) plantilla.categoriaId = cats[0].id;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los productos');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  return (
    <main className="textura-nocturna grano min-h-screen text-crema">
      <PanelHeader
        titulo="Productos e imágenes"
        icono={<ChefHat size={22} />}
        otro={
          <>
            <Link to="/admin/mesas" className="hidden rounded-lg bg-crema/5 px-3 py-2 text-sm font-medium text-crema/80 hover:bg-ambar/10 hover:text-ambar sm:block">
              QR de mesas
            </Link>
            <Link to="/cocina" className="hidden rounded-lg bg-crema/5 px-3 py-2 text-sm font-medium text-crema/80 hover:bg-ambar/10 hover:text-ambar sm:block">
              Cocina
            </Link>
            <Link to="/caja" className="hidden rounded-lg bg-crema/5 px-3 py-2 text-sm font-medium text-crema/80 hover:bg-ambar/10 hover:text-ambar sm:block">
              Caja
            </Link>
          </>
        }
      />

      <section className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-6 flex items-center justify-between">
          <p className="text-sm text-crema/50">{productos.length} platos · edita precios, ingredientes y disponibilidad</p>
          <button
            type="button"
            onClick={() => setCreando((v) => !v)}
            className="flex items-center gap-2 rounded-xl bg-ambar px-4 py-2 text-sm font-semibold text-nocturno hover:bg-amber-300"
          >
            <Plus size={16} /> {creando ? 'Cancelar' : 'Nuevo producto'}
          </button>
        </div>

        {error && <p className="mb-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-300 ring-1 ring-red-500/30">{error}</p>}

        {creando && (
          <div className="mb-6">
            <EditorProducto
              inicial={{ ...plantilla, categoriaId: categorias[0]?.id ?? 1 }}
              categorias={categorias}
              titulo="Nuevo plato"
              onGuardar={async (datos) => {
                await api.crearProducto(datos);
                await cargar();
              }}
            />
          </div>
        )}

        {cargando ? (
          <p className="text-crema/50">Cargando productos...</p>
        ) : (
          <div className="space-y-5">
            {productos.map((producto) => (
              <EditorProducto
                key={producto.id}
                inicial={aFormulario(producto)}
                categorias={categorias}
                titulo={`${producto.nombre} · ${producto.categoriaNombre}`}
                onGuardar={async (datos) => {
                  await api.actualizarProducto(producto.id, datos);
                  await cargar();
                }}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export function AdminProductos() {
  return (
    <AuthGuard roles={['admin']}>
      <Productos />
    </AuthGuard>
  );
}
