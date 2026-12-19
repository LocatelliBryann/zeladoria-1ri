import { confirmarRecebimento } from '../acoes/pedidos';
import { BotaoEnviar } from './Formulario';

// Botões que a zeladora usa quando a entrega chega.
export default function Recebimento({ pedidoId }) {
  return (
    <div className="recebimento">
      <form action={confirmarRecebimento.bind(null, pedidoId)}>
        <input type="hidden" name="tipo" value="tudo" />
        <BotaoEnviar className="botao ok" pendente="Registrando…">Chegou tudo</BotaoEnviar>
      </form>
      <details>
        <summary className="botao claro">Chegou faltando algo</summary>
        <form action={confirmarRecebimento.bind(null, pedidoId)} className="pilha" style={{ '--gap': '10px', marginTop: 12 }}>
          <input type="hidden" name="tipo" value="faltou" />
          <label className="rotulo" htmlFor={`falta-${pedidoId}`}>O que faltou?</label>
          <textarea id={`falta-${pedidoId}`} name="obs" className="campo" required maxLength={400} rows={2} placeholder="Ex.: vieram 2 caixas de copo em vez de 4" />
          <BotaoEnviar className="botao" pendente="Registrando…">Confirmar recebimento</BotaoEnviar>
        </form>
      </details>
    </div>
  );
}
