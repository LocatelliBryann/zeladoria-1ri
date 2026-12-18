/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ['@electric-sql/pglite', 'exceljs'],
  // O logo entra no cabeçalho da planilha de pesagens, lido do disco pela função.
  outputFileTracingIncludes: { '/painel/exportar/pesagens': ['./public/logo-escuro.png'] },
  experimental: { serverActions: { bodySizeLimit: '1mb' } },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'same-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    }];
  },
};
export default nextConfig;
