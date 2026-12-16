/* ============================================================
   デスクトップの住人：緑のエイリアン（20×24ドットのオリジナル）
   - デスクトップの床を歩き回る。窓より後ろにいるので本文の邪魔をしない
   - 何もない所をクリック（タップ）→ そこまで歩く ／ 本人をクリック → ジャンプ
   - 「動きを減らす」設定の端末では止まったまま
   - テーマの窓で表示を切り替えられる（localStorage）
   ============================================================ */
(() => {
'use strict';
const P={K:'#1a1420',G:'#7bdc5a',g:'#4fae3c',L:'#c4f59c',E:'#0b0b14',W:'#ffffff',P:'#b67cff',p:'#e2ccff',B:'#f4f1ea',b:'#cfc8bb',R:'#ef4444',S:'#8ee8c1',k:'#ff9ccf',X:'#2f5e22',T:'#7fd3ff',C:'#f4f1ea',O:'#ff8a3d'};
const head=[
'....p.........p.....',
'...PPP.......PPP....',
'....g.........g.....',
'.....g.......g......',
'....KKKKKKKKKKK.....',
'...KGGGGGGGXGXGK....',
'..KGGLLGGGXXXXGGK...',
'.KGGLGGGGGGXGXGGGK..',
'.KGEEEEGGGGGEEEEGK..'];
const eyesOpen=[
'KGEEWWEEGGGEEWWEEGK.',
'KGEEWEEEGGGEEWEEEGK.',
'KGEEEEEEGGGEEEEEEGK.',
'KGGEEEEWGGGEEEEWGGK.',
'.KGGEEEGGGGGEEEGGK..'];
const eyesShut=[
'KGGGGGGGGGGGGGGGGGK.',
'KGEEEEEEGGGEEEEEEGK.',
'KGGEEEEGGGGGEEEEGGK.',
'KGGGGGGGGGGGGGGGGGK.',
'.KGGGGGGGGGGGGGGGK..'];
const eyesHappy=[
'KGGGEEGGGGGGGEEGGGK.',
'KGGEGGEGGGGGEGGEGGK.',
'KGEGGGGEGGGEGGGGEGK.',
'KGGkkGGGGGGGGGkkGGK.',
'.KGGGGGGGGGGGGGGGK..'];
const eyesCry=[
'KGEEWWEEGGGEEWWEEGK.',
'KGEEWEEEGGGEEWEEEGK.',
'KGEEEEEEGGGEEEEEEGK.',
'KGGEEEEWGGGEEEEWGGK.',
'.KGGTEEGGGGGEETGGK..'];
const eyesStar=[
'KGEEEWEEGGGEEEWEEGK.',
'KGEEWWWEGGGEEWWWEGK.',
'KGEEEWEEGGGEEEWEEGK.',
'KGGEEkEEGGGEEkEEGGK.',
'.KGGEEEGGGGGEEEGGK..'];
const body=[
'.KgGGGGGGGGGGGGGgK..',
'..KgggGGGGGGGgggK...',
'...KKKKKKKKKKKKK....',
'....KGGGGGGGGGK.....',
'...KGGGGGGGGGGGK....',
'...KGGGgGGGGGGGK....',
'....KgggggggggK.....'];
const legsA=['....KGK....KGK......','....KKK....KKK......'];
const legsB=['.....KGK..KGK.......','.....KKK..KKK.......'];
const box=[[17,14,'S'],[17,13,'S']];
const boxMap=['KKKKSK','KBBBBK','KBRRBK','KBRRBK','KbbbbK','KKKKKK'];
const sipBox=['....S.','KKKKSK','KBBBBK','KBRRBK','KBRRBK','KbbbbK','KKKKKK'];
function frame(eyes,legs,sip){
  const rows=[...head,...eyes,...body,...legs].map(r=>r.split(''));
  if(sip==='smoke'){
    rows[15][13]='C';rows[15][14]='C';rows[15][15]='C';rows[15][16]='O';rows[16][12]='G';
    return rows;
  }
  if(sip==='cry'){rows[18][4]='T';rows[19][14]='T';}
  if(sip===1){ // box raised to mouth
    sipBox.forEach((r,j)=>[...r].forEach((c,i)=>{if(c!=='.')rows[12+j][12+i]=c}));
    rows[16][12]='G';
  }else{
    rows[14][17]='S';
    boxMap.forEach((r,j)=>[...r].forEach((c,i)=>{rows[15+j][13+i]=c}));
    rows[18][12]='G';
  }
  return rows;
}
const F={walkA:frame(eyesOpen,legsA),walkB:frame(eyesOpen,legsB),blink:frame(eyesShut,legsA),sip:frame(eyesHappy,legsA,1),smoke:frame(eyesShut,legsA,'smoke'),sleep:frame(eyesShut,legsA),cry:frame(eyesCry,legsA,'cry'),star:frame(eyesStar,legsA)};
function paint(cv,rows){const c=cv.getContext('2d');c.clearRect(0,0,20,24);rows.forEach((r,y)=>r.forEach((ch,x)=>{if(P[ch]){c.fillStyle=P[ch];c.fillRect(x,y,1,1)}}))}

const KEY='remnet-preferences-v1alien';
const st=document.getElementById('desktop'); if(!st) return;
const al=document.createElement('div'); al.id='alien'; al.setAttribute('role','img'); al.setAttribute('aria-label','デスクトップを歩く緑のエイリアン');
al.innerHTML='<div class="alien-bub" aria-hidden="true"></div><canvas width="20" height="24"></canvas>';
st.insertBefore(al, document.getElementById('windows'));
const cv=al.querySelector('canvas'), bub=al.querySelector('.alien-bub');
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const W=()=>st.clientWidth-80;
let nextPuff=0,x=Math.max(0,W()*0.6),tx=0,dir=1,mode='walk',t=0,until=0,jump=0,last=performance.now(),running=false,raf=0;
function pick(){tx=Math.random()*W()}
function act(m,ms,txt){mode=m;until=performance.now()+ms;bub.textContent=txt;bub.classList.add('on')}
function fx(cls,txt,dx,bottom,life){const h=document.createElement('span');h.className=cls;if(txt)h.textContent=txt;h.style.left=(x+dx)+'px';h.style.bottom=bottom+'px';st.insertBefore(h,document.getElementById('windows'));setTimeout(()=>h.remove(),life)}
al.addEventListener('click',e=>{e.stopPropagation();jump=1;fx('alien-heart','♥',30,120,1000);act('star',1200,'！')});
st.addEventListener('click',e=>{
  if(!running||e.target!==st&&e.target.id!=='icons'&&e.target.id!=='windows')return;
  const r=st.getBoundingClientRect();tx=Math.max(0,Math.min(e.clientX-r.left-40,W()));mode='walk';bub.classList.remove('on');
});
function tick(now){
  const dt=Math.min(50,now-last);last=now;t+=dt;
  let fr='walkA';
  if(mode==='walk'){
    const d=tx-x;
    if(Math.abs(d)<2){const r=Math.random();
      if(r<.42)act('sip',2200,'ちゅー🧃');
      else if(r<.56)act('smoke',3000,'ふぅ…');
      else if(r<.70)act('sleep',3200,'zzz…');
      else if(r<.80)act('cry',2200,'ぐすん');
      else{mode='idle';until=now+1500}}
    else{dir=Math.sign(d);x+=dir*Math.min(Math.abs(d),dt*0.06);fr=(Math.floor(t/180)%2)?'walkB':'walkA'}
  }else{
    fr=mode==='idle'?((now%2400)<150?'blink':'walkA'):mode;
    if(mode==='smoke'&&now>nextPuff){nextPuff=now+600;fx('alien-puff','',dir>0?66:6,100,1600)}
    if(now>until){mode='walk';bub.classList.remove('on');pick()}
  }
  if(jump){jump+=dt;if(jump>400)jump=0}
  const jy=jump?Math.sin(jump/400*Math.PI)*28:(mode==='walk'&&fr==='walkB'?2:0);
  al.style.transform=`translate(${x}px,${-jy}px)`;
  cv.style.transform=`scaleX(${-dir})`;
  paint(cv,F[fr]);
  raf=requestAnimationFrame(tick);
}
function set(show){
  try{localStorage.setItem(KEY,JSON.stringify(!!show))}catch{}
  al.hidden=!show;cancelAnimationFrame(raf);running=false;
  if(!show)return;
  al.style.transform=`translate(${x}px,0)`;paint(cv,F.walkA);
  if(!still){running=true;pick();last=performance.now();raf=requestAnimationFrame(tick)}
}
let show=true;try{show=JSON.parse(localStorage.getItem(KEY))??true}catch{}
set(show);
addEventListener('resize',()=>{if(x>W()){x=Math.max(0,W());pick()}});
window.REMNET_ALIEN={set,get shown(){return !al.hidden}};
})();
