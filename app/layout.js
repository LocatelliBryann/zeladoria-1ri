import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import './globals.css';
import RegistrarSW from './RegistrarSW';

export const metadata = {
  title: { default: 'Serviços Gerais · 1º RI Joinville', template: '%s · Serviços Gerais 1º RI' },
  description: 'Pedidos de materiais e pesagem de recicláveis do 1º Registro de Imóveis de Joinville.',
  icons: { icon: '/icons/favicon-48.png', apple: '/icons/apple-180.png' },
  appleWebApp: { capable: true, title: 'Serviços Gerais', statusBarStyle: 'default' },
  robots: { index: false, follow: false },
};

export const viewport = {
  themeColor: '#15284A',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>
        {children}
        <RegistrarSW />
      </body>
    </html>
  );
}
