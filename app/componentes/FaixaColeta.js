// As quatro cores da coleta seletiva, usadas como assinatura visual do app.
export default function FaixaColeta({ className = 'faixa-coleta' }) {
  return (
    <div className={className} aria-hidden="true">
      <span style={{ background: 'var(--papel)' }} />
      <span style={{ background: 'var(--plastico)' }} />
      <span style={{ background: 'var(--metal)' }} />
      <span style={{ background: 'var(--vidro)' }} />
    </div>
  );
}
