import type { Metadata } from 'next';
import { Bricolage_Grotesque } from 'next/font/google';
import AuthProvider from '@/components/AuthProvider';
import Header from '@/components/Header';
import './globals.css';

const font = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-bricolage',
});

export const metadata: Metadata = {
  title: 'Portfólio',
  description: 'Experiências, projetos e cursos',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={font.variable}>
      <body className="font-sans antialiased">
        <AuthProvider>
          <Header />
          <main className="mx-auto max-w-4xl px-6 pb-24">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
