const $=id=>document.getElementById(id),a=$('music'),ctx=$('c').getContext('2d')
let active=false,moving=!matchMedia('(prefers-reduced-motion: reduce)').matches,step=-1
a.volume=.35
function start() {
  if(!active) {
    active=true;
    $('go').textContent='Aloita peli'
  }
  a.play().catch(()=> {
    $('sound').textContent='Yritä toistoa uudelleen'
  }
  )
}
a.onplay=()=>$('sound').textContent='Ⅱ 03.17 · kuiskaukset'
a.onpause=()=>$('sound').textContent='▷ Jatka musiikkia'
$('sound').onclick=()=>a.paused?start():a.pause()
$('vol').oninput=e=> {
  a.volume=e.target.value/100;
  $('level').value=e.target.value+' %'
}
function panel(v) {
  $('home').hidden=v;
  $('panel').hidden=!v;
  $(v?'vol':'go').focus()
}
$('settings').onclick=()=>panel(true)
$('back').onclick=()=>panel(false)
function motion() {
  $('motion').textContent='Itiöiden liike · '+(moving?'päällä':'pois')
}
motion();
$('motion').onclick=()=> {
  moving=!moving;
  motion()
}
// Kohtaukset luetaan tarina.js-tiedostosta.
function show(i) {
  step=i>=kohtaukset.length?-1:i;
  let p=step>=0;
  $('m').classList.toggle('play',p);
  $('ui').hidden=p;
  $('story').hidden=!p;
  if(p) {
    $('line').textContent=kohtaukset[i].teksti;
    $('next').textContent=kohtaukset[i].painike;
    $('next').focus()
  }
  else $('go').focus()
}
$('go').onclick=()=>active?show(0):start()
$('next').onclick=()=>show(step+1)
document.onkeydown=e=> {
  if(e.key==='Escape') {
    show(-1);
    panel(false)
  }
  if(e.key==='Enter'&&document.activeElement===document.body)$('go').click()
}
const dust=Array.from( {
  length:95
}
,()=>[Math.random(),Math.random(),Math.random()*6,Math.random()*1.65+.35])
let time=0
function draw() {
  let b=$('room').getBoundingClientRect(),c=$('c');
  if(c.width!==c.clientWidth||c.height!==c.clientHeight) {
    c.width=c.clientWidth;
    c.height=c.clientHeight
  }
  ctx.clearRect(0,0,c.width,c.height);
  if(moving)time+=.033
  for(let [x,y,z,r] of dust) {
    ctx.fillStyle='rgba(222,232,177,'+(.24+.2*Math.sin(time+z))+')';
    ctx.fillRect(((x+time*r*.004)%1)*c.width,((y+time*.009)%1)*c.height+9*Math.sin(time*.6+z),r,r)
  }
  let x=b.left+b.width*.13,y=b.top+b.height*.14,R=b.width*.24,g=ctx.createRadialGradient(x,y,0,x,y,R);
  g.addColorStop(0,'rgba(169,222,193,'+(.17+.05*Math.sin(time*.7))+')');
  g.addColorStop(1,'transparent');
  ctx.fillStyle=g;
  ctx.fillRect(0,0,c.width,c.height)
}
draw();
setInterval(draw,33)
