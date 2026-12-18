import { baixarPlanilha } from '@/lib/download';
import { planilhaPedidos } from '@/lib/excel';
import { nomeMes } from '@/lib/formato';

export const dynamic = 'force-dynamic';

export function GET(req) {
  return baixarPlanilha(req, planilhaPedidos, (mes) => `Pedidos de materiais - ${nomeMes(mes)}.xlsx`);
}
