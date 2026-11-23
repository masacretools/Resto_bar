import type { Categoria, Mesa, Pedido, Usuario } from './types';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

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

export function borrarSesion(tokenMesa: string): void {
  window.sessionStorage.removeItem(CLAVE_SESION + tokenMesa);
}

function cabeceraSesion(tokenMesa: string): Record<string, string> {
  const sesion = leerSesion(tokenMesa);
  return sesion ? { 'x-sesion-mesa': sesion } : {};
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = leerToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError((data as { error?: string }).error ?? 'Error en la solicitud', res.status);
  }
  return data as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ token: string; usuario: Usuario }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  getCarta: () => request<Categoria[]>('/api/carta'),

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

  pedidosPendientes: () => request<Pedido[]>('/api/pedidos/pendientes'),
  pedidosCocina: () => request<Pedido[]>('/api/pedidos/cocina'),

  pagar: (pedidoId: number, metodo: 'efectivo' | 'tarjeta' | 'transferencia') =>
    request<Pedido>('/api/pagos', {
      method: 'POST',
      body: JSON.stringify({ pedidoId, metodo }),
    }),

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
};

export const auth = {
  guardar: (token: string) => window.localStorage.setItem('restaurante_token', token),
  leer: () => (typeof window !== 'undefined' ? window.localStorage.getItem('restaurante_token') : null),
  salir: () => window.localStorage.removeItem('restaurante_token'),
};
