export const FUSO = 'America/Sao_Paulo';

export const CATEGORIAS = {
  limpeza: 'Limpeza',
  copa: 'Copa e cozinha',
};

export const STATUS_PEDIDO = {
  enviado: 'Enviado',
  em_compra: 'Em compra',
  comprado: 'Comprado',
  recebido: 'Recebido',
  cancelado: 'Cancelado',
};

export const SITUACAO_ITEM = {
  pendente: 'Pendente',
  comprado: 'Comprado',
  nao_tem: 'Não tinha',
};

export const MATERIAIS = [
  { chave: 'papel', nome: 'Papel' },
  { chave: 'plastico', nome: 'Plástico' },
  { chave: 'metal', nome: 'Metal' },
  { chave: 'vidro', nome: 'Vidro' },
];

export const UNIDADES = ['un', 'cx', 'pct', 'rolo', 'par', 'fardo', 'L', 'kg'];

// Data de hoje (AAAA-MM-DD) no fuso de Joinville, independente do fuso do servidor.
export function hoje() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(new Date());
}

export function mesAtual() {
  return hoje().slice(0, 7);
}

export function dataBR(iso) {
  if (!iso) return '';
  const [a, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

export function dataHoraBR(valor) {
  if (!valor) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: FUSO, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(valor));
}

export function horaBR(valor) {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit' }).format(new Date(valor));
}

export function nomeMes(mes) {
  const [a, m] = mes.split('-').map(Number);
  const nome = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(a, m - 1, 1)));
  return `${nome[0].toUpperCase()}${nome.slice(1)} de ${a}`;
}

export function reais(v) {
  if (v == null || v === '') return '';
  return Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function num(v) {
  if (v == null) return '';
  return Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

// Aceita "1,5", "1.5", "1.234,5" e devolve número ou null.
export function lerNumero(texto) {
  if (texto == null) return null;
  let s = String(texto).trim().replace(/\s/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const UNIDADE_EXTENSO = {
  un: ['unidade', 'unidades'],
  cx: ['caixa', 'caixas'],
  pct: ['pacote', 'pacotes'],
  rolo: ['rolo', 'rolos'],
  par: ['par', 'pares'],
  fardo: ['fardo', 'fardos'],
  L: ['litro', 'litros'],
  kg: ['kg', 'kg'],
};

// "1 rolo", "16 rolos", "2 caixas". Unidades fora da lista aparecem como foram escritas.
export function unidadeTexto(q, unidade) {
  const formas = UNIDADE_EXTENSO[unidade];
  if (!formas) return unidade;
  return Number(q) === 1 ? formas[0] : formas[1];
}

export function quantidadeTexto(q, unidade) {
  return `${num(q)} ${unidadeTexto(q, unidade)}`;
}
