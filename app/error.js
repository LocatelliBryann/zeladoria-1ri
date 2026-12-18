'use client';
import FaixaColeta from './componentes/FaixaColeta';

// Tela mostrada quando algo falha no servidor (sem internet, banco fora do ar etc.).
export default function Erro({ reset }) {
  return (
    <main className="pagina">
      <div className="confirmado pilha" style={{ '--gap': '16px' }}>
        <FaixaColeta />
        <h1>Não foi possível carregar esta tela</h1>
        <p style={{ fontSize: 19 }}>Confira se o tablet está conectado ao Wi-Fi e tente de novo. Se continuar, avise o TI.</p>
        <div className="linha" style={{ justifyContent: 'center', marginTop: 16 }}>
          <button type="button" className="botao grande" onClick={() => reset()}>Tentar de novo</button>
          <a className="botao claro grande" href="/">Ir para o início</a>
        </div>
      </div>
    </main>
  );
}
