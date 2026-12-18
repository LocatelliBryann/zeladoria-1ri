import { redirect } from 'next/navigation';
import { inicio, usuarioAtual } from '@/lib/auth';

export default async function Inicio() {
  const usuario = await usuarioAtual();
  redirect(usuario ? inicio(usuario.papel) : '/login');
}
