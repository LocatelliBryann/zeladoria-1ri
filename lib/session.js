// Assinatura e leitura do token de sessão. Sem dependências de Node para rodar também no middleware.
import { SignJWT, jwtVerify } from 'jose';

export const COOKIE = 'zeladoria_sessao';
export const DURACAO_DIAS = 90;

function chave() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') throw new Error('SESSION_SECRET não configurado');
    return new TextEncoder().encode('desenvolvimento-local-nao-use-em-producao');
  }
  return new TextEncoder().encode(secret);
}

export async function assinarSessao(usuario) {
  // v muda quando a senha é trocada: as sessões antigas deixam de valer em todos os aparelhos.
  return new SignJWT({ uid: usuario.id, papel: usuario.papel, v: usuario.sessao_versao ?? 0 })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${DURACAO_DIAS}d`)
    .sign(chave());
}

export async function lerSessao(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, chave(), { algorithms: ['HS256'] });
    return payload;
  } catch {
    return null;
  }
}
