// VELORA - central financeira; fórmulas recuperadas, validação reimplementada.
"use strict";
const VeloraFinance=(()=>{
 const getTransactions=()=>VeloraStorage.get("transactions"), getGoals=()=>VeloraStorage.get("goals"), toCents=v=>Math.round(Number(v)*100);
 const getMovements=()=>getGoals().flatMap(g=>(g.movements||[]).map(m=>({...m,goalId:g.id,goalName:g.name})));
 const sum=items=>items.reduce((s,t)=>s+toCents(t.amount),0);
 function getMonthlySummary(month,year){
  const t=VeloraStorage.filterByMonth(getTransactions(),month,year), m=VeloraStorage.filterByMonth(getMovements(),month,year);
  const received=sum(t.filter(x=>x.type==="income"&&x.status==="completed")),paid=sum(t.filter(x=>x.type==="expense"&&x.status==="completed")),pending=sum(t.filter(x=>x.type==="expense"&&x.status==="pending"));
  const deposits=m.filter(x=>x.type==="deposit").reduce((s,x)=>s+x.amountCents,0),withdrawals=m.filter(x=>x.type==="withdraw").reduce((s,x)=>s+x.amountCents,0);
  const saved=deposits-withdrawals,available=received-paid-saved;
  return {received,paid,pending,deposits,withdrawals,saved,available,projected:available-pending};
 }
 const getTotalSaved=()=>getGoals().reduce((s,g)=>s+Number(g.savedCents||0),0);
 const reservedOn=(date,m=getMovements())=>m.filter(x=>x.date.slice(0,7)===date.slice(0,7)&&x.date<=date).reduce((s,x)=>s+(x.type==="deposit"?x.amountCents:-x.amountCents),0);
 const balanceOn=(date,t=getTransactions())=>t.filter(x=>x.status==="completed"&&x.date.slice(0,7)===date.slice(0,7)&&x.date<=date).reduce((s,x)=>s+(x.type==="income"?toCents(x.amount):-toCents(x.amount)),0);
 const getAvailableOnDate=date=>balanceOn(date)-reservedOn(date);
 function getDepositLimit(date){const dates=[date,...getTransactions().filter(x=>x.status==="completed").map(x=>x.date),...getMovements().map(x=>x.date)].filter(x=>x.slice(0,7)===date.slice(0,7)&&x>=date);return Math.max(0,Math.min(...dates.map(getAvailableOnDate)));}
 function validate(before,after){const m=getMovements(),dates=[...new Set([...before,...after,...m].map(x=>x.date).filter(Boolean))].sort();let missing=0;
  for(const d of dates){const reserved=reservedOn(d,m);if(reserved<=0)continue;const old=balanceOn(d,before)-reserved,next=balanceOn(d,after)-reserved;if(next<Math.min(0,old))missing=Math.max(missing,-next);}
  return {valid:missing===0,missingCents:missing,message:missing?"A alteração deixaria "+new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(missing/100)+" sem cobertura para os cofrinhos. Nenhuma alteração foi salva.":""};
 }
 function validateTransactionChange(id,changes){const before=getTransactions(),old=before.find(x=>x.id===id);if(id&&!old)return {valid:false,message:"Registro não encontrado."};const next=old?before.map(x=>x.id===id?{...x,...changes}:x):[...before,changes];return validate(before,next);}
 function validateTransactionRemoval(id){const before=getTransactions();return validate(before,before.filter(x=>x.id!==id));}
 return {getMonthlySummary,getTotalSaved,getAvailableOnDate,getDepositLimit,getMovements,validateTransactionChange,validateTransactionRemoval};
})();
console.log("VELORA - Finance reconstruído (11.6.1)");
