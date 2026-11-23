export type Rol = 'admin' | 'cajero' | 'cocina';

export type EstadoPedido =
  | 'pendiente_pago'
  | 'pagado'
  | 'recibido'
  | 'en_preparacion'
  | 'listo'
  | 'entregado';

export interface Producto {
  id: number;
  categoriaId: number;
  nombre: string;
  descripcion: string | null;
  ingredientes: string | null;
  precio: string;
  disponible: boolean;
  alergenos: string | null;
  imagenUrl: string | null;
}

export interface Categoria {
  id: number;
  nombre: string;
  orden: number;
  productos: Producto[];
}

export interface Mesa {
  id: number;
  numero: string;
  token: string;
  bloqueada?: boolean;
  sesionToken?: string | null;
}

export interface ItemPedido {
  id: number;
  productoNombre: string;
  cantidad: number;
  precioUnitario: string;
  notas: string | null;
}

export interface Pedido {
  id: number;
  estado: EstadoPedido;
  total: string;
  creadoEn: string;
  mesaNumero: string;
  mesaToken: string;
  items: ItemPedido[];
}

export interface Usuario {
  id: number;
  nombre: string;
  rol: Rol;
}
