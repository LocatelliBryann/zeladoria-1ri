import { usuarioAtual } from '@/lib/auth';
import { lerBackup } from '@/lib/backup';

export const dynamic = 'force-dynamic';

export async function GET(_req, { params }) {
  const usuario = await usuarioAtual();
  if (usuario?.papel !== 'admin') return new Response('Acesso negado', { status: 403 });
  const { arquivo } = await params;
  if (!/^zeladoria-\d{4}-\d{2}-\d{2}(-[a-z-]+)?\.json\.gz$/.test(arquivo)) return new Response('Arquivo inválido', { status: 400 });
  const r = await lerBackup(arquivo);
  if (!r || r.statusCode !== 200) return new Response('Cópia não encontrada', { status: 404 });
  return new Response(r.stream, {
    headers: {
      'Content-Type': 'application/gzip',
      'Content-Disposition': `attachment; filename="${arquivo}"`,
      'Cache-Control': 'no-store',
    },
  });
}
