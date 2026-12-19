'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Lateral({ papel, novos }) {
  const atual = usePathname();
  const links = [
    { href: '/painel/pedidos', nome: 'Pedidos', contagem: novos },
    { href: '/painel/compras', nome: 'Lista de compras' },
    { href: '/painel/pesagens', nome: 'Pesagens' },
    { href: '/painel/catalogo', nome: 'Catálogo' },
  ];
  const admin = [
    { href: '/painel/usuarios', nome: 'Usuários' },
    { href: '/painel/config', nome: 'Configurações' },
    { href: '/app', nome: 'Tela dos serviços gerais' },
  ];
  const item = (l) => (
    <Link key={l.href} href={l.href} aria-current={atual.startsWith(l.href) ? 'page' : undefined}>
      {l.nome}
      {l.contagem > 0 && <span className="contagem">{l.contagem}</span>}
    </Link>
  );
  return (
    <aside className="lateral">
      <nav aria-label="Painel">
        {links.map(item)}
        {papel === 'admin' && <><hr />{admin.map(item)}</>}
      </nav>
    </aside>
  );
}
