"""Lê as abas mensais (JANEIRO a DEZEMBRO) das duas planilhas de compras da zeladoria e gera o
catálogo inicial do app: nome atual de cada item, categoria, unidade, último preço e histórico mensal.

Uso: python scripts/gerar-catalogo.py --copa copa.xlsx --limpeza limpeza.xlsx
"""
import openpyxl, json, re, unicodedata
import argparse
ap = argparse.ArgumentParser(description='Gera data/catalogo.json a partir das planilhas mensais de compras.')
ap.add_argument('--copa', required=True, help='Planilha "Materiais e produtos de limpeza e alimentação" (.xlsx)')
ap.add_argument('--limpeza', required=True, help='Planilha "Materiais de limpeza" (.xlsx)')
ap.add_argument('--ano', default='2026', help='Ano das abas mensais')
ap.add_argument('--saida', default='data/catalogo.json')
args = ap.parse_args()
FILES = [('copa', args.copa), ('limpeza', args.limpeza)]
MESES = ['JANEIRO','FEVEREIRO','MARÇO','ABRIL','MAIO','JUNHO','JULHO','AGOSTO','SETEMBRO','OUTUBRO','NOVEMBRO','DEZEMBRO']
def norm(s):
    s = unicodedata.normalize('NFKD', s.strip().lower()); s=''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'\s+',' ', s)
ALIAS = {
 'copa': {'coala lavanda':'coala (tuti fruti)', 'vassoura':'vassoura (novica)'},
 'limpeza': {'detergente':'detergente (5 litros)', 'esponja magica (pacote)':'esponja magica (pacote com 6)',
   'sapatos (ziza/jana) no35':'sapatos (ziza/jana/sol) no35', 'lima carpetes al - 30':'limpa carpetes al - 30',
   'saco de lixo preto 60l':'saco de lixo preto 60l (reforcado)', 'saco de lixo preto 100l':'saco de lixo preto 100l (reforcado)',
   'copo descartavel cafezinho (biodegradavel)':'copo descartavel cafezinho 60ml (biodegradavel)'}}
UNIDADE = [  # (regex sobre nome normalizado, unidade)
 (r'papel cai cai|papel toalha$|copo descartavel', 'cx'),
 (r'leite', 'cx'),
 (r'papel higienico', 'rolo'),
 (r'luvas ca-m', 'par'),
 (r'esponja magica|\bcha\b|cha dra', 'pct'),
 (r'saco de lixo', 'pct'),
 (r'agua \(copo\)', 'pct'),
]
def price(v):
    if isinstance(v,(int,float)): return float(v)
    if isinstance(v,str):
        m = re.match(r'\s*(\d+)[,.](\d+)\s*(cada)?\s*$', v)
        if m: return float(f'{m.group(1)}.{m.group(2)}')
    return None
items = {}
for cat, f in FILES:
    wb = openpyxl.load_workbook(f, data_only=True)
    for ws in wb.worksheets:
        mes = MESES.index(ws.title.strip().upper())+1
        for idx, r in enumerate(list(ws.iter_rows(values_only=True))[1:]):
            if not r[0] or not str(r[0]).strip(): continue
            k = norm(str(r[0])); k = ALIAS[cat].get(k, k)
            it = items.setdefault((cat,k), {'categoria':cat,'nome':str(r[0]).strip(),'hist':{}, 'ordem':idx, 'pedidos':0})
            if mes >= max(it['hist'].keys() or [0]) : it['nome'] = str(r[0]).strip(); it['ordem']=idx
            p_atual, p_ult = price(r[2]), price(r[1])
            if p_atual: it['hist'][mes] = p_atual
            elif p_ult and mes not in it['hist'] and not it['hist']: it['ult_ref'] = p_ult
            if r[4] not in (None,''): it['pedidos'] += 1
# nomes finais (Dezembro é a referência); usa o nome mais recente
out = []
for (cat,k), it in items.items():
    nome = re.sub(r'\s+',' ', it['nome']).strip()
    nome = nome[0].upper()+nome[1:]
    if k.startswith('sapatos'): nome = 'Sapatos de segurança nº35'  # tira apelidos de pessoas do nome do item
    unid = 'un'
    for rx,u in UNIDADE:
        if re.search(rx, k): unid = u; break
    hist = [{'mes': f'{args.ano}-{m:02d}', 'preco': p} for m,p in sorted(it['hist'].items())]
    ult = hist[-1]['preco'] if hist else it.get('ult_ref')
    forn = {'gel adesivo':'Giassi', 'agua garrafa':"Sam's"}.get(k) if cat=='copa' else None
    out.append({'categoria':cat,'nome':nome,'unidade':unid,'fornecedor':forn,'ultimo_preco':ult,'historico':hist,'ordem':it['ordem'],'pedidos_ano':it['pedidos']})
out.sort(key=lambda x:(x['categoria'], x['ordem']))
json.dump(out, open(args.saida,'w'), ensure_ascii=False, indent=1)
print(f"{len(out)} itens: {sum(o['categoria']=='copa' for o in out)} da copa, {sum(o['categoria']=='limpeza' for o in out)} de limpeza -> {args.saida}")
