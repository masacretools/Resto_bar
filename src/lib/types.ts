export type Rol = 'admin' | 'cajero' | 'cocina' | 'mozo';

export type MetodoPago = 'efectivo' | 'tarjeta' | 'transferencia' | 'yape' | 'plin';

export interface MetodoPagoInfo {
  metodo: MetodoPago;
  nombre: string;
  configurado: boolean;
}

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

export interface MesaConQR extends Mesa {
  url: string;
  qr: string;
  bloqueada: boolean;
}

export interface ItemPedido {
  id: number;
  productoNombre: string;
  cantidad: number;
  precioUnitario: string;
  notas: string | null;
}

export interface PagoResumen {
  metodo: MetodoPago;
  monto: string;
  transaccionId: string | null;
  registradoEn: string;
}

export interface Pedido {
  id: number;
  estado: EstadoPedido;
  total: string;
  creadoEn: string;
  pagadoEn?: string | null;
  mesaNumero: string;
  mesaToken: string;
  items: ItemPedido[];
  pago?: PagoResumen | null;
}

export interface ProductoAsistente {
  id: number;
  nombre: string;
  descripcion: string | null;
  ingredientes: string | null;
  alergenos: string | null;
  precio: string;
  categoriaId: number;
  disponible: boolean;
}

export interface DatosAsistente {
  categorias: Array<{ id: number; nombre: string }>;
  productos: ProductoAsistente[];
  masPedido: { productoId: number; nombre: string; unidades: number } | null;
}

export interface Usuario {
  id: number;
  nombre: string;
  rol: Rol;
}

// La respuesta de las API Routes tiene la misma forma que un Pedido del cliente.
export type ItemPedidoResumen = ItemPedido;
export type PedidoResumen = Pedido;

export interface ProductoAdmin extends Producto {
  categoriaNombre: string;
}

export interface DatosProducto {
  categoriaId: number;
  nombre: string;
  descripcion?: string | null;
  ingredientes?: string | null;
  precio: string;
  alergenos?: string | null;
  imagenUrl?: string | null;
  disponible?: boolean;
}
