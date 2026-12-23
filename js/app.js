"use strict";
const UI=(()=>{
 const $=id=>document.getElementById(id), esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]), money=c=>new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(c/100), today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}, date=d=>d?d.split("-").reverse().join("/"):"—";
 const opts=(items,selected)=>items.map(x=>{const [v,t]=Array.isArray(x)?x:[x,x];return '<option value="'+esc(v)+'" '+(String(v)===String(selected)?"selected":"")+'>'+esc(t)+'</option>';}).join("");
 const field=(label,name,value="",type="text",extra="required")=>'<label>'+esc(label)+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>';
 const select=(label,name,items,value)=>'<label>'+esc(label)+'<select name="'+name+'" required>'+opts(items,value)+'</select></label>';
 const textarea=(label,name,value="")=>'<label>'+esc(label)+'<textarea name="'+name+'">'+esc(value)+'</textarea></label>';
 function form(title,fields,submit){const dialog=$("genericModal");dialog.innerHTML='<form><div class="section-head"><h2>'+esc(title)+'</h2><button type="button" class="icon-button" aria-label="Fechar">×</button></div><div class="form-grid">'+fields+'</div><p class="form-error" role="alert"></p><div class="form-actions"><button type="button" class="cancel">Cancelar</button><button class="btn-primary" type="submit">Salvar</button></div></form>';
 dialog.querySelector(".icon-button").onclick=dialog.querySelector(".cancel").onclick=()=>dialog.close();
 dialog.querySelector("form").onsubmit=e=>{e.preventDefault();try{submit(Object.fromEntries(new FormData(e.target)));dialog.close();}catch(err){dialog.querySelector(".form-error").textContent=err.message;}};
 dialog.showModal();}
 const button=(label,action,id="",type="")=>'<button type="button" class="'+type+'" data-action="'+esc(action)+'" data-id="'+esc(id)+'">'+esc(label)+'</button>';
 const card=(label,value,kind="")=>'<article class="metric '+kind+'"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></article>';
 const safeSave=(result)=>{if(!result)throw Error("Não foi possível salvar.");return result;};
 return {$,esc,money,today,date,opts,field,select,textarea,form,button,card,safeSave};
})();
function initializeIcons(){const icons={"eye":"◉","eye-off":"◌","pencil":"✎","trash-2":"×","link":"↗","arrow-down-left":"↙","arrow-up-right":"↗","piggy-bank":"◇","circle-check":"✓","alert-circle":"!","house":"⌂","car-front":"▰","shield-check":"◇","plane":"✈","heart":"♡","gift":"✧","shopping-bag":"▣","laptop":"▤","graduation-cap":"◇"};document.querySelectorAll("i[data-lucide]").forEach(i=>{i.textContent=icons[i.dataset.lucide]||"◇";i.setAttribute("aria-hidden","true");});}
const lucide={createIcons:initializeIcons};
document.addEventListener("DOMContentLoaded",()=>{
 const {$}=UI;const theme=()=>{document.documentElement.dataset.theme=localStorage.getItem("velora_theme")==="dark"?"dark":"light";$("themeToggle").textContent=document.documentElement.dataset.theme==="dark"?"☀":"☾";};
 theme();$("themeToggle").onclick=()=>{localStorage.setItem("velora_theme",document.documentElement.dataset.theme==="dark"?"light":"dark");theme();};
 $("menuToggle").onclick=()=>$("sidebar").classList.toggle("open");
 $("notificationToggle").onclick=()=>{const box=$("notifications");if(box.open)return;try{const upcoming=VeloraAccounts.getUpcoming();$("notificationList").innerHTML=upcoming.length?upcoming.map(x=>'<p>'+UI.esc(x.description)+' · '+UI.date(x.dueDate)+' · '+UI.money(x.amount*100)+'</p>').join(""):"Nenhum vencimento nos próximos sete dias.";}catch(e){$("notificationList").textContent="Não foi possível consultar os vencimentos.";}box.showModal();};
 $("closeNotifications").onclick=()=>$("notifications").close();
 document.addEventListener("click",e=>{if(e.target.tagName==="DIALOG")e.target.close();if(!e.target.closest("#sidebar,#menuToggle"))$("sidebar").classList.remove("open");});
 document.addEventListener("keydown",e=>{if(e.key==="Escape")$("sidebar").classList.remove("open");});
 $("backup").onclick=()=>{const blob=new Blob([JSON.stringify(VeloraStorage.exportData(),null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="velora-backup-"+UI.today()+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 initializeIcons();if(new URLSearchParams(location.search).has("new"))setTimeout(()=>$("newTransaction")?.click(),0);
});
