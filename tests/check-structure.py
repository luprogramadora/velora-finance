"""Verifica arquivos, referências locais, IDs e sintaxe de scripts. Não precisa de navegador."""
from pathlib import Path
from html.parser import HTMLParser
import subprocess,re
root=Path(__file__).resolve().parents[1]
class Page(HTMLParser):
 def __init__(self):super().__init__();self.ids=[];self.references=[]
 def handle_starttag(self,tag,attrs):
  attrs=dict(attrs)
  if 'id' in attrs:self.ids.append(attrs['id'])
  if tag in ('script','link','a'):
   s=attrs.get('src') or attrs.get('href')
   if s and not s.startswith(('#','http','mailto:')):self.references.append(s)
checks=0
for f in sorted(root.rglob('*.html')):
 parsed=Page();parsed.feed(f.read_text())
 assert len(parsed.ids)==len(set(parsed.ids)),f'ID duplicado: {f}'
 assert all((f.parent/s.split('?')[0]).exists() for s in parsed.references),f'Referência ausente: {f}'
 print('OK HTML, IDs, caminhos relativos:',f.relative_to(root));checks+=1
 # IDs exigidos diretamente pelos scripts de cada página
 for s in parsed.references:
  if not s.endswith('.js'):continue
  js=(f.parent/s).read_text()
  ids=set(re.findall(r'(?:\$|getElementById)\("([^"]+)"\)',js))
  if s.endswith('transactions.js'):ids.discard('expenseSyncError') # criado dinamicamente
  if s.endswith('app.js'):ids.discard('newTransaction') # opcional
  missing=ids-set(parsed.ids)
  assert not missing,(f,s,missing)
 print('OK IDs exigidos pelos scripts:',f.relative_to(root));checks+=1
for f in sorted((root/'js').glob('*.js')):
 subprocess.run(['node','--check',str(f)],check=True);print('OK sintaxe:',f.name);checks+=1
print(f'{checks}/{checks} verificações estruturais aprovadas.')
