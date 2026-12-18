import { exigirUsuario } from '@/lib/auth';
import { query } from '@/lib/db';
import { emailConfigurado } from '@/lib/email';
import { emailTeste, salvarConfig } from '../../acoes/admin';
import { BotaoEnviar, FormAcao } from '../../componentes/Formulario';

export const metadata = { title: 'Configurações' };
export const dynamic = 'force-dynamic';

export default async function Config() {
  await exigirUsuario('admin');
  const cfg = Object.fromEntries((await query('SELECT chave, valor FROM config')).map((c) => [c.chave, c.valor]));
  const smtp = emailConfigurado();

  return (
    <main className="pagina">
      <div className="cabecalho"><h1>Configurações</h1></div>
      <FormAcao acao={salvarConfig}>
        <section className="secao pilha">
          <h2>E-mail do setor de compras</h2>
          <div>
            <label className="rotulo" htmlFor="emails">Quem recebe os pedidos</label>
            <input id="emails" name="emails_compras" className="campo" defaultValue={cfg.emails_compras} placeholder="compras@1rijoinville.com.br" />
            <p className="dica">Para mais de um endereço, separe com vírgula.</p>
          </div>
          {!smtp && (
            <p className="aviso atencao">O envio de e-mail ainda não está ligado. Configure SMTP_HOST, SMTP_USER e SMTP_PASS nas variáveis de ambiente do projeto na Vercel. Enquanto isso, os pedidos aparecem só no painel.</p>
          )}
        </section>
        <section className="secao pilha">
          <h2>Formulário de recicláveis</h2>
          <p className="suave">Dados do cabeçalho do formulário controlado. Atualize quando a qualidade publicar uma nova revisão.</p>
          <div className="grade-form">
            <div><label className="rotulo" htmlFor="fc">Código</label><input id="fc" name="form_codigo" className="campo" defaultValue={cfg.form_codigo} /></div>
            <div><label className="rotulo" htmlFor="fd">Data</label><input id="fd" name="form_data" className="campo" defaultValue={cfg.form_data} /></div>
            <div><label className="rotulo" htmlFor="fr">Revisão</label><input id="fr" name="form_revisao" className="campo" defaultValue={cfg.form_revisao} /></div>
            <div><label className="rotulo" htmlFor="fre">Revisado em</label><input id="fre" name="form_revisado_em" className="campo" defaultValue={cfg.form_revisado_em} /></div>
          </div>
        </section>
        <div><BotaoEnviar>Salvar configurações</BotaoEnviar></div>
      </FormAcao>

      {smtp && (
        <section className="secao" style={{ marginTop: 20 }}>
          <h2 style={{ marginBottom: 8 }}>Testar o envio</h2>
          <FormAcao acao={emailTeste}>
            <p className="suave">Manda uma mensagem de teste para os endereços salvos acima.</p>
            <div><BotaoEnviar className="botao claro" pendente="Enviando…">Enviar e-mail de teste</BotaoEnviar></div>
          </FormAcao>
        </section>
      )}
    </main>
  );
}
