// Modelos dos e-mails para o setor de compras.
// HTML de e-mail: tabelas e estilos inline, porque o Outlook para Windows desenha com o motor do Word
// (sem flex, sem border-radius confiável, sem CSS externo). O logo vai como anexo inline (cid).
import { dataHoraBR, num, reais, unidadeTexto } from './formato';

export const CID_LOGO = 'logo@servicosgerais';

const C = {
  navy: '#15284a', texto: '#24324d', suave: '#5b6577', linha: '#e3e7ee', fundo: '#eef2f7', claro: '#f7f9fc',
  dourado: '#e2a51e', douradoSuave: '#fbf1d8', vermelho: '#b4372b', vermelhoSuave: '#f8e4e1',
  verde: '#2e7d4f', coleta: ['#1d5fb8', '#c8362b', '#d99c00', '#2b8a3e'],
};
const FONTE = "'Segoe UI', Arial, Helvetica, sans-serif";

export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function botao(texto, link) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 8px">
    <tr><td bgcolor="${C.navy}" style="background:${C.navy};border-radius:8px">
      <a href="${esc(link)}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:${FONTE};font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:8px">${esc(texto)}</a>
    </td></tr></table>`;
}

function caixa(titulo, texto, cor, fundo) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0 0">
    <tr><td style="background:${fundo};border-left:4px solid ${cor};padding:14px 18px;font-family:${FONTE};font-size:15px;line-height:22px;color:${C.texto}">
      <b style="color:${cor}">${esc(titulo)}</b><br>${esc(texto)}
    </td></tr></table>`;
}

function tabelaItens(itens, { precos = false } = {}) {
  const th = (t, alinha = 'left') => `<th align="${alinha}" style="padding:10px 14px;font-family:${FONTE};font-size:12px;font-weight:bold;color:${C.suave};background:${C.claro};border-bottom:2px solid ${C.linha};text-align:${alinha}">${t}</th>`;
  const linhas = itens.map((i) => {
    const tag = i.fora_do_catalogo
      ? ` <span style="display:inline-block;padding:1px 8px;border-radius:10px;background:${C.douradoSuave};color:#8a5a00;font-size:12px;font-weight:bold;white-space:nowrap">fora da lista</span>` : '';
    const obs = i.observacao ? `<div style="margin-top:3px;font-size:13px;color:${C.suave}">${esc(i.observacao)}</div>` : '';
    const preco = precos ? `<td class="cel" align="right" style="padding:12px 14px;border-bottom:1px solid ${C.linha};font-family:${FONTE};font-size:14px;color:${C.suave};white-space:nowrap">${i.ultimo_preco ? reais(i.ultimo_preco) : '—'}</td>` : '';
    return `<tr>
      <td class="cel" style="padding:12px 14px;border-bottom:1px solid ${C.linha};font-family:${FONTE};font-size:15px;color:${C.texto}"><b>${esc(i.nome)}</b>${tag}${obs}</td>
      <td class="cel" align="right" style="padding:12px 14px;border-bottom:1px solid ${C.linha};font-family:${FONTE};font-size:15px;color:${C.texto};white-space:nowrap"><b>${num(i.quantidade)}</b> ${esc(unidadeTexto(i.quantidade, i.unidade))}</td>
      ${preco}
    </tr>`;
  }).join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${C.linha};border-collapse:collapse;margin-top:22px">
    <tr>${th('Item')}${th('Quantidade', 'right')}${precos ? th('Último preço un.', 'right') : ''}</tr>
    ${linhas}
  </table>`;
}

// Moldura comum a todos os e-mails.
export function layout({ resumo, titulo, subtitulo, corpo, rodape }) {
  const faixa = C.coleta.map((c) => `<td height="6" bgcolor="${c}" style="background:${c};font-size:0;line-height:0">&nbsp;</td>`).join('');
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>${esc(titulo)}</title>
<style>@media (max-width:520px){.pad{padding-left:18px!important;padding-right:18px!important}.cel{padding:10px 8px!important;font-size:14px!important}}</style></head>
<body style="margin:0;padding:0;background:${C.fundo}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.fundo}">${esc(resumo)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.fundo}" style="background:${C.fundo}">
<tr><td align="center" style="padding:28px 12px">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #d3dae6">
    <tr><td class="pad" bgcolor="${C.navy}" style="background:${C.navy};padding:22px 28px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
        <td valign="middle"><img src="cid:${CID_LOGO}" width="120" height="54" alt="1º Registro de Imóveis de Joinville" style="display:block;border:0;width:120px;height:54px"></td>
        <td valign="middle" align="right" style="font-family:${FONTE};color:#ffffff">
          <div style="font-size:17px;font-weight:bold">Serviços Gerais</div>
          <div style="font-size:13px;color:#b9c4d8;margin-top:2px">Pedidos de materiais</div>
        </td>
      </tr></table>
    </td></tr>
    <tr><td style="padding:0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${faixa}</tr></table></td></tr>
    <tr><td class="pad" style="padding:30px 28px 26px;font-family:${FONTE};color:${C.texto}">
      <h1 style="margin:0;font-family:${FONTE};font-size:24px;line-height:30px;color:${C.navy}">${esc(titulo)}</h1>
      ${subtitulo ? `<p style="margin:6px 0 0;font-size:15px;line-height:22px;color:${C.suave}">${subtitulo}</p>` : ''}
      ${corpo}
    </td></tr>
    <tr><td class="pad" bgcolor="${C.claro}" style="background:${C.claro};border-top:1px solid ${C.linha};padding:16px 28px;font-family:${FONTE};font-size:12px;line-height:18px;color:#667289">
      ${rodape || 'Aviso automático do sistema dos Serviços Gerais do 1º Registro de Imóveis de Joinville. Não é preciso responder este e-mail.'}
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

export function emailPedido({ pedido, itens, solicitante, link, criadoEm }) {
  const conhecidos = itens.filter((i) => i.ultimo_preco);
  const estimativa = conhecidos.reduce((s, i) => s + Number(i.ultimo_preco) * Number(i.quantidade), 0);
  const fora = itens.filter((i) => i.fora_do_catalogo).length;
  const n = itens.length;
  const resumoLinha = [`${n} ${n === 1 ? 'item' : 'itens'}`, fora ? `${fora} fora da lista` : null,
    estimativa ? `cerca de ${reais(estimativa)} pelo último preço` : null].filter(Boolean).join(', ');
  const corpo = `
    <p style="margin:18px 0 0;font-size:15px;line-height:22px;color:${C.texto}">${esc(resumoLinha[0].toUpperCase() + resumoLinha.slice(1))}.</p>
    ${tabelaItens(itens, { precos: conhecidos.length > 0 })}
    ${pedido.observacao ? caixa('Recado de quem pediu', pedido.observacao, '#8a5a00', C.douradoSuave) : ''}
    ${fora ? `<p style="margin:16px 0 0;font-size:13px;line-height:20px;color:${C.suave}">Itens fora da lista foram escritos à mão no tablet. Se forem comprados sempre, dá para incluí-los no catálogo pelo painel.</p>` : ''}
    ${botao('Abrir pedido no painel', link)}
    <p style="margin:0;font-size:13px;line-height:20px;color:${C.suave}">No painel você marca o que foi comprado, o preço pago e o fornecedor.</p>`;
  return {
    html: layout({
      resumo: `${solicitante} pediu ${resumoLinha}.`,
      titulo: `Pedido de materiais nº ${pedido.id}`,
      subtitulo: `Enviado por <b style="color:${C.texto}">${esc(solicitante)}</b> em ${esc(dataHoraBR(criadoEm || new Date()))}`,
      corpo,
    }),
  };
}

export function emailFaltou({ pedidoId, quem, obs, link }) {
  return {
    html: layout({
      resumo: `${quem} recebeu o pedido nº ${pedidoId}, mas faltou: ${obs}`,
      titulo: `Pedido nº ${pedidoId} chegou faltando itens`,
      subtitulo: `Recebido por <b style="color:${C.texto}">${esc(quem)}</b> em ${esc(dataHoraBR(new Date()))}`,
      corpo: `${caixa('O que faltou', obs, C.vermelho, C.vermelhoSuave)}${botao('Abrir pedido no painel', link)}`,
    }),
  };
}

export function emailCancelado({ pedidoId, quem, itens, link }) {
  return {
    html: layout({
      resumo: `${quem} cancelou o pedido nº ${pedidoId}. Não precisa comprar.`,
      titulo: `Pedido nº ${pedidoId} foi cancelado`,
      subtitulo: `Cancelado por <b style="color:${C.texto}">${esc(quem)}</b> em ${esc(dataHoraBR(new Date()))}`,
      corpo: `<p style="margin:18px 0 0;font-size:15px;line-height:22px">O pedido foi cancelado antes da compra. <b>Não precisa comprar estes itens.</b></p>
        ${itens?.length ? tabelaItens(itens) : ''}${botao('Ver no painel', link)}`,
    }),
  };
}

export function emailTeste({ quem }) {
  return {
    html: layout({
      resumo: 'Se este e-mail chegou, os avisos de pedidos vão chegar também.',
      titulo: 'Teste do aviso por e-mail',
      subtitulo: `Enviado por <b style="color:${C.texto}">${esc(quem)}</b> em ${esc(dataHoraBR(new Date()))}`,
      corpo: `<p style="margin:18px 0 0;font-size:15px;line-height:22px">Se este e-mail chegou na caixa de entrada, os avisos de pedidos novos, pedidos cancelados e entregas com falta vão chegar do mesmo jeito.</p>`,
    }),
  };
}
