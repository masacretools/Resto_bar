import {
  ArrowRight,
  ChefHat,
  CreditCard,
  ConciergeBell,
  QrCode,
  ScanLine,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DemoMesaButton } from '@/components/DemoMesaButton';

const pasos = [
  { icon: QrCode, titulo: 'Escanea', texto: 'Un QR en tu mesa. Sin esperar, sin filas.' },
  { icon: Smartphone, titulo: 'Explora', texto: 'Carta con ingredientes y alérgenos al detalle.' },
  { icon: CreditCard, titulo: 'Paga y disfruta', texto: 'Cobras en caja y tu comanda llega a cocina.' },
];

const roles = [
  { icon: CreditCard, nombre: 'Cajero', texto: 'Cobra y libera mesas.' },
  { icon: ChefHat, nombre: 'Cocina', texto: 'Recibe y avanza comandas.' },
  { icon: ConciergeBell, nombre: 'Mozo', texto: 'Sirve y atiende el salón.' },
  { icon: QrCode, nombre: 'Admin', texto: 'Gestiona mesas y QR.' },
];

export function Home() {
  return (
    <main className="textura-nocturna grano min-h-screen overflow-hidden text-crema">
      {/* Halo de luz cálida ambiental */}
      <div className="luz-parpadeante pointer-events-none absolute left-1/2 top-[-18rem] h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-ambar/10 blur-[120px]" />

      <div className="relative mx-auto max-w-6xl px-6">
        {/* Cabecera */}
        <header className="flex items-center justify-between py-8">
          <Link to="/" className="group flex items-center gap-3">
            <div className="borde-dorado grid h-11 w-11 place-items-center rounded-full bg-ambar/10 text-ambar transition group-hover:bg-ambar/20">
              <ChefHat size={22} strokeWidth={1.5} />
            </div>
            <div>
              <p className="font-display text-xl font-bold tracking-[0.25em] text-crema">SABORES</p>
              <p className="text-[9px] uppercase tracking-[0.35em] text-ambar/70">Cocina & bar</p>
            </div>
          </Link>
          <Link
            to="/login"
            className="rounded-full border border-ambar/30 px-5 py-2.5 text-xs font-semibold uppercase tracking-widest text-ambar transition hover:border-ambar hover:bg-ambar/10"
          >
            Acceso del personal
          </Link>
        </header>

        {/* Hero */}
        <section className="relative py-20 text-center sm:py-28">
          <div className="mx-auto mb-6 flex items-center justify-center gap-4">
            <span className="h-px w-12 bg-ambar/40" />
            <span className="flex items-center gap-2 text-[11px] uppercase tracking-[0.4em] text-ambar">
              <Sparkles size={13} /> Restaurante Sabores
            </span>
            <span className="h-px w-12 bg-ambar/40" />
          </div>

          <h1 className="font-display mx-auto max-w-4xl text-5xl font-bold leading-[1.05] sm:text-7xl">
            La noche sabe a <span className="italic text-ambar">buena mesa</span>
          </h1>
          <p className="mx-auto mt-7 max-w-xl text-sm leading-relaxed text-crema/60 sm:text-base">
            Pide desde tu celular, sin interrumpir la conversación. Explora cada plato, conoce sus
            ingredientes y deja que la cocina haga el resto.
          </p>

          <div className="mx-auto mt-10 flex max-w-md flex-col items-center gap-5">
            <DemoMesaButton />
            <span className="text-[10px] uppercase tracking-[0.3em] text-crema/35">
              Sin registro · Abre una mesa de ejemplo
            </span>
          </div>
        </section>

        {/* Cinta de services */}
        <section className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3 border-y border-ambar/15 py-5 text-[11px] uppercase tracking-[0.3em] text-crema/45">
          <span>Carta digital</span>
          <span className="text-ambar/50">✦</span>
          <span>Pago en caja</span>
          <span className="text-ambar/50">✦</span>
          <span>Comanda en vivo</span>
          <span className="text-ambar/50">✦</span>
          <span>Sesión por QR</span>
        </section>

        {/* Experiencia en 3 pasos */}
        <section className="py-20">
          <div className="mb-12 text-center">
            <p className="text-[11px] uppercase tracking-[0.4em] text-ambar">La experiencia</p>
            <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">
              Tres pasos, <span className="italic text-ambar/90">cero esperas</span>
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {pasos.map((paso, i) => {
              const Icono = paso.icon;
              return (
                <article
                  key={paso.titulo}
                  className="borde-dorado group relative rounded-2xl bg-white/[0.03] p-8 backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:bg-white/[0.06]"
                >
                  <span className="font-display absolute right-5 top-3 text-5xl text-ambar/15">
                    {['I', 'II', 'III'][i]}
                  </span>
                  <div className="grid h-12 w-12 place-items-center rounded-xl bg-ambar/10 text-ambar transition group-hover:bg-ambar group-hover:text-nocturno">
                    <Icono size={22} strokeWidth={1.5} />
                  </div>
                  <h3 className="font-display mt-6 text-xl font-bold">{paso.titulo}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-crema/50">{paso.texto}</p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Dos mundos: comensal / equipo */}
        <section className="grid gap-6 pb-16 md:grid-cols-2">
          <article className="relative overflow-hidden rounded-3xl bg-ambar p-9 text-nocturno shadow-2xl brillo-ambar">
            <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/30 blur-3xl" />
            <div className="relative">
              <ScanLine size={26} strokeWidth={1.5} />
              <p className="mt-8 text-[10px] font-bold uppercase tracking-[0.35em] text-nocturno/50">
                Para ti
              </p>
              <h2 className="font-display mt-2 text-3xl font-bold">Soy comensal</h2>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-nocturno/70">
                Tu mesa, tu ritmo. Escanea, elige y pide sin levantarte.
              </p>
              <div className="mt-8">
                <DemoMesaButton oscuro />
              </div>
            </div>
          </article>

          <article className="borde-dorado relative overflow-hidden rounded-3xl bg-carbon/80 p-9 backdrop-blur">
            <div className="pointer-events-none absolute -bottom-16 -left-10 h-56 w-56 rounded-full bg-ambar/10 blur-3xl" />
            <div className="relative">
              <Users size={26} strokeWidth={1.5} className="text-ambar" />
              <p className="mt-8 text-[10px] font-bold uppercase tracking-[0.35em] text-ambar/60">
                Tras el telón
              </p>
              <h2 className="font-display mt-2 text-3xl font-bold">Soy del equipo</h2>
              <ul className="mt-5 grid grid-cols-2 gap-2">
                {roles.map((rol) => {
                  const Icono = rol.icon;
                  return (
                    <li
                      key={rol.nombre}
                      className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2.5"
                      title={rol.texto}
                    >
                      <Icono size={15} className="shrink-0 text-ambar" />
                      <span className="text-xs font-medium">{rol.nombre}</span>
                    </li>
                  );
                })}
              </ul>
              <Link
                to="/login"
                className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl border border-ambar/40 bg-ambar/10 py-3 text-xs font-bold uppercase tracking-widest text-ambar transition hover:bg-ambar hover:text-nocturno"
              >
                Ingresar <ArrowRight size={15} />
              </Link>
            </div>
          </article>
        </section>

        {/* Frase de cierre */}
        <section className="py-16 text-center">
          <span className="font-display text-5xl text-ambar/40">“</span>
          <p className="font-display mx-auto mt-2 max-w-2xl text-2xl italic leading-relaxed text-crema/80 sm:text-3xl">
            Que la tecnología se note lo justo, y el sabor lo sea todo.
          </p>
          <div className="mx-auto mt-6 h-px w-24 bg-ambar/40" />
          <p className="mt-4 text-[10px] uppercase tracking-[0.4em] text-crema/35">
            Restaurante Sabores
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
