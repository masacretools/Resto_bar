import { randomBytes } from 'node:crypto';
import { pasarelaTarjeta, ServicioMercadoPago, ServicioNiubiz } from './pasarelas';
import type { MetodoPago, ProcesadorPago, ResultadoPago, SolicitudPago } from './tipos';

/** Prefijo de transacción cuando el proveedor no está configurado (modo demostración). */
const demo = (metodo: MetodoPago) => `DEMO-${metodo.toUpperCase()}-${randomBytes(4).toString('hex').toUpperCase()}`;
const configurado = (nombre: string) => Boolean(process.env[nombre]?.trim());

/**
 * Servicio Yape. Si YAPE_API_URL/token están configurados, delega al proveedor;
 * si no, opera en modo demostración para que el flujo de caja funcione igual.
 */
export class ServicioYape implements ProcesadorPago {
  readonly metodo = 'yape' as const;
  readonly nombre = 'Yape';

  async iniciar(s: SolicitudPago): Promise<ResultadoPago> {
    const url = process.env.YAPE_API_URL?.trim();
    const token = process.env.YAPE_API_TOKEN?.trim();

    if (url && token) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
          body: JSON.stringify({ amount: s.monto, reference: s.referencia ?? `pedido-${s.pedidoId}` }),
          signal: AbortSignal.timeout(10000),
        });
        const data = (await res.json().catch(() => ({}))) as {
          id?: string; status?: string; message?: string;
        };
        if (!res.ok) {
          return {
            ok: false, proveedor: this.metodo, transaccionId: '', estado: 'rechazado',
            mensaje: data.message ?? 'Yape rechazó el cobro',
          };
        }
        return {
          ok: true, proveedor: this.metodo, transaccionId: data.id ?? demo(this.metodo),
          estado: data.status === 'completed' ? 'pagado' : 'pendiente',
          mensaje: 'Pago con Yape registrado', detalle: { referencia: s.referencia ?? '' },
        };
      } catch (error) {
        return {
          ok: false, proveedor: this.metodo, transaccionId: '', estado: 'rechazado',
          mensaje: error instanceof Error ? error.message : 'No se pudo contactar con Yape',
        };
      }
    }

    return {
      ok: true, proveedor: this.metodo, transaccionId: demo(this.metodo), estado: 'pagado',
      mensaje: 'Yape registrado (modo demostración). Configura YAPE_API_URL para cobros reales.',
      detalle: { referencia: s.referencia ?? '' },
    };
  }
}

/** Servicio de transferencia bancaria. Soporta un webhook/API opcional. */
export class ServicioTransferencia implements ProcesadorPago {
  readonly metodo = 'transferencia' as const;
  readonly nombre = 'Transferencia';

  async iniciar(s: SolicitudPago): Promise<ResultadoPago> {
    const url = process.env.TRANSFERENCIA_API_URL?.trim();
    const token = process.env.TRANSFERENCIA_API_TOKEN?.trim();

    if (url && token) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
          body: JSON.stringify({ amount: s.monto, reference: s.referencia ?? `pedido-${s.pedidoId}` }),
          signal: AbortSignal.timeout(10000),
        });
        const data = (await res.json().catch(() => ({}))) as {
          id?: string; status?: string; banco?: string; message?: string;
        };
        if (!res.ok) {
          return {
            ok: false, proveedor: this.metodo, transaccionId: '', estado: 'rechazado',
            mensaje: data.message ?? 'La transferencia fue rechazada',
          };
        }
        return {
          ok: true, proveedor: this.metodo, transaccionId: data.id ?? demo(this.metodo),
          estado: 'pagado', mensaje: 'Transferencia verificada',
          detalle: { banco: data.banco ?? '', referencia: s.referencia ?? '' },
        };
      } catch (error) {
        return {
          ok: false, proveedor: this.metodo, transaccionId: '', estado: 'rechazado',
          mensaje: error instanceof Error ? error.message : 'No se pudo verificar la transferencia',
        };
      }
    }

    return {
      ok: true, proveedor: this.metodo, transaccionId: demo(this.metodo), estado: 'pagado',
      mensaje: 'Transferencia registrada (modo demostración).',
      detalle: { banco: process.env.BANCO_NOMBRE ?? '', referencia: s.referencia ?? '' },
    };
  }
}

/** Servicio de tarjeta. Integración tipo Stripe/culqi por API key opcional. */
export class ServicioTarjeta implements ProcesadorPago {
  readonly metodo = 'tarjeta' as const;
  readonly nombre = 'Tarjeta';

  async iniciar(s: SolicitudPago): Promise<ResultadoPago> {
    // Pasarelas reales configuradas (Mercado Pago / Niubiz).
    const pasarela = pasarelaTarjeta();
    if (pasarela === 'mercadopago') return new ServicioMercadoPago().iniciar(s);
    if (pasarela === 'niubiz') return new ServicioNiubiz().iniciar(s);

    const url = process.env.TARJETA_API_URL?.trim();
    const key = process.env.TARJETA_API_KEY?.trim();

    if (url && key) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
          body: JSON.stringify({ amount: s.monto, currency: 'PEN', reference: `pedido-${s.pedidoId}` }),
          signal: AbortSignal.timeout(10000),
        });
        const data = (await res.json().catch(() => ({}))) as {
          id?: string; status?: string; last4?: string; message?: string;
        };
        if (!res.ok) {
          return {
            ok: false, proveedor: this.metodo, transaccionId: '', estado: 'rechazado',
            mensaje: data.message ?? 'La tarjeta fue rechazada',
          };
        }
        return {
          ok: true, proveedor: this.metodo, transaccionId: data.id ?? demo(this.metodo),
          estado: data.status === 'paid' ? 'pagado' : 'pendiente',
          mensaje: 'Pago con tarjeta aprobado',
          detalle: { ultimos: data.last4 ? `•••• ${data.last4}` : '' },
        };
      } catch (error) {
        return {
          ok: false, proveedor: this.metodo, transaccionId: '', estado: 'rechazado',
          mensaje: error instanceof Error ? error.message : 'No se pudo procesar la tarjeta',
        };
      }
    }

    return {
      ok: true, proveedor: this.metodo, transaccionId: demo(this.metodo), estado: 'pagado',
      mensaje: 'Tarjeta registrada (modo demostración). Configura TARJETA_API_URL para cobros reales.',
    };
  }
}

/** Efectivo no necesita proveedor externo; se registra directamente en caja. */
export class ServicioEfectivo implements ProcesadorPago {
  readonly metodo = 'efectivo' as const;
  readonly nombre = 'Efectivo';

  async iniciar(s: SolicitudPago): Promise<ResultadoPago> {
    return {
      ok: true, proveedor: this.metodo, transaccionId: demo(this.metodo), estado: 'pagado',
      mensaje: 'Pago en efectivo registrado en caja',
      detalle: { referencia: s.referencia ?? '' },
    };
  }
}

/** Plin: se registra por número de operación (referencia), igual que Yape/transferencia. */
export class ServicioPlin implements ProcesadorPago {
  readonly metodo = 'plin' as const;
  readonly nombre = 'Plin';

  async iniciar(s: SolicitudPago): Promise<ResultadoPago> {
    const url = process.env.PLIN_API_URL?.trim();
    const token = process.env.PLIN_API_TOKEN?.trim();
    if (url && token) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
          body: JSON.stringify({ amount: s.monto, reference: s.referencia ?? `pedido-${s.pedidoId}` }),
          signal: AbortSignal.timeout(10000),
        });
        const data = (await res.json().catch(() => ({}))) as { id?: string; status?: string; message?: string };
        return {
          ok: res.ok, proveedor: this.metodo, transaccionId: data.id ?? demo(this.metodo),
          estado: res.ok ? 'pagado' : 'rechazado', pasarela: 'manual',
          mensaje: data.message ?? (res.ok ? 'Plin verificado' : 'Plin rechazado'),
        };
      } catch (error) {
        return {
          ok: false, proveedor: this.metodo, transaccionId: '', estado: 'rechazado',
          mensaje: error instanceof Error ? error.message : 'No se pudo verificar Plin',
        };
      }
    }
    return {
      ok: true, proveedor: this.metodo, transaccionId: demo(this.metodo), estado: 'pagado',
      mensaje: 'Plin registrado por número de operación (modo demostración).',
      detalle: { referencia: s.referencia ?? '' },
    };
  }
}

/** Registro de microservicios de pago disponibles. */
export const procesadores: Record<MetodoPago, ProcesadorPago> = {
  efectivo: new ServicioEfectivo(),
  yape: new ServicioYape(),
  plin: new ServicioPlin(),
  transferencia: new ServicioTransferencia(),
  tarjeta: new ServicioTarjeta(),
};

export const metodosDisponibles = Object.values(procesadores).map((p) => ({
  metodo: p.metodo,
  nombre: p.metodo === 'tarjeta' && pasarelaTarjeta() === 'mercadopago'
    ? 'Tarjeta · Mercado Pago'
    : p.metodo === 'tarjeta' && pasarelaTarjeta() === 'niubiz'
      ? 'Tarjeta · Niubiz'
      : p.nombre,
  configurado:
    p.metodo === 'efectivo' ||
    (p.metodo === 'yape' && configurado('YAPE_API_URL')) ||
    (p.metodo === 'plin' && configurado('PLIN_API_URL')) ||
    (p.metodo === 'transferencia' && configurado('TRANSFERENCIA_API_URL')) ||
    (p.metodo === 'tarjeta' && Boolean(pasarelaTarjeta() || configurado('TARJETA_API_URL'))),
}));
