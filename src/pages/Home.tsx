import { ArrowRight, ChefHat, CreditCard, ConciergeBell, QrCode, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

const areas = [
  {
    icono: CreditCard,
    nombre: 'Caja',
    texto: 'Cobra pedidos, elige el método de pago e imprime la boleta.',
    ruta: '/caja',
    color: 'from-emerald-500/20 to-emerald-500/5 text-emerald-300 ring-emerald-400/30',
  },
  {
    icono: ChefHat,
    nombre: 'Cocina',
    texto: 'Comandas en vivo, disponibilidad de platos e historial por mesa.',
    ruta: '/cocina',
    color: 'from-orange-500/20 to-orange-500/5 text-orange-300 ring-orange-400/30',
  },
  {
    icono: ConciergeBell,
    nombre: 'Salón · Mozo',
    texto: 'Entrega pedidos listos y libera mesas.',
    ruta: '/salon',
    color: 'from-violet-500/20 to-violet-500/5 text-violet-300 ring-violet-400/30',
  },
  {
    icono: QrCode,
    nombre: 'Administración',
    texto: 'QR de mesas, precios y carta completa.',
    ruta: '/admin/mesas',
    color: 'from-sky-500/20 to-sky-500/5 text-sky-300 ring-sky-400/30',
  },
];

/** Portal privado del personal. El comensal entra únicamente escaneando el QR de su mesa. */
export function Home() {
  return (
    <main className="textura-nocturna grano min-h-screen text-crema">
      <div className="luz-parpadeante pointer-events-none absolute left-1/2 top-[-18rem] h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-ambar/10 blur-[120px]" />

      <div className="relative mx-auto max-w-5xl px-6">
        <header className="flex items-center justify-between py-8">
          <div className="flex items-center gap-3">
            <div className="borde-dorado grid h-11 w-11 place-items-center rounded-full bg-ambar/10 text-ambar">
              <ChefHat size={22} strokeWidth={1.5} />
            </div>
            <div>
              <p className="font-display text-xl font-bold tracking-[0.25em]">SABORES</p>
              <p className="text-[9px] uppercase tracking-[0.35em] text-ambar/70">Cocina & bar</p>
            </div>
          </div>
          <span className="flex items-center gap-2 rounded-full border border-ambar/25 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-ambar">
            <ShieldCheck size={13} /> Área del personal
          </span>
        </header>

        <section className="py-16 text-center sm:py-20">
          <div className="mx-auto mb-6 flex items-center justify-center gap-4">
            <span className="h-px w-12 bg-ambar/40" />
            <span className="text-[11px] uppercase tracking-[0.4em] text-ambar">Restaurante Sabores</span>
            <span className="h-px w-12 bg-ambar/40" />
          </div>
          <h1 className="font-display mx-auto max-w-3xl text-4xl font-bold leading-tight sm:text-6xl">
            Acceso del <span className="italic text-ambar">equipo</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-crema/55">
            Este sitio es exclusivo para el personal. Los comensales ingresan escaneando el QR de su
            mesa, que los lleva directo a la carta.
          </p>
          <Link
            to="/login"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-ambar px-7 py-3 text-sm font-extrabold text-nocturno transition hover:bg-amber-300"
          >
            Iniciar sesión <ArrowRight size={16} />
          </Link>
        </section>

        <section className="pb-8">
          <p className="mb-5 text-[11px] font-bold uppercase tracking-[0.4em] text-ambar/70">
            Áreas de trabajo
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {areas.map((area) => {
              const Icono = area.icono;
              return (
                <Link
                  key={area.nombre}
                  to={area.ruta}
                  className="borde-dorado group rounded-2xl bg-carbon/60 p-6 transition hover:bg-carbon"
                >
                  <div className={`grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br ring-1 ${area.color}`}>
                    <Icono size={20} />
                  </div>
                  <h2 className="font-display mt-5 text-xl font-bold">{area.nombre}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-crema/50">{area.texto}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-ambar opacity-0 transition group-hover:opacity-100">
                    Abrir <ArrowRight size={13} />
                  </span>
                </Link>
              );
            })}
          </div>
          <p className="mt-5 text-center text-xs text-crema/35">
            Cada área solicita tu usuario y contraseña al entrar.
          </p>
        </section>

        <section className="my-10 rounded-2xl border border-dashed border-ambar/20 p-6 text-center">
          <p className="font-display text-lg italic text-crema/70">
            “La tecnología se nota lo justo, y el sabor lo es todo.”
          </p>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-ambar/10 py-8 text-[11px] text-crema/35">
          <span>© {new Date().getFullYear()} Sabores · Cocina & bar</span>
          <span>Una sesión por QR · Pedidos que llegan a cocina tras el pago</span>
        </footer>
      </div>
    </main>
  );
}
