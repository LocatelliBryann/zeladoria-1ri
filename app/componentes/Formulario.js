'use client';
import { createContext, startTransition, useActionState, useContext, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';

const Enviando = createContext(false);

export function BotaoEnviar({ children, className = 'botao', pendente = 'Salvando…', ...props }) {
  const { pending } = useFormStatus();
  const enviandoForm = useContext(Enviando);
  const ocupado = pending || enviandoForm;
  return (
    <button type="submit" className={className} disabled={ocupado} {...props}>
      {ocupado ? pendente : children}
    </button>
  );
}

// Formulário com retorno { erro } ou { ok } da server action.
// Envia por onSubmit para que os campos não sejam apagados quando dá erro;
// com `resetar`, limpa os campos só depois de um envio bem-sucedido.
export function FormAcao({ acao, children, className = 'pilha', resetar = false }) {
  const [estado, executar, enviando] = useActionState(acao, null);
  const form = useRef(null);

  useEffect(() => {
    if (resetar && estado?.ok) form.current?.reset();
  }, [estado, resetar]);

  return (
    <form
      ref={form}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        // O submitter entra junto para valer o name/value do botão clicado (ex.: Remover).
        const dados = new FormData(e.currentTarget, e.nativeEvent.submitter);
        startTransition(() => executar(dados));
      }}
    >
      <Enviando.Provider value={enviando}>{children}</Enviando.Provider>
      {estado?.erro && <p className="aviso erro" role="alert">{estado.erro}</p>}
      {estado?.ok && <p className="aviso sucesso" role="status">{estado.ok}</p>}
    </form>
  );
}
