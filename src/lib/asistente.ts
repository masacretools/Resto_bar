import type { DatosAsistente, ProductoAsistente } from './types';

export interface RespuestaAsistente {
  texto: string;
  /** Productos que el asistente propone agregar al pedido. */
  sugerencias: ProductoAsistente[];
}

const normaliza = (valor: string) =>
  valor
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/** Quita palabras de mando para quedarse con el nombre del plato. */
function extraerTermino(mensaje: string): string {
  return normaliza(mensaje)
    .replace(
      /\b(ingredientes del|ingredientes de los|ingredientes de la|ingredientes de|ingredientes|alergenos del|alergenos de|alérgenos del|alérgenos de|alergenos|alérgenos|que lleva|que contiene|cuanto cuesta|cuánto cuesta|cuesta|precio de|precio del|quiero|pedir|agregar|añadir|anadir|ordenar|llevo|dame|ver|mostrar|buscar|un|una|unos|unas|el|la|los|las|de|del|por favor)\b/g,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .trim();
}

function buscarProductos(datos: DatosAsistente, termino: string): ProductoAsistente[] {
  const q = extraerTermino(termino);
  if (!q) return [];
  const categoria = datos.categorias.find((c) => normaliza(c.nombre) === q || normaliza(c.nombre).includes(q));

  // Coincidencia por categoría o por palabras del nombre/descripción/ingredientes.
  const palabras = q.split(' ').filter((p) => p.length > 2);
  return datos.productos.filter((p) => {
    if (categoria && p.categoriaId === categoria.id) return true;
    const texto = normaliza(`${p.nombre} ${p.descripcion ?? ''} ${p.ingredientes ?? ''}`);
    return palabras.every((palabra) => texto.includes(palabra));
  });
}

function lista(productos: ProductoAsistente[]): string {
  return productos
    .slice(0, 6)
    .map((p) => `• ${p.nombre} — S/ ${p.precio}`)
    .join('\n');
}

/**
 * Motor de recomendaciones basado en reglas y en datos reales de la carta.
 * No depende de servicios externos de IA: funciona siempre y responde rápido.
 */
export function responder(mensaje: string, datos: DatosAsistente): RespuestaAsistente {
  const q = normaliza(mensaje);

  // Saludo / ayuda
  if (/^(hola|buenas|hey|hi|ayuda|que puedes|help)/.test(q)) {
    return {
      texto:
        '¡Hola! Soy el asistente de Sabores 🍽️. Puedo recomendarte el plato más pedido, ' +
        'decirte los ingredientes de cualquier plato o ayudarte a armar tu pedido. ' +
        'Prueba: “¿qué me recomiendas?”, “ingredientes del lomo saltado” o “quiero un pisco sour”.',
      sugerencias: [],
    };
  }

  // Más pedido / recomendación
  if (/(mas pedido|más pedido|recomiend|recomendacion|recomendación|mejor|popular|clasico|clásico|top)/.test(q)) {
    const top = datos.masPedido;
    const producto = top && datos.productos.find((p) => p.id === top.productoId);
    if (producto) {
      return {
        texto:
          `El plato más pedido es ${producto.nombre} (${top!.unidades} unidades) — S/ ${producto.precio}. ` +
          `${producto.descripcion ?? ''}${producto.ingredientes ? ` Ingredientes: ${producto.ingredientes}.` : ''} ` +
          '¿Lo agrego a tu pedido?',
        sugerencias: [producto],
      };
    }
    const preferido = datos.productos[0];
    return preferido
      ? {
          texto: `Aún no hay un histórico de pedidos. Te recomiendo ${preferido.nombre} — S/ ${preferido.precio}. ¿Lo agrego?`,
          sugerencias: [preferido],
        }
      : { texto: 'La carta todavía no tiene platos disponibles.', sugerencias: [] };
  }

  // Ingredientes / alérgenos
  if (/(ingredient|alergen|alérgen|contiene|que lleva|qué lleva)/.test(q)) {
    const encontrados = buscarProductos(datos, q);
    if (encontrados.length === 0) {
      return {
        texto: 'No encontré ese plato. Dime el nombre de un plato de la carta, por ejemplo “ingredientes del ceviche”.',
        sugerencias: [],
      };
    }
    const p = encontrados[0];
    return {
      texto:
        `${p.nombre}: ${p.ingredientes ?? 'No tenemos ingredientes registrados.'}` +
        (p.alergenos ? ` Alérgenos: ${p.alergenos}.` : ' Sin alérgenos registrados.') +
        ` Precio: S/ ${p.precio}.`,
      sugerencias: [p],
    };
  }

  // Carta / categorías / ver platos
  if (/(carta|platos|menu|menú|opciones|tienen|hay|ver|mostrar|lista)/.test(q)) {
    const categoria = datos.categorias.find((c) => q.includes(normaliza(c.nombre)));
    const productos = categoria
      ? datos.productos.filter((p) => p.categoriaId === categoria.id)
      : datos.productos;
    return {
      texto: `${categoria ? categoria.nombre : 'Nuestra carta'}:\n${lista(productos)}`,
      sugerencias: productos.slice(0, 3),
    };
  }

  // Precio
  if (/(precio|cuesta|cuanto|cuánto|costo)/.test(q)) {
    const encontrados = buscarProductos(datos, q);
    if (encontrados.length === 0) {
      return { texto: 'No encontré ese plato. Pregunta por un nombre de la carta.', sugerencias: [] };
    }
    return {
      texto: encontrados
        .slice(0, 4)
        .map((p) => `${p.nombre}: S/ ${p.precio}`)
        .join('\n'),
      sugerencias: encontrados.slice(0, 2),
    };
  }

  // Pedir / agregar / quiero
  if (/(quiero|pedir|agregar|añadir|anadir|ordenar|llevo|dame)/.test(q)) {
    const encontrados = buscarProductos(datos, q);
    if (encontrados.length === 0) {
      return {
        texto: 'No encontré ese plato. Puedo ayudarte si me dices el nombre exacto, por ejemplo “quiero un lomo saltado”.',
        sugerencias: [],
      };
    }
    return {
      texto: `Claro, puedo agregar ${encontrados[0].nombre} (S/ ${encontrados[0].precio}). Pulsa el botón de abajo para añadirlo a tu pedido.`,
      sugerencias: [encontrados[0]],
    };
  }

  // Búsqueda genérica por nombre de plato
  const encontrados = buscarProductos(datos, q);
  if (encontrados.length > 0) {
    return {
      texto: `Encontré ${encontrados.length === 1 ? 'este plato' : 'estos platos'}:\n${lista(encontrados)}`,
      sugerencias: encontrados.slice(0, 3),
    };
  }

  return {
    texto:
      'No estoy seguro de qué plato buscas. Puedo ayudarte con: “recomiéndame un plato”, ' +
      '“ingredientes del ceviche”, “ver cócteles” o “cuánto cuesta el lomo saltado”.',
    sugerencias: [],
  };
}
