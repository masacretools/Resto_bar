import type {
  Categoria,
  DatosAsistente,
  DatosProducto,
  Mesa,
  MesaConQR,
  MetodoPago,
  MetodoPagoInfo,
  Pedido,
  ProductoAdmin,
  Usuario,
} from './types';
import type { FirmaCloudinary } from './cloudinary';

const CLAVE_SESION = 'mesa_sesion_';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

function leerToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('restaurante_token');
}

export function leerSesion(tokenMesa: string): string | null {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage.getItem(CLAVE_SESION + tokenMesa);
}

export function guardarSesion(tokenMesa: string, sesion: string): void {
  window.sessionStorage.setItem(CLAVE_SESION + tokenMesa, sesion);
}

function cabeceraSesion(tokenMesa: string): Record<string, string> {
  const sesion = leerSesion(tokenMesa);
  if (!sesion) return {};
  const cabeceras: Record<string, string> = { 'x-sesion-mesa': sesion };
  const anterior = window.sessionStorage.getItem('mesa_sesion_anterior_' + tokenMesa);
  if (anterior) cabeceras['x-sesion-anterior'] = anterior;
  return cabeceras;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = leerToken();
  const res = await fetch(path, {
    ...options,
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const texto = await res.text();
  let data: unknown = {};
  try {
    data = texto ? JSON.parse(texto) : {};
  } catch {
    data = {};
  }

  if (!res.ok) {
    const mensaje =
      (data as { error?: string })?.error ?? `HTTP ${res.status}: ${texto.slice(0, 120)}`;
    throw new ApiError(mensaje, res.status);
  }
  return data as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ token: string; usuario: Usuario }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  yo: () => request<{ usuario: Usuario }>('/api/auth/me'),

  getCarta: () => request<Categoria[]>('/api/carta'),
  datosAsistente: () => request<DatosAsistente>('/api/asistente/datos'),

  getMesa: (tokenMesa: string) =>
    request<Mesa>(`/api/mesas/${tokenMesa}`, { headers: cabeceraSesion(tokenMesa) }),

  abrirSesion: (tokenMesa: string, sesionToken?: string) =>
    request<{ sesionToken: string; numero: string }>(`/api/mesas/${tokenMesa}/sesion`, {
      method: 'POST',
      body: JSON.stringify({ sesionToken: sesionToken ?? leerSesion(tokenMesa) }),
    }),

  liberarMesa: (tokenMesa: string) =>
    request<{ ok: boolean; numero: string }>(`/api/mesas/${tokenMesa}/liberar`, {
      method: 'POST',
    }),

  mesaDemo: () => request<{ numero: string; token: string; url: string }>('/api/mesas/demo'),

  crearPedido: (
    tokenMesa: string,
    items: Array<{ productoId: number; cantidad: number; notas?: string }>,
  ) =>
    request<Pedido>('/api/pedidos', {
      method: 'POST',
      headers: cabeceraSesion(tokenMesa),
      body: JSON.stringify({ token: tokenMesa, items }),
    }),

  pedidosDeMesa: (tokenMesa: string) =>
    request<Pedido[]>(`/api/pedidos/mesa/${tokenMesa}`, {
      headers: cabeceraSesion(tokenMesa),
    }),
  historialMesa: (tokenMesa: string) =>
    request<{ mesa: string; pedidos: Pedido[] }>(`/api/pedidos/historial/${tokenMesa}`),

  pedidosPendientes: () => request<Pedido[]>('/api/pedidos/pendientes'),
  pedidosCocina: () => request<Pedido[]>('/api/pedidos/cocina'),
  pedido: (id: number) => request<Pedido>(`/api/pedidos/${id}`),
  eliminarPedido: (id: number) =>
    request<{ ok: boolean; id: number; eliminado: boolean }>(`/api/pedidos/${id}`, {
      method: 'DELETE',
    }),

  metodosPago: () => request<MetodoPagoInfo[]>('/api/pagos/metodos'),
  pagar: (
    pedidoId: number,
    metodo: MetodoPago,
    referencia?: string,
    datosTarjeta?: { tokenTarjeta: string; email?: string; documento?: string },
  ) =>
    request<Pedido & { transaccion?: { transaccionId: string; mensaje: string; pasarela?: string } }>(
      '/api/pagos',
      {
        method: 'POST',
        body: JSON.stringify({ pedidoId, metodo, referencia, ...datosTarjeta }),
      },
    ),

  cambiarEstado: (
    pedidoId: number,
    estado: 'recibido' | 'en_preparacion' | 'listo' | 'entregado',
  ) =>
    request<Pedido>(`/api/pedidos/${pedidoId}/estado`, {
      method: 'PATCH',
      body: JSON.stringify({ estado }),
    }),

  listarMesas: () => request<Mesa[]>('/api/mesas'),
  crearMesa: (numero: string) =>
    request<Mesa & { url: string; qr: string }>('/api/mesas', {
      method: 'POST',
      body: JSON.stringify({ numero }),
    }),
  qrMesa: (tokenMesa: string) =>
    request<{ url: string; qr: string }>(`/api/mesas/${tokenMesa}/qr`),
  todosLosQR: (urlPublica?: string) =>
    request<MesaConQR[]>(
      `/api/mesas/qr-todos${urlPublica ? `?url=${encodeURIComponent(urlPublica)}` : ''}`,
    ),

  firmarCloudinary: () => request<FirmaCloudinary>('/api/cloudinary/firmar'),

  listarProductos: () => request<ProductoAdmin[]>('/api/productos'),
  crearProducto: (datos: DatosProducto) =>
    request<ProductoAdmin>('/api/productos', {
      method: 'POST',
      body: JSON.stringify(datos),
    }),
  actualizarProducto: (id: number, datos: Partial<DatosProducto>) =>
    request<ProductoAdmin>(`/api/productos/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(datos),
    }),
};

export const auth = {
  guardar: (token: string) => window.localStorage.setItem('restaurante_token', token),
  leer: () => (typeof window !== 'undefined' ? window.localStorage.getItem('restaurante_token') : null),
  salir: () => window.localStorage.removeItem('restaurante_token'),
};
