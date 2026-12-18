import { redirect } from 'next/navigation';
import { query } from '@/lib/db';
import { criarPrimeiroAdmin } from '../acoes/auth';
import { BotaoEnviar, FormAcao } from '../componentes/Formulario';
import FaixaColeta from '../componentes/FaixaColeta';

export const metadata = { title: 'Instalação' };
export const dynamic = 'force-dynamic';

export default async function Setup() {
  const [{ n }] = await query('SELECT count(*)::int AS n FROM usuarios');
  if (n > 0) redirect('/login');

  return (
    <main className="entrada">
      <section className="entrada-marca">
        <img src="/logo.png" alt="Registro de Imóveis do Brasil, 1º Ofício de Joinville" />
        <div>
          <h1>Primeiro acesso</h1>
          <p>Crie a conta de administrador. Depois disso, esta tela deixa de existir e os outros usuários são criados pelo painel.</p>
        </div>
        <FaixaColeta />
      </section>
      <section className="entrada-form">
        <FormAcao acao={criarPrimeiroAdmin}>
          <h2>Criar administrador</h2>
          <div>
            <label className="rotulo" htmlFor="codigo">Código de instalação</label>
            <input className="campo" id="codigo" name="codigo" required autoComplete="off" />
            <p className="dica">Está na variável SETUP_TOKEN do projeto na Vercel.</p>
          </div>
          <div>
            <label className="rotulo" htmlFor="nome">Seu nome</label>
            <input className="campo" id="nome" name="nome" required />
          </div>
          <div>
            <label className="rotulo" htmlFor="login">Usuário</label>
            <input className="campo" id="login" name="login" required autoCapitalize="none" pattern="[a-z0-9._\-]{3,30}" />
          </div>
          <div>
            <label className="rotulo" htmlFor="senha">Senha</label>
            <input className="campo" id="senha" name="senha" type="password" minLength={8} required autoComplete="new-password" />
            <p className="dica">Pelo menos 8 caracteres.</p>
          </div>
          <BotaoEnviar className="botao grande" pendente="Criando…" style={{ width: '100%' }}>Criar e entrar</BotaoEnviar>
        </FormAcao>
      </section>
    </main>
  );
}
