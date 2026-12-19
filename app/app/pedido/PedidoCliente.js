'use client';
import Link from 'next/link';
import { useMemo, useState, useTransition } from 'react';
import { enviarPedido } from '../../acoes/pedidos';
import { unidadeTexto } from '@/lib/formato';

const ABAS = [
  { chave: 'limpeza', nome: 'Limpeza' },
  { chave: 'copa', nome: 'Copa e cozinha' },
];

const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function Contador({ valor, unidade, onChange, rotulo }) {
  return (
    <div className="contador" role="group" aria-label={`Quantidade de ${rotulo}`}>
      <button type="button" onClick={() => onChange(valor - 1)} aria-label="Diminuir">−</button>
      <label className="valor">
        <input
          inputMode="decimal"
          value={valor}
          onChange={(e) => {
            if (e.target.value.trim() === '') return;
            const n = Number(e.target.value.replace(',', '.'));
            if (Number.isFinite(n)) onChange(n);
          }}
          onFocus={(e) => e.target.select()}
          aria-label={`Quantidade em ${unidade}`}
          style={{ width: 56, border: 0, textAlign: 'center', fontWeight: 700, fontSize: 19, background: 'none' }}
        />
        <small>{unidadeTexto(valor, unidade)}</small>
      </label>
      <button type="button" onClick={() => onChange(valor + 1)} aria-label="Aumentar">+</button>
    </div>
  );
}

export default function PedidoCliente({ itens, unidades }) {
  const [aba, setAba] = useState('limpeza');
  const [busca, setBusca] = useState('');
  const [carrinho, setCarrinho] = useState({}); // itemId -> { qtd, obs }
  const [livres, setLivres] = useState([]);
  const [novo, setNovo] = useState({ nome: '', quantidade: '1', unidade: 'un' });
  const [observacao, setObservacao] = useState('');
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState('');
  const [feito, setFeito] = useState(null);
  const [enviando, iniciar] = useTransition();

  const porId = useMemo(() => new Map(itens.map((i) => [i.id, i])), [itens]);
  const visiveis = useMemo(() => {
    const termo = semAcento(busca.trim());
    if (termo) return itens.filter((i) => semAcento(i.nome).includes(termo));
    return itens.filter((i) => i.categoria === aba);
  }, [itens, aba, busca]);

  const escolhidos = Object.entries(carrinho).map(([id, v]) => ({ ...porId.get(Number(id)), ...v }));
  const total = escolhidos.length + livres.length;

  function mudar(id, qtd) {
    setCarrinho((c) => {
      const prox = { ...c };
      const q = Math.max(0, Math.round(qtd * 100) / 100);
      if (q <= 0) delete prox[id];
      else prox[id] = { obs: c[id]?.obs || '', qtd: q };
      return prox;
    });
  }

  function adicionarLivre(e) {
    e.preventDefault();
    const nome = novo.nome.trim();
    const q = Number(String(novo.quantidade).replace(',', '.'));
    if (!nome || !(q > 0)) return;
    setLivres((l) => [...l, { nome, quantidade: q, unidade: novo.unidade, observacao: '' }]);
    setNovo({ nome: '', quantidade: '1', unidade: 'un' });
  }

  function enviar() {
    setErro('');
    iniciar(async () => {
      const r = await enviarPedido({
        itens: escolhidos.map((i) => ({ itemId: i.id, quantidade: i.qtd, observacao: i.obs })),
        livres,
        observacao,
      });
      if (r?.erro) setErro(r.erro);
      else if (r?.ok) {
        setFeito(r.id);
        setCarrinho({}); setLivres([]); setObservacao(''); setAberto(false);
        window.scrollTo(0, 0);
      }
    });
  }

  if (feito) {
    return (
      <main className="pagina">
        <div className="confirmado pilha" style={{ '--gap': '16px' }}>
          <div className="marca-ok" aria-hidden="true">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>
          </div>
          <h1>Pedido nº {feito} enviado</h1>
          <p style={{ fontSize: 19 }}>O setor de compras já recebeu. Você acompanha o andamento em Meus pedidos.</p>
          <div className="linha" style={{ justifyContent: 'center', marginTop: 24 }}>
            <Link href="/app" className="botao grande">Voltar ao início</Link>
            <button type="button" className="botao claro grande" onClick={() => setFeito(null)}>Fazer outro pedido</button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="pagina com-barra">
      <Link href="/app" className="voltar">‹ Início</Link>
      <div className="pedido">
        <section>
          <div className="linha" style={{ marginBottom: 4 }}>
            <div className="abas" role="group" aria-label="Categoria">
              {ABAS.map((a) => (
                <button key={a.chave} type="button" aria-pressed={!busca && aba === a.chave} onClick={() => { setAba(a.chave); setBusca(''); }}>
                  {a.nome}
                </button>
              ))}
            </div>
            <div className="busca">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
              <input className="campo" type="search" placeholder="Procurar item" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Procurar item" />
            </div>
          </div>

          {visiveis.length === 0 ? (
            <p className="secao" style={{ marginTop: 16 }}>Nenhum item com esse nome. Peça ele no campo de item fora da lista, logo abaixo.</p>
          ) : (
            <ul className="itens">
              {visiveis.map((i) => {
                const qtd = carrinho[i.id]?.qtd || 0;
                return (
                  <li key={i.id} className={`item${qtd ? ' escolhido' : ''}`}>
                    <div className="nome">
                      {i.nome}
                      {busca && <small>{i.categoria === 'copa' ? 'Copa e cozinha' : 'Limpeza'}</small>}
                    </div>
                    {qtd ? (
                      <Contador valor={qtd} unidade={i.unidade} rotulo={i.nome} onChange={(v) => mudar(i.id, v)} />
                    ) : (
                      <button type="button" className="adicionar" onClick={() => mudar(i.id, 1)}>+ Adicionar</button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <form className="livre" onSubmit={adicionarLivre}>
            <h3>Precisa de algo que não está na lista?</h3>
            <p className="suave">Escreva o nome do jeito que você conhece. Compras vê e pode incluir no catálogo.</p>
            <div className="livre-campos">
              <div>
                <label className="rotulo" htmlFor="livre-nome">Item</label>
                <input id="livre-nome" className="campo" value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} maxLength={120} placeholder="Ex.: Pano de microfibra" />
              </div>
              <div>
                <label className="rotulo" htmlFor="livre-qtd">Quantidade</label>
                <input id="livre-qtd" className="campo" inputMode="decimal" value={novo.quantidade} onChange={(e) => setNovo({ ...novo, quantidade: e.target.value })} />
              </div>
              <div>
                <label className="rotulo" htmlFor="livre-un">Unidade</label>
                <select id="livre-un" className="campo" value={novo.unidade} onChange={(e) => setNovo({ ...novo, unidade: e.target.value })}>
                  {unidades.map((u) => <option key={u}>{u}</option>)}
                </select>
              </div>
              <button className="botao" type="submit" disabled={!novo.nome.trim()}>Incluir</button>
            </div>
          </form>
        </section>

        <aside className={`carrinho${aberto ? ' aberto' : ''}`} aria-label="Seu pedido">
          <header className="linha entre">
            <h2>Seu pedido</h2>
            {aberto && <button type="button" className="botao claro mini" onClick={() => setAberto(false)}>Fechar</button>}
          </header>
          <div className="conteudo">
            {total === 0 ? (
              <p className="vazio">Toque em Adicionar nos itens que estão faltando.</p>
            ) : (
              <ul>
                {escolhidos.map((i) => (
                  <li key={i.id}>
                    <div className="linha entre">
                      <b>{i.nome}</b>
                      <span className="num"><b>{String(i.qtd).replace('.', ',')}</b> {unidadeTexto(i.qtd, i.unidade)}</span>
                    </div>
                    <div className="obs-linha">
                      <input
                        className="obs"
                        placeholder="Observação (opcional)"
                        value={i.obs}
                        maxLength={200}
                        aria-label={`Observação sobre ${i.nome}`}
                        onChange={(e) => setCarrinho((c) => ({ ...c, [i.id]: { ...c[i.id], obs: e.target.value } }))}
                      />
                      <button type="button" className="remover" onClick={() => mudar(i.id, 0)} aria-label={`Remover ${i.nome}`}>Remover</button>
                    </div>
                  </li>
                ))}
                {livres.map((l, idx) => (
                  <li key={`l${idx}`}>
                    <div className="linha entre">
                      <b>{l.nome} <span className="selo pendente">fora da lista</span></b>
                      <span className="num"><b>{String(l.quantidade).replace('.', ',')}</b> {unidadeTexto(l.quantidade, l.unidade)}</span>
                    </div>
                    <div className="obs-linha">
                      <input
                        className="obs"
                        placeholder="Observação (opcional)"
                        value={l.observacao}
                        maxLength={200}
                        aria-label={`Observação sobre ${l.nome}`}
                        onChange={(e) => setLivres((ls) => ls.map((x, j) => (j === idx ? { ...x, observacao: e.target.value } : x)))}
                      />
                      <button type="button" className="remover" onClick={() => setLivres((ls) => ls.filter((_, j) => j !== idx))} aria-label={`Remover ${l.nome}`}>Remover</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <footer className="pilha" style={{ '--gap': '12px' }}>
            <textarea className="campo" placeholder="Recado para compras (opcional)" value={observacao} onChange={(e) => setObservacao(e.target.value)} maxLength={600} rows={2} />
            {erro && <p className="aviso erro" role="alert">{erro}</p>}
            <button type="button" className="botao ok grande" style={{ width: '100%' }} disabled={!total || enviando} onClick={enviar}>
              {enviando ? 'Enviando…' : total ? `Enviar pedido (${total} ${total === 1 ? 'item' : 'itens'})` : 'Enviar pedido'}
            </button>
          </footer>
        </aside>
      </div>

      {total > 0 && !aberto && (
        <div className="barra-carrinho">
          <b>{total} {total === 1 ? 'item' : 'itens'} no pedido</b>
          <button type="button" className="botao" onClick={() => setAberto(true)}>Ver e enviar</button>
        </div>
      )}
    </main>
  );
}
