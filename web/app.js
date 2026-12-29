const REPO='JH-TT1/revision-tank',RAW='https://raw.githubusercontent.com/'+REPO+'/main/content/';
const N=window.Native||null;
/* Storage: a private file on the phone, or localStorage when previewed in a browser. */
const store={get:k=>{try{return N?N.load(k):localStorage.getItem('rt-'+k)||''}catch(e){return ''}},set:(k,v)=>{try{if(N)return N.save(k,v);localStorage.setItem('rt-'+k,v);return true}catch(e){return false}}};
const parse=t=>{try{return JSON.parse(t)}catch(e){return null}};
const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plural=(n,w)=>n+' '+w+(n===1?'':'s'),num=n=>Number(n).toLocaleString('en-GB');
const nice=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'long'});
let S,packs=[],view=null,sess=null,sessBack=null,update=null,fresh=false,toastT,welcome=null;

/* ---------- loading and saving ---------- */
function loadState(){
 const raw=store.get('progress'),a=parse(raw);
 if(Core.checkState(a)){S=a;return}
 const b=parse(store.get('progress-prev'));
 if(raw)store.set('progress-damaged',raw);
 S=Core.checkState(b)?b:Core.freshState();
 if(raw)setTimeout(()=>toast(Core.checkState(b)?'Your progress file was damaged, so yesterday\'s copy was restored.':'Your progress file could not be read. Restore a backup from Settings.'),400);
}
let saveFailed=false;
function save(){
 const d=Core.day();
 if(S.settings.copied!==d){const old=store.get('progress');if(Core.checkState(parse(old)))store.set('progress-prev',old);S.settings.copied=d}
 if(!store.set('progress',JSON.stringify(S))&&!saveFailed){saveFailed=true;toast('Progress could not be saved. Check that your phone has free storage.')}
}
function loadPacks(){
 const by={};
 for(const p of window.BUNDLED||[])by[p.id]=p;
 for(const id of parse(store.get('pack-list'))||[]){const p=parse(store.get('pack-'+id));if(p&&!Core.checkPack(p)&&(!by[id]||p.version>by[id].version))by[id]=p}
 packs=Object.values(by).sort((a,b)=>(b.year||0)-(a.year||0)||(b.term||0)-(a.term||0)||String(a.exam||'9').localeCompare(b.exam||'9')||a.title.localeCompare(b.title));
 const d=Core.day();for(const p of packs)Core.markStages(S,p,d);
}
function installPack(p){
 const e=Core.checkPack(p);if(e)return e;
 const list=parse(store.get('pack-list'))||[];
 if(!store.set('pack-'+p.id,JSON.stringify(p)))return 'The pack could not be saved.';
 if(!list.includes(p.id))store.set('pack-list',JSON.stringify([...list,p.id]));
 return '';
}

/* tank and streak: set up the first time, then catch up on the days since the app was last opened */
function openTank(){
 const d=Core.day(),xp=Econ.ready(S,d);if(xp!==false)welcome=xp;Econ.mend(S,d);
 const r=Econ.roll(S,d);save();
 if(r.lost)setTimeout(()=>toast(`Your ${r.lost}-day streak has ended${r.back?` and the plants lost ${plural(r.back,'day')} of growth`:''}. Your animals are all still here.`),600);
 else if(r.back)setTimeout(()=>toast(`The plants lost ${plural(r.back,'day')} of growth while you were away. Reach a goal to grow them again.`),600);
 else if(r.froze)setTimeout(()=>toast(`${r.froze===1?'A streak freeze':r.froze+' streak freezes'} covered the ${r.froze===1?'day':'days'} you missed.`),600);
}

/* ---------- updates ---------- */
async function sha(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function fetchText(u){const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);try{const r=await fetch(u,{cache:'no-store',signal:c.signal});if(!r.ok)throw Error(r.status);return await r.text()}finally{clearTimeout(t)}}
async function checkUpdates(manual){
 const now=Date.now();if(!manual&&now-(S.settings.checked||0)<6*36e5)return;
 let got=[],web=false;
 try{
  const m=parse(await fetchText(RAW+'manifest.json?t='+now));if(!m||!Array.isArray(m.packs))throw Error('manifest');
  for(const x of m.packs){
   const have=packs.find(p=>p.id===x.id);if(have&&have.version>=x.version)continue;
   const t=await fetchText(RAW+x.path+'?v='+x.version+'-'+x.sha256.slice(0,8));if(await sha(t)!==x.sha256)continue;
   const p=parse(t);if(p&&p.id===x.id&&!installPack(p))got.push(have?p.title+' updated':p.title+' added');
  }
  if(N&&m.web.version>N.webVersion()&&m.web.minShell<=N.shell()){
   const t=await fetchText(RAW+m.web.path+'?v='+m.web.version+'-'+m.web.sha256.slice(0,8));if(await sha(t)===m.web.sha256)web=N.installWeb(m.web.version,t,m.web.sha256);
  }
  S.settings.checked=now;save();
 }catch(e){if(manual)toast('Could not reach GitHub. Check your connection and try again.');return}
 if(N)try{const r=parse(await fetchText('https://api.github.com/repos/'+REPO+'/releases/latest')),v=r&&/^v(\d+)$/.exec(r.tag_name);if(v&&+v[1]>N.shell())update={kind:'apk',name:r.name||r.tag_name,url:'https://github.com/'+REPO+'/releases/latest'}}catch(e){}
 if(web)fresh=true; /* new screens are stored and load on the next start, whether or not there is also a new APK */
 if(got.length)loadPacks();
 if(!sess&&!S.study&&(got.length||update||fresh)&&view)view();
 if(got.length)toast(got.join('. ')+'.');else if(manual)toast(update||fresh?'An update is ready.':'Everything is up to date.');
}
function updateNote(){
 return (fresh?`<div class="note"><p>A small update is ready. Restarting takes a second and keeps your progress.</p><button class="btn" data-a="restart">Restart now</button></div>`:'')+(update?`<div class="note"><p>${esc(update.name)} is ready. Export a backup first, then download it and tap Update.</p><button class="btn quiet" data-a="backup">Export a backup</button><button class="btn" data-a="apk">Download the update</button></div>`:'');
}

/* ---------- light and dark ---------- */
const BAR={light:['#ffffff','#0b6b7c'],dark:['#12191d','#0f4a56']};let light=null;
function theme(){
 const m=S.settings.theme||'auto',dark=m==='dark'||m==='auto'&&(N&&N.night?N.night():matchMedia('(prefers-color-scheme: dark)').matches),k=dark?'dark':'light',room=View.ROOM[+!dark],c=document.body.classList;document.documentElement.dataset.theme=k;
 /* the phone's own bars take the colour of the page behind them */
 if(N&&N.bars){const[page,head]=BAR[k],top=c.contains('drill')&&!c.contains('done')?head:c.contains('tankpage')||c.contains('studying')?room:page;N.bars(top,c.contains('studying')||c.contains('bare')?room:page,!dark&&top!==head,!dark)}
 if(light!==!dark){const first=light===null;light=!dark;if(!first)pictures()}if(tv)tv.light(light)
}
window.onNight=()=>theme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>theme());

/* ---------- formulas ---------- */
const mathCache=new Map();
function ktex(t,big){try{return katex.renderToString((big?'\\displaystyle ':'')+t,{throwOnError:false,strict:false})}catch(e){return null}}
/* words stay as words; the formulas inside them are typeset */
function setMath(src,big){
 return src.split(/(\$[^$]*\$[.,;:?!)]*)/).map(q=>{if(!q.startsWith('$'))return esc(q);const m=/^\$([^$]*)\$(.*)$/.exec(q),t=m[1],h=ktex(t,big);if(h===null)return esc(m[1]+m[2]);return m[2]&&t.length<60?`<span class="keep">${h}${esc(m[2])}</span>`:h+esc(m[2])}).join('');
}
function M(t,big){t=String(t||'');const k=(big?'!':'')+t;let h=mathCache.get(k);if(h===undefined){try{h=setMath(Tex.mixed(t),big)}catch(e){h=esc(t)}mathCache.set(k,h)}return h}
/* the hint, with some symbols left as empty boxes */
const hint=a=>setMath(Tex.gaps(a,Core.mask).src,true);
/* long formulas shrink a little to fit, then scroll sideways */
function fit(){app.querySelectorAll('.fit').forEach(e=>{e.style.fontSize='';const w=e.scrollWidth,c=e.clientWidth;if(w>c+1){const z=parseFloat(getComputedStyle(e).fontSize);e.style.fontSize=Math.max(z*.66,z*c/w*.98)+'px'}})}

/* ---------- shared bits ---------- */
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>e.style.display='none',5000)}
const ICON={revise:'M11 6C9 4.4 6 4 3 4.4V17c3-.4 6 0 8 1.6 2-1.6 5-2 8-1.6V4.400C16 4 13 4.400 11 6zM11 6v12.600',tank:'M2.500 11C5 7.200 8 6 11 6c3 0 5 2 6.500 4l3-2.600v7.200l-3-2.600c-1.500 2-3.500 4-6.500 4-3 0-6-1.200-8.500-5zM7 10h.01',shop:'M4 8h14l-1 10.500H5zM7.500 8V6.500a3.500 3.500 0 0 1 7 0V8',gear:'M3 6h9M16 6h3M3 11h3M10 11h9M3 16h8M15 16h4M14 4v4M8 9v4M13 14v4',close:'M5 5l12 12M17 5L5 17',back:'M13 5l-6 6 6 6',reset:'M4.500 11a6.500 6.500 0 1 0 2-4.700M4 3.500v4h4',key:'M14 3a5 5 0 1 0 .01 0zM10.500 11.500L4 18M4 18h3.500M6.500 15.500L9 18M15 7h.01',flame:'M11 2.500c.500 3.500 5 5.500 5 10a5 5 0 0 1-10 0c0-2 1-3.200 2-4.200.300 1.200.900 1.900 1.700 2.200C9.500 7.500 9.800 5 11 2.500z',lock:'M5.500 10h11v8.500h-11zM8 10V7a3 3 0 0 1 6 0v3',eye:'M2 11c2.400-4 5.400-6 9-6s6.600 2 9 6c-2.400 4-5.400 6-9 6s-6.600-2-9-6zM11 8.200a2.800 2.800 0 1 0 .01 0z',eyeoff:'M2 9c2.400 4 5.400 6 9 6s6.600-2 9-6M11 15v3.200M5.800 13.500L4 16.200M16.200 13.500L18 16.200',down:'M5 8.500l6 6 6-6',up:'M5 13.500l6-6 6 6',play:'M8.500 6.500v9l7-4.500z',clock:'M11 3a8 8 0 1 0 .01 0zM11 6.500V11l3 2'};
const icon=(k,c='')=>`<svg class="i ${c}" viewBox="0 0 22 22" aria-hidden="true"><path d="${ICON[k]}"/></svg>`,go_='<span class="play">'+icon('play')+'</span>';
function nav(tab){$('#nav').hidden=!tab;$('#nav').innerHTML=tab?[['revise','Revise'],['tank','Tank'],['shop','Shop']].map(([k,n])=>`<button data-n="${k}" ${k===tab?'aria-current="page"':''}>${icon(k)}${n}</button>`).join(''):'';$('#nav').querySelectorAll('button').forEach(b=>b.onclick=()=>({revise:home,tank:tankScreen,shop:shop})[b.dataset.n]())}
function show(html,fn,o={}){document.body.className=(o.drill?'drill ':'')+(o.cls||'');app.innerHTML=html;theme();view=o.drill?view:fn;nav(o.tab);const slot=$('#glass');if(slot)mount(slot,!!o.full);else if(tv)tv.stop();window.scrollTo(0,0);fit();pictures()}
const on=(map)=>app.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const f={...common,...map}[b.dataset.a];if(f)f(b.dataset.v,b)});
const common={home:()=>home(),settings:()=>settings(),goal:()=>goalScreen(),study:()=>studySetup(),shop:()=>shop(),tank:()=>tankScreen(),apk:()=>openUrl(update.url),restart:()=>N.restart(),backup:()=>exportBackup()};
const openUrl=u=>N?N.openUrl(u):window.open(u,'_blank','noopener');
const tierName=(p,k)=>(p.tiers&&p.tiers[k])||Core.TIERS[k];
const stagesHtml=p=>{const m=Core.mod(S,p.id);return Core.STAGES.map(([k,n])=>`<span class="${m.stages[k]?'on':''}">${m.stages[k]?'✓ ':''}${n}</span>`).join('')};
/* today's cards for a module, once its exam is near enough for the number to mean something */
const NEAR=30;
function dayPlan(p){const d=Core.day(),e=Core.examOf(S,p),n=e?Core.daysBetween(d,e):0;return n>1&&n<=NEAR?Core.quota(S,p,d):null}
/* the other cards, which only have to be seen before the exam */
function seePlan(p){const d=Core.day(),e=Core.examOf(S,p),n=e?Core.daysBetween(d,e):0;return n>0&&n<=NEAR?Core.seeQuota(S,p,d):null}
const word=p=>p.cards.some(c=>c.essential)?'essential':'card';
const fill=(q,label)=>`<span class="meter ${q.done>=q.need?'full':''}" role="img" aria-label="${label}"><i style="width:${Math.min(100,q.done/q.need*100)}%"></i></span>`;
function planBar(p){const q=dayPlan(p);if(!q)return '';const t=q.done>=q.need?`<span class="met">✓ Enough for today</span>, ${plural(q.done,word(p))} mastered`:`${q.done} of ${plural(q.need,word(p))} mastered today`;return `<span class="plan"><span class="small">${t}</span>${fill(q,`${q.done} of ${q.need} mastered today`)}</span>`}
/* every module with an exam coming, together. Extra cards in one do not make up for another */
function planAll(){
 const l=packs.filter(p=>!Core.mod(S,p.id).archived).map(dayPlan).filter(Boolean);if(!l.length)return '';
 const q={need:l.reduce((a,x)=>a+x.need,0),done:l.reduce((a,x)=>a+Math.min(x.need,x.done),0)},met=q.done>=q.need;
 return `<div class="goal plans"><span>${met?`<span class="met">✓ Enough mastered today</span> for ${l.length===1?'your exam':'every exam'}`:`${q.done} of ${q.need} essential cards mastered today`}</span>${fill(q,`${q.done} of ${q.need} essential cards mastered today`)}</div>`;
}
/* after a session: only the modules it was about, to help decide whether to do another */
function planAfter(cards){
 return [...new Set(cards.map(c=>packOf(c.id)))].map(p=>{const q=dayPlan(p);if(!q)return '';const met=q.done>=q.need,n=`${q.done} of ${plural(q.need,word(p))} mastered today`;
  return `<div class="goal plans"><span class="row"><b>${esc(p.title)}</b><span class="${met?'met':'mut'}">${met?'✓ Enough for today':`${q.need-q.done} to go`}</span></span>${fill(q,esc(p.title)+': '+n)}<span class="mut small">${n}</span></div>`}).join('');
}
function examText(p){const e=Core.examOf(S,p);if(!e)return plural(p.cards.length,'card');const n=Core.daysBetween(Core.day(),e);return n>1?`Exam in ${n} days${dayPlan(p)?`, ${plural(dayPlan(p).need-dayPlan(p).slipped,word(p))} a day to master`:''}`:n===1?'Exam tomorrow':n===0?'Exam today':'Exam done'}
/* green strong, amber learning, red weak, grey new */
const KINDS=[['strong','strong'],['learning','learning'],['weak','weak'],['new','new']];
const seg=t=>`<span class="seg" role="img" aria-label="${KINDS.map(([k,n])=>t[k]+' '+n).join(', ')}">${KINDS.map(([k])=>t[k]?`<i class="${k}" style="flex-grow:${t[k]}"></i>`:'').join('')}</span>`;
const keyText=t=>KINDS.filter(([k])=>t[k]).map(([k,n])=>`<span class="k ${k}">${t[k]} ${n}</span>`).join('');
/* a ring of the same four colours, with words in the middle */
function ring(t,size,w,mid=''){const R=(size-w)/2,C=2*Math.PI*R;let at=0;const parts=KINDS.slice(0,3).filter(([k])=>t[k]).map(([k])=>{const n=t[k]/t.total*C,o=`<circle class="${k}" cx="${size/2}" cy="${size/2}" r="${R}" stroke-dasharray="${Math.max(1,n-(n<C-1?1.5:0))} ${C}" stroke-dashoffset="${-at}"/>`;at+=n;return o}).join('');
 return `<span class="ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}" role="img" aria-label="${KINDS.map(([k,n])=>t[k]+' '+n).join(', ')}"><g fill="none" stroke-width="${w}"><circle class="new" cx="${size/2}" cy="${size/2}" r="${R}"/><g transform="rotate(-90 ${size/2} ${size/2})">${parts}</g></g></svg>${mid?`<span class="mid">${mid}</span>`:''}</span>`}
const purse=()=>`<span class="purse">${num(Econ.balance(S))} XP</span>`,held=()=>`<span class="end purses"><span class="purse" aria-label="${plural(Econ.tokens(S),'unlock token')}">${Econ.tokens(S)}${icon('key')}</span>${purse()}</span>`;
const HOW=`You get one for every ${Econ.EVERY} cards you master, every ${Econ.HOURS/60} hours of study timer, each module stage, every ${Econ.WEEK} days of a streak and every ${Econ.KEEP} reviews answered when they are due.`;
/* what a challenge asks for, and how far along it is */
const NEEDS={streak:n=>`a ${n}-day streak`,kept:n=>`${num(n)} reviews answered right when due`,hours:n=>`${n} hours of study timer`,modules:n=>n===1?'every card in a module mastered':`every card in ${n} modules mastered`};
const HAVE={streak:h=>`best streak ${plural(h,'day')}`,kept:h=>`${num(h)} so far`,hours:h=>`${plural(h,'hour')} so far`,modules:h=>`${h} so far`};

/* ---------- the tank ---------- one canvas, moved to whichever screen shows it */
let tv=null,tvCanvas=null,tvKey='',tvFull=false,noGl=false;
function mount(slot,full){
 tvFull=full;if(noGl){slot.innerHTML='<p class="mut nogl">This phone cannot draw the tank. Your animals and XP are still being counted.</p>';return}
 if(!tv||!tvCanvas){
  tvCanvas=document.createElement('canvas');tvCanvas.setAttribute('role','img');tvCanvas.setAttribute('aria-label','Your aquarium');
  tvCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(tv)tv.stop();tv=tvCanvas=null;tvKey='';setTimeout(()=>{const s=$('#glass');if(s&&!document.hidden){s.innerHTML='';mount(s,tvFull)}},400)});
  try{tv=View.tank(tvCanvas,{insets:()=>tvFull?{t:S.tank.tanks.length>1?104:56,b:$('#sheet')&&!$('#sheet').hidden?6:clear?20:64}:{t:26,b:4},onSelect:s=>{if(view===tankScreen)sheet(s)},onMove:a=>{const b=$('#reset');if(b)b.hidden=!a}})}catch(e){tv=null}
  if(!tv){noGl=true;return mount(slot,full)}
 }
 tv.light(light);slot.appendChild(tvCanvas);tvCanvas.style.pointerEvents=full?'auto':'none';if(!full)tv.reset();
 const g=Econ.growth(S),st=Econ.stock(S),bed=Econ.bed(S),key=JSON.stringify([g,st,bed]);
 const go=()=>{if(!tv||!slot.isConnected)return;slot.classList.remove('filling');if(key!==tvKey){const T=Scene.make(g),q=Sim.make(T,st);for(let i=0;i<60;i++)q.step(1/30);tv.load(T,q,bed);if($('#study'))tv.study(true);tvKey=key}tv.start()};
 if(tv.study)tv.study(!!$('#study'));if(key===tvKey)go();else{tv.stop();slot.classList.add('filling');setTimeout(go,S.tank.at>2?350:90)}
}
/* a line of help over the tank that fades by itself */
let tipped=false,sayT;function say(t,ms){const e=$('#tapme');e.textContent=t;e.classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>e.classList.remove('on'),ms)}
function tankScreen(){
 sess=null;const st=Econ.stock(S),n=st.reduce((a,q)=>a+q.n,0);
 show(`<div id="glass" class="full"></div><div class="over top"><h1>${tankName()}</h1><button class="count" id="count" aria-expanded="false" aria-controls="list" aria-label="${plural(n,'animal')}, show the list">${n}${icon('tank')}</button></div>${S.tank.tanks.length>1?`<div class="over pick">${tankChips()}</div>`:''}
 <div class="over low"><p class="mut small" id="tapme"></p><div class="acts" id="acts" role="group" aria-label="Sand">${View.BEDS.map((b,i)=>`<button class="sw" data-b="${i}" aria-label="${b.name}" aria-pressed="${i===Econ.bed(S)}"><i style="background:${b.top}"></i></button>`).join('')}</div></div><button class="ib" id="eye"></button><section id="list" hidden aria-label="In this tank"></section><section id="sheet" hidden aria-live="polite"></section><button class="ib" id="reset" aria-label="Show the whole tank" hidden>${icon('reset')}</button>`,tankScreen,{tab:'tank',full:true,cls:'tankpage'});
 app.querySelectorAll('.sw').forEach(q=>q.onclick=()=>{const b=+q.dataset.b;say(View.BEDS[b].name,2500);if(b===Econ.bed(S))return;Econ.setBed(S,b);save();app.querySelectorAll('.sw').forEach(x=>x.setAttribute('aria-pressed',x===q));mount($('#glass'),true)});
 if(!tipped){tipped=true;say('Tap an animal or a plant to meet it. Drag to turn, pinch to zoom.',6000)}
 $('#count').onclick=()=>roster($('#list').hidden);$('#glass').addEventListener('pointerdown',e=>{if(roster(false))e.stopPropagation()},true);
 eye();$('#eye').onclick=()=>bare(!clear);
 $('#reset').onclick=()=>{tv&&tv.reset();$('#reset').hidden=true};on({visit:i=>{Econ.visit(S,+i);save();tankScreen()}});
}
/* who lives here: one row for each species. Pressing a row goes and finds one of them */
function roster(open){
 const e=$('#list');if(!e||e.hidden===!open)return false;e.hidden=!open;$('#count').setAttribute('aria-expanded',open);if(!open)return true;
 const by={};for(const q of Econ.stock(S))(by[q.kind]=by[q.kind]||[]).push(q);const sum=l=>l.reduce((a,q)=>a+q.n,0),rows=Object.entries(by).sort((a,b)=>sum(b[1])-sum(a[1]));
 e.innerHTML=rows.length?rows.map(([k,l])=>`<button class="lives" data-k2="${k}">${pic(k,l[0].form,64,44)}<span><b>${esc(kindName(k))}</b>${formsOf(k).length>1?`<span class="mut small">${esc(l.map(q=>`${l.length>1?q.n+' ':''}${(formsOf(k)[q.form].form||'').toLowerCase()}`).join(', '))}</span>`:''}</span><b class="n">${sum(l)}</b></button>`).join(''):'<p class="mut">Nobody lives here yet. You can move animals in from the shop.</p>';
 e.querySelectorAll('[data-k2]').forEach(b=>b.onclick=()=>{const l=tv&&tv.sim?tv.sim.all.filter(f=>f.kind===b.dataset.k2):[];roster(false);if(l.length)tv.select({animal:l[Math.floor(Math.random()*l.length)]})});pictures();return true}
/* only the tank on the screen. It stays that way while you meet the animals, until the eye is pressed again */
let clear=false;
function bare(on){if(view!==tankScreen||clear===on)return false;clear=on;roster(false);eye();const e=$('#sheet');if(!e.hidden)$('#glass').style.bottom=innerHeight-e.offsetTop+'px';return true}
function eye(){document.body.classList.toggle('bare',clear);const b=$('#eye');b.innerHTML=icon(clear?'eyeoff':'eye');b.setAttribute('aria-label',clear?'Show buttons':'Hide buttons');theme()}
/* a card can be folded down to its name, and stays folded for the next animal */
let folded=false;
function fold(){const e=$('#sheet'),b=$('#mini');e.classList.toggle('mini',folded);b.innerHTML=icon(folded?'up':'down');b.setAttribute('aria-label',folded?'Show the description':'Hide the description');b.onclick=()=>{folded=!folded;fold()};e.scrollTop=0;/* the canvas ends where the card starts */$('#glass').style.bottom=innerHeight-e.offsetTop+'px'}
function sheet(s){
 const e=$('#sheet');if(!e)return;$('.over.low').hidden=!!s;$('.over.top').hidden=!!s;if($('.over.pick'))$('.over.pick').hidden=!!s;$('#reset').hidden=true;e.hidden=!s;roster(false);const g=$('#glass');g.style.bottom='';if(!s)return;
 if(s.animal){const m=s.animal.m,k=m.id,b=bio(m);e.innerHTML=`<div class="sh"><div><h2>${esc(m.name)}</h2><p class="mut"><i>${esc(m.latin)}</i>${m.form?', '+esc(m.form.toLowerCase()):''}</p></div><span class="end"><button class="ib" id="mini"></button><button class="ib" id="shut" aria-label="Close">${icon('close')}</button></span></div><p>${esc(b.text)}</p>${facts(b,m.form)}<button class="btn quiet" id="more">Colours and numbers</button>`;$('#more').onclick=()=>species(k,Models.out[k].all.findIndex(q=>q.form===m.form))}
 else{const p=Scene.PLANTS[s.plant];e.innerHTML=`<div class="sh"><div><h2>${esc(p[0])}</h2><p class="mut"><i>${esc(p[1])}</i></p></div><span class="end"><button class="ib" id="mini"></button><button class="ib" id="shut" aria-label="Close">${icon('close')}</button></span></div><p>${esc(p[2])}</p>`}
 $('#shut').onclick=()=>tv.reset();fold();
}
const tankName=(i=S.tank.at)=>Scene.SIZES[i].name,tankChips=(a='visit')=>S.tank.tanks.map((_,i)=>`<button data-a="${a}" data-v="${i}" aria-pressed="${i===S.tank.at}">${tankName(i).replace(' tank','')}</button>`).join('');
/* a colour form that is really another species, or has its own story, says so in Bios */
const bio=m=>({...Bios[m.id],...(Bios[m.id].forms||{})[m.form]}),kindName=k=>Models.out[k].kin||Models.out[k].name;
const facts=(b,form)=>`<dl class="facts"><dt>Home</dt><dd>${esc(b.home)}</dd><dt>Size</dt><dd>${esc((b.sizes||{})[form]||b.size)}</dd><dt>Lives</dt><dd>${esc(b.life)}</dd><dt>Eats</dt><dd>${esc(b.eats)}</dd></dl>`;
/* still pictures, drawn a few at a time so that scrolling stays smooth */
let picT;function pictures(){clearTimeout(picT);const l=[...app.querySelectorAll('canvas[data-k]')];const go=()=>{const c=l.shift();if(!c)return;if(c.isConnected&&!noGl)try{View.thumb(Models.out[c.dataset.k].all[+c.dataset.f],c,.45,light)}catch(e){}picT=setTimeout(go,8)};go()}
const pic=(k,f,w,h,cls='')=>`<canvas class="pic ${cls}" data-k="${k}" data-f="${f||0}" width="${w*2}" height="${h*2}" style="width:${w}px;height:${h}px" aria-hidden="true"></canvas>`;

/* ---------- shop ---------- */
const kinds=()=>Object.keys(Econ.SHOP),formsOf=k=>Models.out[k].all;
const countOf=(k,f)=>formsOf(k).reduce((n,_,i)=>n+f(S,k,i),0);
const roomBar=()=>{const r=Econ.room(S),most=Econ.TANKS[S.tank.at].room;return `<div class="roomy"><span class="meter"><i style="width:${Math.min(100,r/most*100)}%"></i></span><span class="mut small">${tankName()} is ${Math.round(r/most*100)} percent full</span></div>`};
function shop(){
 sess=null;const t=Econ.tokens(S),all=kinds().sort((a,b)=>Econ.price(a,0)-Econ.price(b,0)),open=all.filter(k=>S.tank.unlocked[k]),shut=all.filter(k=>!S.tank.unlocked[k]&&!Econ.challenge(k,0)),part=Econ.mastered(S)%Econ.EVERY;
 const row=k=>{const o=countOf(k,Econ.owned),s=countOf(k,Econ.swimming),un=S.tank.unlocked[k],nd=Econ.need(k);return `<button class="item ${un?'':'shut'}" data-a="kind" data-v="${k}">${pic(k,0,92,62)}<span><b>${esc(kindName(k))}</b><span class="mut small">${[un?(o?`<span class="nf" aria-label="${s} swimming">${s}${icon('tank')}</span>${o>s?` ${o-s} resting`:''}`:'None yet'):'',nd>Econ.size(S)?`Needs the ${tankName(nd).toLowerCase()}`:''].filter(Boolean).join(', ')}</span></span><span class="cost">${num(Econ.price(k,0))} XP</span></button>`};
 show(`<div class="bar"><h1>Shop</h1>${held()}</div>${upCard()}${roomBar()}
 ${shut.length?`<div class="tokens">${icon('key')}<span class="grow"><b>${t?`${plural(t,'token')} to spend on any locked species`:`${part} of ${Econ.EVERY} cards to your next token`}</b><span class="meter"><i style="width:${part/Econ.EVERY*100}%"></i></span><span class="mut small">${t?`${part} of ${Econ.EVERY} cards mastered towards the next.`:HOW}</span></span></div>`:''}
 <div class="items">${open.map(row).join('')}</div>${shut.length?`<h2 class="gap lk">${icon('lock')}Locked</h2><div class="items">${shut.map(row).join('')}</div>`:''}
 <h2 class="gap">Challenges</h2><p class="mut small">Rare forms, and one rare fish, that only come with a particular kind of effort.</p><div class="items">${Econ.CHALLENGES.map(c=>{const h=Econ.have(S,c.by),done=h>=c.n;return `<button class="item ${done?'':'shut'}" data-a="chal" data-v="${c.k}:${c.f}">${pic(c.k,c.f,92,62)}<span class="grow"><b>${esc(c.name)}</b><span class="mut small">${done?'Reached':`Needs ${NEEDS[c.by](c.n)}: ${HAVE[c.by](h)}`}</span>${done?'':`<span class="meter"><i style="width:${Math.min(100,h/c.n*100)}%"></i></span>`}</span></button>`}).join('')}</div>`,shop,{tab:'shop'});
 on({kind:k=>species(k),chal:v=>{const[k,f]=v.split(':');species(k,+f)},grow:()=>{const e=Econ.upgrade(S);if(e)return;save();toast(`Your ${tankName().toLowerCase()} is ready and everyone has moved in. The ${tankName(S.tank.at-1).toLowerCase()} is yours to restock.`);tankScreen()}});
}
/* the next tank up */
function upCard(){const n=Econ.nextTank(S);if(!n)return '';const bal=Econ.balance(S),news=kinds().filter(k=>Econ.need(k)===n.i).map(k=>kindName(k).toLowerCase());return `<section class="up"><div class="row"><h2>${tankName(n.i)}</h2><b class="cost">${num(n.price)} XP</b></div><p class="mut">${['','Half as big again, with more plants and stones.','Twice the room, with driftwood, stone and deep planting.','Built round the stump of a drowned tree that breaks the surface.','The largest of all, with a great stump and room for several giants.'][n.i]}${news.length?` Needed for ${news.length>3?news.slice(0,3).join(', ')+' and more':news.join(' and ')}.`:''} You keep your old tank.</p><span class="meter"><i style="width:${Math.min(100,bal/n.price*100)}%"></i></span><button class="btn" data-a="grow" ${bal<n.price?'disabled':''}>${bal<n.price?num(n.price-bal)+' XP to go':'Buy the '+tankName(n.i).toLowerCase()}</button></section>`}
function species(k,f){
 const F=formsOf(k),m=F[f=Math.max(0,f||0)],b=bio(m),un=S.tank.unlocked[k],wait=Econ.locked(S,k,f),cost=Econ.price(k,f),bal=Econ.balance(S),o=Econ.owned(S,k,f),s=Econ.shown(S,k,f),rest=Econ.resting(S,k,f),nd=Econ.need(k),self=()=>species(k,f),keep=()=>{const y=scrollY;self();window.scrollTo(0,y)};
 const sp=Econ.locked(S,k,0)&&Econ.challenge(k,0);
 const act=!un&&sp?`<p class="mut">This fish arrives with ${NEEDS[sp.by](sp.n)}: ${HAVE[sp.by](Econ.have(S,sp.by))}.</p>`
  :!un&&Econ.challenge(k,0)?`<button class="btn" data-a="unlock">Take it home</button>`
  :!un?(Econ.tokens(S)?`<button class="btn" data-a="unlock">${icon('key')}Unlock with a token</button>`:'<p class="mut">You need an unlock token. '+HOW+'</p>')
  :nd>Econ.size(S)?`<p class="mut">It needs the ${tankName(nd).toLowerCase()} or a larger one. You can buy tanks at the top of the shop.</p>`
  :wait?`<p class="mut">This form arrives with ${NEEDS[wait.by](wait.n)}: ${HAVE[wait.by](Econ.have(S,wait.by))}.</p>`
  :`<button class="btn" data-a="buy" ${bal<cost?'disabled':''}>Buy one for ${num(cost)} XP</button>${bal<cost?`<p class="mut small">${num(cost-bal)} XP to go.</p>`:''}`;
 show(`<div class="bar"><button class="ib back" data-a="shop" aria-label="Back to the shop">${icon('back')}</button>${held()}</div>${pic(k,f,320,190,'big')}
 <div class="stack wide"><div><h1>${esc(m.name)}</h1><p class="mut"><i>${esc(m.latin)}</i></p></div>
 ${F.length>1?`<div class="chips" role="group" aria-label="Colour">${F.map((q,i)=>`<button data-a="form" data-v="${i}" aria-pressed="${i===f}">${esc(q.form)}${Econ.owned(S,k,i)?' '+Econ.owned(S,k,i):''}</button>`).join('')}</div>`:''}
 <div class="stack">${act}</div>
 ${o?`${S.tank.tanks.length>1?`<div class="chips" role="group" aria-label="Tank">${tankChips()}</div>`:''}${nd>S.tank.at?`<p class="mut">The ${tankName().toLowerCase()} is too small for it.</p>`:`<div class="step"><span><b>${s}</b> in the ${tankName().toLowerCase()}<br><span class="mut small">You own ${o}${rest?`, ${rest} resting`:''}${o-s-rest?`, ${o-s-rest} in other tanks`:''}</span></span><button data-a="less" aria-label="One fewer in the tank" ${s?'':'disabled'}>−</button><button data-a="more" aria-label="One more in the tank" ${rest?'':'disabled'}>+</button></div>${roomBar()}`}`:''}
 <div class="group"><p>${esc(b.text)}</p>${facts(b,m.form)}<p class="mut small">${esc(m.does)}.</p></div></div>`,self,{tab:'shop'});
 on({visit:i=>{Econ.visit(S,+i);save();keep()},form:i=>species(k,+i),unlock:()=>{if(Econ.unlock(S,k,Core.day())){save();toast(`${m.name} unlocked. You can buy as many as you like.`);keep()}},
  buy:()=>{const e=Econ.buy(S,k,f);if(e)return;save();toast(Econ.shown(S,k,f)>s?`${m.name} added to the ${tankName().toLowerCase()}.`:Econ.resting(S,k,f)>rest?`${m.name} bought. It is resting until a tank has space.`:`${m.name} bought. It went to a tank with space for it.`);keep()},
  less:()=>{Econ.display(S,k,f,s-1);save();keep()},more:()=>{if(!Econ.display(S,k,f,s+1))toast('This tank is full. Take something else out first.');save();keep()}});
}

/* ---------- study timer ---------- */
let quietPref=true,awakePref=false,mins=25,studyT=0;
const toToken=()=>`${(S.tank.studied||0)%Econ.HOURS} of ${Econ.HOURS} minutes to your next token`;
const xpFor=()=>num(Math.round(mins*Econ.PER_MIN*Econ.boost(S)));
function studySetup(){
 const ok=!!(N&&N.study),can=ok&&N.canQuiet();if(S.settings.study)[mins,quietPref,awakePref]=S.settings.study;
 show(`<div class="bar"><button class="ib back" data-a="home" aria-label="Back">${icon('back')}</button></div><div class="stack wide"><div><h1>Study timer</h1><p class="mut">For work away from the app, such as past papers. Put the phone down and the tank keeps you company.</p></div>
 <div class="chips" role="group" aria-label="Minutes">${Econ.STUDY.map(n=>`<button data-a="mins" data-v="${n}" aria-pressed="${n===mins}">${n} min</button>`).join('')}</div>
 <div class="own"><label for="own"><b>Your own time</b><span class="mut small">${Econ.SHORT} to ${Econ.LONG} minutes. A 1 h 45 paper is 105.</span></label><button data-a="nudge" data-v="-1" aria-label="5 minutes less" ${mins<=Econ.SHORT?'disabled':''}>−</button><input id="own" type="text" inputmode="numeric" maxlength="3" value="${mins}"><button data-a="nudge" data-v="1" aria-label="5 minutes more" ${mins>=Econ.LONG?'disabled':''}>+</button></div>
 ${S.tank.tanks.length>1?`<div class="stack"><b>Tank to watch</b><div class="chips" role="group" aria-label="Tank">${tankChips()}</div></div>`:''}
 <div class="stack"><label class="tick"><input type="checkbox" id="quiet" ${quietPref&&can?'checked':''} ${ok?'':'disabled'}><span><b>Do Not Disturb</b><span class="mut small">Hides notifications. Music keeps playing.</span></span></label>
 <label class="tick"><input type="checkbox" id="awake" ${awakePref?'checked':''} ${ok?'':'disabled'}><span><b>Keep the screen on</b><span class="mut small">Otherwise the phone sleeps as usual and the timer carries on.</span></span></label></div>
 ${ok?'':`<div class="note"><p>Turning sideways, pinning the app and Do Not Disturb need version 1.6 of the app. The timer works without them.</p></div>`}
 <div class="stack"><button class="btn" data-a="begin">Start ${mins} minutes</button><p class="mut small">Finishing earns <span id="xpfor">${xpFor()}</span> XP and counts towards unlock tokens. It is kept separate from your daily goal, which counts right answers in the app. Leaving for other apps for more than a minute, or stopping early, earns nothing.</p></div>
 <div class="tokens">${icon('key')}<span class="grow"><b>${toToken()}</b><span class="meter"><i style="width:${(S.tank.studied||0)%Econ.HOURS/Econ.HOURS*100}%"></i></span></span></div></div>`,studySetup,{tab:'revise'});
 const keep=()=>{quietPref=$('#quiet').checked;awakePref=$('#awake').checked;S.settings.study=[mins,quietPref,awakePref];save()};
 $('#awake').onchange=keep;$('#quiet').onchange=e=>{keep();if(e.target.checked&&ok&&!N.canQuiet()){toast('Allow Revision Tank in the list, then come back.');N.askQuiet()}};
 const own=$('#own'),press=(a,v)=>app.querySelector(`[data-a=${a}][data-v="${v}"]`);
 /* changed in place: a redraw between touching a button and letting go would lose the tap */
 const pick=n=>{mins=Econ.length(n);S.settings.study=[mins,quietPref,awakePref];save();own.value=mins;app.querySelectorAll('[data-a=mins]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===mins));press('nudge',-1).disabled=mins<=Econ.SHORT;press('nudge',1).disabled=mins>=Econ.LONG;app.querySelector('[data-a=begin]').textContent=`Start ${mins} minutes`;$('#xpfor').textContent=xpFor()};
 /* a typed time is taken when the box is left, on Enter, or by pressing start */
 own.onfocus=()=>own.select();own.oninput=()=>{own.value=own.value.replace(/\D/g,'')};own.onchange=()=>pick(own.value||mins);own.onkeydown=e=>{if(e.key==='Enter')own.blur()};
 on({mins:pick,nudge:v=>pick(v>0?Math.floor(mins/5)*5+5:Math.ceil(mins/5)*5-5),visit:i=>{Econ.visit(S,+i);save();studySetup()},begin:()=>{if(own.value)mins=Econ.length(own.value);keep();Econ.begin(S,mins,Date.now());save();studying()}});
}
/* the whole tank, sideways, with nothing to press except the way out */
function studying(){
 if(N&&N.study)N.study(true,quietPref,awakePref);Econ.visit(S,S.study.at);
 show(`<div id="study"><div id="glass" class="full"></div><div class="clock" id="clock" role="timer"></div><button id="end">Hold to stop early</button></div>`,studying,{cls:'studying'});
 const e=$('#end');let h=0;const off=()=>{clearTimeout(h);e.classList.remove('held')};
 e.onpointerdown=()=>{e.classList.add('held');h=setTimeout(()=>{Econ.stop(S);save();studyEnd({done:false,why:'stopped'})},1800)};e.onpointerup=e.onpointerleave=e.onpointercancel=off;e.oncontextmenu=v=>v.preventDefault();
 clearInterval(studyT);studyT=setInterval(studyTick,1000);studyTick();
}
function studyTick(){
 if(!S.study){clearInterval(studyT);return}if(document.hidden)return;
 const r=Econ.check(S,Date.now(),N&&N.away?N.away():0,Core.day());if(r){save();return studyEnd(r)}
 const t=Math.ceil(Econ.left(S,Date.now())/1000),c=$('#clock');if(c)c.textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
}
function studyEnd(r){
 clearInterval(studyT);if(N&&N.study)N.study(false,false,false);
 show(`<div class="stack wide sum"><div><h1>${r.done?'Study session done':'Session ended'}</h1><p>${r.done?`${plural(r.mins,'minute')} of proper work.`:r.why==='left'?'You were in other apps for more than a minute, so this one earns no XP.':'Stopped early, so this one earns no XP. Your streak and tank are unchanged.'}</p></div>${r.done?`<p class="won">+${num(r.xp)} XP</p><p>${r.token?'You earned an unlock token.':toToken()+'.'}</p><p class="mut">${plural(r.today,'minute')} on the study timer today.</p>`:''}</div><div class="foot"><button class="btn" data-a="home">Done</button><button class="btn quiet" data-a="study">Start another</button></div>`,home,{drill:true,cls:'done'});
 view=home;on({});
}

/* ---------- daily goal and streak ---------- */
const rightToday=()=>Core.goalCount(S.days[Core.day()]);
function goalBar(){const t=S.tank,n=rightToday(),g=Econ.RIGHTS[t.goal],met=(S.days[Core.day()]||{}).met||0;return `<button class="goal" data-a="goal"><span class="row"><span>${met>=t.goal?`Goal done, ${plural(n,'right answer')} today`:`${n} of ${g} right answers today`}</span><span class="${t.streak?'streak':'mut'}">${t.streak?`<span class="nf" aria-label="${t.streak}-day streak">${icon('flame')}${t.streak}</span>`:'No streak yet'}</span></span><span class="meter"><i style="width:${met>=t.goal?100:Math.min(100,n/g*100)}%"></i></span></button>`}
/* after every answer: a new day is noticed first, then the goal is paid if this answer met it */
function newDay(d){if(d!==dayNow){dayNow=d;Econ.roll(S,d)}}
function goalCheck(){const r=Econ.tick(S,Core.day());if(!r)return;if(sess){sess.xp+=r.xp;const e=$('#purse');if(e)e.textContent='+'+num(sess.xp)+' XP'}setTimeout(()=>goalDone(r),900)}
function goalScreen(){
 const t=S.tank,nx=Econ.next(S);
 show(`<div class="bar"><button class="ib back" data-a="home" aria-label="Back">${icon('back')}</button></div><div class="stack wide"><div><h1>${t.streak?t.streak+'-day streak':'Daily goal'}</h1><p class="mut">${t.best>t.streak?`Your best is ${plural(t.best,'day')}. `:''}Reach the goal to add a day.</p></div>
 <div class="pick3" role="group" aria-label="Minutes a day">${Econ.GOALS.map(n=>`<button data-a="set" data-v="${n}" aria-pressed="${n===t.goal}"><b>${n}</b><span>minutes</span><span class="mut small">${Econ.RIGHTS[n]} right</span><span class="mut small">+${Econ.GOAL_XP[n]} XP</span></button>`).join('')}</div>
 <p class="mut">Change it whenever you like. If you raise it later the same day, you get the difference. </p><p class="mut">The goal counts right answers, and the minutes are roughly how long they take. Wrong answers do not count against you. Reading a new card does not count, and a card you have already mastered counts once a day. The study timer is kept separate.</p>
 <div class="group"><h2>What a streak does</h2><p>Plants grow each day you reach the goal, and a bigger goal grows them faster: ${Econ.GOALS.slice().reverse().map((n,i)=>`${plural(Econ.FULL/Econ.GROW[n]/7,'week')} to full size at ${n}${i?'':' minutes a day'}`).join(', ')}. They are ${t.plants>=Econ.FULL?'fully grown':Math.round(t.plants/Econ.FULL*100)+' percent grown'} now.</p><p>Every ${Econ.WEEK} days in a row earns an unlock token.</p><p>Every day also adds 2 percent to the XP you earn, up to 40 percent. Right now it is ${Math.round((Econ.boost(S)-1)*100)} percent.</p>
 <p>You have ${plural(t.freezes,'streak freeze')}. One covers a missed day by itself, for the streak and the plants. You earn another every 7 days, up to 3.</p><p class="mut">With no freeze left, a missed day ends the streak and takes back one day of growth at your current goal: ${Math.round(Econ.GROW[t.goal]/Econ.FULL*100)} percent of full size. Your animals always stay.</p></div>
 <div class="group"><h2>Milestones</h2>${Econ.MILES.map(([n,,x])=>`<div class="mile ${t.best>=n?'on':''}"><b>${n} days</b><span>${esc(x)}</span></div>`).join('')}${nx?`<p class="mut small">${plural(nx[0]-t.streak,'day')} to the next one.</p>`:''}</div></div>`,goalScreen,{tab:'revise'});
 on({set:v=>{S.tank.goal=+v;const r=Econ.tick(S,Core.day());save();goalScreen();if(r)goalDone(r)}});
}
function goalDone(r){toast(`Daily goal done, +${num(r.xp)} XP.${r.first?` ${r.streak}-day streak${r.grew&&!r.full?', and your plants have grown':''}.`:''}${r.full?' Your plants are fully grown and reach out of the water.':''}${r.token?' You earned an unlock token.':''}${r.gifts.length?' '+r.gifts.join('. ')+'.':''}`)}

/* ---------- home ---------- */
function home(){
 sess=null;const d=Core.day(),live=packs.filter(p=>!Core.mod(S,p.id).archived),old=packs.filter(p=>Core.mod(S,p.id).archived),due=Core.dueCards(S,packs,d),tk=Econ.tokens(S);
 const next=Core.suggest(S,packs,d),left=live.some(p=>Core.counts(S,p.cards).now<p.cards.length),begun=Object.keys(S.cards).length,weak=live.flatMap(p=>Core.weakCards(S,p.cards)).length;
 const line=due.length?`<b>${due.length}</b> ${due.length===1?'card is':'cards are'} ready to review.`:begun?(next?'No reviews due. Learn some new cards.':left?'No reviews due. Open a module to keep learning.':'Everything is mastered and nothing is due.'):'Learn your first card to start earning XP.';
 show(`<div class="bar"><h1>Revise</h1><span class="end">${purse()}<button class="ib" data-a="settings" aria-label="Settings">${icon('gear')}</button></span></div>
 <section class="window"><div id="glass"></div><button class="enter" data-a="tank" aria-label="Open your tank"></button></section>
 ${goalBar()}${planAll()}${updateNote()}
 ${welcome!==null?`<div class="note"><p><b>Your tank is open.</b> Ten neon tetras have moved into a small tank${welcome?`, and the revision you have already done earned you ${num(welcome)} XP`:''}. ${tk?`You also have ${plural(tk,'unlock token')} for the shop.`:'Right answers earn XP to spend in the shop.'}</p><button class="btn quiet" data-a="gotit">Got it</button></div>`:tk?`<button class="note link" data-a="shop">You have ${plural(tk,'unlock token')}. Choose a new species.</button>`:''}
 <section class="today"><p class="line">${line}</p>
 ${due.length?`<button class="btn" data-a="review">Review ${due.length>Core.REVIEW?`${Core.REVIEW} of ${due.length} cards`:plural(due.length,'card')}</button>`:''}
 ${next?`<button class="btn ${due.length?'quiet':''}" data-a="learn" data-v="${next.id}">Learn ${esc(next.title)}</button><p class="mut small mid">${Core.LENGTH} steps, about 5 minutes, new and old mixed</p>`:''}</section>
 <button class="rowb timer" data-a="study">${icon('clock')}<span class="grow"><b>Study timer</b><span class="mut small">For past papers and work away from the app</span></span>${go_}</button>
 <h2 class="gap">Modules</h2><div class="rows">${live.map(p=>{const t=Core.tally(S,p.cards);return `<button class="rowb module" data-a="open" data-v="${p.id}">${ring(t,58,8,Math.round(t.strong/t.total*100)+'<small>%</small>')}<span class="grow"><b>${esc(p.title)}</b><span class="mut small">${examText(p)}</span>${planBar(p)}<span class="stages">${stagesHtml(p)}</span></span>${go_}</button>`}).join('')||'<p class="mut">Every module is archived. Bring one back from Settings.</p>'}</div>
 ${old.length?`<p class="mut small gap">${plural(old.length,'archived module')} in Settings</p>`:''}`,home,{tab:'revise'});
 on({review:()=>review(null,home),learn:id=>short(packs.find(p=>p.id===id),'all',null,home),open:id=>module(id),gotit:()=>{welcome=null;home()}});
}

/* ---------- one module ---------- */
/* today's cards, with what the number means */
function todayPlan(p){const q=dayPlan(p),v=seePlan(p),x=nice(Core.addDays(Core.examOf(S,p)||Core.day(),-1)),ess=Core.essentials(p),all=ess.length<p.cards.length&&Core.counts(S,ess).now===ess.length;
 const see=v?`<div class="aim"><span class="plan"><span class="small">${v.done>=v.need?`<span class="met">✓ Enough for today</span>, ${plural(v.done,'other card')} seen`:`${v.done} of ${plural(v.need,'other card')} seen today`}</span>${fill(v,`${v.done} of ${v.need} other cards seen today`)}</span><p class="mut small">The rest only need seeing once before the exam. Mastering them is a bonus.</p></div>`:'';
 return (q?aim(p,q,x):all?'<p class="met">✓ Every exam essential is mastered</p>':'')+see}
function aim(p,q,e){return `<div class="aim">${planBar(p)}<p class="mut small">${q.done>=q.need?`Keep this up each day and every ${word(p)} is mastered by ${e}.`:`Master ${q.need-q.done} more today to stay on course for every ${word(p)} by ${e}.`}${q.slipped?` That includes ${plural(q.slipped,'card')} you missed in review today.`:''}</p></div>`}
let tier='all';
function module(id,keep){
 sess=null;const p=packs.find(p=>p.id===id);if(!p)return home();if(!keep)tier='all';
 const d=Core.day(),n=Core.counts(S,p.cards),m=Core.mod(S,id),tiers=['all',...(p.cards.some(c=>c.essential)?['E']:[]),...Object.keys(Core.TIERS).filter(k=>p.cards.some(c=>c.tier===k))];
 const set=p.cards.filter(c=>Core.inTier(c,tier)),sn=Core.counts(S,set),mastered=set.filter(c=>Core.card(S,c.id).lv>=4),due=Core.dueCards(S,[p],d),weak=Core.weakCards(S,set);
 const topics=[...new Set(set.map(c=>c.topic))],of=t=>set.filter(c=>c.topic===t);
 const st=c=>{const x=Core.card(S,c.id),k=Core.strength(S.cards[c.id]);return `<span class="k ${k}">${x.lv>=4?(x.next<=d?'due now':'next '+new Date(x.next+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'})):k}</span>`};
 const all=Core.tally(S,set);
 show(`<div class="bar"><button class="ib back" data-a="home" aria-label="Back">${icon('back')}</button><span class="mut">${examText(p)}</span></div>
 <div class="stack wide"><div class="top"><h1>${esc(p.title)}</h1>${ring(all,216,26,`<b>${all.strong}</b>of ${all.total}<br>mastered`)}<p class="legend">${keyText(all)}</p>${todayPlan(p)}</div>
 <div class="stack">${tiers.length>2?`<div class="chips" role="group" aria-label="Which cards">${tiers.map(k=>`<button data-a="tier" data-v="${k}" aria-pressed="${k===tier}">${k==='all'?'All cards':k==='E'?'Exam essentials':tierName(p,k)}</button>`).join('')}</div>`:''}
 ${due.length?`<button class="btn" data-a="due">Review ${plural(due.length,'card')} due</button>`:''}
 ${sn.now<sn.total?`<button class="btn ${due.length?'quiet':''}" data-a="learn">${sn.seen?'Keep learning':'Start learning'}</button>${untilBtn(p)}`:'<p>Every card here is mastered.</p>'}
 ${lookBtn(p)}
 ${weak.length?`<button class="btn quiet weakb" data-a="weak">Practise ${plural(weak.length,'weak card')}</button>`:''}
 <button class="btn quiet" data-a="readall">Read all cards</button></div>
 <div><h2>Topics</h2><div class="rows">${topics.map((t,i)=>{const y=Core.tally(S,of(t));return `<button class="rowb topic" data-a="topic" data-v="${i}"><span class="grow"><b>${esc(t)}</b>${seg(y)}<span class="mut small">${y.strong} of ${y.total} mastered${y.weak?`, <span class="weakt">${y.weak} weak</span>`:''}</span></span>${go_}</button>`}).join('')}</div></div>
 <div class="group"><h2>Stages</h2><div class="ladder">${Core.STAGES.map(([k,name])=>`<div class="r ${m.stages[k]?'on':''}"><span>${name}</span><span class="t"><i style="width:${n[k]/n.total*100}%"></i></span><span class="n">${m.stages[k]?'Done':n[k]+'/'+n.total}</span></div>`).join('')}</div><p class="mut small">Finishing a stage earns an unlock token and up to ${Econ.STAGE_XP.master} XP.</p>${mastered.length?`<button class="btn quiet" data-a="all">Test me on all ${mastered.length} mastered</button>`:''}</div>
 <div class="group"><h2>Cards</h2><p class="mut">${esc(p.intro||'')}</p>${topics.map(t=>`<details class="tlist"><summary><h3>${esc(t)}</h3><span class="mut small">${of(t).length}</span></summary>${of(t).map(c=>`<details class="card" data-c="${c.id}"><summary><span>${esc(c.q)}</span>${st(c)}</summary></details>`).join('')}</details>`).join('')}</div>
 <div class="group"><label class="stack"><b>Exam date</b><input type="date" id="exam" value="${Core.examOf(S,p)}"></label><p class="mut small">Mastered cards come back the day before the exam, however far apart their reviews have become.</p></div>
 <div class="group"><button class="btn quiet" data-a="arch">${m.archived?'Bring back this module':'Archive this module'}</button><p class="mut small">Archiving hides a module and stops its reviews. Its progress is kept.</p></div></div>`,()=>module(id,true),{tab:'revise'});
 /* card text is only typeset when it is opened */
 app.querySelectorAll('.tlist').forEach(e=>e.ontoggle=ev=>{if(ev.target!==e||e.done)return;e.done=1;e.querySelectorAll('.card').forEach(x=>{const c=p.cards.find(c=>c.id===x.dataset.c);x.querySelector('summary span').innerHTML=M(c.q);x.ontoggle=()=>{if(!x.done){x.done=1;x.insertAdjacentHTML('beforeend',body(c));fit()}}})});
 const back=()=>module(id,true);
 on({readall:()=>readAll(id),tier:k=>{tier=k;const y=scrollY;module(id,true);window.scrollTo(0,y)},due:()=>review([p],back),learn:()=>short(p,tier,null,back),until:()=>until(p,back),look:()=>look(p,back),weak:()=>{const w=new Set(weak.map(c=>c.id));short(p,'all',c=>w.has(c.id),back)},all:()=>start(Core.reviewSession(mastered),back),
  topic:i=>{const l=of(topics[i]),left=l.some(c=>Core.card(S,c.id).lv<4);left?short(p,tier,c=>c.topic===topics[i],back):start(Core.reviewSession(l),back)},
  arch:()=>{m.archived=!m.archived;save();toast(m.archived?p.title+' archived.':p.title+' is back.');home()}});
 $('#exam').onchange=e=>{Core.setExam(S,p,e.target.value,d);save();toast(e.target.value?'Exam set for '+nice(e.target.value)+'.':'Exam date removed.')};
}
/* every card in a module, to read or to test yourself from. Nothing here touches progress */
let hideAns=false;
const readItem=c=>`<article class="read" data-c="${c.id}"><h3>${M(c.q)}</h3><div class="ans fit">${M(c.a,true)}</div>${hideAns?'<button class="btn quiet shut">Show answer</button>':''}${c.about||c.note?`<details><summary>Explain</summary>${c.about?`<p>${M(c.about)}</p>`:''}${c.note?`<p class="why">${M(c.note)}</p>`:''}</details>`:''}</article>`;
const readTabs=()=>`<div class="chips" role="group" aria-label="Answers"><button data-a="ans" data-v="" aria-pressed="${!hideAns}">Show answers</button><button data-a="ans" data-v="1" aria-pressed="${hideAns}">Hide answers</button></div>`;
/* with answers hidden, each one opens by itself */
function readWire(){app.querySelectorAll('.read').forEach(e=>{const b=e.querySelector('.shut');e.classList.toggle('hid',!!b);if(b)b.onclick=()=>{e.classList.remove('hid');b.remove();fit()}});fit()}
/* the same order the cards are taught in, so related ones sit together */
const inOrder=p=>p.cards.map((c,i)=>[c.order==null?i:c.order,c]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
const topicsOf=p=>[...new Set(p.cards.map(c=>c.topic))];
const flat=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'");
function readAll(id,find=''){
 const p=packs.find(p=>p.id===id);if(!p)return home();const ts=topicsOf(p);
 show(`<div class="bar"><button class="ib back" data-a="up" aria-label="Back">${icon('back')}</button><span class="mut">${esc(p.title)}</span></div>
 <div class="stack wide"><div><h1>All cards</h1><p class="mut">Read them here or test yourself. This does not change your progress.</p></div>
 <input class="find" type="search" aria-label="Search the cards" placeholder="Search ${p.cards.length} cards" value="${esc(find)}"><div id="found"></div></div>`,()=>readAll(id,$('.find')?$('.find').value:''),{tab:'revise'});
 const box=$('#found'),inp=$('.find'),acts={up:()=>module(id,true),read:i=>readTopic(id,+i),ans:v=>{hideAns=!!v;draw()}};
 function draw(){const f=flat(inp.value.trim()),hit=f.length>1?p.cards.filter(c=>f.split(/\s+/).every(w=>flat([c.q,c.a,c.topic,c.note,c.about].join(' ')).includes(w))):null;
  box.innerHTML=!hit?`<div class="rows">${ts.map((t,i)=>`<button class="rowb topic" data-a="read" data-v="${i}"><span class="grow"><b>${esc(t)}</b></span><span class="mut small">${p.cards.filter(c=>c.topic===t).length}</span>${go_}</button>`).join('')}</div>`:hit.length?`${readTabs()}<p class="mut small" aria-live="polite">${plural(hit.length,'card')}${hit.length>40?', showing the first 40':''}</p>${hit.slice(0,40).map(readItem).join('')}`:'<p class="mut" aria-live="polite">No card has those words. Try a shorter word.</p>';
  on(acts);readWire()}
 let t;inp.oninput=()=>{clearTimeout(t);t=setTimeout(draw,180)};draw();
}
function readTopic(id,i){
 const p=packs.find(p=>p.id===id);if(!p)return home();const ts=topicsOf(p),t=ts[i],l=inOrder(p).filter(c=>c.topic===t);if(!t)return readAll(id);
 show(`<div class="bar"><button class="ib back" data-a="up" aria-label="Back">${icon('back')}</button><span class="mut">${esc(p.title)}</span></div>
 <div class="stack wide"><div><h1>${esc(t)}</h1><p class="mut">${plural(l.length,'card')}</p></div>${readTabs()}<div>${l.map(readItem).join('')}</div>
 ${ts[i+1]?`<button class="btn quiet" data-a="read" data-v="${i+1}">Next: ${esc(ts[i+1])}</button>`:''}</div>`,()=>readTopic(id,i),{tab:'revise'});
 on({up:()=>readAll(id),read:n=>readTopic(id,+n),ans:v=>{hideAns=!!v;const y=scrollY;readTopic(id,i);window.scrollTo(0,y)}});readWire();
}
const body=c=>`<div class="ans fit">${M(c.a,true)}</div>${c.about?`<p>${M(c.about)}</p>`:''}${c.note?`<p class="why">${M(c.note)}</p>`:''}`;

/* ---------- questions ---------- */
const packOf=id=>packs.find(p=>p.id===Core.modOf(id));
const LV={type:['See it','Spot it','Hint','From memory'],build:['See it','Spot it','Right blocks only','From memory'],choose:['See it','Spot it','Closer options','Closest options']};
/* a short mixed session, and the way to ask for another like it */
function short(p,k,only,back){const s=Core.shortSession(S,p,Core.day(),k,only);s.more=()=>s.cards.some(c=>Core.card(S,c.id).lv<4)||Core.dueCards(S,[p],Core.day()).length;s.again=()=>short(p,k,only,back);start(s,back)}
/* the same, but it only stops once today's cards for the module are mastered */
function until(p,back){const s=Core.untilSession(S,p,Core.day());s.more=()=>p.cards.some(c=>Core.card(S,c.id).lv<4)||Core.dueCards(S,[p],Core.day()).length;s.again=()=>short(p,'all',null,back);start(s,back)}
/* today's share of the other cards, one after another with no questions */
function look(p,back){start(Core.lookSession(S,p,Core.day()),back)}
const lookBtn=p=>{const v=seePlan(p),n=v?v.need-v.done:0;return n>0?`<button class="btn quiet" data-a="look">Look through ${plural(n,'other new card')}</button>`:''};
const untilBtn=p=>{const q=dayPlan(p);return q&&q.done<q.need?`<button class="btn quiet" data-a="until">Keep going until today's ${plural(q.need,word(p))} ${q.need===1?'is':'are'} mastered</button>`:''};
/* how far along today's cards are, above each question */
function untilBar(){const q=Core.quota(S,sess.until,sess.day);return q?`${fill(q,`${q.done} of ${q.need} mastered today`)}<span>${q.done} of ${plural(q.need,word(sess.until))} mastered</span>`:''}
/* reviews come in helpings too, essentials first and then the most overdue */
function review(ps,back){const now=()=>Core.dueCards(S,ps||packs,Core.day()),s=Core.reviewSession(now().sort((a,b)=>!!b.essential-!!a.essential||Core.card(S,a.id).next<Core.card(S,b.id).next?-1:1).slice(0,Core.REVIEW));s.more=()=>now().length;s.again=()=>review(ps,back);start(s,back)}
function start(s,back){sess=s;sess.xp=0;sess.log=[];sess.from=Core.tally(S,s.cards);sessBack=back;touch=Date.now();step()}
const leave=()=>{clearTimeout(enterT);enter=choose=null;const s=sess,b=sessBack;sess=null;save();if(s&&s.asked>=5)summary(s,b);else b()};
let enter=null,choose=null,enterT;
function step(){
 clearTimeout(enterT);const id=Core.pick(S,sess);enter=choose=null;save();if(!id)return finished();
 const p=packOf(id),c=p.cards.find(c=>c.id===id),l=Core.level(S,sess),mode=Core.mode(c),rev=sess.kind==='review',quick=sess.kind==='short',looks=sess.kind==='look',t=Core.tally(S,sess.cards);
 const done=rev?sess.total-sess.queue.length-(sess.isReview?1:0)-sess.relearn.length:0;
 const head=`<header class="qh"><button class="ib" data-a="leave" aria-label="Stop">${icon('close')}</button><b>${esc(c.topic)}</b><span id="purse">${sess.xp?'+'+num(sess.xp)+' XP':''}</span></header>${looks?`<div class="steps">${fill({done:sess.log.length,need:sess.total},`${sess.log.length} of ${sess.total} seen`)}<span>${sess.log.length+1} of ${sess.total}</span></div>`:sess.until?`<div class="steps" id="until">${untilBar()}</div>`:quick?`<div class="steps"><span class="bars" id="dots" role="progressbar" aria-label="This session" aria-valuemin="0" aria-valuemax="${sess.length}" aria-valuenow="${sess.at}">${Array.from({length:sess.length},(_,i)=>`<i class="${i<sess.at?['n','y','seen'][+sess.log[i]]:i===sess.at?'now':''}"></i>`).join('')}</span><span>${sess.at+1} of ${sess.length}</span></div>`:`${rev?`<span class="meter line"><i style="width:${done/sess.total*100}%"></i></span>`:seg(t)}
 <div class="where"><span class="dots" id="dots" role="img" aria-label="${sess.log.filter(x=>x).length} of ${sess.log.length} right so far">${sess.log.slice(-9).map(x=>`<i class="${x?'y':'n'}"></i>`).join('')}<i class="now"></i></span><span>${rev?`${done} of ${sess.total}`:`${t.strong} of ${t.total}`}</span></div>`}`;
 const ask=`<div class="ask"><p class="lv">${sess.isReview?'Review':LV[mode][l]}</p><h2 class="q fit">${M(c.q)}</h2>${c.key?`<p class="key">${M(c.key)}</p>`:''}</div>`;
 const o={drill:true};
 if(l===0){show(head+`<div class="ask see"><p class="lv">New idea</p><h2 class="q fit">${M(c.q)}</h2>${c.about?`<p class="about">${M(c.about)}</p>`:''}<div class="ans fit">${M(c.a,true)}</div>${c.note?`<p class="why">${M(c.note)}</p>`:''}</div><div class="foot"><button class="btn" id="go">${looks?(sess.log.length+1>=sess.total?'Finish':'Next'):'Got it'}</button></div>`,null,o);const go=()=>{result(true,c,l);if(quick||looks)sess.log.push(2);step()};$('#go').onclick=go;enter=go}
 else if(l===1||mode==='choose'){
  const ids=Core.options(c,l),two=ids.every(i=>Core.optionText(c,i).length<=15);
  show(head+ask+`<div class="tiles ${two?'two':''}" id="ops">${ids.map(i=>`<button class="opt" data-i="${i}"><span class="fit">${M(Core.optionText(c,i),true)}</span></button>`).join('')}</div><div id="out" aria-live="polite"></div><div class="foot" id="foot"></div>`,null,o);
  const bs=[...app.querySelectorAll('.opt')];
  choose=b=>{if(!b||bs[0].disabled)return;const ok=b.dataset.i==='0';bs.forEach(x=>{x.disabled=true;const k=x.dataset.i==='0'?'right':x===b?'wrong':'dim';x.classList.add(k);if(k!=='dim')x.insertAdjacentHTML('beforeend',`<svg class="badge" viewBox="0 0 22 22" aria-label="${k}"><path d="${k==='right'?'M6 11.500l3.500 3.500L16 8':'M7 7l8 8M15 7l-8 8'}"/></svg>`)});verdict(ok,c,false,l)};
  bs.forEach(b=>b.onclick=()=>choose(b));choose.list=bs;
 }else if(mode==='build'){
  const all=Core.pool(c,l),put=[];
  show(head+ask+`<div class="build" id="build" aria-label="Your formula" aria-live="polite"></div><div class="blocks" id="pool">${all.map((b,i)=>`<button class="blk" data-b="${i}"><span>${M(b)}</span></button>`).join('')}</div><div id="out" aria-live="polite"></div><div class="foot" id="foot"><div class="two"><button class="btn quiet" id="idk">Show me</button><button class="btn" id="ck">Check</button></div></div>`,null,o);
  const line=$('#build'),bs=[...app.querySelectorAll('#pool .blk')];let over=false;
  const draw=()=>{line.innerHTML=(c.lead?`<span class="lead">${M(c.lead)}</span>`:'')+(put.length?put.map((i,n)=>`<button class="blk" data-n="${n}" aria-label="Take out block ${n+1}"><span>${M(all[i])}</span></button>`).join(''):'<span class="mut small">Tap the blocks in order. Tap one here to take it out.</span>');bs.forEach((b,i)=>b.disabled=over||put.includes(i));$('#ck')&&($('#ck').disabled=!put.length);
   line.querySelectorAll('.blk').forEach(b=>{b.disabled=over;b.onclick=()=>{put.splice(+b.dataset.n,1);draw()}})};
  bs.forEach((b,i)=>b.onclick=()=>{put.push(i);draw()});draw();
  const check=give=>{if(over||!give&&!put.length)return;over=true;const ok=!give&&Core.built(c,put.map(i=>all[i]));draw();$('#pool').remove();if(give)line.remove();verdict(ok,c,true,l,give)};
  $('#ck').onclick=()=>check(false);$('#idk').onclick=()=>check(true);enter=()=>check(false);
 }else{
  const gaps=l===2?Tex.gaps(c.a,Core.mask).gaps:[];
  const cue=l>2?Core.cue(c):'';
  show(head+ask+(cue?`<p class="cue" id="cue">${M(cue)}</p>`:'')+(l===2?`<div class="hint fit" aria-label="Hint: some symbols are hidden">${hint(c.a)}</div>`:'')+`<div class="type dock" id="dock"><input class="in" id="in" aria-label="Your answer"${cue?' aria-describedby="cue"':''} placeholder="${gaps.length?gaps.length>1?'Fill the gaps, or type it all':'Fill the gap, or type it all':'Type the answer'}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><div class="live" id="live"><span class="mut small">Names work too, such as rho or theta.</span></div><div id="out" aria-live="polite"></div><div class="foot" id="foot"><div class="two"><button class="btn quiet" id="idk">Show me</button><button class="btn" id="ck">Check</button></div><div id="sym"></div></div></div>`,null,o);
  const i=$('#in'),live=()=>{const v=i.value.trim(),h=v&&ktex(preview(v),false);$('#live').innerHTML=h||'<span class="mut small">Names work too, such as rho or theta.</span>'};i.oninput=live;i.focus();
  symbols(i,live);
  const check=give=>{if(i.disabled)return;if(!give&&!i.value.trim()){i.focus();return}const ok=!give&&(Core.accepts(c,i.value)||Core.fills(gaps,i.value));i.disabled=true;i.blur();if(give)$('#live').remove();verdict(ok,c,true,l,give)};
  $('#ck').onclick=()=>check(false);$('#idk').onclick=()=>check(true);enter=()=>check(false);
 }
 on({leave});
}
/* what has been typed so far, as a formula. Greek names become letters; plain words stay words */
const NAMES={alpha:'α',beta:'β',gamma:'γ',delta:'δ',theta:'θ',lambda:'λ',omega:'ω',sigma:'σ',rho:'ρ',phi:'φ',psi:'ψ',tau:'τ',pi:'π',mu:'μ',nu:'ν',xi:'ξ',inf:'∞',sqrt:'√',int:'∫',del:'∇'};
function preview(v){v=v.replace(/[A-Za-z]{2,}/g,w=>{if(/^(a?sinh?|a?cosh?|tanh?|cot|ln|det|exp|curl|grad|div|const|arc\w+)$/.test(w))return w;const q=w.replace(/omega|alpha|beta|gamma|delta|theta|lambda|sigma|sqrt|rho|phi|psi|tau|int|inf|del|pi|mu|nu|xi/g,k=>NAMES[k]);return q!==w||w.length<4?q:'"'+w+'"'}).replace(/<=/g,'≤').replace(/>=/g,'≥').replace(/-/g,'−');return /"/.test(v)&&!/[=^/√]/.test(v)?'\\text{'+v.replace(/["\\{}$%#&_^]/g,'')+'}':Tex.maths(v)}
/* Symbol bar: sits above the keyboard. The last group used stays open. */
const SYM={Common:['^','(',')','/','=','+','−','√','²','½','π','∞','·','|','‖','_'],Greek:['α','β','γ','δ','ε','θ','λ','μ','ν','ξ','ρ','σ','τ','φ','ψ','ω','Γ','Δ','Σ','Φ','Ω'],Calculus:['∂','∇','∫','∬','∮','d/dt','d/dx',['ẋ','\u0307'],['ẍ','\u0308'],['x̄','\u0304'],'′','≤','≥','≈','→'],Powers:['⁻¹','²','³','⁴','ⁿ','ᵀ','½','¼','₀','₁','₂','₃','ℓ']};
function symbols(i,live){
 const g=SYM[S.settings.symbols]?S.settings.symbols:'Common',box=$('#sym');
 box.innerHTML=`<div class="tabs" role="group" aria-label="Symbol groups">${Object.keys(SYM).map(k=>`<button tabindex="-1" data-g="${k}" aria-pressed="${k===g}">${k}</button>`).join('')}</div><div class="keys">${SYM[g].map((k,n)=>`<button tabindex="-1" data-n="${n}">${Array.isArray(k)?k[0]:k}</button>`).join('')}</div>`;
 box.querySelectorAll('button').forEach(b=>{b.onmousedown=b.onpointerdown=e=>e.preventDefault();b.onclick=()=>{ /* preventDefault keeps the keyboard open */
  if(b.dataset.g){S.settings.symbols=b.dataset.g;symbols(i,live)}else{const k=SYM[g][b.dataset.n];i.setRangeText(Array.isArray(k)?k[1]:k,i.selectionStart,i.selectionEnd,'end');live()}
  if(document.activeElement!==i)i.focus()}});
}
/* saves the answer and pays for it. A stage finished pays a bonus and, through the stage itself, a token */
function pay(c,l,rev,was,stages){const now=Core.card(S,c.id);if((was||0)<4&&now.best>=4&&Econ.mastered(S)%Econ.EVERY===0)toast(`${Econ.mastered(S)} cards mastered. You earned an unlock token.`);let xp=Econ.give(S,Econ.worth(c,l,rev,(was||0)<4&&now.best>=4,sess.early));if(rev&&!sess.early){const k=Econ.keep(S);if(k.token)toast(`${num(S.tank.kept)} reviews answered on time. You earned an unlock token.`);for(const q of k.reached)toast(`Challenge reached: the ${q.name.toLowerCase()} is in the shop.`)}const p=packOf(c.id);for(const k of stages){const b=Econ.give(S,Econ.STAGE_XP[k]);xp+=b;toast(`${p.title}: ${Core.STAGES.find(s=>s[0]===k)[1].toLowerCase()} stage complete. +${num(b)} XP and an unlock token.`)}sess.xp+=xp;const e=$('#purse');if(e)e.textContent='+'+num(sess.xp)+' XP';return xp}
function result(ok,c,l){const p=packOf(c.id),rev=sess.isReview,was=Core.card(S,c.id).best;newDay(Core.day());sess.early=rev&&Core.card(S,c.id).next>Core.day();const q0=dayPlan(p),g=Core.answer(S,sess,p,ok,Core.day()),xp=ok?pay(c,l,rev,was,g):0;if(sess.kind==='short'&&sess.at>=5&&!sess.turned){sess.turned=true;Core.tookTurn(S,packs,p.id,Core.day())}planCheck(p,q0);goalCheck();save();return xp}
/* says so once, when this answer completes the day's cards for a module */
function planCheck(p,was){const q=dayPlan(p);if(q&&was&&was.done<was.need&&q.done>=q.need)toast(`${p.title}: that is enough mastered for today.`)}
function verdict(ok,c,typed,l,give){
 const rev=sess.isReview,was=Core.card(S,c.id).best,xp=result(ok,c,l),done=ok&&Core.card(S,c.id).lv>=4;sess.log.push(ok);const last=sess.until?Core.reached(S,sess):sess.kind==='short'&&sess.at>=sess.length,dot=$('#dots .now');if(dot)dot.className=ok?'y':'n';if(sess.until)$('#until').innerHTML=untilBar();
 $('#out').innerHTML=`<div class="fb ${ok?'ok':'no'}"><p>${ok?(rev?'Right, still mastered':done?'Right, card mastered':'Right'):give?'Here it is. You will see it again soon':rev?'Not quite. It goes back a step':'Not quite'}</p><span>${ok?'+'+xp+' XP':''}</span></div>${typed?`<div class="ans fit">${M(c.a,true)}</div>`:''}<p class="why">${M(c.note||c.about||'')}</p>`;
 if($('#dock'))$('#dock').classList.remove('dock');$('#foot').innerHTML=`<button class="btn" id="go">${last?'Finish':'Next'}</button>${typed&&!ok&&!give?'<button class="btn quiet" id="ovr">I was right, count it</button>':''}`;fit();
 choose=null;$('#go').onclick=step;enter=null;enterT=setTimeout(()=>enter=step,250);$('#go').focus({preventScroll:true});$('#go').scrollIntoView({block:'nearest'});
 const o=$('#ovr');if(o)o.onclick=()=>{const p=packOf(c.id),q0=dayPlan(p),g=Core.overturn(S,sess,p,Core.day()),n=pay(c,l,rev,was,g);planCheck(p,q0);goalCheck();save();sess.log[sess.log.length-1]=true;if(dot)dot.className='y';if(sess.until){$('#until').innerHTML=untilBar();if(Core.reached(S,sess))$('#go').textContent='Finish'}const f=$('.fb');f.className='fb ok';f.innerHTML=`<p>Counted as right</p><span>+${n} XP</span>`;o.remove()};
}
function finished(){const s=sess,b=sessBack;sess=null;save();summary(s,b,true)}
function summary(s,back,all){
 if(s.kind==='look'){toast(`You looked through ${plural(s.log.length,'new card')}.`);return back()}
 const rev=s.kind==='review',t=Core.tally(S,s.cards),up=t.strong-s.from.strong;
 const quick=s.kind==='short',mastered=t.strong===t.total,rest=s.more&&s.more(),old=quick?(s.all?s.all.size:s.mine.length)-s.fresh:0,on_=quick?packOf(s.cards[0].id):null;
 const text=rev?(all?`You got ${s.first} of ${s.total} right first time.${s.first<s.total?' The ones you missed are back up to mastered.':''}`:`You got ${s.right} of ${s.asked} right.`)
  :quick?`${s.asked?`${s.right} of ${s.asked} right. `:''}You ${[s.fresh?`met ${plural(s.fresh,'new idea')}`:'',old?`went over ${plural(old,'older card')}`:'',up>0?`mastered ${up}`:''].filter(Boolean).join(', ').replace(/, ([^,]*)$/,' and $1')}.`
  :all?`${plural(s.cards.length,'card')} mastered. They come back for review from tomorrow.`:`${s.asked?`${s.right} of ${s.asked} right`:'A good start'}.`;
 show(`<div class="stack wide sum"><div><h1>${rev?(all?'Review finished':'Good session'):mastered?(s.until&&word(s.until)==='essential'?'Every essential mastered':'All mastered'):all?(s.until?'Done for today':'Session done'):'Good session'}</h1><p>${text}</p>${rest&&rev?`<p class="mut">${plural(s.more(),'card')} still to review today.</p>`:''}</div><p class="won">+${num(s.xp)} XP</p>${ring(t,150,18,`<b>${t.strong}</b>of ${t.total}`)}<p class="legend">${keyText(t)}</p>${planAfter(s.cards)}${goalBar()}</div><div class="foot">${rest?'<button class="btn" data-a="again">Another session</button>'+(on_?untilBtn(on_):'')+'<button class="btn quiet" data-a="done">Done</button>':'<button class="btn" data-a="done">Done</button><button class="btn quiet" data-a="shop">Visit the shop</button>'}</div>`,back,{drill:true,cls:'done'});
 view=back;on({done:back,again:()=>s.again(),until:()=>until(on_,back)});enter=back;
}

/* ---------- settings ---------- */
function exportBackup(){const name='revision-tank-'+Core.day()+'.json',t=JSON.stringify(S);if(N)N.exportFile(name,t);else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'application/json'}));a.download=name;a.click()}}
function openFile(){if(N)N.pickFile();else{const i=document.createElement('input');i.type='file';i.onchange=async()=>window.onFile(await i.files[0].text());i.click()}}
let pending=null;
window.onFile=t=>{
 const o=parse(t);
 if(o&&o.kind==='revision-pack'){const have=packs.find(p=>p.id===o.id);if(have&&have.version>o.version)return toast('You already have a newer version of '+have.title+'.');const e=installPack(o);if(e)return toast(e);loadPacks();home();return toast(o.title+(have?' updated.':' added.'))}
 if(Core.checkState(o)){pending=o;return settings()}
 toast('That file is not a backup or a revision pack.');
};
window.onExported=ok=>toast(ok?'Backup saved.':'The backup was not saved.');
function settings(){
 sess=null;const old=packs.filter(p=>Core.mod(S,p.id).archived),n=o=>Object.values(o.cards).filter(x=>x.lv>=4).length;
 show(`<div class="bar"><button class="ib back" data-a="home" aria-label="Back">${icon('back')}</button></div><h1 class="ttl">Settings</h1>${updateNote()}
 ${pending?`<div class="note"><p>This backup has ${plural(n(pending),'mastered card')}. Restoring it replaces your current progress, which has ${n(S)}.</p><button class="btn warn" data-a="yes">Replace my progress</button><button class="btn quiet" data-a="no">Keep what I have</button></div>`:''}
 <div class="group"><h2>Appearance</h2><div class="chips" role="group" aria-label="Appearance">${[['auto','Match phone'],['light','Light'],['dark','Dark']].map(([k,n])=>`<button data-a="look" data-v="${k}" aria-pressed="${k===(S.settings.theme||'auto')}">${n}</button>`).join('')}</div></div>
 <div class="group"><h2>Daily goal</h2><p class="mut">${Econ.RIGHTS[S.tank.goal]} right answers a day, about ${S.tank.goal} minutes.</p><button class="btn quiet" data-a="goal">Change it</button></div>
 <div class="group"><h2>Backup</h2><p class="mut">Save a copy of your progress to your phone or cloud drive.</p><button class="btn" data-a="backup">Export a backup</button><button class="btn quiet" data-a="file">Open a backup or module file</button></div>
 <div class="group"><h2>Updates</h2><p class="mut">New modules and fixes download by themselves when you are online.</p><button class="btn quiet" data-a="check">Check for updates</button></div>
 <div class="group"><h2>Archived modules</h2>${old.length?old.map(p=>`<button class="btn quiet" data-a="back" data-v="${p.id}">Bring back ${esc(p.title)}</button>`).join(''):'<p class="mut">None. You can archive a module from its page after the exam.</p>'}</div>
 <div class="group mut small"><p>App version ${N?N.shell():'preview'}, screens ${window.WEB_VERSION||0}</p><p>${packs.map(p=>esc(p.title)+' v'+p.version).join('<br>')}</p></div>`,settings,{tab:'revise'});
 on({look:k=>{S.settings.theme=k;save();const y=scrollY;settings();window.scrollTo(0,y)},file:openFile,check:(v,b)=>{b.disabled=true;b.textContent='Checking';checkUpdates(true).finally(()=>{b.disabled=false;b.textContent='Check for updates'})},back:id=>{Core.mod(S,id).archived=false;save();settings()},yes:()=>{store.set('progress-before-restore',JSON.stringify(S));S=pending;pending=null;loadPacks();openTank();welcome=null;home();toast('Progress restored.')},no:()=>{pending=null;settings()},home:()=>{pending=null;home()}});
}

/* ---------- time, keys, back button ---------- */
let touch=0,last=Date.now(),dayNow=Core.day();
['pointerdown','keydown','input'].forEach(e=>addEventListener(e,()=>touch=Date.now(),true));
setInterval(()=>{const now=Date.now(),dt=Math.min(now-last,5000);last=now;if(sess&&!document.hidden&&now-touch<9e4){const d=Core.day();newDay(d);Core.today(S,d).ms+=dt}},1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();if(tv)tv.stop()}else{if(!sess&&Core.day()!==dayNow){dayNow=Core.day();openTank()}if(S.study){if(tv)tv.start();studyTick()}else if(!sess&&view===home)home();else if(view===studySetup)studySetup();else if(tv&&$('#glass'))tv.start()}});
addEventListener('resize',()=>fit());
addEventListener('keydown',e=>{if(e.key==='Enter'&&enter&&!(e.target.closest&&e.target.closest('button'))){e.preventDefault();enter()}else if(/^[1-7]$/.test(e.key)&&choose&&choose.list)choose(choose.list[e.key-1])});
window.onBack=()=>{if(S.study)return true;if(sess){leave();return true}if(view===tankScreen&&$('#sheet')&&!$('#sheet').hidden){tankScreen();return true}if(view===tankScreen&&(roster(false)||bare(false)))return true;const up=$('[data-a=up]');if(up){up.click();return true}if(view!==home){pending=null;home();return true}return false};

loadState();loadPacks();openTank();
/* a session survives the phone closing the app while it slept */
if(S.study)studying();else{if(N&&N.study)N.study(false,false,false);home()}
if(N)N.ready();
checkUpdates(false);
