/* JingleBox Supporters Challenge fase 2 - admin-only, Supabase RPC */
(()=>{'use strict';
function init(){
 const anchor=document.getElementById('mvpResults');
 if(!anchor||document.getElementById('supportersDrawButton'))return;
 const box=document.createElement('section');box.id='supportersDrawBox';
 box.style.cssText='padding:16px;margin:16px 0;border:2px solid #e5a82b;border-radius:10px';
 const heading=document.createElement('h3');heading.textContent='🎁 SUPPORTERS CHALLENGE · TREKKING (TEST)';box.append(heading);
 const count=document.createElement('button');count.type='button';count.textContent='AANTAL DEELNEMERS';
 const draw=document.createElement('button');draw.type='button';draw.id='supportersDrawButton';draw.textContent='TREK PRIJSWINNAAR';
 const previous=document.createElement('button');previous.type='button';previous.textContent='BEKIJK EERDERE TREKKING';
 const msg=document.createElement('p');msg.setAttribute('aria-live','polite');
 const result=document.createElement('div');result.style.cssText='font-size:1.4rem;font-weight:bold;padding:10px';
 box.append(count,draw,previous,msg,result);anchor.insertAdjacentElement('afterend',box);
 const say=s=>msg.textContent=s;
 const matchId=()=>{const id=(document.getElementById('mvpId')?.value||'').trim();if(!/^[A-Za-z0-9_-]{3,60}$/.test(id))throw Error('Vul een geldige wedstrijdcode in');return id};
 async function client(){const cfg=window.JINGLEBOX_MVP_CONFIG;if(!cfg?.supabaseUrl||!cfg?.publishableKey||!window.supabase)throw Error('Supabase ontbreekt');const db=window.supabase.createClient(cfg.supabaseUrl,cfg.publishableKey);const {data,error}=await db.auth.getUser();if(error||!data?.user)throw Error('Meld je eerst aan als beheerder');return db;}
 async function rpc(name){const db=await client();const {data,error}=await db.rpc(name,{p_id:matchId()});if(error)throw Error(error.message);return data;}
 function show(data){result.replaceChildren();if(!data){say('Er is nog geen trekking voor deze wedstrijd.');return;}const label=document.createElement('p');label.textContent='🏆 WINNEND DEELNAMENUMMER: '+data.entry_code;result.append(label);const detail=document.createElement('p');detail.style.fontSize='0.9rem';detail.textContent='Deelnemers: '+data.eligible_count+' | Trekking: '+new Date(data.drawn_at).toLocaleString('nl-BE');result.append(detail);say('Deze uitslag is opgeslagen in Supabase. Een tweede trekking geeft dezelfde winnaar.');}
 count.addEventListener('click',async()=>{try{const n=await rpc('mvp_supporter_count');say('Geregistreerde deelnames: '+n)}catch(e){say('Fout: '+e.message)}});
 previous.addEventListener('click',async()=>{try{show(await rpc('mvp_supporter_draw_result'))}catch(e){say('Fout: '+e.message)}});
 draw.addEventListener('click',async()=>{try{const db=await client(),id=matchId();const {data:existing,error:err}=await db.rpc('mvp_supporter_draw_result',{p_id:id});if(err)throw Error(err.message);if(existing){show(existing);return;}if(!window.confirm('TESTTREKKING voor '+id+' uitvoeren? Dit legt definitief één winnaar vast en kan niet opnieuw worden getrokken.'))return;draw.disabled=true;const {data,error}=await db.rpc('mvp_supporter_draw',{p_id:id});if(error)throw Error(error.message);show(data)}catch(e){say('Fout: '+e.message)}finally{draw.disabled=false}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
