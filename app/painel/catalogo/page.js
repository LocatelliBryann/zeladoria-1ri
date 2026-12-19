import Link from 'next/link';
import { query } from '@/lib/db';
import { CATEGORIAS, UNIDADES, dataBR, reais } from '@/lib/formato';
import { alternarItem, criarItem, salvarItem } from '../../acoes/admin';
import { BotaoEnviar, FormAcao } from '../../componentes/Formulario';

export const metadata = { title: 'Catálogo' };
export const dynamic = 'force-dynamic';

function CamposItem({ item = {}, idPrefixo }) {
  return (
    <>
      <div style={{ gridColumn: 'span 2' }}>
        <label className="rotulo" htmlFor={`${idPrefixo}-nome`}>Nome</label>
        <input id={`${idPrefixo}-nome`} name="nome" className="campo" defaultValue={item.nome} required maxLength={120} />
      </div>
      <div>
        <label className="rotulo" htmlFor={`${idPrefixo}-cat`}>Categoria</label>
        <select id={`${idPrefixo}-cat`} name="categoria" className="campo" defaultValue={item.categoria || 'limpeza'}>
          {Object.entries(CATEGORIAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div>
        <label className="rotulo" htmlFor={`${idPrefixo}-un`}>Unidade</label>
        <select id={`${idPrefixo}-un`} name="unidade" className="campo" defaultValue={item.unidade || 'un'}>
          {UNIDADES.map((u) => <option key={u}>{u}</option>)}
        </select>
      </div>
      <div>
        <label className="rotulo" htmlFor={`${idPrefixo}-forn`}>Fornecedor</label>
        <input id={`${idPrefixo}-forn`} name="fornecedor" className="campo" defaultValue={item.fornecedor || ''} maxLength={80} placeholder="Opcional" />
      </div>
    </>
  );
}

export default async function Catalogo({ searchParams }) {
  const sp = await searchParams;
  const cat = CATEGORIAS[sp.cat] ? sp.cat : 'limpeza';
  const itens = await query(
    `SELECT i.*, (SELECT count(*)::int FROM pedido_itens pi WHERE pi.item_id = i.id) AS vezes
     FROM itens i WHERE i.categoria = $1::text ORDER BY i.ativo DESC, i.ordem, i.nome`,
    [cat],
  );
  const precos = itens.length
    ? await query(
      `SELECT item_id, to_char(data,'YYYY-MM-DD') AS data, preco, origem FROM precos
       WHERE item_id = ANY($1::int[]) ORDER BY data DESC, id DESC`,
      [itens.map((i) => i.id)],
    )
    : [];
  const historico = precos.reduce((acc, p) => ((acc[p.item_id] ||= []).push(p), acc), {});

  return (
    <main className="pagina">
      <div className="cabecalho">
        <div>
          <h1>Catálogo</h1>
          <p className="suave" style={{ marginTop: 6 }}>É a lista que a equipe dos serviços gerais vê no tablet. Itens desativados somem do tablet, mas ficam no histórico.</p>
        </div>
      </div>

      <details className="secao" style={{ marginBottom: 20 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 18 }}>Adicionar item</summary>
        <FormAcao acao={criarItem} className="grade-form" resetar>
          <CamposItem idPrefixo="novo" item={{ categoria: cat }} />
          <div>
            <label className="rotulo" htmlFor="novo-preco">Último preço</label>
            <input id="novo-preco" name="preco" className="campo" inputMode="decimal" placeholder="R$ (opcional)" />
          </div>
          <BotaoEnviar>Adicionar ao catálogo</BotaoEnviar>
        </FormAcao>
      </details>

      <nav className="filtros" aria-label="Categoria">
        {Object.entries(CATEGORIAS).map(([k, v]) => (
          <Link key={k} href={`/painel/catalogo?cat=${k}`} aria-current={k === cat ? 'true' : undefined}>{v}</Link>
        ))}
      </nav>

      <div className="tabela-wrap catalogo">
        <div className="cat-linha cat-cab"><span>Item</span><span>Unidade</span><span>Fornecedor</span><span className="dir">Último preço</span><span className="dir">Pedidos</span><span /></div>
            {itens.map((i) => (
                  <details key={i.id} className={`edicao${i.ativo ? '' : ' inativo'}`}>
                    <summary className="cat-linha">
                      <b>{i.nome}{!i.ativo && <span className="selo cancelado" style={{ marginLeft: 8 }}>desativado</span>}</b>
                      <span>{i.unidade}</span>
                      <span>{i.fornecedor || <span className="suave">–</span>}</span>
                      <span className="dir num">{reais(i.ultimo_preco)}</span>
                      <span className="dir num">{i.vezes}</span>
                      <span className="botao texto" style={{ justifySelf: 'end' }}>Editar</span>
                    </summary>
                    <div style={{ padding: '4px 16px 20px' }}>
                      <form action={salvarItem.bind(null, i.id)} className="grade-form">
                        <CamposItem item={i} idPrefixo={`it${i.id}`} />
                        <BotaoEnviar>Salvar</BotaoEnviar>
                      </form>
                      <div className="linha entre" style={{ marginTop: 16, alignItems: 'flex-start' }}>
                        <div className="pequeno">
                          <b>Histórico de preços</b>
                          {historico[i.id]?.length ? (
                            <p className="suave">{historico[i.id].slice(0, 8).map((p) => `${dataBR(p.data).slice(3)}: ${reais(p.preco)}`).join('; ')}</p>
                          ) : <p className="suave">Sem preços registrados.</p>}
                        </div>
                        <form action={alternarItem.bind(null, i.id, !i.ativo)}>
                          <BotaoEnviar className={i.ativo ? 'botao perigo mini' : 'botao claro mini'}>{i.ativo ? 'Desativar item' : 'Reativar item'}</BotaoEnviar>
                        </form>
                      </div>
                    </div>
                  </details>
            ))}
      </div>
    </main>
  );
}
