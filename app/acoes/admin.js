'use server';
import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { exigirUsuario } from '@/lib/auth';
import { query } from '@/lib/db';
import { destinatariosCompras, enviarEmail } from '@/lib/email';
import { UNIDADES, lerNumero } from '@/lib/formato';

const texto = (form, campo, max = 120) => String(form.get(campo) || '').trim().slice(0, max);

// ---------- Catálogo ----------

function dadosItem(form) {
  const categoria = texto(form, 'categoria');
  const unidade = texto(form, 'unidade', 15);
  return {
    nome: texto(form, 'nome'),
    categoria: ['limpeza', 'copa'].includes(categoria) ? categoria : null,
    unidade: UNIDADES.includes(unidade) ? unidade : 'un',
    fornecedor: texto(form, 'fornecedor', 80) || null,
  };
}

export async function criarItem(_estado, form) {
  await exigirUsuario('compras', 'admin');
  const d = dadosItem(form);
  if (!d.nome || !d.categoria) return { erro: 'Informe o nome e a categoria.' };
  const preco = lerNumero(form.get('preco'));
  await query(
    `INSERT INTO itens (categoria, nome, unidade, fornecedor, ultimo_preco, ordem)
     VALUES ($1,$2,$3,$4,$5,(SELECT COALESCE(max(ordem),0)+1 FROM itens))`,
    [d.categoria, d.nome, d.unidade, d.fornecedor, preco],
  );
  revalidatePath('/painel/catalogo');
  return { ok: `${d.nome} entrou no catálogo.` };
}

export async function salvarItem(id, form) {
  await exigirUsuario('compras', 'admin');
  const d = dadosItem(form);
  if (!d.nome || !d.categoria) return;
  await query('UPDATE itens SET nome=$1, categoria=$2, unidade=$3, fornecedor=$4 WHERE id=$5', [d.nome, d.categoria, d.unidade, d.fornecedor, id]);
  revalidatePath('/painel/catalogo');
}

export async function alternarItem(id, ativo) {
  await exigirUsuario('compras', 'admin');
  await query('UPDATE itens SET ativo=$1 WHERE id=$2', [ativo, id]);
  revalidatePath('/painel/catalogo');
}

// ---------- Usuários ----------

export async function criarUsuario(_estado, form) {
  await exigirUsuario('admin');
  const nome = texto(form, 'nome');
  const login = texto(form, 'login', 30).toLowerCase();
  const papel = texto(form, 'papel');
  const senha = String(form.get('senha') || '');
  if (!nome) return { erro: 'Informe o nome.' };
  if (!/^[a-z0-9._-]{3,30}$/.test(login)) return { erro: 'O usuário deve ter de 3 a 30 letras minúsculas, números, ponto ou traço.' };
  if (!['zeladora', 'compras', 'admin'].includes(papel)) return { erro: 'Escolha o perfil.' };
  if (senha.length < 6) return { erro: 'A senha precisa ter pelo menos 6 caracteres.' };
  try {
    await query('INSERT INTO usuarios (nome, login, senha_hash, papel) VALUES ($1,$2,$3,$4)', [nome, login, await bcrypt.hash(senha, 10), papel]);
  } catch (err) {
    if (String(err.message).includes('unique') || err.code === '23505') return { erro: 'Esse usuário já existe.' };
    throw err;
  }
  revalidatePath('/painel/usuarios');
  return { ok: `${nome} foi cadastrada(o).` };
}

export async function redefinirSenha(id, _estado, form) {
  await exigirUsuario('admin');
  const senha = String(form.get('senha') || '');
  if (senha.length < 6) return { erro: 'Mínimo de 6 caracteres.' };
  await query('UPDATE usuarios SET senha_hash=$1 WHERE id=$2', [await bcrypt.hash(senha, 10), id]);
  return { ok: 'Senha alterada.' };
}

export async function alternarUsuario(id, ativo) {
  const admin = await exigirUsuario('admin');
  if (admin.id === id) return;
  await query('UPDATE usuarios SET ativo=$1 WHERE id=$2', [ativo, id]);
  revalidatePath('/painel/usuarios');
}

// ---------- Configurações ----------

const CHAVES = ['emails_compras', 'form_codigo', 'form_data', 'form_revisao', 'form_revisado_em'];

export async function salvarConfig(_estado, form) {
  await exigirUsuario('admin');
  for (const chave of CHAVES) {
    await query('INSERT INTO config (chave, valor) VALUES ($1,$2) ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor', [chave, texto(form, chave, 500)]);
  }
  revalidatePath('/painel/config');
  return { ok: 'Configurações salvas.' };
}

export async function emailTeste() {
  const usuario = await exigirUsuario('admin');
  const para = await destinatariosCompras();
  const r = await enviarEmail({
    para,
    assunto: 'Teste do sistema da zeladoria',
    html: `<p>Este é um e-mail de teste enviado por ${usuario.nome}. Se ele chegou, os pedidos vão chegar também.</p>`,
    texto: `E-mail de teste enviado por ${usuario.nome}.`,
  });
  return r.ok ? { ok: `E-mail de teste enviado para ${para.join(', ')}.` } : { erro: `Não foi possível enviar: ${r.motivo}.` };
}
