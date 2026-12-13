const F=[31,62,125,250,500,1000,2000,4000,8000,16000];
const P={Flat:[0,0,0,0,0,0,0,0,0,0],'Bass Boost':[6,5,4,2,0,0,0,0,0,0],'Deep Bass':[8,7,4,1,0,-1,-1,0,0,0],Pop:[-1,0,2,3,3,2,0,0,1,1],Rock:[4,3,2,0,-1,0,2,3,3,3],Jazz:[3,2,1,2,-1,-1,0,1,2,3],Classical:[3,2,1,0,0,0,-1,0,2,3],Vocal:[-3,-2,-1,1,3,4,3,2,0,-1],Gaming:[3,3,1,-1,0,1,3,4,3,2],Cinema:[5,4,2,0,0,1,2,2,3,3]};
const MAX=[5,4,2,0,0,1,2,3,3,2];
const DEF={g:P.Flat,p:'Flat',v:100,b:0,m:false,max:false,prev:null,c:{}};
let S={...DEF};try{S={...DEF,...JSON.parse(localStorage.getItem('aghani-eq'))}}catch(e){}
let ctx,N,last='لسه مفيش';
function chain(c,src){
  const pre=c.createGain(),fs=F.map((f,i)=>{const n=c.createBiquadFilter();n.type=i==0?'lowshelf':i==9?'highshelf':'peaking';n.frequency.value=f;n.Q.value=1.4;return n});
  const comp=c.createDynamicsCompressor(),lim=c.createDynamicsCompressor(),pan=c.createStereoPanner?c.createStereoPanner():c.createGain(),vol=c.createGain();
  [src,pre,...fs,comp,lim,pan,vol,c.destination].reduce((a,b)=>(a.connect(b),b));
  return{pre,fs,comp,lim,pan,vol};
}
function tune(n,s){
  s.g.forEach((v,i)=>n.fs[i].gain.value=v);
  n.pre.gain.value=s.max?1:10**(-Math.max(0,...s.g)/40);
  const set=(d,t,r,k)=>{d.threshold.value=t;d.ratio.value=r;d.knee.value=k;d.attack.value=.003;d.release.value=.2};
  s.max?set(n.comp,-18,4,6):set(n.comp,-1,20,0);
  s.max?set(n.lim,-2,20,0):set(n.lim,0,1,0);
  if(n.pan.pan)n.pan.pan.value=s.b/100;
  n.vol.gain.value=s.m?0:s.v/100*(s.max?.9:1);
}
function init(){
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return toast('المتصفح ده مش بيدعم المعادل');
  if(!ctx){ctx=new AC();N=chain(ctx,ctx.createMediaElementSource(audio));tune(N,S)}
  ctx.resume();
}
function save(){try{localStorage.setItem('aghani-eq',JSON.stringify(S))}catch(e){toast('معرفتش أحفظ الإعدادات')}if(N)tune(N,S)}
const changed=()=>S.max||S.m||S.v!=100||S.b||S.g.some(x=>x);
audio.addEventListener('play',()=>{if(ctx||changed())init()});
addEventListener('pointerdown',()=>ctx&&ctx.resume());
function preset(name,g){init();Object.assign(S,{p:name,g:[...g],max:false});save();draw()}
function toggleMax(){init();if(S.max)Object.assign(S,S.prev,{max:false});else Object.assign(S,{prev:{g:S.g,p:S.p},g:[...MAX],p:'MAX POWER',max:true});save();draw()}
const row=(label,id,min,max,val,out)=>`<label class="row"><span>${label}</span><input type="range" data-k="${id}" min="${min}" max="${max}" value="${val}" aria-label="${label}"><output>${out}</output></label>`;
const db=v=>(v>0?'+':'')+v+'dB',bal=v=>v==0?'وسط':(v<0?'L ':'R ')+Math.abs(v);
function draw(){
  const e=$('#eqp');if(!e)return;const y=e.scrollTop;
  const btn=(n,a,on)=>`<button class="${on?'on':''}" aria-pressed="${!!on}" ${a}>${n}</button>`;
  e.innerHTML=`<div><div class="fl"><button data-x>→ رجوع</button><h2>🎧 التحكم في الإيربودز</h2></div>
  <button id="max" class="${S.max?'on':''}" aria-pressed="${S.max}">⚡ أعلى صوت ${S.max?'(شغال)':''}</button>
  <section><h3>الأوضاع الجاهزة</h3><div class="fl">${Object.keys(P).map(n=>btn(n,`data-p="${n}"`,S.p===n)).join('')}</div></section>
  <section><h3>معادل 10 نطاقات</h3>${F.map((f,i)=>row(f<1000?f+'Hz':f/1000+'kHz',i,-12,12,S.g[i],db(S.g[i]))).join('')}<button data-p="Flat">تصفير المعادل</button></section>
  <section><h3>الصوت والتوازن</h3>${row('الصوت','v',0,100,S.v,S.v+'%')}${row('L / R','b',-100,100,S.b,bal(S.b))}<div class="fl">${btn(S.m?'🔇 مكتوم':'🔊 كتم','data-m',S.m)}<button data-r>رجّع الافتراضي</button></div></section>
  <section><h3>إعداداتي</h3><div class="fl"><input class="txt" id="cn" maxlength="20" placeholder="اسم الإعداد"><button data-s>احفظ</button></div><p>للتعديل: اختاره، غيّر، واحفظ بنفس الاسم.</p>${Object.keys(S.c).map(n=>`<div class="fl" style="margin-top:8px">${btn(esc(n),`data-c="${esc(n)}" style="flex:1"`,S.p===n)}<button data-d="${esc(n)}" aria-label="امسح">🗑️</button></div>`).join('')}</section>
  <section><h3>الإيربودز واللمس</h3><p>وصّلها من إعدادات البلوتوث. المتصفح مش بيقدر يعرف حالة الاتصال أو نوعه، فمش هنعرض «متصل» من غير دليل.</p>
  <p><b>آخر أمر وصل من أزرار الوسائط: <span id="last">${last}</span></b></p><p>شغّل أغنية والمس السماعة: لو الأمر ظهر هنا يبقى مدعوم. تغيير وظيفة اللمس نفسها بيكون من إعدادات الموبايل أو تطبيق الشركة.</p></section></div>`;
  if(S.p)$('#cn').value=S.c[S.p]?S.p:'';
  e.scrollTop=y;
}
function openEQ(){
  if($('#eqp'))return;init();
  const e=document.createElement('div');e.id='eqp';document.body.append(e);document.body.classList.add('lock');draw();
  const close=()=>{e.remove();document.body.classList.remove('lock');removeEventListener('popstate',close)};
  history.pushState({eq:1},'');addEventListener('popstate',close);
  e.oninput=ev=>{const t=ev.target,k=t.dataset.k;if(k==null)return;const v=+t.value,o=t.nextElementSibling;
    if(k==='v'){S.v=v;o.value=v+'%'}else if(k==='b'){S.b=v;o.value=bal(v)}else{S.g=[...S.g];S.g[k]=v;S.p='';o.value=db(v)}save()};
  e.onchange=ev=>{if(ev.target.dataset.k>=0)draw()};
  e.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;const d=b.dataset;
    if('x' in d)history.back();
    else if(b.id==='max')toggleMax();
    else if(d.p)preset(d.p,P[d.p]);
    else if(d.c)preset(d.c,S.c[d.c]);
    else if('m' in d){S.m=!S.m;save();draw()}
    else if('r' in d){Object.assign(S,DEF,{c:S.c});save();draw()}
    else if('s' in d){const n=$('#cn').value.trim();if(!n)return toast('اكتب اسم الأول');S.c={...S.c,[n]:[...S.g]};S.p=n;save();draw();toast('اتحفظ ✅')}
    else if(d.d&&confirm('تمسح الإعداد ده؟')){delete S.c[d.d];save();draw()}
  };
}
if('mediaSession' in navigator)for(const[a,t,f]of[['play','تشغيل',()=>audio.play()],['pause','إيقاف',()=>audio.pause()],['nexttrack','التالي',()=>step(1)],['previoustrack','السابق',()=>step(-1)]])
  try{navigator.mediaSession.setActionHandler(a,()=>{last=t;const l=$('#last');if(l)l.textContent=t;f()})}catch(e){}
