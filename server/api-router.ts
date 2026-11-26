import { Router } from 'express';
import { login, me } from '../src/handlers/auth';
import { getCarta } from '../src/handlers/carta';
import {
  abrirSesion,
  crearMesa,
  getMesa,
  liberarMesa,
  listarMesas,
  mesaDemo,
  qrMesa,
} from '../src/handlers/mesas';
import {
  cambiarEstado,
  crearPedido,
  getPedido,
  pedidosCocina,
  pedidosDeMesa,
  pedidosPendientes,
} from '../src/handlers/pedidos';
import { pagar, pagosPorPedido } from '../src/handlers/pagos';
import { actualizarProducto, crearProducto, listarProductos } from '../src/handlers/productos';
import firmarCloudinary from '../api/cloudinary/firmar';

export const apiRouter = Router();

apiRouter.post('/auth/login', login);
apiRouter.get('/auth/me', me);

apiRouter.get('/carta', getCarta);

apiRouter.get('/mesas', listarMesas);
apiRouter.post('/mesas', crearMesa);
apiRouter.get('/mesas/demo', mesaDemo);
apiRouter.get('/mesas/:token', getMesa);
apiRouter.post('/mesas/:token/sesion', abrirSesion);
apiRouter.post('/mesas/:token/liberar', liberarMesa);
apiRouter.get('/mesas/:token/qr', qrMesa);

apiRouter.post('/pedidos', crearPedido);
apiRouter.get('/pedidos/pendientes', pedidosPendientes);
apiRouter.get('/pedidos/cocina', pedidosCocina);
apiRouter.get('/pedidos/mesa/:token', pedidosDeMesa);
apiRouter.get('/pedidos/:id', getPedido);
apiRouter.patch('/pedidos/:id/estado', cambiarEstado);

apiRouter.post('/pagos', pagar);
apiRouter.get('/pagos/pedido/:pedidoId', pagosPorPedido);

apiRouter.get('/cloudinary/firmar', firmarCloudinary);

apiRouter.get('/productos', listarProductos);
apiRouter.post('/productos', crearProducto);
apiRouter.patch('/productos/:id', actualizarProducto);
