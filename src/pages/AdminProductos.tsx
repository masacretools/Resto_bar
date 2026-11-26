import { ImagePlus, Link as LinkIcon, Plus, Save } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthGuard } from '@/components/AuthGuard';
import { api } from '@/lib/api';
import { subirImagen, urlDeImagen } from '@/lib/cloudinary';
import type { Categoria, DatosProducto, ProductoAdmin } from '@/lib/types';

type Formulario = {
  categoriaId: number;
  nombre: string;
  descripcion: string;
  ingredientes: string;
  precio: string;
  alergenos: string;
  imagenUrl: string;
  disponible: boolean;
};

function aFormulario(producto: ProductoAdmin): Formulario {
  return {
    categoriaId: producto.categoriaId,
    nombre: producto.nombre,
    descripcion: producto.descripcion ?? '',
    ingredientes: producto.ingredientes ?? '',
    precio: producto.precio,
    alergenos: producto.alergenos ?? '',
    imagenUrl: producto.imagenUrl ?? '',
    disponible: producto.disponible,
  };
}

function aDatos(form: Formulario): DatosProducto {
  return {
    categoriaId: form.categoriaId,
    nombre: form.nombre,
    descripcion: form.descripcion || null,
    ingredientes: form.ingredientes || null,
    precio: form.precio,
    alergenos: form.alergenos || null,
    imagenUrl: form.imagenUrl || null,
    disponible: form.disponible,
  };
}

function Campo({
  etiqueta,
  valor,
  onChange,
  tipo = 'text',
}: {
  etiqueta: string;
  valor: string;
  onChange: (valor: string) => void;
  tipo?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-slate-500">{etiqueta}</span>
      <input
        type={tipo}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
      />
    </label>
  );
}

function Editor({
  inicial,
  categorias,
  onGuardar,
  titulo,
}: {
  inicial: Formulario;
  categorias: Categoria[];
  onGuardar: (datos: DatosProducto) => Promise<void>;
  titulo: string;
}) {
  const [form, setForm] = useState<Formulario>(inicial);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [hecho, setHecho] = useState(false);

  function actualizar(clave: keyof Formulario, valor: string | boolean | number) {
    setForm((prev) => ({ ...prev, [clave]: valor }));
    setHecho(false);
  }

  async function guardar() {
    setGuardando(true);
    setError('');
    try {
      let imagenUrl = form.imagenUrl;
      if (archivo) {
        const firma = await api.firmarCloudinary();
        const subida = await subirImagen(archivo, firma);
        imagenUrl = subida.secure_url;
      }
      await onGuardar({ ...aDatos(form), imagenUrl: imagenUrl || null });
      setArchivo(null);
      setHecho(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar');
    } finally {
      setGuardando(false);
    }
  }

  const vistaPrevia = archivo ? URL.createObjectURL(archivo) : urlDeImagen(form.imagenUrl);

  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <h3 className="mb-4 text-lg font-bold">{titulo}</h3>

      <div className="grid gap-4 md:grid-cols-[160px_1fr]">
        <div>
          <div className="grid h-36 place-items-center overflow-hidden rounded-xl bg-slate-100 text-4xl">
            {vistaPrevia ? (
              <img src={vistaPrevia} alt="Vista previa" className="h-full w-full object-cover" />
            ) : (
              '🍽️'
            )}
          </div>
          <label className="mt-2 flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-700">
            <ImagePlus size={14} /> Elegir foto
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-medium text-slate-500">Categoría</span>
            <select
              value={form.categoriaId}
              onChange={(e) => actualizar('categoriaId', Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
            >
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </label>
          <Campo etiqueta="Nombre" valor={form.nombre} onChange={(v) => actualizar('nombre', v)} />
          <Campo etiqueta="Precio (S/)" valor={form.precio} onChange={(v) => actualizar('precio', v)} />
          <Campo
            etiqueta="Alérgenos"
            valor={form.alergenos}
            onChange={(v) => actualizar('alergenos', v)}
          />
          <div className="sm:col-span-2">
            <Campo
              etiqueta="Descripción"
              valor={form.descripcion}
              onChange={(v) => actualizar('descripcion', v)}
            />
          </div>
          <div className="sm:col-span-2">
            <Campo
              etiqueta="Ingredientes"
              valor={form.ingredientes}
              onChange={(v) => actualizar('ingredientes', v)}
            />
          </div>
          <div className="sm:col-span-2">
            <Campo
              etiqueta="URL de imagen (opcional)"
              valor={form.imagenUrl}
              onChange={(v) => actualizar('imagenUrl', v)}
            />
            <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
              <LinkIcon size={11} /> También puedes pegar una URL en vez de subir un archivo.
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              checked={form.disponible}
              onChange={(e) => actualizar('disponible', e.target.checked)}
              className="h-4 w-4"
            />
            Disponible en la carta
          </label>
        </div>
      </div>

      {error && <p className="mt-3 rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
      {hecho && <p className="mt-3 text-sm font-medium text-emerald-700">Guardado ✅</p>}

      <button
        type="button"
        onClick={guardar}
        disabled={guardando}
        className="mt-4 flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
      >
        <Save size={16} /> {guardando ? 'Guardando...' : 'Guardar producto'}
      </button>
    </div>
  );
}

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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los productos');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const plantilla: Formulario = {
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
    <main className="min-h-screen bg-slate-50">
      <header className="bg-slate-900 px-6 py-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-amber-300">Restaurante Sabores</p>
            <h1 className="text-2xl font-bold">Productos e imágenes</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/mesas" className="rounded-lg bg-white/10 px-3 py-2 text-sm hover:bg-white/20">
              QR de mesas
            </Link>
            <Link to="/caja" className="rounded-lg bg-white/10 px-3 py-2 text-sm hover:bg-white/20">
              Caja
            </Link>
            <Link to="/cocina" className="rounded-lg bg-white/10 px-3 py-2 text-sm hover:bg-white/20">
              Cocina
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-6 flex items-center justify-between">
          <p className="text-sm text-slate-500">
            {productos.length} platos · las fotos se guardan en Cloudinary
          </p>
          <button
            type="button"
            onClick={() => setCreando((v) => !v)}
            className="flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-amber-300"
          >
            <Plus size={16} /> {creando ? 'Cancelar' : 'Nuevo producto'}
          </button>
        </div>

        {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        {creando && (
          <div className="mb-6">
            <Editor
              inicial={plantilla}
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
          <p className="text-slate-500">Cargando productos...</p>
        ) : (
          <div className="space-y-5">
            {productos.map((producto) => (
              <Editor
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
