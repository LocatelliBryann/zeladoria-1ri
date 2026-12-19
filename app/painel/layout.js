import { exigirUsuario } from '@/lib/auth';
import { one } from '@/lib/db';
import Topo from '../componentes/Topo';
import Lateral from './Lateral';

export const dynamic = 'force-dynamic';

export default async function LayoutPainel({ children }) {
  const usuario = await exigirUsuario('compras', 'admin');
  const { n } = await one("SELECT count(*)::int AS n FROM pedidos WHERE status = 'enviado'");
  return (
    <>
      <Topo usuario={usuario} href="/painel" titulo="Painel dos serviços gerais" tituloCurto="Painel" />
      <div className="painel">
        <Lateral papel={usuario.papel} novos={n} />
        <div>{children}</div>
      </div>
    </>
  );
}
