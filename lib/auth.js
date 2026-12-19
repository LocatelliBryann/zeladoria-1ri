import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { one } from './db';
import { COOKIE, lerSessao } from './session';

export const PAPEIS = {
  zeladora: 'Serviços gerais',
  compras: 'Compras',
  admin: 'Administrador',
};

// Carrega o usuário a cada requisição para que desativar alguém corte o acesso na hora.
export const usuarioAtual = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  const sessao = await lerSessao(token);
  if (!sessao) return null;
  const usuario = await one('SELECT id, nome, login, papel, sessao_versao FROM usuarios WHERE id = $1 AND ativo', [sessao.uid]);
  if (!usuario || usuario.sessao_versao !== (sessao.v ?? 0)) return null;
  return usuario;
});

export async function exigirUsuario(...papeis) {
  const usuario = await usuarioAtual();
  if (!usuario) redirect('/login');
  if (papeis.length && !papeis.includes(usuario.papel)) redirect('/');
  return usuario;
}

export function inicio(papel) {
  return papel === 'zeladora' ? '/app' : '/painel';
}
