# VELORA — Gestão Financeira
## Recuperação do projeto • etapa de referência 12.3.5

Projeto HTML, CSS e JavaScript com identidade Champagne & Nude, moeda BRL, modo claro/escuro e armazenamento local. A interface foi reconstruída; não é uma cópia pixel a pixel do layout perdido. Nenhum dado financeiro pessoal foi incluído. O motor dos cartões 12.3.5 foi recuperado integralmente.

## Como abrir no Windows (VS Code Web ou desktop)

1. Extraia o ZIP completo. Não abra os HTMLs dentro do ZIP.
2. Mantenha a pasta velora-finance e suas subpastas intactas.
3. No Explorador de Arquivos, abra velora-finance/index.html no Chrome ou Edge. No VS Code use Arquivo > Abrir pasta e escolha velora-finance.
4. Recomendado para uso contínuo: sirva a pasta com Live Server (VS Code desktop) ou, se tiver Python instalado, abra o terminal dentro da pasta e execute py -m http.server 8000. Abra http://localhost:8000/index.html no navegador. Use sempre o mesmo navegador, perfil e endereço/porta para ter acesso ao mesmo armazenamento.
5. Não apague seus dados do navegador nem substitua a pasta antiga antes de verificar se possui registros nela. Os dados em localStorage não estão no ZIP; a recuperação dos arquivos não recupera automaticamente os registros financeiros. O acesso a dados em URLs file:// depende do navegador.

A opção Exportar backup salva os dados do armazenamento atual em um arquivo JSON; importação automática não foi implementada nesta recuperação. Não compartilhe seu backup financeiro. Não há login, servidor de dados ou sincronização na nuvem.

## Estrutura
- index.html — painel de visão geral.
- pages/receitas.html, despesas.html, objetivos.html, contas.html, cartoes.html — módulos.
- css/style.css — identidade Champagne & Nude, layout responsivo.
- js/ — módulos de armazenamento, finanças, interface, gráficos e motores.
- tests/ — testes em memória e auditoria estrutural; seus exemplos fictícios são usados somente em execução de testes.
- RECUPERACAO.md e RESULTADO-TESTES.txt — proveniência e auditoria.

## Funcionalidades
- Painel mensal, navegação por mês e ano, receitas recebidas, despesas pagas, pendências, dinheiro guardado, saldo disponível (reservas do mês descontadas), movimentações recentes e gráficos.
- Receitas e despesas: cadastro, edição, exclusão com confirmação, pesquisa e filtros; contas vinculadas encaminham para Minhas contas e não são editáveis diretamente.
- Cofrinhos: meta, prazo, depósito e retirada, limite financeiro, histórico e bloqueio de exclusão com histórico.
- Contas: avulsas ou recorrentes, fixas ou variáveis, geração de cobranças, vencimentos, pagamento, estorno de pagamento, edição e cancelamento de uma cobrança, encerramento da recorrência, histórico.
- Cartões: motor original 12.3.5 e interface nova conectada ao motor (cartões, limites, compras, parcelas, faturas, pagamentos integrais e estornos). O pagamento da fatura permanece separado das despesas/saldo do painel nesta etapa; a integração financeira de cartões e a proteção de cofrinhos para pagamentos de cartões não estavam concluídas e não foram introduzidas.
- Modo claro/escuro, notificações de próximos vencimentos e privacidade do saldo; ícones locais simplificados, sem dependência externa.

## Testes e limites
Os testes de cálculos e motores, sintaxe JavaScript e referências locais foram executados com sucesso. O Chromium disponível no ambiente não tinha o binário necessário e o teste interativo não pôde ser executado. O script de teste de navegador está incluído para execução futura; abrir o site no seu navegador e conferir os formulários é a etapa pendente. Não use valores reais antes de confirmar que tudo funciona como esperado.
