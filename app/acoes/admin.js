'use server';
import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { exigirUsuario } from '@/lib/auth';
import { abrirSessao } from '@/lib/cookie-sessao';
import { one, query } from '@/lib/db';
import { enviarRocket, webhookValido } from '@/lib/avisos';
import { backupConfigurado, gerarBackup } from '@/lib/backup';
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

// Edita nome, usuário, perfil e, se informada, a senha. Trocar a senha encerra as sessões abertas da pessoa.
export async function editarUsuario(id, _estado, form) {
  const admin = await exigirUsuario('admin');
  const alvo = await one('SELECT id, papel, ativo FROM usuarios WHERE id = $1', [id]);
  if (!alvo) return { erro: 'Usuário não encontrado.' };
  const nome = texto(form, 'nome');
  const login = texto(form, 'login', 30).toLowerCase();
  const papel = texto(form, 'papel');
  const senha = String(form.get('senha') || '');
  if (!nome) return { erro: 'Informe o nome.' };
  if (!/^[a-z0-9._-]{3,30}$/.test(login)) return { erro: 'O usuário deve ter de 3 a 30 letras minúsculas, números, ponto ou traço.' };
  if (!['zeladora', 'compras', 'admin'].includes(papel)) return { erro: 'Escolha o perfil.' };
  if (senha && senha.length < 6) return { erro: 'A nova senha precisa ter pelo menos 6 caracteres.' };
  if (alvo.papel === 'admin' && papel !== 'admin') {
    if (alvo.id === admin.id) return { erro: 'Você não pode tirar o seu próprio perfil de administrador.' };
    const { n } = await one("SELECT count(*)::int AS n FROM usuarios WHERE papel = 'admin' AND ativo AND id <> $1", [id]);
    if (n === 0) return { erro: 'O sistema precisa ter pelo menos um administrador ativo.' };
  }
  try {
    if (senha) {
      await query(
        'UPDATE usuarios SET nome=$1, login=$2, papel=$3, senha_hash=$4, sessao_versao = sessao_versao + 1 WHERE id=$5',
        [nome, login, papel, await bcrypt.hash(senha, 10), id],
      );
    } else {
      await query('UPDATE usuarios SET nome=$1, login=$2, papel=$3 WHERE id=$4', [nome, login, papel, id]);
    }
  } catch (err) {
    if (err.code === '23505' || String(err.message).includes('unique')) return { erro: 'Já existe outro usuário com esse nome de usuário.' };
    throw err;
  }
  // Quem trocou a própria senha continua logado neste aparelho.
  if (senha && id === admin.id) {
    await abrirSessao(await one('SELECT id, papel, sessao_versao FROM usuarios WHERE id = $1', [id]));
  }
  revalidatePath('/painel/usuarios');
  return { ok: senha ? 'Dados e senha atualizados. A pessoa vai precisar entrar de novo com a senha nova.' : 'Dados atualizados.' };
}

export async function alternarUsuario(id, ativo) {
  const admin = await exigirUsuario('admin');
  if (admin.id === id) return;
  if (!ativo) {
    const alvo = await one('SELECT papel FROM usuarios WHERE id = $1', [id]);
    if (alvo?.papel === 'admin') {
      const { n } = await one("SELECT count(*)::int AS n FROM usuarios WHERE papel = 'admin' AND ativo AND id <> $1", [id]);
      if (n === 0) return;
    }
  }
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
    assunto: 'Teste do sistema dos serviços gerais',
    html: `<p>Este é um e-mail de teste enviado por ${usuario.nome}. Se ele chegou, os pedidos vão chegar também.</p>`,
    texto: `E-mail de teste enviado por ${usuario.nome}.`,
  });
  return r.ok ? { ok: `E-mail de teste enviado para ${para.join(', ')}.` } : { erro: `Não foi possível enviar: ${r.motivo}.` };
}

// ---------- Rocket.Chat ----------

export async function salvarRocket(_estado, form) {
  await exigirUsuario('admin');
  const acao = String(form.get('acao') || 'salvar');
  if (acao === 'remover') {
    await query("DELETE FROM config WHERE chave = 'rocket_webhook'");
    revalidatePath('/painel/config');
    return { ok: 'Integração com o Rocket.Chat removida.' };
  }
  const url = String(form.get('url') || '').trim();
  if (!webhookValido(url)) return { erro: 'Cole a URL completa do webhook de entrada (ela tem /hooks/ no meio).' };
  const teste = await enviarRocket('Integração dos Serviços Gerais 1º RI configurada. Os próximos pedidos chegam por aqui.', url);
  if (!teste.ok) return { erro: `O Rocket.Chat não aceitou a mensagem: ${teste.motivo}. Nada foi salvo.` };
  await query("INSERT INTO config (chave, valor) VALUES ('rocket_webhook',$1) ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor", [url]);
  revalidatePath('/painel/config');
  return { ok: 'Salvo. Uma mensagem de teste foi enviada pelo Rocket.Chat.' };
}

// ---------- Cópias de segurança ----------

export async function backupAgora() {
  await exigirUsuario('admin');
  if (!backupConfigurado()) return { erro: 'O armazenamento de cópias (Vercel Blob) ainda não está ligado ao projeto.' };
  const r = await gerarBackup();
  revalidatePath('/painel/config');
  return { ok: `Cópia criada: ${r.nome.replace('backups/', '')} (${Math.ceil(r.bytes / 1024)} KB).` };
}
