# Histórico de mudanças

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [1.3.1] - 2026-12-21
### Alterado
- Cópias de segurança podem ter um sufixo no nome (por exemplo, a cópia feita antes de apagar os testes) e continuam baixáveis pelo painel.

## [1.3.0] - 2026-12-19
### Alterado
- E-mails para compras com modelo próprio: cabeçalho com o logo, tabela de itens com o último preço e a estimativa do pedido, recado em destaque e botão para abrir o pedido no painel. Pedido cancelado, entrega com falta e o e-mail de teste usam o mesmo modelo.

## [1.2.1] - 2026-12-19
### Corrigido
- Layout no celular: o painel não passa mais da largura da tela, as tabelas viram cartões com o nome de cada campo, a barra superior encurta o título e a tela inicial perde o espaço vazio pensado para o tablet.

## [1.2.0] - 2026-12-19
### Adicionado
- Confirmação da entrega no tablet: "Chegou tudo" ou "Chegou faltando algo", com o que faltou e o nome de quem recebeu.
- Etapas do pedido (enviado, em compra, comprado, chegou) na tela inicial e em Meus pedidos.
- Explicação para itens marcados como "Não tinha".
- Cancelamento do próprio pedido enquanto ele ainda não entrou em compra.
- Aviso para compras pelo Rocket.Chat (webhook de entrada), configurado e testado em Configurações.
- Rotina diária (Vercel Cron) que mantém o banco ativo e faz uma cópia semanal no Vercel Blob, com download no painel e script de restauração.

### Alterado
- O app passa a se chamar Serviços Gerais.
- Unidades no plural ("2 rolos", "3 caixas").
- No tablet, o botão Sair virou um link discreto "Trocar de usuário" no fim da tela inicial.

## [1.1.0] - 2026-12-18
### Adicionado
- Exportação dos pedidos do mês para Excel, no modelo das planilhas de compras, com a lista detalhada em outra aba.
- Exportação das pesagens do mês para Excel no layout do F-ADM-014, com as assinaturas, e aba com os totais do ano para o indicador.
- Edição completa de usuários pelo administrador: nome, usuário, perfil e senha.

### Alterado
- Trocar a senha encerra as sessões abertas da pessoa em todos os aparelhos.
- O sistema impede ficar sem nenhum administrador ativo.

### Corrigido
- Carga inicial do catálogo no Postgres de produção (valores decimais).
- A assinatura não é mais apagada quando o quadro muda de tamanho.

## [1.0.0] - 2026-12-18
### Adicionado
- Tela da zeladora para pedir materiais de limpeza e da copa, com busca, quantidades, observações, itens fora da lista e recado para compras.
- Registro de pesagem de recicláveis (papel, plástico, metal e vidro) com assinatura feita com o dedo e hash SHA-256 de cada registro.
- Painel de compras: pedidos, situação e preço de cada item, linha do tempo, lista de compras por fornecedor e catálogo editável.
- Formulário F-ADM-014 gerado a partir das pesagens do mês, pronto para impressão.
- Gráfico dos quilos reciclados nos últimos 12 meses.
- Usuários com perfis de zeladoria, compras e administrador; bloqueio após 5 senhas erradas.
- Aviso de novo pedido por e-mail (SMTP) para o setor de compras.
- Catálogo inicial com 89 itens e histórico de preços de 2026, gerado das planilhas pelo `scripts/gerar-catalogo.py`.
- App instalável (PWA) com aviso de falta de conexão.
