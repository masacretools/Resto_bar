import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import type { PedidoResumen } from '../types.js';

let io: Server | undefined;

export function initSocket(server: HttpServer): void {
  io = new Server(server, {
    cors: {
      origin: process.env.CORS_ORIGIN ?? '*',
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    socket.on('suscribir:cocina', () => socket.join('cocina'));
    socket.on('suscribir:caja', () => socket.join('caja'));
    socket.on('suscribir:mesa', (token: string) => {
      if (typeof token === 'string') socket.join(`mesa:${token}`);
    });
  });
}

/** Pedido recién creado: lo ven caja y el comensal, todavía NO la cocina. */
export function emitirPedidoCreado(pedido: PedidoResumen): void {
  io?.to('caja').emit('pedido:actualizado', pedido);
  io?.to(`mesa:${pedido.mesaToken}`).emit('pedido:actualizado', pedido);
}

/** Caja cobró: la comanda aparece en cocina y se avisa a caja y mesa. */
export function emitirComandaNueva(pedido: PedidoResumen): void {
  io?.to('cocina').emit('comanda:nueva', pedido);
  io?.to('caja').emit('pedido:actualizado', pedido);
  io?.to(`mesa:${pedido.mesaToken}`).emit('pedido:actualizado', pedido);
}

/** Cambio de estado de cocina: se refleja en todos lados. */
export function emitirPedidoActualizado(pedido: PedidoResumen): void {
  io?.to('cocina').emit('pedido:actualizado', pedido);
  io?.to('caja').emit('pedido:actualizado', pedido);
  io?.to(`mesa:${pedido.mesaToken}`).emit('pedido:actualizado', pedido);
}
