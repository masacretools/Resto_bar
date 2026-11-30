import type { ProcesadorPago, ResultadoPago, SolicitudPago } from './tipos';

/** Selecciona la pasarela activa para tarjetas según las variables configuradas. */
export function pasarelaTarjeta(): 'mercadopago' | 'niubiz' | null {
  if (process.env.MERCADOPAGO_ACCESS_TOKEN?.trim()) return 'mercadopago';
  if (process.env.NIUBIZ_ACCESS_TOKEN?.trim() || process.env.NIUBIZ_API_KEY?.trim()) return 'niubiz';
  return null;
}

/**
 * Mercado Pago (API oficial).
 * POST https://api.mercadopago.com/v1/payments
 * Authorization: Bearer <ACCESS_TOKEN>
 * Requiere payment_method_id, transaction_amount y payer.email.
 */
export class ServicioMercadoPago implements ProcesadorPago {
  readonly metodo = 'tarjeta' as const;
  readonly nombre = 'Mercado Pago';

  async iniciar(s: SolicitudPago): Promise<ResultadoPago> {
    const token = process.env.MERCADOPAGO_ACCESS_TOKEN?.trim();
    if (!token) {
      return {
        ok: false, proveedor: this.metodo, transaccionId: '', estado: 'rechazado',
        pasarela: 'mercadopago',
        mensaje: 'Falta MERCADOPAGO_ACCESS_TOKEN en las variables de entorno',
      };
    }
    if (!s.tokenTarjeta) {
      return {
        ok: false, proveedor: this.metodo, transaccionId: '', estado: 'rechazado',
        pasarela: 'mercadopago',
        mensaje: 'Falta el token de tarjeta generado en el frontend',
      };
    }

    try {
      const res = await fetch('https://api.mercadopago.com/v1/payments', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${token}`,
          'X-Idempotency-Key': `pedido-${s.pedidoId}-${s.referencia ?? ''}`,
        },
        body: JSON.stringify({
          transaction_amount: s.monto,
          description: `Pedido #${s.pedidoId} - Restaurante Sabores`,
          payment_method_id: 'visa',
          token: s.tokenTarjeta,
          external_reference: `pedido-${s.pedidoId}`,
          payer: { email: s.email ?? 'cliente@restaurante.com' },
        }),
        signal: AbortSignal.timeout(15000),
      });
      const data = (await res.json().catch(() => ({}))) as {
        id?: number; status?: string; status_detail?: string; message?: string;
      };
      const aprobado = data.status === 'approved' || data.status === 'pending';
      return {
        ok: res.ok && aprobado,
        proveedor: this.metodo,
        transaccionId: data.id ? String(data.id) : '',
        estado: data.status === 'approved' ? 'pagado' : data.status === 'pending' ? 'pendiente' : 'rechazado',
        pasarela: 'mercadopago',
        mensaje: data.status_detail ?? data.message ?? (res.ok ? 'Pago registrado' : 'Pago rechazado'),
      };
    } catch (error) {
      return {
        ok: false, proveedor: this.metodo, transaccionId: '', estado: 'rechazado',
        pasarela: 'mercadopago',
        mensaje: error instanceof Error ? error.message : 'No se pudo contactar con Mercado Pago',
      };
    }
  }
}

/**
 * Niubiz (Pasarela de pago peruana).
 * El flujo real es: 1) POST /v1/session (obtiene sessionKey) desde el backend,
 * 2) el frontend tokeniza la tarjeta con esa sessionKey,
 * 3) POST /v1/transactions con el token ( aquici se confirma el cargo).
 * Aquí implementamos el paso 3; el token debe venir del frontend.
 */
export class ServicioNiubiz implements ProcesadorPago {
  readonly metodo = 'tarjeta' as const;
  readonly nombre = 'Niubiz';

  async iniciar(s: SolicitudPago): Promise<ResultadoPago> {
    const token = process.env.NIUBIZ_ACCESS_TOKEN?.trim();
    if (!token) {
      return {
        ok: false, proveedor: this.metodo, transaccionId: '', estado: 'rechazado',
        pasarela: 'niubiz',
        mensaje: 'Falta NIUBIZ_ACCESS_TOKEN en las variables de entorno',
      };
    }
    if (!s.tokenTarjeta) {
      return {
        ok: false, proveedor: this.metodo, transaccionId: '', estado: 'rechazado',
        pasarela: 'niubiz',
        mensaje: 'Falta el token de tarjeta generado con la sessionKey de Niubiz',
      };
    }

    try {
      const res = await fetch('https://apisaltpay.niubiz.com.pe/payment/authorize', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          channel: 'web',
          capture: true,
          amount: s.monto.toFixed(2),
          currency: 'PEN',
          cardToken: s.tokenTarjeta,
          externalReference: `pedido-${s.pedidoId}`,
        }),
        signal: AbortSignal.timeout(15000),
      });
      const data = (await res.json().catch(() => ({}))) as {
        transactionId?: string; status?: string; description?: string;
      };
      const aprobado = data.status === 'Aprobada' || data.status === 'APROBADA' || data.status === 'approved';
      return {
        ok: res.ok && aprobado,
        proveedor: this.metodo,
        transaccionId: data.transactionId ?? '',
        estado: aprobado ? 'pagado' : 'rechazado',
        pasarela: 'niubiz',
        mensaje: data.description ?? (aprobado ? 'Pago aprobado' : 'Pago rechazado'),
      };
    } catch (error) {
      return {
        ok: false, proveedor: this.metodo, transaccionId: '', estado: 'rechazado',
        pasarela: 'niubiz',
        mensaje: error instanceof Error ? error.message : 'No se pudo contactar con Niubiz',
      };
    }
  }
}
