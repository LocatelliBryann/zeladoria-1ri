import Link from 'next/link';
import { exigirUsuario } from '@/lib/auth';
import Topo from '../componentes/Topo';

export default async function LayoutZeladoria({ children }) {
  const usuario = await exigirUsuario('zeladora', 'admin');
  return (
    <>
      <Topo usuario={usuario} href="/app" semSair={usuario.papel === 'zeladora'} />
      {usuario.papel === 'admin' && (
        <p className="aviso atencao" style={{ borderRadius: 0, textAlign: 'center' }}>
          Você está vendo a tela dos serviços gerais. <Link href="/painel">Voltar ao painel</Link>
        </p>
      )}
      {children}
    </>
  );
}
