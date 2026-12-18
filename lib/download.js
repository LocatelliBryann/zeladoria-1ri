import 'server-only';
import { usuarioAtual } from './auth';
import { mesAtual } from './formato';

const TIPO_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// Responde um .xlsx para quem é de compras ou administrador, com o mês vindo de ?mes=AAAA-MM.
export async function baixarPlanilha(req, gerar, nomeArquivo) {
  const usuario = await usuarioAtual();
  if (!usuario || !['compras', 'admin'].includes(usuario.papel)) {
    return new Response('Acesso negado', { status: 403 });
  }
  const pedido = new URL(req.url).searchParams.get('mes') || '';
  const mes = /^\d{4}-(0[1-9]|1[0-2])$/.test(pedido) ? pedido : mesAtual();
  const buffer = await gerar(mes);
  const nome = nomeArquivo(mes);
  const ascii = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w. -]/g, '');
  return new Response(buffer, {
    headers: {
      'Content-Type': TIPO_XLSX,
      'Content-Disposition': `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(nome)}`,
      'Cache-Control': 'no-store',
    },
  });
}
