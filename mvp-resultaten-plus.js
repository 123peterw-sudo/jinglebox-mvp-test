/* JingleBox MVP - uitslag en CSV uitbreiding. Geen stemgegevens worden aangepast. */
(()=>{'use strict';
const init=()=>{
 const anchor=document.getElementById('mvpResults');
 if(!anchor||document.getElementById('mvpExportCsv'))return;
 const csvButton=document.createElement('button');csvButton.type='button';csvButton.id='mvpExportCsv';csvButton.textContent='UITSLAG ALS CSV';
 const announceButton=document.createElement('button');announceButton.type='button';announceButton.id='mvpAnnounce';announceButton.textContent='MVP BEKENDMAKEN';
 const notice=document.createElement('p');notice.id='mvpPlusStatus';notice.setAttribute('aria-live','polite');
 anchor.insertAdjacentElement('afterend',csvButton);csvButton.insertAdjacentElement('afterend',announceButton);announceButton.insertAdjacentElement('afterend',notice);
 const show=s=>notice.textContent=s;
 async function getData(){
  const id=(document.getElementById('mvpId')?.value||'').trim();
  if(!/^[A-Za-z0-9_-]{3,60}$/.test(id))throw Error('Vul eerst de wedstrijdcode in.');
  const config=window.JINGLEBOX_MVP_CONFIG;
  if(!config?.supabaseUrl||!config?.publishableKey||!window.supabase)throw Error('Supabase is niet ingesteld.');
  const db=window.supabase.createClient(config.supabaseUrl,config.publishableKey);
  const {data:sessionData,error:sessionError}=await db.auth.getUser();
  if(sessionError||!sessionData?.user)throw Error('Meld je eerst aan als beheerder.');
  const {data:match,error:matchError}=await db.from('mvp_matches').select('id,home,away,players,open').eq('id',id).single();
  if(matchError)throw Error(matchError.message);
  const {data:counts,error:countError}=await db.rpc('mvp_results',{p_id:id});
  if(countError)throw Error(countError.message);
  const byId=new Map((counts||[]).map(v=>[String(v.player_id),Number(v.votes)||0]));
  const rows=(match.players||[]).map(p=>({...p,votes:byId.get(String(p.id))||0})).sort((a,b)=>b.votes-a.votes);
  return {id,match,rows};
 }
 csvButton.addEventListener('click',async()=>{
  try{const {id,match,rows}=await getData();
   const quote=x=>'"'+String(x??'').replace(/"/g,'""')+'"';
   const lines=[['Wedstrijd','Ploeg','Rugnummer','Speler','Stemmen'].map(quote).join(';')];
   for(const p of rows)lines.push([id,p.side==='home'?match.home:match.away,p.number,p.name,p.votes].map(quote).join(';'));
   const blob=new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'});
   const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='JingleBox_MVP_'+id+'_uitslag.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
   show('CSV-uitslag opgeslagen.');
  }catch(e){show('Fout: '+e.message)}
 });
 announceButton.addEventListener('click',async()=>{
  try{const {match,rows}=await getData();
   if(match.open)throw Error('Sluit eerst de stemming.');
   if(!rows.length||rows[0].votes<1)throw Error('Er zijn nog geen stemmen.');
   const top=rows.filter(p=>p.votes===rows[0].votes);
   const existing=document.getElementById('mvpWinnerPanel');if(existing)existing.remove();
   const panel=document.createElement('section');panel.id='mvpWinnerPanel';panel.setAttribute('role','status');
   panel.style.cssText='padding:22px;margin:16px 0;background:#102448;color:white;border:3px solid #f7b733;border-radius:12px;text-align:center';
   const h=document.createElement('h2');h.textContent=top.length===1?'🏆 MVP VAN DE WEDSTRIJD':'🏆 GEDEELDE EERSTE PLAATS';panel.append(h);
   for(const p of top){const item=document.createElement('p');item.style.fontSize='1.35rem';item.style.fontWeight='bold';item.textContent='#'+p.number+' '+p.name+' · '+p.votes+' stemmen';panel.append(item)}
   const close=document.createElement('button');close.type='button';close.textContent='SLUITEN';close.addEventListener('click',()=>panel.remove());panel.append(close);
   notice.insertAdjacentElement('afterend',panel);show('MVP-uitslag weergegeven. Bij gelijke stand worden alle koplopers getoond.');
  }catch(e){show('Fout: '+e.message)}
 });
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
