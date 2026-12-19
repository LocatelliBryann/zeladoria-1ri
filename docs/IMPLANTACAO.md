# Implantação

Passo a passo para colocar o app no ar na Vercel, com banco na Supabase, e instalar no tablet.

## 1. Projeto na Vercel

O projeto `zeladoria-1ri` fica ligado a este repositório: cada push na `main` publica uma versão nova.
A região das funções está fixada em São Paulo (`gru1`) no `vercel.json`.

## 2. Banco de dados (Supabase)

1. No projeto da Vercel, abra **Storage** e clique em **Create Database**.
2. Escolha **Supabase**, região **São Paulo (sa-east-1)**, e conecte ao projeto `zeladoria-1ri` em todos os ambientes.
3. A integração cria a variável `POSTGRES_URL` sozinha. Não é preciso rodar nenhum script: na primeira visita o app cria as tabelas e carrega o catálogo.

**Atenção ao plano gratuito da Supabase**

- O projeto é **pausado depois de 7 dias sem uso**. Em recesso ou férias coletivas, ao voltar, abra o painel da Supabase e clique em **Resume project**. Os dados continuam lá.
- O plano gratuito **não tem backup automático**.

O app trata os dois casos com a rotina diária do item 4.

## 3. Variáveis de ambiente

Em **Settings → Environment Variables** do projeto:

| Variável | Para quê | Exemplo |
| --- | --- | --- |
| `SESSION_SECRET` | Assina o cookie de login. Uma sequência longa e aleatória. | `openssl rand -base64 48` |
| `SETUP_TOKEN` | Código de uso único para criar o primeiro administrador em `/setup`. | qualquer código difícil |
| `SMTP_HOST` | Servidor de e-mail | `smtp.gmail.com` |
| `SMTP_PORT` | Porta (465 usa SSL) | `465` |
| `SMTP_USER` | Conta que envia | `conta@gmail.com` |
| `SMTP_PASS` | Senha de app da conta (não a senha normal) | 16 letras |
| `MAIL_FROM` | Remetente que aparece no e-mail | `Serviços Gerais 1º RI <conta@gmail.com>` |
| `CRON_SECRET` | Protege a rotina diária. A Vercel envia esse valor sozinha quando chama o cron. | `openssl rand -base64 32` |
| `ROCKETCHAT_WEBHOOK_URL` | Opcional. URL do webhook do Rocket.Chat; tem prioridade sobre a URL salva em Configurações. | `https://chat.empresa/hooks/...` |
| `BLOB_READ_WRITE_TOKEN` | Criada pela Vercel ao conectar um Blob store ao projeto (item 4). | automática |

Depois de mudar variáveis, faça um **Redeploy** para elas valerem.

### E-mail pelo Gmail

1. Na conta Google que vai enviar, ative a **verificação em duas etapas**.
2. Em [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords), crie uma senha de app chamada "Serviços Gerais".
3. Use o endereço da conta em `SMTP_USER` e a senha gerada em `SMTP_PASS`.
4. No app, em **Configurações**, cadastre o e-mail do setor de compras e use **Enviar e-mail de teste**.

Sem SMTP configurado, o app funciona normalmente e os pedidos aparecem só no painel.

### Aviso pelo Rocket.Chat

O app avisa compras numa mensagem direta do Rocket.Chat a cada pedido novo, pedido cancelado e entrega que chegou faltando algo. O servidor do Rocket.Chat precisa ser acessível pela internet, porque o app roda na Vercel.

1. No Rocket.Chat, em **Administração → Usuários**, crie um usuário para o aviso (por exemplo `ServicosGerais.bot`) com o papel **bot**, sem entrar nos canais predefinidos.
2. Em **Administração → Integrações → Nova → WebHook de entrada**: ative, em **Publicar no canal** coloque `@usuario` de quem recebe os avisos e em **Publicar como** o usuário do passo 1. Deixe o script desligado e salve.
3. Copie a **URL do Webhook** que aparece depois de salvar.
4. No app, em **Configurações → Aviso pelo Rocket.Chat**, cole a URL e clique em **Testar e salvar**. A URL só é salva se a mensagem de teste chegar.

Para mudar quem recebe, troque o canal na própria integração do Rocket.Chat. A URL continua a mesma.

## 4. Rotina diária e cópias de segurança

O `vercel.json` agenda `/api/cron/diario` uma vez por dia (o máximo do plano Hobby). A rotina faz uma consulta no banco, o que impede a Supabase de pausar o projeto, e grava uma cópia de todas as tabelas quando a última tem mais de 7 dias.

1. Crie a variável `CRON_SECRET` (item 3). Sem ela, a rotina recusa a chamada.
2. Em **Storage → Create → Blob**, crie um store **privado** e conecte ao projeto. Isso cria o `BLOB_READ_WRITE_TOKEN`.
3. Faça um Redeploy. Em **Configurações → Cópias de segurança** dá para fazer uma cópia na hora e baixar as anteriores. O app guarda as 12 mais recentes.

Para restaurar uma cópia num banco **vazio** (o script se recusa a sobrescrever dados):

```bash
POSTGRES_URL="postgres://..." node scripts/restaurar-backup.mjs zeladoria-2026-12-19.json.gz
```

Antes de rodar, suba o app uma vez apontando para o banco novo, para ele criar as tabelas.

## 5. Primeiro acesso

1. Abra o endereço do app. Como ainda não há usuários, ele leva para `/setup`.
2. Digite o `SETUP_TOKEN`, seu nome, usuário e senha (mínimo de 8 caracteres).
3. Em **Usuários**, cadastre cada pessoa da equipe com o perfil **Serviços gerais** e o pessoal de compras com o perfil **Compras**.

A tela `/setup` deixa de funcionar assim que existe o primeiro usuário.

## 6. Instalação no tablet

Em **cada perfil** do tablet:

1. Abra o Chrome no endereço do app e entre com o usuário daquela pessoa.
2. No menu ⋮, toque em **Adicionar à tela inicial** (ou **Instalar app**).
3. O ícone azul aparece na tela inicial e abre o app em tela cheia. O login fica salvo por 90 dias.

## 7. Formulário controlado F-ADM-014

Antes de abandonar o papel, a qualidade precisa publicar a nova revisão do F-ADM-014 dizendo que o registro passa a ser eletrônico.
Depois disso, atualize **Código, Data, Revisão e Revisado em** na tela **Configurações**: esses dados saem no cabeçalho do formulário gerado.
