// VELORA - armazenamento local (reconstruído do código da conversa)
"use strict";
const VeloraStorage = (() => {
 const PREFIX="velora_", KEYS=Object.fromEntries(["transactions","goals","accounts","cards","budgets","assets","settings"].map(k=>[k,k]));
 function save(key,data){try{localStorage.setItem(PREFIX+key,JSON.stringify(data));return true;}catch(e){console.error("VELORA: erro ao salvar dados.",e);return false;}}
 function get(key,defaultValue=[]){try{const raw=localStorage.getItem(PREFIX+key);return raw!==null?JSON.parse(raw):defaultValue;}catch(e){console.error("VELORA: erro ao recuperar dados.",e);return defaultValue;}}
 function generateId(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);}
 function add(key,item){const records=get(key), now=new Date().toISOString(), record={...item,id:generateId(),createdAt:now,updatedAt:now};records.push(record);return save(key,records)?record:null;}
 function update(key,id,changes){const records=get(key), i=records.findIndex(x=>x.id===id);if(i<0)return null;const old=records[i];records[i]={...old,...changes,id:old.id,createdAt:old.createdAt,updatedAt:new Date().toISOString()};return save(key,records)?records[i]:null;}
 function remove(key,id){const records=get(key), next=records.filter(x=>x.id!==id);return records.length!==next.length&&save(key,next);}
 function findById(key,id){return get(key).find(x=>x.id===id)||null;}
 function filterByMonth(records,month,year){const p=year+"-"+String(month).padStart(2,"0")+"-";return records.filter(x=>typeof x.date==="string"&&x.date.startsWith(p));}
 function exportData(){return {application:"VELORA",version:1,exportedAt:new Date().toISOString(),data:Object.fromEntries(Object.values(KEYS).map(k=>[k,get(k,k==="settings"?{}:[])]))};}
 return {KEYS,save,get,add,update,remove,findById,filterByMonth,generateId,exportData};
})();
