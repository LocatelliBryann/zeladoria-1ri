'use client';
export default function Imprimir({ rotulo = 'Imprimir ou salvar PDF' }) {
  return <button type="button" className="botao claro so-tela" onClick={() => window.print()}>{rotulo}</button>;
}
