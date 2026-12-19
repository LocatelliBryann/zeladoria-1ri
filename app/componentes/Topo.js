import Link from 'next/link';
import { PAPEIS } from '@/lib/auth';
import { sair } from '../acoes/auth';

// No tablet cada zeladora tem o próprio perfil do Android, então o botão Sair só atrapalha: fica escondido para elas.
export default function Topo({ usuario, href = '/', titulo = 'Serviços Gerais', semSair = false }) {
  return (
    <header className="topo">
      <Link href={href} className="marca">
        <img src="/icons/icon-192.png" alt="" width="34" height="34" style={{ borderRadius: 8 }} />
        {titulo}
      </Link>
      <div className="quem">
        {usuario.nome}
        <small>{PAPEIS[usuario.papel]}</small>
      </div>
      {!semSair && (
        <form action={sair}>
          <button className="botao claro mini" type="submit">Sair</button>
        </form>
      )}
    </header>
  );
}
