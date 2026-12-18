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
- O plano gratuito **não tem backup automático**. Para ter backup diário, é preciso o plano pago, ou fazer exportações periódicas do banco.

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
| `MAIL_FROM` | Remetente que aparece no e-mail | `Zeladoria 1º RI <conta@gmail.com>` |

Depois de mudar variáveis, faça um **Redeploy** para elas valerem.

### E-mail pelo Gmail

1. Na conta Google que vai enviar, ative a **verificação em duas etapas**.
2. Em [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords), crie uma senha de app chamada "Zeladoria".
3. Use o endereço da conta em `SMTP_USER` e a senha gerada em `SMTP_PASS`.
4. No app, em **Configurações**, cadastre o e-mail do setor de compras e use **Enviar e-mail de teste**.

Sem SMTP configurado, o app funciona normalmente e os pedidos aparecem só no painel.

## 4. Primeiro acesso

1. Abra o endereço do app. Como ainda não há usuários, ele leva para `/setup`.
2. Digite o `SETUP_TOKEN`, seu nome, usuário e senha (mínimo de 8 caracteres).
3. Em **Usuários**, cadastre cada zeladora com o perfil **Zeladoria** e o pessoal de compras com o perfil **Compras**.

A tela `/setup` deixa de funcionar assim que existe o primeiro usuário.

## 5. Instalação no tablet

Em **cada perfil** do tablet:

1. Abra o Chrome no endereço do app e entre com o usuário daquela zeladora.
2. No menu ⋮, toque em **Adicionar à tela inicial** (ou **Instalar app**).
3. O ícone azul aparece na tela inicial e abre o app em tela cheia. O login fica salvo por 90 dias.

## 6. Formulário controlado F-ADM-014

Antes de abandonar o papel, a qualidade precisa publicar a nova revisão do F-ADM-014 dizendo que o registro passa a ser eletrônico.
Depois disso, atualize **Código, Data, Revisão e Revisado em** na tela **Configurações**: esses dados saem no cabeçalho do formulário gerado.
