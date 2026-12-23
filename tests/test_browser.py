"""Testes isolados. Requer Python + Playwright + Chromium; não usa dados reais."""
import pathlib, subprocess, time, sys
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]
server=subprocess.Popen([sys.executable,'-m','http.server','8765','--bind','127.0.0.1'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(.5)
base='http://127.0.0.1:8765/'
passed=[]
def check(name, condition):
    assert condition,name
    passed.append(name)
    print('OK:',name)
try:
 with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1366,'height':900})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('dialog',lambda d:d.accept())
    def go(path):page.goto(base+path);page.wait_for_load_state('domcontentloaded')
    def fill(name,value):page.locator('#genericModal [name="'+name+'"]').fill(str(value))
    def sel(name,value):page.locator('#genericModal [name="'+name+'"]').select_option(value)
    def save():page.locator('#genericModal button[type=submit]').click();page.wait_for_timeout(100);assert not page.locator('#genericModal').evaluate('(e)=>e.open'),page.locator('#genericModal .form-error').text_content()
    go('index.html')
    check('Dashboard vazio', '0,00' in page.locator('#totalBalance').inner_text())
    page.locator('#themeToggle').click();page.reload();check('Tema escuro persiste',page.locator('html').get_attribute('data-theme')=='dark')
    page.locator('#toggleBalance').click();page.reload();check('Ocultação persiste','••' in page.locator('#totalBalance').inner_text());page.locator('#toggleBalance').click()
    page.locator('#notificationToggle').click();check('Notificações abrem',page.locator('#notifications').evaluate('(e)=>e.open'));page.keyboard.press('Escape')
    initial=page.locator('#currentMonth').inner_text();page.locator('#nextMonth').click();check('Navegação de mês',page.locator('#currentMonth').inner_text()!=initial)
    go('pages/receitas.html')
    page.locator('#newTransaction').click()
    page.locator('#description').fill('TESTE Receita');page.locator('#amount').fill('1000');page.locator('#category').select_option('Salário')
    page.locator('#transactionForm button.btn-primary').click();check('Receita cadastrada','1.000,00' in page.locator('#transactionTotal').inner_text())
    go('pages/despesas.html');page.locator('#newTransaction').click();page.locator('#description').fill('TESTE Despesa');page.locator('#amount').fill('100');page.locator('#category').select_option('Alimentação');page.locator('#transactionForm button.btn-primary').click();check('Despesa cadastrada','100,00' in page.locator('#transactionTotal').inner_text())
    go('index.html');check('Saldo e integração','900,00' in page.locator('#totalBalance').inner_text());check('Gráfico anual 12 meses',page.locator('.bar-group').count()==12);check('Gráfico circular real','100,00' in page.locator('#donutChart').inner_text())
    go('pages/objetivos.html');page.locator('#newGoal').click();fill('name','TESTE Cofrinho');fill('target','800');save();page.get_by_role('button',name='Guardar',exact=True).click();fill('amount','500');save();check('Depósito','500,00' in page.locator('#goalTotal').inner_text())
    page.get_by_role('button',name='Retirar',exact=True).click();fill('amount','50');save();check('Retirada','450,00' in page.locator('#goalTotal').inner_text())
    go('pages/despesas.html');page.locator('#newTransaction').click();page.locator('#description').fill('TESTE Bloqueada');page.locator('#amount').fill('600');page.locator('#category').select_option('Outros');page.locator('#transactionForm button.btn-primary').click();check('Despesa que compromete cofrinho bloqueada',page.locator('#transactionModal').evaluate('(e)=>e.open'));page.keyboard.press('Escape')
    go('pages/contas.html');page.locator('#newAccount').click();fill('name','TESTE Conta recorrente');fill('amount','20');sel('category','Assinaturas');sel('type','recurring');save();check('Conta gerada','TESTE Conta recorrente' in page.locator('#accountRows').inner_text())
    page.get_by_role('button',name='Pagar',exact=True).click();save();check('Pagamento confirmado','Paga' in page.locator('#accountRows').inner_text())
    page.get_by_role('button',name='Desfazer',exact=True).click();check('Pagamento desfeito','Paga' not in page.locator('#accountRows').inner_text())
    page.locator('#nextAccountMonth').click();check('Recorrência futura','TESTE Conta recorrente' in page.locator('#accountRows').inner_text());page.get_by_role('button',name='Cancelar mês',exact=True).click();page.reload();page.locator('#nextAccountMonth').click();check('Cancelamento não reaparece','TESTE Conta recorrente' not in page.locator('#accountRows').inner_text())
    go('pages/despesas.html');check('Gerenciar conta vinculada',page.get_by_role('link',name='Gerenciar conta').count()==1)
    go('pages/cartoes.html');check('Motor 12.3.5',page.evaluate('VeloraCards.VERSION')=='12.3.5')
    page.locator('#newCard').click();fill('name','TESTE Cartão');fill('limit','1000');save();check('Cartão cadastrado','TESTE Cartão' in page.locator('#wallet').inner_text())
    page.locator('#newPurchase').click();fill('description','TESTE Compra');fill('amount','90');fill('installmentCount','3');save();check('Compra parcelada','TESTE Compra' in page.locator('#purchaseRows').inner_text());check('Três parcelas',page.evaluate('VeloraCards.getInstallments().length')==3)
    check('Limite utilizado correto',page.evaluate('VeloraCards.getWalletSummary().usedCents')==9000)
    page.reload();check('Registros de cartão persistem','TESTE Compra' in page.locator('#purchaseRows').inner_text())
    # APIs com datas relativas ao dia corrente, isoladas dos dados anteriores.
    result=page.evaluate('''() => {const C=VeloraCards,d=new Date();d.setMonth(d.getMonth()-2,1);const past=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-01';const c=C.createCard({name:'TESTE Fatura',brand:'Visa',limitCents:50000,closingDay:8,dueDay:15});C.createPurchase(c.id,{description:'TESTE',amountCents:10000,date:past,category:'Outros',type:'single'});const i=C.getInvoices(c.id)[0];const p=C.payInvoice(i.id,{amountCents:10000,date:C.today(),method:'Pix'});const paid=C.getCardLimits(c.id).usedCents===0&&C.getInvoice(i.id).status==='paid';C.reversePayment(p.id,'Teste');return paid&&C.getCardLimits(c.id).usedCents===10000&&C.getPayment(p.id).status==='reversed';}''')
    check('Motor: pagamento e estorno integral',result)
    check('Motor: datas e arredondamento',page.evaluate('JSON.stringify(VeloraCards.splitInstallments(10000,3))==="[3334,3333,3333]" && VeloraCards.makeDate(2028,2,31)==="2028-02-29"'))
    # Responsividade e carregamento de todas as páginas
    page.set_viewport_size({'width':375,'height':812})
    for path in ['index.html','pages/receitas.html','pages/despesas.html','pages/objetivos.html','pages/contas.html','pages/cartoes.html']:
      go(path)
      check('Mobile sem rolagem horizontal: '+path,page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    check('Sem erros JavaScript',not errors)
    browser.close()
 print(f'{len(passed)}/{len(passed)} testes aprovados.')
finally: server.terminate()
