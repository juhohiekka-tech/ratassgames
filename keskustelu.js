(()=>{
 const api=document.currentScript.dataset.api;
 const old=document.querySelector(".feedback-link");
 if(!api || !old || location.protocol!=="https:")return;
 const box=document.createElement("section");
 box.id="keskustelu";
 box.innerHTML=`<style>#keskustelu{max-width:760px;margin:2rem auto}#keskustelu input,#keskustelu textarea{display:block;width:100%;padding:.8rem;margin:.4rem 0 1rem;background:#181b15;color:white;border:1px solid #899373;border-radius:6px;font:inherit}#keskustelu article{border-top:1px solid #626b54;padding:1rem 0;overflow-wrap:anywhere}#keskustelu article p{white-space:pre-wrap}#keskustelu small{color:#ccd6bc}</style>
 <h2></h2><p></p><form><label><span></span><input name="name" maxlength="30" autocomplete="off"></label>
 <input hidden style="display:none" name="website" tabindex="-1" autocomplete="off">
 <label><span></span><textarea rows="4" name="body" required maxlength="800"></textarea></label>
 <button type="submit"></button> <button type="button"></button></form>
 <p role="status"></p><div></div><details><summary></summary></details>`;
 const [title,intro,nick,msg,send,refresh,archive]=box.querySelectorAll("h2,p:first-of-type,span,button,summary");
 const form=box.querySelector("form"), status=box.querySelector("[role]"),list=box.querySelector("div");
 const tr=(fi,en)=>document.documentElement.lang==="en"?en:fi;
 let rows=[],seq=0;
 function render(){
 title.textContent=tr("Keskustelu","Discussion");
 intro.textContent=tr("Kirjoita ilman tiliä. Viestit näkyvät heti kaikille. Älä jaa henkilötietoja tai linkkejä. Yksi viesti minuutissa. Cloudflare käsittelee yhteystietoja roskapostin torjumiseksi. Säilytämme 100 uusinta viestiä ja näytämme niistä 50.","No account needed. Posts are public immediately. No personal details or links. One post per minute. Cloudflare processes connection data to limit spam. We keep the latest 100 posts and show 50.");
 nick.textContent=tr("Nimimerkki (vapaaehtoinen)","Nickname (optional)");
 msg.textContent=tr("Viesti (enintään 800 merkkiä)","Message (800 characters max)");
 send.textContent=tr("Julkaise","Post"); refresh.textContent=tr("Päivitä","Refresh");
 archive.textContent=tr("GitHub-keskustelu","GitHub discussion");
 list.replaceChildren();
 for(const row of rows){
 const a=document.createElement("article"),h=document.createElement("strong"),d=document.createElement("small"),p=document.createElement("p");
 h.textContent=row.name||tr("Vieras","Guest"); d.textContent=" · "+new Date(row.time).toLocaleString(tr("fi-FI","en-GB"));
 p.textContent=row.body;a.append(h,d,p);list.append(a);
 if(location.hash==="#moderointi"){
 const b=document.createElement("button");b.textContent="Poista";
 b.onclick=async()=>{const token=prompt("Moderaattorin avain");if(token && (await fetch(api+"/"+row.id,{method:"DELETE",headers:{Authorization:"Bearer "+token}})).ok)load();else status.textContent="Poisto ei onnistunut."};a.append(b)}
 }
 }
 async function load(sent=false){
 const n=++seq;
 try{const r=await fetch(api);if(!r.ok)throw Error();const data=await r.json();if(n!==seq)return;
 rows=data;render();status.textContent=sent?tr("Viesti julkaistu.","Posted."):rows.length?"":tr("Aloita keskustelu!","Start the discussion!")}
 catch{if(n===seq)status.textContent=sent?tr("Julkaistu. Päivitä lista.","Posted. Refresh the list."):tr("Viestien lataus epäonnistui.","Could not load messages.")}
 }
 refresh.onclick=()=>load();
 form.onsubmit=async e=>{e.preventDefault();if(send.disabled)return;
 const data=Object.fromEntries(new FormData(form));send.disabled=true;refresh.disabled=true;seq++;
 for(const f of form.elements)f.readOnly=true;
 try{const r=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
 if(r.status===429)status.textContent=tr("Odota minuutti ja yritä uudelleen.","Wait one minute and retry.");
 else if(r.status===400)status.textContent=tr("Tarkista viesti ja poista linkit.","Check your message and remove links.");
 else if(!r.ok)throw Error();
 else{form.elements.body.value="";await load(true)}}
 catch{status.textContent=tr("Lähetystä ei voitu varmistaa. Päivitä lista.","Could not confirm. Refresh the list.")}
 finally{send.disabled=refresh.disabled=false;for(const f of form.elements)f.readOnly=false}};
 old.before(box);const details=box.querySelector("details");
 for(const el of [box.previousElementSibling?.previousElementSibling,box.previousElementSibling,old])if(el)details.append(el);
 new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
 render();load();
})();