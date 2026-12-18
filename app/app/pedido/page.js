import { query } from '@/lib/db';
import { UNIDADES } from '@/lib/formato';
import PedidoCliente from './PedidoCliente';

export const metadata = { title: 'Pedir materiais' };
export const dynamic = 'force-dynamic';

export default async function Pedido() {
  const itens = await query('SELECT id, categoria, nome, unidade FROM itens WHERE ativo ORDER BY categoria, ordem, nome');
  return <PedidoCliente itens={itens} unidades={UNIDADES} />;
}
