import { NextResponse } from 'next/server';
import { COOKIE, lerSessao } from './lib/session';

// /api/cron é protegido pelo CRON_SECRET, não pela sessão.
const PUBLICAS = ['/login', '/setup', '/api/cron'];

export async function middleware(req) {
  const { pathname } = req.nextUrl;
  if (PUBLICAS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return NextResponse.next();
  const sessao = await lerSessao(req.cookies.get(COOKIE)?.value);
  if (!sessao) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.search = '';
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/|icons/|manifest.webmanifest|sw.js|favicon.ico|logo).*)'],
};
