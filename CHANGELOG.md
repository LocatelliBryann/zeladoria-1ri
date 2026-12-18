# Histórico de mudanças

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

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
