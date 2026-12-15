(()=>{
"use strict";
const api='https://ratass-comments.ratassgames.workers.dev/scores/';
const games={bruce:['Bruce’s Christmas Adventure','bruce.html','kalaa'],chase:['Bruce – The Great Escape','bruce-chase.html','pistettä'],sapina:['Säpinän kinkkujahti','sapina.html','kinkkua']};
const title=id=>games[id][0];
const number=(id,n)=>n+' '+(n===1?({bruce:'kala',chase:'piste',sapina:'kinkku'})[id]:games[id][2]);
const style=document.createElement('style');
style.textContent=`
dialog.rat{width:min(92vw,410px);box-sizing:border-box;padding:24px;color:#fff4db;background:#172b30;border:1px solid #728d83;border-radius:20px;text-align:left;font:16px/1.5 system-ui;box-shadow:0 20px 70px #0007}
.rat::backdrop{background:#07141ac9}.rat h2{margin:0 0 6px;font-size:26px}.rat p{margin:8px 0}.rat small{display:block;color:#cedfd9}
.rat input{width:100%;padding:12px;border:1px solid #789899;border-radius:9px;background:#0e2024;color:white;font:inherit;box-sizing:border-box;margin:6px 0 10px}
.rat button,.rat a{margin:6px 4px 4px 0;display:inline-block;background:#ffd078;color:#211d16;box-shadow:none;padding:11px 15px;border-radius:10px;font:700 16px system-ui;border:0;cursor:pointer;text-decoration:none}
.rat button:disabled{opacity:.55}.rat .skip,.rat a{background:transparent;color:#ffe1a0;text-decoration:underline;padding:10px 4px}.rat [hidden]{display:none!important}.rat [role=status]{color:#ffe1a0}
`;
document.head.append(style);
const board=document.querySelector('#leaderboard');
if(!board){
 const d=document.createElement('dialog');d.className='rat';d.setAttribute('aria-labelledby','ratTitle');
 d.innerHTML=`<small></small><h2 id="ratTitle"></h2><form>
 <label>Nimi tai nimimerkki<input name="nick" required maxlength="24" autocomplete="off" placeholder="Esim. Säpinä"></label>
 <small>Nimi ja tämän kierroksen pisteet näkyvät kaikille. Voit käyttää nimimerkkiä.</small>
 <button type="submit">Julkaise tulos</button></form>
 <p role="status"></p><button class="skip">Ohita</button> · <a>Tulostaulukko</a>`;
 document.body.append(d);
 const form=d.querySelector('form'),input=form.elements.nick,submit=form.querySelector('button'),skip=d.querySelector('.skip'),msg=d.querySelector('p');
 let round;
 skip.onclick=()=>d.close();
 d.oncancel=e=>{if(submit.disabled)e.preventDefault()};
 d.onkeydown=e=>e.stopPropagation();
 window.finishRound=(game,score)=>{
   if(d.open)return;
   round={game,score,id:crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(18)),b=>b.toString(16).padStart(2,'0')).join('')};
   d.querySelector('small').textContent=title(game);
   d.querySelector('h2').textContent=number(game,score);
   d.querySelector('a').href='tulokset.html#'+game;
   input.value='';try{input.value=localStorage.ratPlayer||''}catch{}
   form.hidden=location.protocol!=='https:';msg.textContent=form.hidden?'Avaa peli HTTPS-osoitteesta ennen pelaamista, jotta voit julkaista tuloksen.':'';skip.textContent='Ohita';d.showModal()
 };
 form.onsubmit=async e=>{
   e.preventDefault();if(submit.disabled)return;
   const name=input.value.normalize('NFC').trim();
   if(!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} _.'’\-]{0,23}$/u.test(name)){msg.textContent='Aloita kirjaimella tai numerolla. Käytä enintään 24 merkkiä.';return}
   submit.disabled=skip.disabled=input.disabled=true;
   msg.textContent='Julkaistaan…';
   try{
    const response=await fetch(api+round.game,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...round,name}),signal:AbortSignal.timeout(10000)});
    if(response.status===429){msg.textContent='Odota minuutti ja kokeile uudelleen.';return}
    const result=await response.json();
    if(!response.ok||!result?.rank)throw Error();
    try{localStorage.ratPlayer=name}catch{}
    form.hidden=true;msg.textContent='Tulos julkaistu! '+(result.rank<=20?'Sijoitus '+result.rank+'.':'Katso uusimmat tulokset.');skip.textContent='Sulje';
   }catch{msg.textContent='Julkaisua ei voitu varmistaa. Voit yrittää uudelleen.'}
   finally{submit.disabled=skip.disabled=input.disabled=false}
 };
 return;
}
const el=id=>document.getElementById(id);
let current,mode='top',data,seq=0;
function render(){
 for(const button of board.querySelectorAll('button[data-mode]'))button.setAttribute('aria-pressed',String(mode===button.dataset.mode));
 const list=el('rows');list.replaceChildren();
 if(!data)return;
 const rows=data[mode];
 el('info').textContent=rows.length?'':'Ei tuloksia vielä. Pelaa ensimmäinen kierros!';
 let rank=0;
 rows.forEach((row,i)=>{
  if(!i||row.score!==rows[i-1].score)rank=i+1;
  const line=document.createElement('li');
  for(const [tag,value] of [['b',mode==='top'?rank+'.':'•'],['span',row.name],['strong',number(current,row.score)]]){
    const child=document.createElement(tag);child.textContent=value;line.append(child)
  }
  const time=document.createElement('small');time.textContent=new Date(row.time).toLocaleString('fi-FI',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'});line.append(time);
  if(mode==='top'&&rank<=3)line.className='podium';list.append(line);
 })
}
async function load(){
 const request=++seq,id=location.hash.slice(1);
 current=Object.hasOwn(games,id)?id:'bruce';
 for(const item of board.querySelectorAll('nav a'))item.setAttribute('aria-current',String(item.hash==='#'+current));
 el('title').textContent=title(current);el('play').href=games[current][1];
 data=null;render();el('info').textContent='Haetaan tuloksia…';
 try{
 const r=await fetch(api+current,{cache:'no-store',signal:AbortSignal.timeout(10000)});
 const result=await r.json();if(request!==seq)return;
 if(!r.ok||!Array.isArray(result?.top)||!Array.isArray(result?.recent))throw Error();
 data=result;render();
 }catch{if(request===seq)el('info').textContent='Tuloksia ei saatu ladattua. Kokeile päivittää hetken päästä.'}
}
for(const button of board.querySelectorAll('button[data-mode]'))button.onclick=()=>{mode=button.dataset.mode;render()};
el('refresh').onclick=load;window.addEventListener('hashchange',()=>{mode='top';load()});load();
})();