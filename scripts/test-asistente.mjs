import { responder } from '../src/lib/asistente.ts';

const datos = await (await fetch('http://localhost:3000/api/asistente/datos')).json();
if (!Array.isArray(datos.productos) || datos.productos.length === 0) {
  console.error('❌ El endpoint no devolvió productos');
  process.exit(1);
}
console.log(`📚 ${datos.productos.length} platos, ${datos.categorias.length} categorías, más pedido: ${datos.masPedido?.nombre}`);

const casos = [
  ['hola', /asistente/i],
  ['¿qué me recomiendas?', /más pedido/i],
  ['ingredientes del ceviche', /Pescado fresco, limón/i],
  ['descripción del lomo saltado', /Lomo salteado/i],
  ['ver cócteles', /Pisco Sour/],
  ['opciones vegetarianas', /sin carne/i],
  ['algo sin gluten', /sin ese alérgeno|sin gluten/i],
  ['alérgenos de la crema volta', /maní/i],
  ['el más barato', /económic/i],
  ['algo dulce', /dulce/i],
  ['algo ligero', /liger/i],
  ['para compartir', /compartir/i],
  ['algo picante', /picante/i],
  ['bebidas sin alcohol', /Bebidas disponibles/i],
  ['cuántos platos hay', /platos en/i],
  ['cuánto cuesta el pisco sour', /S\/ 24/],
  ['quiero un mojito', /agregar Mojito/i],
  ['pizza', /Pizza margherita/i],
  ['pregunta sin sentido', /No estoy seguro/i],
];

let fallos = 0;
for (const [pregunta, patron] of casos) {
  try {
    const r = responder(pregunta, datos);
    const ok = patron.test(r.texto);
    console.log(`  ${ok ? '✅' : '❌'} "${pregunta}" -> ${r.texto.split('\n')[0].slice(0, 80)}${r.sugerencias.length ? ` [${r.sugerencias.length}]` : ''}`);
    if (!ok) fallos++;
  } catch (error) {
    fallos++;
    console.log(`  ❌ "${pregunta}" -> EXCEPCIÓN ${error.message}`);
  }
}
console.log(fallos === 0 ? '\n🎉 Todo correcto' : `\n⚠ ${fallos} fallos`);
process.exit(fallos === 0 ? 0 : 1);
