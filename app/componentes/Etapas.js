// Linha de etapas do pedido: Enviado → Em compra → Comprado → Chegou.
const ETAPAS = [
  { chave: 'enviado', nome: 'Enviado' },
  { chave: 'em_compra', nome: 'Em compra' },
  { chave: 'comprado', nome: 'Comprado' },
  { chave: 'recebido', nome: 'Chegou' },
];

export default function Etapas({ status }) {
  if (status === 'cancelado') return <p className="etapas-cancelado">Pedido cancelado</p>;
  // Depois de "Chegou" todas as etapas ficam concluídas.
  const atual = status === 'recebido' ? ETAPAS.length : ETAPAS.findIndex((e) => e.chave === status);
  return (
    <ol className="etapas" aria-label={`Andamento: ${status === 'recebido' ? 'Chegou' : ETAPAS[atual]?.nome}`}>
      {ETAPAS.map((e, i) => (
        <li key={e.chave} className={i < atual ? 'feita' : i === atual ? 'atual' : undefined} aria-current={i === atual ? 'step' : undefined}>
          <span className="ponto" aria-hidden="true">{i < atual ? '✓' : ''}</span>
          {e.nome}
        </li>
      ))}
    </ol>
  );
}
