import { ChefHat, CreditCard, QrCode, ScanLine, Smartphone, Users } from 'lucide-react';
import Link from 'next/link';
import { DemoMesaButton } from '@/components/DemoMesaButton';

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-300">
            <ChefHat size={26} />
            <span className="text-lg font-bold tracking-wide">Sabores</span>
          </div>
          <Link
            href="/login"
            className="rounded-lg border border-white/20 px-4 py-2 text-sm font-medium transition hover:bg-white/10"
          >
            Acceso del personal
          </Link>
        </header>

        <section className="py-14 text-center">
          <p className="text-xs uppercase tracking-[0.35em] text-amber-300">Restaurante Sabores</p>
          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-bold leading-tight sm:text-6xl">
            Pide desde tu celular, <span className="text-amber-300">sin esperar</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-slate-300">
            Escanea el QR de tu mesa, explora cada plato con sus ingredientes y envía tu pedido.
            Pagas en caja y la comanda llega sola a la cocina.
          </p>
        </section>

        <section className="grid gap-6 pb-12 md:grid-cols-2">
          <article className="rounded-3xl bg-white p-8 text-slate-900 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-amber-100">
                <ScanLine size={24} className="text-amber-700" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-700">
                  Para ti
                </p>
                <h2 className="text-2xl font-bold">Soy comensal</h2>
              </div>
            </div>

            <ol className="mt-6 space-y-4">
              {[
                { icon: QrCode, texto: 'Escanea el QR que está en tu mesa.' },
                { icon: Smartphone, texto: 'Mira la carta, los ingredientes y arma tu pedido.' },
                { icon: CreditCard, texto: 'Paga en caja. Tu comanda llega a cocina al instante.' },
              ].map((paso, i) => (
                <li key={paso.texto} className="flex items-center gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-900 text-xs font-bold text-white">
                    {i + 1}
                  </span>
                  <paso.icon size={18} className="shrink-0 text-slate-500" />
                  <span className="text-sm text-slate-700">{paso.texto}</span>
                </li>
              ))}
            </ol>

            <div className="mt-7">
              <DemoMesaButton />
              <p className="mt-2 text-center text-xs text-slate-400">
                Abre una mesa de ejemplo sin iniciar sesión
              </p>
            </div>
          </article>

          <article className="rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-white/10">
                <Users size={24} className="text-amber-300" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
                  Equipo
                </p>
                <h2 className="text-2xl font-bold">Soy del restaurante</h2>
              </div>
            </div>

            <p className="mt-6 text-sm leading-relaxed text-slate-300">
              Ingresa con tu cuenta según tu rol. Cada pantalla muestra solo lo que te corresponde:
            </p>

            <ul className="mt-5 space-y-3 text-sm">
              <li className="flex items-center gap-3 rounded-xl bg-white/5 px-4 py-3">
                <CreditCard size={18} className="text-amber-300" />
                <span>
                  <strong>Cajero</strong> — cobra los pedidos y libera mesas.
                </span>
              </li>
              <li className="flex items-center gap-3 rounded-xl bg-white/5 px-4 py-3">
                <ChefHat size={18} className="text-amber-300" />
                <span>
                  <strong>Cocina</strong> — recibe y avanza las comandas.
                </span>
              </li>
              <li className="flex items-center gap-3 rounded-xl bg-white/5 px-4 py-3">
                <QrCode size={18} className="text-amber-300" />
                <span>
                  <strong>Admin</strong> — gestiona mesas e imprime los QR.
                </span>
              </li>
            </ul>

            <Link
              href="/login"
              className="mt-7 flex w-full items-center justify-center rounded-xl border border-white/25 bg-white/10 px-5 py-3 font-semibold transition hover:bg-white/20"
            >
              Iniciar sesión
            </Link>
          </article>
        </section>

        <footer className="border-t border-white/10 py-6 text-center text-xs text-slate-500">
          Una sesión activa por cada QR · Los pedidos no llegan a cocina hasta pagar en caja
        </footer>
      </div>
    </main>
  );
}
