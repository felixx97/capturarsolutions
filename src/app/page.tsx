import Link from "next/link";
import {
  ArrowRight,
  ChefHat,
  HeartHandshake,
  Layers,
  LayoutDashboard,
  QrCode,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";

export default function CapturarHomePage() {
  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#141414]">
      {/* Navegação Clean */}
      <header className="sticky top-0 z-40 border-b border-black/5 bg-[#FAF8F5]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#141414] text-sm font-semibold tracking-tight text-[#FAF8F5]">
              CS
            </span>
            <div className="leading-tight">
              <span className="block font-montserrat text-xs font-semibold uppercase tracking-[0.22em] text-[#141414]">
                Capturar
              </span>
              <span className="block text-[11px] tracking-wide text-neutral-500">
                Solutions
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-neutral-600 md:flex">
            <a href="#essencia" className="transition hover:text-[#141414]">
              Nossa Essência
            </a>
            <a href="#solucoes" className="transition hover:text-[#141414]">
              Soluções
            </a>
            <a href="#projetos" className="transition hover:text-[#141414]">
              Projetos ao Vivo
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-full border border-black/10 px-4 py-2 text-xs font-medium text-neutral-700 transition hover:border-black/25 hover:bg-white"
            >
              Área da Equipe
            </Link>
            <Link
              href="/bertola"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#141414] px-4 py-2 text-xs font-medium text-[#FAF8F5] transition hover:bg-neutral-800"
            >
              Ver Piloto Bertola
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Humanizado e Clean */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-96 max-w-4xl rounded-full bg-gradient-to-r from-[#C17A47]/12 via-[#E8D8C7]/35 to-transparent blur-3xl" />

        <div className="mx-auto max-w-6xl px-6 pb-20 pt-20 md:pb-28 md:pt-28">
          <div className="max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/80 px-3.5 py-1.5 text-xs font-medium text-neutral-700">
              <Sparkles className="h-3.5 w-3.5 text-[#C17A47]" />
              Agência humanizada de tecnologia e experiência digital
            </div>

            <h1 className="font-playfair text-4xl font-semibold leading-[1.12] tracking-tight text-[#141414] sm:text-5xl md:text-6xl">
              Desenvolvemos soluções digitais{" "}
              <span className="italic text-[#7A1F16]">humanizadas</span> para o
              crescimento real do seu negócio.
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg">
              Na <strong className="font-medium text-[#141414]">Capturar Solutions</strong>,
              unimos escuta próxima, identidade visual autoral e engenharia própria
              para tirar a complexidade do dia a dia da sua operação — do primeiro
              toque do cliente até a gestão no bastidor.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/bertola"
                className="inline-flex items-center gap-2 rounded-full bg-[#141414] px-6 py-3.5 text-sm font-medium text-[#FAF8F5] shadow-sm transition hover:bg-neutral-800"
              >
                Explorar Cardápio Bertola Parrilla
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/demo"
                className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white px-6 py-3.5 text-sm font-medium text-[#141414] transition hover:border-black/30 hover:bg-neutral-50"
              >
                Abrir Ambiente Demo (Prospecção)
              </Link>
            </div>
          </div>

          {/* Métricas conceituais limpas sem inventar números falsos */}
          <div className="mt-16 grid gap-6 border-t border-black/10 pt-10 sm:grid-cols-3">
            <div>
              <p className="font-montserrat text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C17A47]">
                01 • Atendimento Próximo
              </p>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                Gente real construindo com você. Sem templates engessados ou
                atendimento robotizado.
              </p>
            </div>
            <div>
              <p className="font-montserrat text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C17A47]">
                02 • Design com Identidade
              </p>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                Cada cliente recebe a estética fiel à sua marca, valorizando o
                produto e a experiência presencial.
              </p>
            </div>
            <div>
              <p className="font-montserrat text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C17A47]">
                03 • Tecnologia Própria
              </p>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                Plataforma independente, rápida e escalável — com controle total
                sobre pedidos, dados e evolução.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Nossa Essência & Soluções */}
      <section id="essencia" className="border-t border-black/5 bg-white py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-2xl">
            <p className="font-montserrat text-xs font-semibold uppercase tracking-[0.2em] text-[#C17A47]">
              Como trabalhamos
            </p>
            <h2 className="mt-3 font-playfair text-3xl font-semibold text-[#141414] sm:text-4xl">
              Tecnologia que respeita o ritmo do seu negócio.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-neutral-600 sm:text-base">
              Começamos digitalizando operações gastronômicas com cardápios
              automatizados de mesa, cozinha integrada e gestão inteligente — e
              crescemos junto com empresas que valorizam eficiência e acolhimento.
            </p>
          </div>

          <div id="solucoes" className="mt-12 grid gap-6 md:grid-cols-3">
            <div className="rounded-3xl border border-black/5 bg-[#FAF8F5] p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#141414] text-[#E8D8C7]">
                <HeartHandshake className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-playfair text-xl font-semibold text-[#141414]">
                Abordagem Humanizada
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">
                Entendemos o salão, a cozinha e o caixa antes de escrever código.
                Cada fluxo nasce da rotina real da equipe.
              </p>
            </div>

            <div className="rounded-3xl border border-black/5 bg-[#FAF8F5] p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#7A1F16] text-[#E8D8C7]">
                <QrCode className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-playfair text-xl font-semibold text-[#141414]">
                Operação de Mesa Inteligente
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">
                Cardápio via QR Code, busca instantânea, sugestões que elevam o
                ticket médio, PIX integrado e comandas direto para a cozinha.
              </p>
            </div>

            <div className="rounded-3xl border border-black/5 bg-[#FAF8F5] p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C17A47] text-white">
                <Layers className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-playfair text-xl font-semibold text-[#141414]">
                Gestão & Indicadores Reais
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">
                Painel completo com faturamento, pratos mais vendidos, horários de
                pico, cupons, fotos otimizadas e controle de estoque ao vivo.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Projetos & Ambientes de Teste Local */}
      <section id="projetos" className="border-t border-black/5 bg-[#FAF8F5] py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-montserrat text-xs font-semibold uppercase tracking-[0.2em] text-[#C17A47]">
                Portfólio & Ecossistema Piloto
              </p>
              <h2 className="mt-2 font-playfair text-3xl font-semibold text-[#141414] sm:text-4xl">
                Experimente nossa plataforma na prática.
              </h2>
            </div>
            <Link
              href="/master"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-neutral-600 transition hover:text-[#141414]"
            >
              <ShieldCheck className="h-4 w-4 text-[#7A1F16]" />
              Painel Master Capturar
            </Link>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-12">
            {/* Case Piloto Bertola Parrilla */}
            <div className="overflow-hidden rounded-3xl border border-black/10 bg-[#0B0B0B] text-[#E8D8C7] shadow-xl lg:col-span-8">
              <div className="grid h-full md:grid-cols-12">
                <div className="relative min-h-[240px] md:col-span-5">
                  <img
                    src="/images/bertola/hero-parrilla.jpg"
                    alt="Bertola Parrilla na brasa"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-transparent to-transparent md:bg-gradient-to-r" />
                  <span className="absolute left-4 top-4 rounded-full bg-[#7A1F16] px-3 py-1 font-montserrat text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E8D8C7]">
                    Projeto Piloto
                  </span>
                </div>

                <div className="flex flex-col justify-between p-7 md:col-span-7">
                  <div>
                    <p className="font-montserrat text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C17A47]">
                      capturarsolutions.com.br/bertola
                    </p>
                    <h3 className="mt-2 font-playfair text-3xl font-bold text-[#E8D8C7]">
                      Bertola Parrilla
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#E8D8C7]/75">
                      Cardápio editorial fiel ao Brand Book oficial, pedidos por
                      mesa sem taxa de serviço, PIX com QR Code e Copia e Cola,
                      KDS ao vivo da cozinha e gestão completa.
                    </p>
                  </div>

                  <div className="mt-7 flex flex-wrap gap-2.5">
                    <Link
                      href="/bertola/mesa/05"
                      className="inline-flex items-center gap-2 rounded-full bg-[#C17A47] px-5 py-2.5 text-xs font-semibold text-[#0B0B0B] transition hover:bg-[#d18a57]"
                    >
                      <UtensilsCrossed className="h-3.5 w-3.5" />
                      Cardápio Mesa 05
                    </Link>
                    <Link
                      href="/bertola/cozinha"
                      className="inline-flex items-center gap-2 rounded-full border border-[#E8D8C7]/25 px-4 py-2.5 text-xs font-medium text-[#E8D8C7] transition hover:border-[#C17A47] hover:text-[#C17A47]"
                    >
                      <ChefHat className="h-3.5 w-3.5" />
                      Cozinha / Caixa
                    </Link>
                    <Link
                      href="/bertola/admin"
                      className="inline-flex items-center gap-2 rounded-full border border-[#E8D8C7]/25 px-4 py-2.5 text-xs font-medium text-[#E8D8C7] transition hover:border-[#C17A47] hover:text-[#C17A47]"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5" />
                      Painel Admin
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Ambiente Demonstrativo para Prospecção */}
            <div className="flex flex-col justify-between rounded-3xl border border-black/10 bg-white p-7 lg:col-span-4">
              <div>
                <span className="inline-block rounded-full bg-[#FAF8F5] px-3 py-1 font-montserrat text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C17A47]">
                  Prospecção em Tablet
                </span>
                <h3 className="mt-4 font-playfair text-2xl font-semibold text-[#141414]">
                  Casa Brava Grill (Demo)
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">
                  Restaurante fictício pronto para apresentações comerciais
                  presenciais, sem misturar dados com a operação real do Bertola.
                </p>
              </div>

              <div className="mt-6 space-y-2.5">
                <Link
                  href="/demo/mesa/01"
                  className="flex w-full items-center justify-between rounded-2xl border border-black/10 bg-[#FAF8F5] px-4 py-3 text-xs font-semibold text-[#141414] transition hover:border-black/25"
                >
                  <span>Abrir Cardápio /demo</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/master"
                  className="flex w-full items-center justify-between rounded-2xl border border-black/10 px-4 py-3 text-xs font-medium text-neutral-600 transition hover:bg-neutral-50"
                >
                  <span>Gerenciar Clientes (/master)</span>
                  <ShieldCheck className="h-4 w-4 text-[#7A1F16]" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer Clean */}
      <footer className="border-t border-black/5 bg-white py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-xs text-neutral-500 sm:flex-row">
          <p>
            © {new Date().getFullYear()} <strong className="text-[#141414]">Capturar Solutions</strong> — Agência Humanizada de Soluções Digitais.
          </p>
          <div className="flex items-center gap-5">
            <Link href="/bertola" className="hover:text-[#141414]">
              Bertola Parrilla
            </Link>
            <Link href="/login" className="hover:text-[#141414]">
              Login da Equipe
            </Link>
            <Link href="/master" className="hover:text-[#141414]">
              Master
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
