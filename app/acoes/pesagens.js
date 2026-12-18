'use server';
import { createHash } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { exigirUsuario } from '@/lib/auth';
import { one, query } from '@/lib/db';
import { MATERIAIS, hoje, lerNumero } from '@/lib/formato';

const MAX_ASSINATURA = 300_000;

export async function registrarPesagem(dados) {
  const usuario = await exigirUsuario('zeladora', 'admin');
  const data = String(dados?.data || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || data > hoje()) return { erro: 'Escolha uma data até hoje.' };

  const kg = {};
  for (const { chave, nome } of MATERIAIS) {
    const v = lerNumero(dados?.[chave]) ?? 0;
    if (v < 0 || v > 5000) return { erro: `Confira o peso de ${nome.toLowerCase()}.` };
    kg[chave] = Math.round(v * 100) / 100;
  }
  if (MATERIAIS.every(({ chave }) => kg[chave] === 0)) return { erro: 'Informe o peso de pelo menos um material.' };

  const assinatura = String(dados?.assinatura || '');
  if (!assinatura.startsWith('data:image/png;base64,') || assinatura.length > MAX_ASSINATURA) {
    return { erro: 'Assine no quadro antes de registrar.' };
  }
  const observacao = String(dados?.observacao || '').trim().slice(0, 300) || null;
  const criadoEm = new Date().toISOString();

  // O hash amarra quem, quando, os pesos e a assinatura: qualquer alteração posterior no banco fica evidente.
  const hash = createHash('sha256')
    .update(JSON.stringify({ usuario: usuario.id, data, ...kg, observacao, criadoEm, assinatura }))
    .digest('hex');

  const row = await one(
    `INSERT INTO pesagens (usuario_id, data, papel, plastico, metal, vidro, observacao, assinatura, hash, criado_em)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
    [usuario.id, data, kg.papel, kg.plastico, kg.metal, kg.vidro, observacao, assinatura, hash, criadoEm],
  );
  revalidatePath('/app/pesagem');
  revalidatePath('/painel/pesagens');
  return { ok: true, id: row.id };
}

export async function cancelarPesagem(id, form) {
  const usuario = await exigirUsuario('admin');
  const motivo = String(form.get('motivo') || '').trim().slice(0, 300);
  if (!motivo) return;
  await query(
    'UPDATE pesagens SET cancelada=TRUE, cancelada_por=$1, cancelada_motivo=$2, cancelada_em=now() WHERE id=$3 AND NOT cancelada',
    [usuario.id, motivo, id],
  );
  revalidatePath('/painel/pesagens');
  revalidatePath('/app/pesagem');
}
