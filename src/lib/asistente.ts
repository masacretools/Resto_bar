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
      /\b(ingredientes del|ingredientes de los|ingredientes de la|ingredientes de|ingredientes|alergenos del|alergenos de|alérgenos del|alérgenos de|alergenos|alérgenos|descripcion del|descripción del|descripcion de|descripción de|como es el|cómo es el|que lleva|que contiene|cuanto cuesta|cuánto cuesta|cuesta|precio de|precio del|quiero|pedir|agregar|añadir|anadir|ordenar|llevo|dame|ver|mostrar|buscar|un|una|unos|unas|el|la|los|las|de|del|por favor)\b/g,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .trim();
}

function buscarProductos(datos: DatosAsistente, termino: string): ProductoAsistente[] {
  const q = extraerTermino(termino);
  if (!q) return [];
  const categoria = datos.categorias.find(
    (c) => normaliza(c.nombre) === q || normaliza(c.nombre).includes(q),
  );

  const palabras = q.split(' ').filter((p) => p.length > 2);
  return datos.productos.filter((p) => {
    if (categoria && p.categoriaId === categoria.id) return true;
    const texto = normaliza(`${p.nombre} ${p.descripcion ?? ''} ${p.ingredientes ?? ''}`);
    return palabras.every((palabra) => texto.includes(palabra));
  });
}

function lista(productos: ProductoAsistente[]): string {
  return productos
    .slice(0, 8)
    .map((p) => `• ${p.nombre} — S/ ${p.precio}`)
    .join('\n');
}

function productosDeCategoria(datos: DatosAsistente, nombre: string): ProductoAsistente[] {
  const cat = datos.categorias.find((c) => normaliza(c.nombre).includes(normaliza(nombre)));
  return cat ? datos.productos.filter((p) => p.categoriaId === cat.id) : [];
}

/** Respuesta breve con varios platos y sus sugerencias. */
function varios(texto: string, productos: ProductoAsistente[]): RespuestaAsistente {
  return { texto, sugerencias: productos.slice(0, 3) };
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
        'decirte ingredientes, alérgenos y precios, buscar opciones vegetarianas o sin gluten, ' +
        'mostrarte postres y cócteles y ayudarte a armar tu pedido. ' +
        'Prueba: “¿qué me recomiendas?”, “opciones vegetarianas”, “ingredientes del lomo saltado” o “ver cócteles”.',
      sugerencias: [],
    };
  }

  // Más pedido / recomendación genérica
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

  // Recomendación por preferencia: algo ligero / para compartir / dulce / picante
  if (/(liger|saludab|ensalada|verdura|compartir|para dos|dulce|postre|picante|caliente|rapido|rápido)/.test(q)) {
    let productos: ProductoAsistente[] = [];
    let texto = '';
    if (/(liger|saludab|verdura)/.test(q)) {
      productos = datos.productos.filter((p) =>
        /pescado|pollo|ensalada|choclo|limon|limón/i.test(`${p.nombre} ${p.ingredientes ?? ''}`),
      );
      texto = 'Opciones ligeras que te pueden gustar:\n';
    } else if (/(compartir|para dos)/.test(q)) {
      productos = productosDeCategoria(datos, 'entradas');
      texto = 'Para compartir, nuestras entradas:\n';
    } else if (/(dulce|postre)/.test(q)) {
      productos = productosDeCategoria(datos, 'postres');
      texto = 'Algo dulce para terminar:\n';
    } else if (/(picante|caliente)/.test(q)) {
      productos = datos.productos.filter((p) => /aji|ají|picante/i.test(p.ingredientes ?? ''));
      texto = 'Platos con un toque picante:\n';
    } else {
      productos = datos.productos.slice(0, 5);
      texto = 'Opciones rápidas de nuestra carta:\n';
    }
    if (productos.length === 0) return { texto: 'No encontré opciones con esa preferencia.', sugerencias: [] };
    return varios(`${texto}${lista(productos)}`, productos);
  }

  // Vegetariano / vegano / sin carne / sin pescado
  if (/(vegetarian|vegan|sin carne|sin pescado|sin marisco)/.test(q)) {
    const vegetarianos = datos.productos.filter((p) => {
      const texto = normaliza(`${p.nombre} ${p.ingredientes ?? ''}`);
      return !/pescado|pollo|carne de res|lomo|corazon|corazón|camaron|camarón|huevo|leche|queso|mantequilla|crema/.test(texto);
    });
    if (vegetarianos.length === 0) return { texto: 'No tengo opciones veganas registradas.', sugerencias: [] };
    return varios(`Opciones sin carne ni lácteos (${vegetarianos.length}):\n${lista(vegetarianos)}`, vegetarianos);
  }

  // Sin gluten / sin lactosa / sin maní / alérgenos
  if (/(sin gluten|gluten|sin lactosa|lactosa|sin mani|sin maní|alergen|alérgen|alergia)/.test(q)) {
    const encontrados = buscarProductos(datos, q);
    if (encontrados.length > 0) {
      return {
        texto:
          `${encontrados[0].nombre}: ${encontrados[0].ingredientes ?? 'Sin ingredientes registrados.'} ` +
          `Alérgenos: ${encontrados[0].alergenos ?? 'ninguno registrado'}.`,
        sugerencias: [encontrados[0]],
      };
    }
    const alergenos = [...new Set(datos.productos.map((p) => p.alergenos).filter(Boolean))] as string[];
    const libres = datos.productos.filter((p) => {
      const a = normaliza(p.alergenos ?? '');
      if (/gluten/.test(q)) return !a.includes('gluten');
      if (/lactosa|leche/.test(q)) return !/lacteo|leche|queso|mantequilla/.test(a);
      if (/mani|maní/.test(q)) return !a.includes('mani');
      return false;
    });
    return varios(
      `Productos sin ese alérgeno (${libres.length}):\n${lista(libres)}\nAlérgenos presentes en la carta: ${alergenos.join(', ') || 'ninguno'}.`,
      libres,
    );
  }

  // Ingredientes / descripción / qué lleva
  if (/(ingredient|que lleva|qué lleva|contiene|descripcion|descripción|como es|cómo es)/.test(q)) {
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
        `${p.nombre}. ${p.descripcion ?? ''}` +
        (p.ingredientes ? ` Ingredientes: ${p.ingredientes}.` : '') +
        (p.alergenos ? ` Alérgenos: ${p.alergenos}.` : ' Sin alérgenos registrados.') +
        ` Precio: S/ ${p.precio}.`,
      sugerencias: [p],
    };
  }

  // Barato / económico / presupuesto
  if (/(barat|econom|económ|mas barato|más barato|precio bajo|presupuesto)/.test(q)) {
    const ordenados = [...datos.productos].sort((a, b) => Number(a.precio) - Number(b.precio));
    return varios(`Las opciones más económicas:\n${lista(ordenados.slice(0, 6))}`, ordenados.slice(0, 3));
  }

  // Bebidas sin alcohol / con alcohol
  if (/(sin alcohol|sin alcoholico|sin alcohólico|bebida|refresco|gaseosa|jugo)/.test(q)) {
    const bebidas = [
      ...productosDeCategoria(datos, 'bebidas'),
      ...productosDeCategoria(datos, 'cervezas'),
    ];
    const filtradas = /sin alcohol/.test(q)
      ? bebidas.filter((p) => normaliza(p.nombre).includes('cerveza') === false)
      : bebidas;
    return varios(`Bebidas disponibles:\n${lista(filtradas)}`, filtradas);
  }

  // Carta / categorías / cuántos platos hay
  if (/(carta|platos|menu|menú|opciones|tienen|hay|ver|mostrar|lista|cuantos|cuántos)/.test(q)) {
    const categoria = datos.categorias.find((c) => q.includes(normaliza(c.nombre)));
    const productos = categoria
      ? datos.productos.filter((p) => p.categoriaId === categoria.id)
      : datos.productos;
    const cabecera = categoria
      ? `${categoria.nombre} (${productos.length})`
      : `Nuestra carta (${productos.length} platos en ${datos.categorias.length} categorías)`;
    return varios(`${cabecera}:\n${lista(productos)}`, productos);
  }

  // Precio
  if (/(precio|cuesta|cuanto|cuánto|costo|valor)/.test(q)) {
    const encontrados = buscarProductos(datos, q);
    if (encontrados.length === 0) {
      return { texto: 'No encontré ese plato. Pregunta por un nombre de la carta.', sugerencias: [] };
    }
    return varios(
      encontrados.slice(0, 6).map((p) => `${p.nombre}: S/ ${p.precio}`).join('\n'),
      encontrados.slice(0, 2),
    );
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
    return varios(
      `Encontré ${encontrados.length === 1 ? 'este plato' : 'estos platos'}:\n${lista(encontrados)}`,
      encontrados,
    );
  }

  return {
    texto:
      'No estoy seguro de qué plato buscas. Puedo ayudarte con: “recomiéndame un plato”, ' +
      '“ingredientes del ceviche”, “opciones vegetarianas”, “algo sin gluten”, “ver cócteles”, ' +
      '“el más barato” o “cuánto cuesta el lomo saltado”.',
    sugerencias: [],
  };
}
