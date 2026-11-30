import { useCallback, useEffect, useState } from 'react';
import { ChefHat, Plus, Save, X } from 'lucide-react';
import { api } from '@/lib/api';
import { aFormulario, EditorProducto, type FormularioProducto } from './EditorProducto';
import type { Categoria, ProductoAdmin } from '@/lib/types';

/** Gestión de carta desde cocina: precios, agotados y platos nuevos. */
export function GestionCocina() {
  const [productos, setProductos] = useState<ProductoAdmin[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [creando, setCreando] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardandoId, setGuardandoId] = useState<number | null>(null);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [precios, setPrecios] = useState<Record<number, string>>({});
  const [error, setError] = useState('');
  const [hecho, setHecho] = useState('');

  const cargar = useCallback(async () => {
    try {
      const [lista, cats] = await Promise.all([api.listarProductos(), api.getCarta()]);
      setProductos(lista);
      setCategorias(cats);
      setPrecios(Object.fromEntries(lista.map((p) => [p.id, p.precio])));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la carta');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function guardarPrecio(id: number) {
    const precio = precios[id]?.trim();
    if (!precio || !/^\d+(\.\d{1,2})?$/.test(precio)) {
      setError('El precio debe ser un número válido (ej. 28.00).');
      return;
    }
    setGuardandoId(id);
    setError('');
    try {
      await api.actualizarProducto(id, { precio });
      setHecho('Precio actualizado');
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el precio');
    } finally {
      setGuardandoId(null);
    }
  }

  async function cambiarDisponible(producto: ProductoAdmin) {
    setGuardandoId(producto.id);
    setError('');
    try {
      await api.actualizarProducto(producto.id, { disponible: !producto.disponible });
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la disponibilidad');
    } finally {
      setGuardandoId(null);
    }
  }

  const plantilla: FormularioProducto = {
    categoriaId: categorias[0]?.id ?? 1,
    nombre: '',
    descripcion: '',
    ingredientes: '',
    precio: '0.00',
    alergenos: '',
    imagenUrl: '',
    disponible: true,
  };

  return (
    <section className="borde-dorado mt-10 rounded-3xl bg-carbon/60 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display flex items-center gap-2 text-2xl font-bold text-crema">
            <ChefHat size={20} className="text-ambar" /> Gestión de la carta
          </h2>
          <p className="mt-1 text-sm text-crema/50">
            Edita precios, marca platos agotados o agrega nuevos. Los cambios se ven al instante en la carta.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreando((v) => !v)}
          className="flex items-center gap-2 rounded-xl bg-ambar px-4 py-2 text-sm font-bold text-nocturno hover:bg-amber-300"
        >
          {creando ? <X size={16} /> : <Plus size={16} />}
          {creando ? 'Cancelar' : 'Nuevo plato'}
        </button>
      </div>

      {error && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      {hecho && <p className="mt-4 rounded-xl bg-emerald-400/10 p-3 text-sm text-emerald-300">{hecho}</p>}

      {creando && (
        <div className="mt-5">
          <EditorProducto
            inicial={plantilla}
            categorias={categorias}
            titulo="Nuevo plato"
            compacto
            onGuardar={async (datos) => {
              await api.crearProducto(datos);
              setCreando(false);
              await cargar();
            }}
          />
        </div>
      )}

      {editandoId !== null && (() => {
        const producto = productos.find((p) => p.id === editandoId);
        if (!producto) return null;
        return (
          <div className="mt-5">
            <EditorProducto
              inicial={aFormulario(producto)}
              categorias={categorias}
              titulo={`Editar ${producto.nombre}`}
              compacto
              onGuardar={async (datos) => {
                await api.actualizarProducto(producto.id, datos);
                setEditandoId(null);
                await cargar();
              }}
            />
          </div>
        );
      })()}

      {cargando ? (
        <p className="mt-6 text-sm text-crema/50">Cargando carta...</p>
      ) : (
        <div className="mt-6 space-y-2">
          {productos.map((producto) => (
            <div
              key={producto.id}
              className="flex flex-wrap items-center gap-3 rounded-xl bg-nocturno/60 p-3 ring-1 ring-ambar/15"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-crema">{producto.nombre}</p>
                <p className="text-[11px] text-crema/40">{producto.categoriaNombre}</p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-crema/50">S/</span>
                <input
                  value={precios[producto.id] ?? producto.precio}
                  onChange={(e) => setPrecios((p) => ({ ...p, [producto.id]: e.target.value }))}
                  className="w-20 rounded-lg border border-ambar/25 bg-carbon px-2 py-1.5 text-sm text-crema outline-none focus:border-ambar"
                />
                <button
                  type="button"
                  onClick={() => guardarPrecio(producto.id)}
                  disabled={guardandoId === producto.id}
                  className="grid h-8 w-8 place-items-center rounded-lg bg-ambar text-nocturno disabled:opacity-40"
                  aria-label={`Guardar precio de ${producto.nombre}`}
                >
                  <Save size={14} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => cambiarDisponible(producto)}
                disabled={guardandoId === producto.id}
                className={`rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider ${
                  producto.disponible
                    ? 'bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/30'
                    : 'bg-red-500/15 text-red-300 ring-1 ring-red-500/30'
                }`}
              >
                {producto.disponible ? 'Disponible' : 'Agotado'}
              </button>

              <button
                type="button"
                onClick={() => setEditandoId(editandoId === producto.id ? null : producto.id)}
                className="rounded-lg bg-crema/5 px-3 py-1.5 text-xs font-semibold text-crema/70 hover:bg-ambar/10 hover:text-ambar"
              >
                Editar
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
