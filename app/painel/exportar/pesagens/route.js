import { baixarPlanilha } from '@/lib/download';
import { planilhaPesagens } from '@/lib/excel';
import { nomeMes } from '@/lib/formato';

export const dynamic = 'force-dynamic';

export function GET(req) {
  return baixarPlanilha(req, planilhaPesagens, (mes) => `Pesagem de reciclaveis - ${nomeMes(mes)}.xlsx`);
}
