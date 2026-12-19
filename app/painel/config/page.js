import { exigirUsuario } from '@/lib/auth';
import { query } from '@/lib/db';
import { emailConfigurado } from '@/lib/email';
import { backupAgora, emailTeste, salvarConfig, salvarRocket } from '../../acoes/admin';
import { webhookRocket } from '@/lib/avisos';
import { backupConfigurado, listarBackups } from '@/lib/backup';
import { dataHoraBR } from '@/lib/formato';
import { BotaoEnviar, FormAcao } from '../../componentes/Formulario';

export const metadata = { title: 'Configurações' };
export const dynamic = 'force-dynamic';

export default async function Config() {
  await exigirUsuario('admin');
  const cfg = Object.fromEntries((await query('SELECT chave, valor FROM config')).map((c) => [c.chave, c.valor]));
  const smtp = emailConfigurado();
  const rocket = await webhookRocket();
  const rocketPorAmbiente = Boolean(process.env.ROCKETCHAT_WEBHOOK_URL);
  const blob = backupConfigurado();
  const backups = blob ? await listarBackups().catch(() => []) : [];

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

      <section className="secao pilha" style={{ marginTop: 20 }}>
        <h2>Aviso pelo Rocket.Chat</h2>
        <p className="suave">
          Cada pedido novo, pedido cancelado ou entrega com falta vira uma mensagem no Rocket.Chat, enviada pelo usuário robô
          do webhook de entrada. No Rocket: Administração, Integrações, Nova integração, Webhook de entrada.
        </p>
        {rocketPorAmbiente ? (
          <p className="aviso sucesso">Configurado pela variável ROCKETCHAT_WEBHOOK_URL na Vercel.</p>
        ) : (
          <FormAcao acao={salvarRocket}>
            {rocket && <p className="aviso sucesso">Integração ativa. Para trocar, cole outra URL.</p>}
            <div>
              <label className="rotulo" htmlFor="rocket">URL do webhook</label>
              <input id="rocket" name="url" type="url" className="campo" placeholder="https://chat.exemplo.com.br/hooks/..." autoComplete="off" />
            </div>
            <div className="linha">
              <BotaoEnviar pendente="Testando…">Testar e salvar</BotaoEnviar>
              {rocket && <button type="submit" name="acao" value="remover" className="botao perigo" formNoValidate>Remover integração</button>}
            </div>
          </FormAcao>
        )}
      </section>

      <section className="secao pilha" style={{ marginTop: 20 }}>
        <h2>Cópias de segurança</h2>
        {!blob ? (
          <p className="aviso atencao">O armazenamento das cópias ainda não está ligado. Conecte um Blob privado ao projeto na Vercel.</p>
        ) : (
          <>
            <p className="suave">Uma cópia completa do banco é feita toda semana, automaticamente. Ficam guardadas as 12 mais recentes.</p>
            {backups.length > 0 ? (
              <ul className="lista-simples">
                {backups.map((b) => {
                  const arquivo = b.pathname.replace('backups/', '');
                  return (
                    <li key={b.pathname}>
                      <span>{arquivo} <span className="suave pequeno">{dataHoraBR(b.uploadedAt)}, {Math.ceil(b.size / 1024)} KB</span></span>
                      <a className="botao claro mini" href={`/painel/backup/${arquivo}`}>Baixar</a>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="suave">Nenhuma cópia ainda. A primeira sai na próxima madrugada, ou agora pelo botão abaixo.</p>}
            <FormAcao acao={backupAgora}>
              <div><BotaoEnviar className="botao claro" pendente="Gerando cópia…">Fazer uma cópia agora</BotaoEnviar></div>
            </FormAcao>
          </>
        )}
      </section>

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
