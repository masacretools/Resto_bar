export type MetodoPago = 'efectivo' | 'yape' | 'plin' | 'transferencia' | 'tarjeta';
export type ProveedorPago = 'mercadopago' | 'niubiz' | 'demo' | 'manual';

export interface SolicitudPago {
  pedidoId: number;
  monto: number;
  /** Referencia opcional que envía el cajero (número de operación, código, etc.). */
  referencia?: string;
  /** Tarjeta tokenizada por el frontend (Niubiz / Mercado Pago). */
  tokenTarjeta?: string;
  /** Email del pagador (lo pide Mercado Pago). */
  email?: string;
  /** DNI / documento del pagador. */
  documento?: string;
}

export interface ResultadoPago {
  ok: boolean;
  proveedor: MetodoPago;
  /** Identificador de la transacción en el proveedor (o local en modo demo). */
  transaccionId: string;
  estado: 'pagado' | 'pendiente' | 'rechazado';
  mensaje: string;
  /** Pasarela utilizada (mercadopago, niubiz, demo...). */
  pasarela?: ProveedorPago;
  /** Datos extra para mostrar en caja (últimos dígitos, banco, etc.). */
  detalle?: Record<string, string>;
}

export interface ResultadoPago {
  ok: boolean;
  proveedor: MetodoPago;
  /** Identificador de la transacción en el proveedor (o local en modo demo). */
  transaccionId: string;
  estado: 'pagado' | 'pendiente' | 'rechazado';
  mensaje: string;
  /** Datos extra para mostrar en caja (últimos dígitos, banco, etc.). */
  detalle?: Record<string, string>;
}

export interface ProcesadorPago {
  readonly metodo: MetodoPago;
  readonly nombre: string;
  iniciar(solicitud: SolicitudPago): Promise<ResultadoPago>;
}
