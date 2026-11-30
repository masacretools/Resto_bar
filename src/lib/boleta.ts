import type { Pedido } from './types';

const etiquetas: Record<string, string> = {
  efectivo: 'Efectivo',
  yape: 'Yape',
  plin: 'Plin',
  transferencia: 'Transferencia',
  tarjeta: 'Tarjeta',
};

const fecha = (valor: string) =>
  new Date(valor).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' });

const esc = (valor: string) =>
  valor.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

/** Genera el HTML de la boleta (compartido entre pantalla y descarga). */
export function htmlBoleta(pedido: Pedido): string {
  const metodo = pedido.pago?.metodo;
  const items = pedido.items
    .map(
      (i) =>
        `<li style="display:flex;justify-content:space-between;gap:8px">` +
        `<span>${i.cantidad}× ${esc(i.productoNombre)}</span>` +
        `<span>S/ ${(Number(i.precioUnitario) * i.cantidad).toFixed(2)}</span></li>`,
    )
    .join('');

  return `<!doctype html><html lang="es"><head><meta charset="utf-8">
<title>Boleta Pedido #${pedido.id} · Sabores</title>
<style>
  body{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#2b2319;margin:0;padding:24px;background:#fff}
  .recibo{max-width:320px;margin:0 auto;font-size:12px}
  h1{font-size:13px;letter-spacing:.25em;text-transform:uppercase;margin:0 0 4px;text-align:center}
  .sub{text-align:center;color:#777;font-size:10px;letter-spacing:.15em}
  hr{border:0;border-top:1px dashed #999;margin:14px 0}
  ul{list-style:none;padding:0;margin:0;display:grid;gap:6px}
  .total{display:flex;justify-content:space-between;font-size:15px;font-weight:700}
  .pago{border:1px solid #ccc;background:#f6f6f6;padding:10px;margin-top:16px}
  .pago small{color:#777;text-transform:uppercase;letter-spacing:.1em}
  .pago strong{display:block;font-size:14px;text-transform:uppercase;margin-top:3px}
  .pie{text-align:center;color:#888;font-size:10px;margin-top:16px}
</style></head><body><div class="recibo">
<h1>Restaurante Sabores</h1><p class="sub">Cocina &amp; Bar</p><hr>
<p style="text-align:center;font-weight:700">BOLETA DE PAGO</p>
<p style="text-align:center">Pedido #${pedido.id} · Mesa ${esc(pedido.mesaNumero)}</p>
<p class="sub">${fecha(pedido.pago?.registradoEn ?? pedido.creadoEn)}</p><hr>
<ul>${items}</ul><hr>
<div class="total"><span>TOTAL</span><span>S/ ${Number(pedido.total).toFixed(2)}</span></div>
<div class="pago"><small>Método de pago</small><strong>${etiquetas[metodo ?? ''] ?? '—'}</strong>
${pedido.pago?.transaccionId ? `<p style="font-size:10px;word-break:break-all">Nº operación: ${esc(pedido.pago.transaccionId)}</p>` : ''}
${pedido.pagadoEn ? `<p style="font-size:10px">Pagado: ${fecha(pedido.pagadoEn)}</p>` : ''}</div>
<p class="pie">Gracias por su visita · Sabores</p>
</div></body></html>`;
}

/** Descarga la boleta como archivo .html (se puede guardar como PDF desde el navegador). */
export function descargarBoleta(pedido: Pedido): void {
  const blob = new Blob([htmlBoleta(pedido)], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `boleta-pedido-${pedido.id}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
