import { useState } from 'react';
import { ImagePlus, Link as LinkIcon, Save } from 'lucide-react';
import { api } from '@/lib/api';
import { subirImagen, urlDeImagen } from '@/lib/cloudinary';
import type { Categoria, DatosProducto, ProductoAdmin } from '@/lib/types';

export type FormularioProducto = {
  categoriaId: number;
  nombre: string;
  descripcion: string;
  ingredientes: string;
  precio: string;
  alergenos: string;
  imagenUrl: string;
  disponible: boolean;
};

export function aFormulario(producto: ProductoAdmin): FormularioProducto {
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

export function aDatos(form: FormularioProducto): DatosProducto {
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
      <span className="text-xs font-medium text-crema/50">{etiqueta}</span>
      <input
        type={tipo}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-ambar/25 bg-nocturno px-3 py-2 text-sm text-crema outline-none focus:border-ambar"
      />
    </label>
  );
}

/** Editor de producto reutilizable por admin y cocina. */
export function EditorProducto({
  inicial,
  categorias,
  onGuardar,
  titulo,
  compacto = false,
}: {
  inicial: FormularioProducto;
  categorias: Categoria[];
  onGuardar: (datos: DatosProducto) => Promise<void>;
  titulo: string;
  compacto?: boolean;
}) {
  const [form, setForm] = useState<FormularioProducto>(inicial);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [hecho, setHecho] = useState(false);

  function actualizar(clave: keyof FormularioProducto, valor: string | boolean | number) {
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
    <div className="borde-dorado rounded-2xl bg-carbon/70 p-5 shadow-sm">
      <h3 className="mb-4 text-lg font-bold">{titulo}</h3>

      <div className={`grid gap-4 ${compacto ? '' : 'md:grid-cols-[160px_1fr]'}`}>
        {!compacto && (
          <div>
            <div className="grid h-36 place-items-center overflow-hidden rounded-xl bg-ambar/10 text-4xl">
              {vistaPrevia ? (
                <img src={vistaPrevia} alt="Vista previa" className="h-full w-full object-cover" />
              ) : (
                '🍽️'
              )}
            </div>
            <label className="mt-2 flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-ambar py-2 text-xs font-semibold text-nocturno hover:bg-amber-300">
              <ImagePlus size={14} /> Elegir foto
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-medium text-crema/50">Categoría</span>
            <select
              value={form.categoriaId}
              onChange={(e) => actualizar('categoriaId', Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-ambar/25 bg-nocturno px-3 py-2 text-sm text-crema outline-none focus:border-ambar"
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
          <Campo etiqueta="Alérgenos" valor={form.alergenos} onChange={(v) => actualizar('alergenos', v)} />
          <div className="sm:col-span-2">
            <Campo etiqueta="Descripción" valor={form.descripcion} onChange={(v) => actualizar('descripcion', v)} />
          </div>
          <div className="sm:col-span-2">
            <Campo etiqueta="Ingredientes" valor={form.ingredientes} onChange={(v) => actualizar('ingredientes', v)} />
          </div>
          {!compacto && (
            <div className="sm:col-span-2">
              <Campo etiqueta="URL de imagen (opcional)" valor={form.imagenUrl} onChange={(v) => actualizar('imagenUrl', v)} />
              <p className="mt-1 flex items-center gap-1 text-[11px] text-crema/40">
                <LinkIcon size={11} /> También puedes pegar una URL en vez de subir un archivo.
              </p>
            </div>
          )}
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              checked={form.disponible}
              onChange={(e) => actualizar('disponible', e.target.checked)}
              className="h-4 w-4 accent-amber-400"
            />
            Disponible en la carta
          </label>
        </div>
      </div>

      {error && <p className="mt-3 rounded-lg bg-red-500/10 p-2 text-sm text-red-300">{error}</p>}
      {hecho && <p className="mt-3 text-sm font-medium text-emerald-300">Guardado ✅</p>}

      <button
        type="button"
        onClick={guardar}
        disabled={guardando}
        className="mt-4 flex items-center gap-2 rounded-xl bg-ambar px-5 py-2.5 text-sm font-semibold text-nocturno hover:bg-amber-300 disabled:opacity-50"
      >
        <Save size={16} /> {guardando ? 'Guardando...' : 'Guardar producto'}
      </button>
    </div>
  );
}
