'use server';
import { revalidatePath } from 'next/cache';
import { exigirUsuario } from '@/lib/auth';
import { one, query, tx } from '@/lib/db';
import { avisarCompras, urlBase } from '@/lib/avisos';
import { emailCancelado, emailFaltou, emailPedido } from '@/lib/email-modelos';
import { STATUS_PEDIDO, hoje, lerNumero, quantidadeTexto } from '@/lib/formato';

const limpa = (s, max = 300) => String(s ?? '').trim().slice(0, max) || null;

async function registrarAvisos(pedidoId, avisos) {
  const partes = [];
  if (avisos.email.ok) partes.push('e-mail');
  if (avisos.chat.ok) partes.push('Rocket.Chat');
  const falhas = [
    !avisos.email.ok && avisos.email.motivo !== 'SMTP não configurado' && `e-mail: ${avisos.email.motivo}`,
    !avisos.chat.ok && avisos.chat.motivo !== 'Rocket.Chat não configurado' && `Rocket.Chat: ${avisos.chat.motivo}`,
  ].filter(Boolean);
  if (partes.length) {
    await query('INSERT INTO pedido_eventos (pedido_id, acao) VALUES ($1,$2)', [pedidoId, `Compras avisado por ${partes.join(' e ')}`]);
  }
  if (falhas.length) {
    await query("INSERT INTO pedido_eventos (pedido_id, acao, detalhe) VALUES ($1,'Aviso não enviado',$2)", [pedidoId, falhas.join('; ')]);
  }
}

// Recebe o carrinho montado no tablet: [{ itemId, quantidade, observacao }] e itens livres [{ nome, quantidade, unidade, observacao }]
export async function enviarPedido(payload) {
  const usuario = await exigirUsuario('zeladora', 'admin');
  const linhas = Array.isArray(payload?.itens) ? payload.itens.slice(0, 200) : [];
  const livres = Array.isArray(payload?.livres) ? payload.livres.slice(0, 50) : [];
  if (!linhas.length && !livres.length) return { erro: 'O pedido está vazio.' };

  const ids = linhas.map((l) => Number(l.itemId)).filter(Number.isInteger);
  const catalogo = ids.length ? await query('SELECT id, nome, unidade, ultimo_preco FROM itens WHERE id = ANY($1::int[]) AND ativo', [ids]) : [];
  const porId = new Map(catalogo.map((i) => [i.id, i]));

  const itens = [];
  for (const l of linhas) {
    const item = porId.get(Number(l.itemId));
    const q = lerNumero(l.quantidade);
    if (!item || !q || q <= 0 || q > 9999) continue;
    itens.push({ item_id: item.id, nome: item.nome, unidade: item.unidade, quantidade: q, observacao: limpa(l.observacao), fora_do_catalogo: false, ultimo_preco: item.ultimo_preco });
  }
  for (const l of livres) {
    const nome = limpa(l.nome, 120);
    const q = lerNumero(l.quantidade);
    if (!nome || !q || q <= 0 || q > 9999) continue;
    itens.push({ item_id: null, nome, unidade: limpa(l.unidade, 15) || 'un', quantidade: q, observacao: limpa(l.observacao), fora_do_catalogo: true });
  }
  if (!itens.length) return { erro: 'Confira as quantidades do pedido.' };

  const observacao = limpa(payload?.observacao, 600);
  const pedido = await tx(async (t) => {
    const [p] = await t.query('INSERT INTO pedidos (usuario_id, observacao) VALUES ($1,$2) RETURNING id, observacao, criado_em', [usuario.id, observacao]);
    for (const i of itens) {
      await t.query(
        `INSERT INTO pedido_itens (pedido_id, item_id, nome, unidade, quantidade, observacao, fora_do_catalogo)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [p.id, i.item_id, i.nome, i.unidade, i.quantidade, i.observacao, i.fora_do_catalogo],
      );
    }
    await t.query("INSERT INTO pedido_eventos (pedido_id, usuario_id, acao) VALUES ($1,$2,'Pedido enviado')", [p.id, usuario.id]);
    return p;
  });

  const link = `${await urlBase()}/painel/pedidos/${pedido.id}`;
  const resumo = itens.map((i) => `• ${i.nome}: ${quantidadeTexto(i.quantidade, i.unidade)}${i.fora_do_catalogo ? ' (fora da lista)' : ''}${i.observacao ? ` _${i.observacao}_` : ''}`);
  await registrarAvisos(pedido.id, await avisarCompras({
    assunto: `Pedido de materiais nº ${pedido.id} — ${usuario.nome}`,
    html: emailPedido({ pedido, itens, solicitante: usuario.nome, link, criadoEm: pedido.criado_em }).html,
    texto: `Pedido nº ${pedido.id} enviado por ${usuario.nome}:\n${resumo.join('\n')}${observacao ? `\nRecado: ${observacao}` : ''}\n${link}`,
    rocket: `*Pedido de materiais nº ${pedido.id}* de ${usuario.nome}\n${resumo.join('\n')}${observacao ? `\n> ${observacao}` : ''}\n[Abrir no painel](${link})`,
  }));
  revalidatePath('/painel/pedidos');
  return { ok: true, id: pedido.id };
}

export async function salvarItensPedido(pedidoId, form) {
  const usuario = await exigirUsuario('compras', 'admin');
  const pedido = await one('SELECT id, status FROM pedidos WHERE id = $1', [pedidoId]);
  if (!pedido) return;
  const itens = await query('SELECT id, item_id, situacao, preco_pago FROM pedido_itens WHERE pedido_id = $1', [pedidoId]);
  await tx(async (t) => {
    for (const it of itens) {
      const situacao = String(form.get(`situacao_${it.id}`) || it.situacao);
      if (!['pendente', 'comprado', 'nao_tem'].includes(situacao)) continue;
      const preco = lerNumero(form.get(`preco_${it.id}`));
      const fornecedor = limpa(form.get(`fornecedor_${it.id}`), 80);
      await t.query('UPDATE pedido_itens SET situacao=$1, preco_pago=$2, fornecedor=$3 WHERE id=$4', [situacao, preco, fornecedor, it.id]);
      // Um preço novo vira o "último preço" do item e entra no histórico.
      if (it.item_id && situacao === 'comprado' && preco && Number(preco) !== Number(it.preco_pago)) {
        await t.query('UPDATE itens SET ultimo_preco=$1, fornecedor=COALESCE($2, fornecedor) WHERE id=$3', [preco, fornecedor, it.item_id]);
        await t.query("INSERT INTO precos (item_id, data, preco, origem) VALUES ($1,$2,$3,'pedido ' || $4::text)", [it.item_id, hoje(), preco, String(pedidoId)]);
      }
    }
    await t.query('UPDATE pedidos SET atualizado_em = now() WHERE id = $1', [pedidoId]);
    await t.query("INSERT INTO pedido_eventos (pedido_id, usuario_id, acao) VALUES ($1,$2,'Itens atualizados')", [pedidoId, usuario.id]);
  });
  revalidatePath(`/painel/pedidos/${pedidoId}`);
  revalidatePath('/painel/compras');
}

export async function mudarStatus(pedidoId, status, form) {
  const usuario = await exigirUsuario('compras', 'admin');
  if (!STATUS_PEDIDO[status]) return;
  const motivo = limpa(form?.get?.('motivo'), 300);
  if (status === 'cancelado' && !motivo) return;
  await tx(async (t) => {
    await t.query(
      `UPDATE pedidos SET status=$1, atualizado_em=now(), recebido_em = CASE WHEN $1::text='recebido' THEN $3::date ELSE recebido_em END WHERE id=$2`,
      [status, pedidoId, hoje()],
    );
    await t.query('INSERT INTO pedido_eventos (pedido_id, usuario_id, acao, detalhe) VALUES ($1,$2,$3,$4)', [
      pedidoId, usuario.id, `Status: ${STATUS_PEDIDO[status]}`, motivo,
    ]);
  });
  revalidatePath(`/painel/pedidos/${pedidoId}`);
  revalidatePath('/painel/pedidos');
  revalidatePath('/painel/compras');
}

export async function adicionarAoCatalogo(pedidoItemId, form) {
  await exigirUsuario('compras', 'admin');
  const categoria = String(form.get('categoria') || '');
  if (!['limpeza', 'copa'].includes(categoria)) return;
  const pi = await one('SELECT id, pedido_id, nome, unidade, fora_do_catalogo FROM pedido_itens WHERE id = $1', [pedidoItemId]);
  if (!pi || !pi.fora_do_catalogo) return;
  await tx(async (t) => {
    const [{ ordem }] = await t.query('SELECT COALESCE(max(ordem),0)+1 AS ordem FROM itens');
    const [item] = await t.query('INSERT INTO itens (categoria, nome, unidade, ordem) VALUES ($1,$2,$3,$4) RETURNING id', [categoria, pi.nome, pi.unidade, ordem]);
    await t.query('UPDATE pedido_itens SET item_id=$1, fora_do_catalogo=FALSE WHERE id=$2', [item.id, pi.id]);
  });
  revalidatePath(`/painel/pedidos/${pi.pedido_id}`);
  revalidatePath('/painel/catalogo');
}

// A zeladora que recebeu a entrega confirma pelo tablet. Vale para qualquer pedido em compra ou comprado.
export async function confirmarRecebimento(pedidoId, form) {
  const usuario = await exigirUsuario('zeladora', 'admin');
  const faltou = String(form.get('tipo') || '') === 'faltou';
  const obs = limpa(form.get('obs'), 400);
  if (faltou && !obs) return;
  const pedido = await one('SELECT id, status FROM pedidos WHERE id = $1', [pedidoId]);
  if (!pedido || !['em_compra', 'comprado'].includes(pedido.status)) return;
  await tx(async (t) => {
    await t.query(
      `UPDATE pedidos SET status='recebido', recebido_em=$1::date, recebido_por=$2, recebido_obs=$3, atualizado_em=now() WHERE id=$4`,
      [hoje(), usuario.id, faltou ? obs : null, pedidoId],
    );
    // "Chegou tudo" dá como comprados os itens que compras não chegou a marcar.
    if (!faltou) await t.query("UPDATE pedido_itens SET situacao='comprado' WHERE pedido_id=$1 AND situacao='pendente'", [pedidoId]);
    await t.query('INSERT INTO pedido_eventos (pedido_id, usuario_id, acao, detalhe) VALUES ($1,$2,$3,$4)', [
      pedidoId, usuario.id, faltou ? `Recebido com falta, por ${usuario.nome}` : `Recebido por ${usuario.nome}`, faltou ? obs : null,
    ]);
  });
  if (faltou) {
    const link = `${await urlBase()}/painel/pedidos/${pedidoId}`;
    await registrarAvisos(pedidoId, await avisarCompras({
      assunto: `Pedido nº ${pedidoId} chegou faltando itens`,
      html: emailFaltou({ pedidoId, quem: usuario.nome, obs, link }).html,
      texto: `${usuario.nome} recebeu o pedido nº ${pedidoId}, mas faltou: ${obs}\n${link}`,
      rocket: `*Pedido nº ${pedidoId} chegou faltando itens*\n${usuario.nome} avisou: ${obs}\n[Abrir no painel](${link})`,
    }));
  }
  revalidatePath('/app');
  revalidatePath('/app/pedidos');
  revalidatePath('/painel/pedidos');
}

// Quem pediu pode cancelar enquanto compras ainda não começou a comprar.
export async function cancelarMeuPedido(pedidoId) {
  const usuario = await exigirUsuario('zeladora', 'admin');
  const pedido = await one('SELECT id, status, usuario_id FROM pedidos WHERE id = $1', [pedidoId]);
  if (!pedido || pedido.status !== 'enviado' || (pedido.usuario_id !== usuario.id && usuario.papel !== 'admin')) return;
  await tx(async (t) => {
    await t.query("UPDATE pedidos SET status='cancelado', atualizado_em=now() WHERE id=$1", [pedidoId]);
    await t.query("INSERT INTO pedido_eventos (pedido_id, usuario_id, acao) VALUES ($1,$2,'Cancelado por quem pediu')", [pedidoId, usuario.id]);
  });
  const link = `${await urlBase()}/painel/pedidos/${pedidoId}`;
  const itens = await query('SELECT nome, unidade, quantidade, observacao, fora_do_catalogo FROM pedido_itens WHERE pedido_id = $1 ORDER BY id', [pedidoId]);
  await registrarAvisos(pedidoId, await avisarCompras({
    assunto: `Pedido nº ${pedidoId} cancelado`,
    html: emailCancelado({ pedidoId, quem: usuario.nome, itens, link }).html,
    texto: `${usuario.nome} cancelou o pedido nº ${pedidoId}.\n${link}`,
    rocket: `Pedido nº ${pedidoId} foi *cancelado* por ${usuario.nome}. Não precisa comprar.\n[Abrir no painel](${link})`,
  }));
  revalidatePath('/app');
  revalidatePath('/app/pedidos');
  revalidatePath('/painel/pedidos');
}
