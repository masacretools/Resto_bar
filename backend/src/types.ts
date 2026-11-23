export type Rol = 'admin' | 'cajero' | 'cocina';

export type EstadoPedido =
  | 'pendiente_pago'
  | 'pagado'
  | 'recibido'
  | 'en_preparacion'
  | 'listo'
  | 'entregado';

export interface ItemPedidoResumen {
  id: number;
  productoNombre: string;
  cantidad: number;
  precioUnitario: string;
  notas: string | null;
}

export interface PedidoResumen {
  id: number;
  estado: EstadoPedido;
  total: string;
  creadoEn: string;
  mesaNumero: string;
  mesaToken: string;
  items: ItemPedidoResumen[];
}
