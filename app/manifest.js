export default function manifest() {
  return {
    name: 'Serviços Gerais · 1º Registro de Imóveis de Joinville',
    short_name: 'Serviços Gerais',
    description: 'Pedidos de materiais e pesagem de recicláveis.',
    start_url: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#EEF2F7',
    theme_color: '#15284A',
    lang: 'pt-BR',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
