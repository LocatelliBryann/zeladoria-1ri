import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { query } from './db';
import { CATEGORIAS, MATERIAIS, SITUACAO_ITEM, STATUS_PEDIDO, nomeMes } from './formato';

const FINA = { style: 'thin', color: { argb: 'FF000000' } };
const BORDA = { top: FINA, left: FINA, bottom: FINA, right: FINA };
const CINZA = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE9E9E9' } };
const CENTRO = { horizontal: 'center', vertical: 'middle', wrapText: true };
const REAIS = '"R$" #,##0.00';
const KG = '#,##0.0#';
const PAISAGEM = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

function limitesDoMes(mes) {
  const [a, m] = mes.split('-').map(Number);
  const fim = new Date(Date.UTC(a, m, 1)).toISOString().slice(0, 10);
  return { inicio: `${mes}-01`, fim };
}

// Datas sem hora viram meia-noite em UTC para o Excel não deslocar o dia.
const dataExcel = (iso) => new Date(`${iso}T00:00:00Z`);

function hora(valor) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  }).format(new Date(valor));
}

function cabecalhoTabela(ws, linha, titulos) {
  const row = ws.getRow(linha);
  titulos.forEach((t, i) => {
    const c = row.getCell(i + 1);
    c.value = t;
    c.font = { name: 'Calibri', size: 11, bold: true };
    c.fill = CINZA;
    c.border = BORDA;
    c.alignment = CENTRO;
  });
  row.height = 30;
}

// ---------- Pesagens: F-ADM-014 + totais do ano para o indicador ----------

export async function planilhaPesagens(mes) {
  const cfg = Object.fromEntries((await query('SELECT chave, valor FROM config')).map((c) => [c.chave, c.valor]));
  const registros = await query(
    `SELECT p.*, to_char(p.data,'YYYY-MM-DD') AS dia, u.nome
     FROM pesagens p JOIN usuarios u ON u.id = p.usuario_id
     WHERE to_char(p.data,'YYYY-MM') = $1::text AND NOT p.cancelada ORDER BY p.data, p.id`,
    [mes],
  );
  const ano = mes.slice(0, 4);
  const porMes = await query(
    `SELECT to_char(data,'MM') AS m, count(*)::int AS n,
            sum(papel) AS papel, sum(plastico) AS plastico, sum(metal) AS metal, sum(vidro) AS vidro
     FROM pesagens WHERE NOT cancelada AND to_char(data,'YYYY') = $1::text GROUP BY 1`,
    [ano],
  );

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Serviços Gerais 1º RI';
  const ws = wb.addWorksheet(nomeMes(mes).replace(' de ', ' '), {
    pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } },
  });
  ws.columns = [{ width: 16 }, { width: 13 }, { width: 13 }, { width: 13 }, { width: 13 }, { width: 34 }];

  // Cabeçalho do formulário controlado, como no F-ADM-014 em papel.
  ws.mergeCells('A1:A4');
  ws.mergeCells('B1:E1');
  ws.mergeCells('B2:E4');
  ws.mergeCells('F1:F4');
  for (let r = 1; r <= 4; r += 1) ws.getRow(r).height = 16;
  ws.getCell('B1').value = 'FORMULÁRIO';
  ws.getCell('B1').font = { name: 'Calibri', size: 11, bold: true };
  ws.getCell('B2').value = 'CONTROLE DOS MATERIAIS RECICLÁVEIS';
  ws.getCell('B2').font = { name: 'Calibri', size: 16, bold: true };
  ws.getCell('F1').value = `${cfg.form_codigo}\nData: ${cfg.form_data}\nRevisão: ${cfg.form_revisao}\nPágina 1 de 1`;
  ws.getCell('F1').font = { name: 'Calibri', size: 10 };
  ws.getCell('F1').alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  for (const ref of ['A1', 'B1', 'B2']) ws.getCell(ref).alignment = CENTRO;
  for (let r = 1; r <= 4; r += 1) for (let c = 1; c <= 6; c += 1) ws.getCell(r, c).border = BORDA;
  try {
    const logo = await readFile(path.join(process.cwd(), 'public', 'logo-escuro.png'));
    const id = wb.addImage({ buffer: logo, extension: 'png' });
    ws.addImage(id, { tl: { col: 0.12, row: 0.25 }, ext: { width: 104, height: 47 } });
  } catch {
    ws.getCell('A1').value = '1º RI Joinville';
  }

  ws.mergeCells('A5:F5');
  ws.getRow(5).height = 22;
  ws.getCell('A5').value = nomeMes(mes);
  ws.getCell('A5').font = { name: 'Calibri', size: 14, bold: true };
  ws.getCell('A5').alignment = CENTRO;

  cabecalhoTabela(ws, 6, ['DATA', 'PAPEL (kg)', 'PLÁSTICO (kg)', 'METAL (kg)', 'VIDRO (kg)', 'ASS:']);

  let linha = 7;
  for (const r of registros) {
    const row = ws.getRow(linha);
    row.height = 40;
    row.getCell(1).value = dataExcel(r.dia);
    row.getCell(1).numFmt = 'dd/mm/yyyy';
    MATERIAIS.forEach(({ chave }, i) => {
      row.getCell(i + 2).value = Number(r[chave]);
      row.getCell(i + 2).numFmt = KG;
    });
    const ass = row.getCell(6);
    ass.value = `${r.nome}, ${hora(r.criado_em)}`;
    ass.font = { name: 'Calibri', size: 8, color: { argb: 'FF444444' } };
    ass.alignment = { horizontal: 'center', vertical: 'bottom' };
    for (let c = 1; c <= 6; c += 1) {
      row.getCell(c).border = BORDA;
      if (c < 6) row.getCell(c).alignment = CENTRO;
    }
    // A assinatura entra como imagem em cima da célula, acima do nome.
    const base64 = String(r.assinatura).replace(/^data:image\/png;base64,/, '');
    const img = wb.addImage({ base64, extension: 'png' });
    const buf = Buffer.from(base64, 'base64');
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    const alt = 30;
    const larg = Math.min(220, Math.round((w / h) * alt));
    ws.addImage(img, { tl: { col: 5 + (1 - larg / 238) / 2, row: linha - 1 + 0.05 }, ext: { width: larg, height: alt } });
    linha += 1;
  }
  if (!registros.length) {
    ws.mergeCells(linha, 1, linha, 6);
    ws.getCell(linha, 1).value = 'Nenhuma pesagem registrada neste mês.';
    ws.getCell(linha, 1).alignment = CENTRO;
    ws.getCell(linha, 1).border = BORDA;
    linha += 1;
  }

  const total = ws.getRow(linha);
  total.getCell(1).value = 'TOTAL';
  MATERIAIS.forEach((_, i) => {
    const col = String.fromCharCode(66 + i);
    total.getCell(i + 2).value = registros.length
      ? { formula: `SUM(${col}7:${col}${linha - 1})`, result: registros.reduce((s, r) => s + Number(r[MATERIAIS[i].chave]), 0) }
      : 0;
    total.getCell(i + 2).numFmt = KG;
  });
  total.getCell(6).value = registros.length ? { formula: `SUM(B${linha}:E${linha})` } : 0;
  total.getCell(6).numFmt = `${KG}" kg no mês"`;
  for (let c = 1; c <= 6; c += 1) {
    total.getCell(c).font = { name: 'Calibri', size: 11, bold: true };
    total.getCell(c).fill = CINZA;
    total.getCell(c).border = BORDA;
    total.getCell(c).alignment = CENTRO;
  }
  total.height = 22;

  ws.getCell(linha + 2, 1).value = `Revisado em: ${cfg.form_revisado_em}`;
  ws.mergeCells(linha + 3, 1, linha + 3, 6);
  const nota = ws.getCell(linha + 3, 1);
  nota.value = 'Registro eletrônico: cada linha foi assinada no tablet dos serviços gerais pela pessoa indicada, identificada por usuário e senha. '
    + 'O sistema guarda a data, a hora e um código de integridade (SHA-256) de cada registro.';
  nota.font = { name: 'Calibri', size: 9, color: { argb: 'FF444444' } };
  nota.alignment = { wrapText: true, vertical: 'top' };
  ws.getRow(linha + 3).height = 28;

  // Totais do ano, para preencher o indicador ambiental.
  const ind = wb.addWorksheet(`Totais ${ano}`);
  ind.columns = [{ width: 14 }, { width: 13 }, { width: 13 }, { width: 13 }, { width: 13 }, { width: 13 }, { width: 12 }];
  ind.mergeCells('A1:G1');
  ind.getCell('A1').value = `Materiais recicláveis em ${ano} (kg)`;
  ind.getCell('A1').font = { name: 'Calibri', size: 14, bold: true };
  ind.getRow(1).height = 24;
  cabecalhoTabela(ind, 2, ['Mês', 'Papel', 'Plástico', 'Metal', 'Vidro', 'Total', 'Registros']);
  const dados = new Map(porMes.map((p) => [p.m, p]));
  for (let m = 1; m <= 12; m += 1) {
    const r = m + 2;
    const d = dados.get(String(m).padStart(2, '0'));
    const row = ind.getRow(r);
    row.getCell(1).value = nomeMes(`${ano}-${String(m).padStart(2, '0')}`).split(' de ')[0];
    MATERIAIS.forEach(({ chave }, i) => {
      row.getCell(i + 2).value = d ? Number(d[chave]) : 0;
      row.getCell(i + 2).numFmt = KG;
    });
    row.getCell(6).value = { formula: `SUM(B${r}:E${r})` };
    row.getCell(6).numFmt = KG;
    row.getCell(7).value = d ? d.n : 0;
    row.font = { name: 'Calibri', size: 11 };
    for (let c = 1; c <= 7; c += 1) row.getCell(c).border = BORDA;
  }
  const t = ind.getRow(15);
  t.getCell(1).value = 'Total';
  for (let c = 2; c <= 7; c += 1) {
    const col = String.fromCharCode(64 + c);
    t.getCell(c).value = { formula: `SUM(${col}3:${col}14)` };
    t.getCell(c).numFmt = c === 7 ? '0' : KG;
  }
  for (let c = 1; c <= 7; c += 1) {
    t.getCell(c).font = { name: 'Calibri', size: 11, bold: true };
    t.getCell(c).fill = CINZA;
    t.getCell(c).border = BORDA;
  }
  ind.views = [{ state: 'frozen', ySplit: 2 }];

  return wb.xlsx.writeBuffer();
}

// ---------- Pedidos: mesmo modelo das planilhas de compras + lista detalhada ----------

export async function planilhaPedidos(mes) {
  const { inicio, fim } = limitesDoMes(mes);
  const itens = await query('SELECT id, categoria, nome, unidade, fornecedor, ativo FROM itens ORDER BY categoria, ordem, nome');
  const pedidos = await query(
    `SELECT pi.*, p.id AS pedido, p.status, p.criado_em, to_char(p.recebido_em,'YYYY-MM-DD') AS recebido,
            to_char(p.criado_em AT TIME ZONE 'America/Sao_Paulo','YYYY-MM-DD') AS dia, u.nome AS solicitante,
            it.categoria
     FROM pedido_itens pi
     JOIN pedidos p ON p.id = pi.pedido_id
     JOIN usuarios u ON u.id = p.usuario_id
     LEFT JOIN itens it ON it.id = pi.item_id
     WHERE (p.criado_em AT TIME ZONE 'America/Sao_Paulo')::date >= $1::date
       AND (p.criado_em AT TIME ZONE 'America/Sao_Paulo')::date < $2::date
     ORDER BY p.id, pi.id`,
    [inicio, fim],
  );
  const anteriores = await query(
    `SELECT DISTINCT ON (item_id) item_id, preco FROM precos WHERE data < $1::date ORDER BY item_id, data DESC, id DESC`,
    [inicio],
  );
  const precoAnterior = new Map(anteriores.map((p) => [p.item_id, Number(p.preco)]));
  const validos = pedidos.filter((p) => p.status !== 'cancelado');

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Serviços Gerais 1º RI';

  for (const [cat, nomeCat] of Object.entries(CATEGORIAS)) {
    const ws = wb.addWorksheet(nomeCat, { pageSetup: PAISAGEM });
    ws.columns = [{ width: 44 }, { width: 16 }, { width: 14 }, { width: 14 }, { width: 16 }, { width: 13 }, { width: 18 }];
    cabecalhoTabela(ws, 1, ['Materiais', 'Preço última compra', 'Preço atual', 'Quantidade em estoque', 'Quantidade à comprar', 'Situação', 'Fornecedor']);
    let r = 2;
    for (const it of itens.filter((i) => i.categoria === cat)) {
      const doItem = validos.filter((p) => p.item_id === it.id);
      if (!it.ativo && !doItem.length) continue;
      const row = ws.getRow(r);
      row.getCell(1).value = it.nome;
      const anterior = precoAnterior.get(it.id);
      if (anterior != null) row.getCell(2).value = anterior;
      const pagos = doItem.filter((p) => p.situacao === 'comprado' && p.preco_pago != null);
      if (pagos.length) row.getCell(3).value = Number(pagos[pagos.length - 1].preco_pago);
      row.getCell(2).numFmt = REAIS;
      row.getCell(3).numFmt = REAIS;
      if (doItem.length) {
        row.getCell(5).value = doItem.reduce((s, p) => s + Number(p.quantidade), 0);
        row.getCell(5).numFmt = `General" ${it.unidade}"`;
        const sit = doItem.some((p) => p.situacao === 'nao_tem') ? 'NÃO TEM'
          : doItem.every((p) => p.situacao === 'comprado') ? 'ok' : 'pendente';
        row.getCell(6).value = sit;
        const forn = doItem.map((p) => p.fornecedor).filter(Boolean).pop() || it.fornecedor;
        if (forn) row.getCell(7).value = forn;
      } else if (it.fornecedor) {
        row.getCell(7).value = it.fornecedor;
      }
      for (let c = 1; c <= 7; c += 1) {
        row.getCell(c).border = BORDA;
        if (c > 1) row.getCell(c).alignment = { horizontal: 'center', vertical: 'middle' };
      }
      row.font = { name: 'Calibri', size: 11, bold: doItem.length > 0 };
      r += 1;
    }
    ws.views = [{ state: 'frozen', ySplit: 1 }];
    ws.autoFilter = { from: 'A1', to: `G${r - 1}` };
  }

  // Lista detalhada: um item de pedido por linha, inclusive os fora do catálogo e os cancelados.
  const det = wb.addWorksheet('Pedidos do mês', { pageSetup: PAISAGEM });
  det.columns = [
    { width: 8 }, { width: 12 }, { width: 20 }, { width: 13 }, { width: 40 }, { width: 16 }, { width: 11 }, { width: 9 },
    { width: 32 }, { width: 13 }, { width: 13 }, { width: 16 }, { width: 13 },
  ];
  cabecalhoTabela(det, 1, ['Nº', 'Data', 'Solicitante', 'Status do pedido', 'Item', 'Categoria', 'Quantidade', 'Unidade',
    'Observação', 'Situação do item', 'Preço pago', 'Fornecedor', 'Recebido em']);
  pedidos.forEach((p, i) => {
    const row = det.getRow(i + 2);
    row.values = [
      p.pedido, dataExcel(p.dia), p.solicitante, STATUS_PEDIDO[p.status], p.nome,
      p.categoria ? CATEGORIAS[p.categoria] : 'Fora da lista', Number(p.quantidade), p.unidade, p.observacao || '',
      SITUACAO_ITEM[p.situacao], p.preco_pago != null ? Number(p.preco_pago) : null, p.fornecedor || '',
      p.recebido ? dataExcel(p.recebido) : null,
    ];
    row.getCell(2).numFmt = 'dd/mm/yyyy';
    row.getCell(11).numFmt = REAIS;
    row.getCell(13).numFmt = 'dd/mm/yyyy';
    row.font = { name: 'Calibri', size: 11 };
    for (let c = 1; c <= 13; c += 1) row.getCell(c).border = BORDA;
  });
  if (!pedidos.length) det.getCell('A2').value = 'Nenhum pedido neste mês.';
  det.views = [{ state: 'frozen', ySplit: 1 }];
  if (pedidos.length) det.autoFilter = { from: 'A1', to: `M${pedidos.length + 1}` };

  return wb.xlsx.writeBuffer();
}
