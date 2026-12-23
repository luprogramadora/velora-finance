"use strict";
function renderCharts(month,year){
 const { $,money,esc }=UI; $("chartYear").textContent=year;
 const data=Array.from({length:12},(_,i)=>VeloraFinance.getMonthlySummary(i+1,year)), max=Math.max(1,...data.flatMap(x=>[x.received,x.paid]));
 $("annualChart").innerHTML=data.map((x,i)=>'<div class="bar-group"><div class="bar income" title="Receitas: '+money(x.received)+'" style="height:'+100*x.received/max+'%"></div><div class="bar expense" title="Despesas: '+money(x.paid)+'" style="height:'+100*x.paid/max+'%"></div><small>'+new Date(year,i,1).toLocaleDateString("pt-BR",{month:"short"}).replace(".","")+'</small></div>').join("");
 const grouped=new Map();VeloraStorage.filterByMonth(VeloraStorage.get("transactions"),month,year).filter(x=>x.type==="expense"&&x.status==="completed").forEach(x=>grouped.set(x.category,(grouped.get(x.category)||0)+Math.round(x.amount*100)));
 const total=[...grouped.values()].reduce((a,b)=>a+b,0), colors=["#b58f72","#527a62","#846f62","#b66c65","#dec4a9","#8c849e","#6c8590","#e0b76c"];let offset=0;
 const parts=[...grouped].map(([k,v],i)=>{const p=v/total*100,start=offset;offset+=p;return {k,v,p,color:colors[i%colors.length],start,end:offset};});
 $("donutChart").innerHTML='<div class="donut" style="background:'+(total?'conic-gradient('+parts.map(x=>x.color+' '+x.start+'% '+x.end+'%').join(",")+')':'var(--surface2)')+'" title="'+esc(parts.map(x=>x.k+": "+money(x.v)+" ("+x.p.toFixed(1)+"%)").join(" | "))+'"><div class="donut-center"><small>Total pago</small><strong>'+money(total)+'</strong></div></div>';
 $("donutLegend").innerHTML=total?parts.map(x=>'<div class="donut-key"><span><i class="dot" style="background:'+x.color+'"></i>'+esc(x.k)+'</span><span title="'+money(x.v)+'">'+money(x.v)+' · '+x.p.toFixed(1)+'%</span></div>').join(""):'<p class="empty">Nenhuma despesa paga neste mês.</p>';
}
