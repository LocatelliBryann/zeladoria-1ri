'use server';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { one, query } from '@/lib/db';
import { COOKIE, DURACAO_DIAS, assinarSessao } from '@/lib/session';
import { inicio } from '@/lib/auth';

const MAX_TENTATIVAS = 5;
const BLOQUEIO_MIN = 10;
// Hash de comparação para que um usuário inexistente leve o mesmo tempo que uma senha errada.
const HASH_FALSO = bcrypt.hashSync('usuario-inexistente', 10);

async function abrirSessao(usuario) {
  const token = await assinarSessao(usuario);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: DURACAO_DIAS * 24 * 60 * 60,
  });
}

export async function entrar(_estado, form) {
  const login = String(form.get('login') || '').trim().toLowerCase();
  const senha = String(form.get('senha') || '');
  if (!login || !senha) return { erro: 'Preencha o usuário e a senha.' };

  const falha = await one('SELECT tentativas, bloqueado_ate FROM login_falhas WHERE login = $1::text', [login]);
  if (falha?.bloqueado_ate && new Date(falha.bloqueado_ate) > new Date()) {
    return { erro: `Muitas tentativas erradas. Tente de novo em ${BLOQUEIO_MIN} minutos.` };
  }

  const usuario = await one('SELECT id, papel, senha_hash FROM usuarios WHERE login = $1::text AND ativo', [login]);
  const ok = usuario ? await bcrypt.compare(senha, usuario.senha_hash) : await bcrypt.compare(senha, HASH_FALSO).then(() => false);
  if (!ok) {
    await query(
      `INSERT INTO login_falhas (login, tentativas) VALUES ($1, 1)
       ON CONFLICT (login) DO UPDATE SET
         tentativas = CASE WHEN login_falhas.bloqueado_ate < now() THEN 1 ELSE login_falhas.tentativas + 1 END,
         bloqueado_ate = CASE WHEN login_falhas.tentativas + 1 >= $2::int THEN now() + ($3::text || ' minutes')::interval ELSE NULL END`,
      [login, MAX_TENTATIVAS, String(BLOQUEIO_MIN)],
    );
    return { erro: 'Usuário ou senha incorretos.' };
  }
  await query('DELETE FROM login_falhas WHERE login = $1::text', [login]);
  await abrirSessao(usuario);
  redirect(inicio(usuario.papel));
}

export async function sair() {
  (await cookies()).delete(COOKIE);
  redirect('/login');
}

export async function criarPrimeiroAdmin(_estado, form) {
  const [{ n }] = await query('SELECT count(*)::int AS n FROM usuarios');
  if (n > 0) return { erro: 'O sistema já tem administrador. Entre pela tela de login.' };
  const token = process.env.SETUP_TOKEN;
  if (!token || String(form.get('codigo') || '').trim() !== token) {
    return { erro: 'Código de instalação incorreto.' };
  }
  const nome = String(form.get('nome') || '').trim();
  const login = String(form.get('login') || '').trim().toLowerCase();
  const senha = String(form.get('senha') || '');
  if (!nome || !/^[a-z0-9._-]{3,30}$/.test(login)) return { erro: 'Informe o nome e um usuário com 3 a 30 letras, números, ponto ou traço.' };
  if (senha.length < 8) return { erro: 'A senha do administrador precisa ter pelo menos 8 caracteres.' };
  const usuario = await one(
    `INSERT INTO usuarios (nome, login, senha_hash, papel) VALUES ($1,$2,$3,'admin') RETURNING id, papel`,
    [nome, login, await bcrypt.hash(senha, 10)],
  );
  await abrirSessao(usuario);
  redirect('/painel');
}
