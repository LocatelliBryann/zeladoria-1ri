<div align="center">

<img src="docs/img/login.jpg" alt="Tela de entrada do app dos serviços gerais do 1º Registro de Imóveis de Joinville" width="100%">

# Serviços Gerais 1º RI

**Pedidos de materiais e pesagem de recicláveis, do papel para o tablet**

App interno da equipe de serviços gerais do 1º Registro de Imóveis de Joinville/SC

![Next.js](https://img.shields.io/badge/Next.js_15-15284a?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-15284a?style=flat-square&logo=react&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15284a?style=flat-square&logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-15284a?style=flat-square&logo=vercel&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-instalável-e2a51e?style=flat-square&logo=pwa&logoColor=15284a)
[![Qualidade](https://github.com/LocatelliBryann/zeladoria-1ri/actions/workflows/qualidade.yml/badge.svg)](https://github.com/LocatelliBryann/zeladoria-1ri/actions/workflows/qualidade.yml)

</div>

## Sobre o projeto

No cartório, a equipe de serviços gerais anotava em papel o que faltava de material de limpeza e da copa, e alguém passava isso para duas planilhas com uma aba por mês, digitando quantidades como "3cxs", "16rolos" ou "6,98 cada". A pesagem do lixo reciclável era outra folha, o formulário controlado F-ADM-014, preenchida à mão e assinada por quem fez a coleta. Essa folha também é evidência da gestão ambiental (ISO 14001).

O cartório comprou um tablet para a equipe. Este app transforma esses dois papéis em duas telas de toque:

- **Pedir materiais.** Quem está no tablet toca nos itens que acabaram, ajusta a quantidade e envia. O setor de compras recebe o aviso no Rocket.Chat interno, por e-mail e no painel, compra e registra o preço pago. Quando a entrega chega, a própria equipe confirma no tablet, inclusive se veio faltando algo.
- **Registrar pesagem.** Ela digita os quilos de papel, plástico, metal e vidro e assina com o dedo. No fim do mês, o painel gera o F-ADM-014 já preenchido e assinado, pronto para imprimir ou entregar ao auditor.

Cada pessoa da equipe entra com o próprio usuário, no próprio perfil do tablet, então todo pedido e toda pesagem ficam com o nome de quem fez.

## Destaques

<table>
  <tr>
    <td width="50%"><img src="docs/img/pedido.jpg" alt="Tela de pedido com lista de itens e o pedido ao lado"></td>
    <td width="50%"><img src="docs/img/pesagem.jpg" alt="Tela de pesagem com os quatro materiais nas cores da coleta seletiva e o quadro de assinatura"></td>
  </tr>
  <tr>
    <td><b>Pedido em poucos toques.</b> O catálogo veio das planilhas reais (89 itens, com a unidade certa de cada um). Botões grandes de mais e menos, busca sem acento, observação por item e um campo para pedir o que não está na lista.</td>
    <td><b>Pesagem nas cores da coleta seletiva.</b> Azul, vermelho, amarelo e verde, as mesmas das lixeiras (CONAMA 275). A assinatura é desenhada com o dedo, recortada e guardada junto com um hash SHA-256 do registro.</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/img/pedido-detalhe.jpg" alt="Painel de compras com os itens de um pedido, situação, preço pago e fornecedor"></td>
    <td width="50%"><img src="docs/img/pesagens.jpg" alt="Painel de pesagens com gráfico empilhado dos últimos 12 meses e as assinaturas"></td>
  </tr>
  <tr>
    <td><b>Painel de compras.</b> Cada item é marcado como comprado ou "não tinha", com preço e fornecedor. O preço pago vira o último preço do catálogo e entra no histórico. Tudo fica numa linha do tempo do pedido.</td>
    <td><b>Indicador ambiental.</b> Quilos reciclados por mês e por material nos últimos 12 meses, para acompanhar os objetivos da ISO 14001.</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/img/relatorio.jpg" alt="Formulário F-ADM-014 gerado pelo sistema com assinaturas"></td>
    <td width="50%"><img src="docs/img/lista-compras.jpg" alt="Lista de compras consolidada por fornecedor"></td>
  </tr>
  <tr>
    <td><b>O formulário controlado, gerado.</b> Mesmo layout do F-ADM-014 em papel, com as assinaturas e o código de integridade de cada linha. Veja o <a href="docs/exemplo-formulario-F-ADM-014.pdf">PDF de exemplo</a>.</td>
    <td><b>Lista de compras.</b> Soma os itens pendentes de todos os pedidos abertos e separa por fornecedor, com o último preço conhecido e a estimativa de gasto.</td>
  </tr>
</table>

<p align="center">
  <img src="docs/img/inicio.jpg" alt="Tela inicial do tablet com as entregas a confirmar e os botões Pedir materiais, Registrar pesagem e Meus pedidos" width="68%">
  <img src="docs/img/retrato.jpg" alt="Tela de pedido com o tablet em pé, com a barra do pedido embaixo" width="28%">
</p>

### Funcionalidades

**Serviços gerais (tablet)**
- Pedido por categoria (Limpeza; Copa e cozinha), com busca, quantidade, observação por item, item fora da lista e recado para compras.
- Acompanhamento dos pedidos em etapas (enviado, em compra, comprado, chegou) e da situação de cada item, com explicação quando compras não encontrou o produto.
- Confirmação da entrega no tablet: "Chegou tudo" ou "Chegou faltando algo", com o que faltou. Compras é avisado na hora.
- Cancelamento do próprio pedido enquanto compras ainda não começou.
- Registro de pesagem com data, quilos por material, observação e assinatura.

**Compras (painel no computador)**
- Pedidos com filtro por situação, detalhe por item, preço pago, fornecedor e linha do tempo.
- Fluxo enviado → em compra → comprado → recebido, ou cancelado com motivo. O recebimento mostra quem confirmou e o que faltou.
- Lista de compras consolidada por fornecedor, pronta para imprimir.
- Catálogo editável: incluir, editar, desativar itens e transformar um item pedido fora da lista em item do catálogo.
- Pesagens do mês, gráfico de 12 meses e o formulário F-ADM-014.
- Exportação para Excel: pedidos do mês no modelo das planilhas de compras (uma aba por categoria, mais a lista detalhada) e pesagens no layout do F-ADM-014, com as assinaturas e uma aba de totais do ano para o indicador ambiental.

**Administração**
- Usuários com três perfis (serviços gerais, compras, administrador): editar nome, usuário, perfil e senha, e desativar. Trocar a senha encerra as sessões abertas da pessoa, e o sistema nunca fica sem um administrador ativo.
- E-mails do setor de compras, dados do cabeçalho do formulário controlado e envio de e-mail de teste.
- Integração com o Rocket.Chat por webhook de entrada, testada antes de ser salva.
- Cópias de segurança semanais do banco, com download pelo painel.

## Design

O público é a equipe de serviços gerais, usando um tablet de 10 polegadas entre uma tarefa e outra. Então:

- **Atkinson Hyperlegible** em todo o app. A fonte foi criada pelo Braille Institute para leitores com baixa visão, com formas bem distintas para caracteres que se confundem, como o zero cortado.
- **Alvos de toque de 48 a 64 px**, botões com verbo ("Enviar pedido", "Assinar e registrar") e mensagens de erro que dizem o que fazer.
- **Azul-marinho e dourado** da marca do cartório na estrutura. A única cor forte fora disso são as quatro cores da coleta seletiva, que aparecem na tela de pesagem, no gráfico e na faixa da tela de entrada.
- Funciona deitado e em pé: com o tablet em pé, o pedido vira uma barra fixa embaixo da tela.
- No celular, as tabelas do painel viram cartões, cada valor com o nome do campo ao lado, e o menu lateral vira uma faixa que rola para o lado.

## Engenharia

**Por que um web app instalável e não um APK.** O tablet tem um perfil Android para cada pessoa da equipe. Um APK teria que ser reinstalado em cada perfil a cada atualização. Como PWA, o app é instalado pela tela inicial do Chrome, abre em tela cheia e atualiza sozinho. O painel de compras é o mesmo código, no navegador.

**Decisões que valem destacar**
- **Sessão em JWT assinado (jose) num cookie httpOnly de 90 dias**, verificada no middleware. Mesmo assim, cada página relê o usuário no banco, para que desativar alguém corte o acesso na hora. O token carrega uma versão da sessão: trocar a senha incrementa essa versão e derruba os outros aparelhos.
- **Planilhas geradas no servidor com ExcelJS**, com células mescladas, bordas, formatos numéricos com a unidade ("3 cx" continua sendo o número 3) e as assinaturas embutidas como imagem.
- **Login com bloqueio:** 5 senhas erradas bloqueiam o usuário por 10 minutos. Quando o usuário não existe, o tempo de resposta é o mesmo de uma senha errada, para não revelar quem existe.
- **Pesagem imutável.** O registro guarda a assinatura em PNG e um SHA-256 de usuário, data, pesos, observação, horário e assinatura. Não há edição; um erro é corrigido anulando o registro com motivo, e a anulação também fica registrada (com nome e hora).
- **Primeiro acesso protegido.** A tela `/setup` só existe enquanto não há nenhum usuário e exige um código de uso único guardado nas variáveis de ambiente.
- **Banco que se monta sozinho.** Na primeira conexão o app cria as tabelas e carrega o catálogo com o histórico de preços das planilhas. Um `pg_advisory_xact_lock` impede que duas instâncias da Vercel façam isso ao mesmo tempo.
- **Desenvolvimento sem instalar Postgres.** Sem `POSTGRES_URL`, o app usa o [PGlite](https://pglite.dev) (Postgres em WebAssembly) numa pasta local. A conexão fica no `globalThis` porque o Next.js carrega o módulo do banco mais de uma vez (renderização e server actions).
- **Datas no fuso de Joinville.** O servidor roda em UTC; "hoje", o mês atual e os horários são sempre calculados em `America/Sao_Paulo`.
- **Catálogo vindo das planilhas.** [`scripts/gerar-catalogo.py`](scripts/gerar-catalogo.py) lê as abas de janeiro a dezembro, junta itens que mudaram de nome ao longo do ano, define a unidade de cada um e extrai o histórico de preços, inclusive valores digitados como texto ("6,98 cada").
- **Avisos pelo Rocket.Chat da empresa.** Um webhook de entrada publica como um usuário bot, em vez de usar o token pessoal de alguém da equipe. O mesmo módulo manda e-mail e chat em paralelo, com tempo limite, e registra na linha do tempo do pedido se algum aviso falhou.
- **Banco que não dorme e tem cópia.** O plano gratuito da Supabase pausa o projeto depois de 7 dias parado e não faz backup. Um Vercel Cron diário, protegido por `CRON_SECRET`, faz uma consulta para manter o banco ativo e, uma vez por semana, grava uma cópia compactada de todas as tabelas no Vercel Blob (privado), mantendo as 12 mais recentes. O [`scripts/restaurar-backup.mjs`](scripts/restaurar-backup.mjs) devolve uma cópia para um banco vazio.
- **Testes de ponta a ponta com Playwright** durante o desenvolvimento: primeiro acesso, cadastro de usuários, pedido completo, pesagem com assinatura desenhada pelo mouse, fluxo de compras, permissões entre perfis, bloqueio de login, confirmação de entrega, cron e envio de e-mail e de mensagens do Rocket.Chat para servidores locais de teste.

### Estrutura

```
app/
  acoes/            server actions (login, pedidos, pesagens, administração)
  app/              telas do tablet: início, pedido, meus pedidos, pesagem
  painel/           painel de compras e administração
  componentes/      topo, formulário com retorno, etapas do pedido, recebimento
  api/cron/         rotina diária (banco ativo e cópia semanal)
  login/ setup/     entrada e primeiro acesso
  manifest.js       manifesto do PWA
lib/
  db.js             conexão (Postgres ou PGlite) e transações
  schema.js         tabelas, configurações padrão e carga do catálogo
  auth.js session.js sessão, perfis e proteção das páginas
  email.js          envio por SMTP e e-mail do pedido
  avisos.js         aviso para compras por e-mail e Rocket.Chat
  backup.js         cópia das tabelas no Vercel Blob
  formato.js        datas no fuso de SP, moeda, números com vírgula
data/catalogo.json  catálogo inicial gerado das planilhas
scripts/            gerador do catálogo e restauração de cópia
docs/               imagens, implantação e PDF de exemplo
middleware.js       redireciona quem não está logado
```

## Rodando localmente

Precisa de Node.js 20 ou mais novo. Não precisa de banco: o PGlite cria um na pasta `.pglite`.

```bash
npm install
SETUP_TOKEN=um-codigo npm run dev
```

Abra `http://localhost:3000`, use o código do `SETUP_TOKEN` para criar o administrador e cadastre os outros usuários em **Usuários**.

As variáveis de ambiente estão em [`.env.example`](.env.example). A implantação na Vercel com Supabase, o e-mail e a instalação no tablet estão em [`docs/IMPLANTACAO.md`](docs/IMPLANTACAO.md).

## Próximos passos

- Fila offline: guardar o pedido ou a pesagem quando o Wi-Fi cair e enviar quando voltar.
- Aviso no Rocket.Chat de quem pediu quando o pedido for comprado.
- Estoque mínimo por item, com sugestão automática de pedido.

## English summary

Internal tablet app for the cleaning staff of a land registry office in Joinville, Brazil. It replaces two paper workflows: supply requests, which reach purchasing through the company Rocket.Chat, e-mail and a web panel with prices, suppliers and status tracking, and the monthly recycling weighing form, which is now signed with a finger on the tablet and printed as the controlled ISO 14001 form with a SHA-256 integrity code per row. Built with Next.js 15 (App Router and server actions), PostgreSQL (Supabase in production, PGlite for local development) and deployed on Vercel as an installable PWA, with a daily cron that keeps the free database awake and stores weekly backups in Vercel Blob.

## Licença e créditos

Código sob a [licença MIT](LICENSE). A marca e o logo pertencem ao 1º Registro de Imóveis de Joinville e não fazem parte da licença. As capturas de tela usam pessoas e dados de exemplo.

Desenvolvido por [Bryann Locatelli](https://github.com/LocatelliBryann), técnico em informática do 1º RI de Joinville.
