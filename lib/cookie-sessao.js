import 'server-only';
import { cookies } from 'next/headers';
import { COOKIE, DURACAO_DIAS, assinarSessao } from './session';

// Fica fora dos arquivos de server actions de propósito: assim não vira uma ação chamável pelo navegador.
export async function abrirSessao(usuario) {
  const token = await assinarSessao(usuario);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: DURACAO_DIAS * 24 * 60 * 60,
  });
}
