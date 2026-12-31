import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Capturar Solutions — Agência Humanizada de Soluções Digitais",
  description:
    "Desenvolvemos soluções digitais sob medida, cardápios inteligentes e plataformas de operação com proximidade, design autoral e tecnologia própria.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Montserrat:wght@500;600;700&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        suppressHydrationWarning
        className="font-dmsans antialiased selection:bg-[#C17A47]/25 selection:text-[#0B0B0B]"
      >
        {children}
      </body>
    </html>
  );
}
