/* JingleBox Supporters Challenge fase 1: opt-in na MVP-stem, zonder persoonsgegevens. */
(async()=>{'use strict';
const qs=new URLSearchParams(location.search),id=qs.get('id');
const status=document.getElementById('status'),vote=document.getElementById('vote');
if(!id||!status||!vote)return;
const wrap=document.createElement('section');wrap.style.cssText='margin:22px 0;padding:18px;border:2px solid #f7b733;border-radius:12px;background:#1b2c4f';
const heading=document.createElement('h2');heading.textContent='🎁 SUPPORTERS CHALLENGE';wrap.append(heading);
const explanation=document.createElement('p');explanation.textContent='Vrijwillig meedoen aan de supportersprijs? Je krijgt een anoniem deelnamenummer. Bewaar het goed. Er worden in deze proef geen naam of e-mailadres gevraagd.';wrap.append(explanation);
const consentLabel=document.createElement('label');consentLabel.style.cssText='display:flex;gap:10px;align-items:flex-start';
const consent=document.createElement('input');consent.type='checkbox';consent.style.cssText='width:auto;margin-top:6px';
consentLabel.append(consent,document.createTextNode('Ik wil vrijwillig deelnemen en begrijp dat dit een test is, zonder officiële prijzentrekking.'));wrap.append(consentLabel);
const button=document.createElement('button');button.type='button';button.textContent='DOE MEE EN ONTVANG MIJN NUMMER';button.disabled=true;wrap.append(button);
const output=document.createElement('p');output.setAttribute('aria-live','polite');output.style.cssText='font-weight:700;overflow-wrap:anywhere';wrap.append(output);
vote.insertAdjacentElement('afterend',wrap);
const key='jinglebox-mvp-token-'+id,entryKey='jinglebox-supporter-entry-'+id;
const existing=localStorage.getItem(entryKey);if(existing){output.textContent='Jouw deelnamenummer: '+existing;button.disabled=true;}
function eligible(){return !existing && !!localStorage.getItem(key) && !vote.disabled && consent.checked;}
// MVP-pagina schakelt stemknop uit na succes; server controleert zelf de geregistreerde stem.
function update(){button.disabled=!consent.checked||!!localStorage.getItem(entryKey)||!localStorage.getItem(key);}
consent.addEventListener('change',update);vote.addEventListener('click',()=>setTimeout(update,500));update();
button.addEventListener('click',async()=>{
 button.disabled=true;
 try{
  const cfg=window.JINGLEBOX_MVP_CONFIG;
  if(!cfg?.supabaseUrl||!cfg?.publishableKey||!window.supabase)throw Error('Supabase niet ingesteld');
  const token=localStorage.getItem(key);if(!token)throw Error('Stem eerst op de MVP');
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id+'|'+token));
  const hash=Array.from(new Uint8Array(bytes)).map(x=>x.toString(16).padStart(2,'0')).join('');
  const db=window.supabase.createClient(cfg.supabaseUrl,cfg.publishableKey);
  const {data,error}=await db.rpc('mvp_join_supporters',{p_id:id,p_token:hash});
  if(error)throw Error(error.message);
  localStorage.setItem(entryKey,data);output.textContent='🎉 Je deelnamenummer: '+data+' . Bewaar dit nummer!';
 }catch(e){output.textContent='Deelname niet gelukt: '+e.message;update();}
});
})();
