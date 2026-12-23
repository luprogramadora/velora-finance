# Registro de recuperação

## Arquivos recuperados integralmente (bytes preservados)
| Destino | Origem | Observação |
|---|---|---|
| js/cards-engine.js | cards-engine.js — versão 2 da Biblioteca (libfile_ee5e35d8dcb881919101503e300def9b) | Motor original 12.3.5 |
| js/transactions.js | transactions.js — versão 2 da Biblioteca (libfile_1250ab8396d48191af24d8a749f1440e) | Versão 11.7.3, proteção financeira e sincronização |
| js/accounts-engine.js | accounts-engine-11.7.1.js (libfile_6f3f4716d7cc81918305a56b244891ef) | Motor original com sincronização retroativa/futura. O console interno do arquivo ainda anuncia 11.6.3, apesar do nome da revisão recuperada. |

## Arquivos parcialmente recuperados / adaptados
| Destino | Fonte e alteração |
|---|---|
| js/dashboard.js | Texto colado(10).txt (libfile_8c9f222affe881919d038413bc32a643); adição de sincronização de contas, chamada dos gráficos e atalhos de cadastro. |
| js/storage.js | Código completo compartilhado na conversa; reescrito preservando prefixo velora_, chaves, métodos e formato do backup. |
| js/finance.js | Fórmulas de cálculo e depósito compartilhadas na conversa; regras de validação financeira reconstruídas conforme o comportamento confirmado. |
| tests/cards-original.js | Auditoria de 34 testes em Texto colado(20261208-153046).txt (libfile_60d142fd0b048191b58f17429f425281); alterada apenas a versão esperada para 12.3.5 e adicionada nota de origem. |

## Arquivos reconstruídos
- index.html e pages/receitas.html, pages/despesas.html, pages/objetivos.html, pages/contas.html, pages/cartoes.html: páginas e formulários com os identificadores necessários para os scripts recuperados.
- css/style.css: estilo Champagne & Nude, tons escuros, cards, tabelas e media queries, aproximando a identidade descrita nas conversas.
- js/app.js: tema, navegação móvel, notificações, exportação de backup e ícones locais.
- js/charts.js: gráfico de barras de 12 meses e gráfico circular de despesas pagas por categoria.
- js/goals.js: cofrinhos e histórico, regras de depósitos e retiradas.
- js/accounts.js: interface de contas reconstruída a partir da API recuperada e recursos confirmados. A versão anterior da interface localizada não foi incluída porque não continha todas as operações de edição/cancelamento atuais.
- js/cards.js: interface nova para motor de cartões recuperado; a etapa original 12.3.5 tinha o motor validado, não a integração de pagamento com o dashboard.
- tests/test-engines.cjs, tests/check-structure.py, tests/test_browser.py: novas verificações.
- LEIA-ME.md, RESULTADO-TESTES.txt, RECUPERACAO.md: documentação.

As versões anteriores dos motores, duplicatas e trechos de console foram consultados para identificação, mas não foram adicionados como scripts concorrentes. Não foram incluídas capturas de tela, dados financeiros pessoais, valores de teste pré-cadastrados, credenciais ou números completos de cartão.

## Diferenças em relação ao projeto perdido
O código original integral de HTML/CSS, dos gráficos, da página de objetivos e das interfaces completas de contas/cartões não foi encontrado. As reconstruções preservam as funções descritas, mas apresentação e detalhes de interação podem diferir. Os testes em navegador não puderam ser realizados neste ambiente. O gráfico circular reconstruído fornece valores/percentuais na legenda e uma dica de texto agrupada no círculo, em vez de tooltip individual de cada fatia. Ícones são caracteres locais em vez da biblioteca externa original.
