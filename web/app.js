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
 if(r.lost)setTimeout(()=>toast(`Your ${r.lost}-day streak has ended. Everything in the tank is still yours.`),600);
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
 if(!sess&&(got.length||update||fresh)&&view)view();
 if(got.length)toast(got.join('. ')+'.');else if(manual)toast(update||fresh?'An update is ready.':'Everything is up to date.');
}
function updateNote(){
 return (fresh?`<div class="note"><p>A small update is ready. Restarting takes a second and keeps your progress.</p><button class="btn" data-a="restart">Restart now</button></div>`:'')+(update?`<div class="note"><p>${esc(update.name)} is ready. Export a backup first, then download it and tap Update.</p><button class="btn quiet" data-a="backup">Export a backup</button><button class="btn" data-a="apk">Download the update</button></div>`:'');
}

/* ---------- formulas ---------- */
const mathCache=new Map();
function ktex(t,big){try{return katex.renderToString((big?'\\displaystyle ':'')+t,{throwOnError:false,strict:false})}catch(e){return null}}
/* words stay as words; the formulas inside them are typeset */
function setMath(src,big,hide){
 return src.split(/(\$[^$]*\$[.,;:?!)]*)/).map(q=>{if(!q.startsWith('$'))return esc(hide?hide.text(q):q);const m=/^\$([^$]*)\$(.*)$/.exec(q),t=hide?hide.tex(m[1]):m[1],h=ktex(t,big);if(h===null)return esc(m[1]+m[2]);return m[2]&&t.length<60?`<span class="keep">${h}${esc(m[2])}</span>`:h+esc(m[2])}).join('');
}
function M(t,big){t=String(t||'');const k=(big?'!':'')+t;let h=mathCache.get(k);if(h===undefined){try{h=setMath(Tex.mixed(t),big)}catch(e){h=esc(t)}mathCache.set(k,h)}return h}
/* the hint: every other symbol is a blank box */
function hint(a){
 let k=0;const src=Tex.mixed(a),one=(src.replace(/\\[a-zA-Z]+/g,'x').match(/[A-Za-z0-9]/g)||[]).length<2;
 const RX=/\\(?:mathrm|operatorname|text|begin|end)\{[^}]*\}|\\mathsf T|\\(?:alpha|beta|gamma|delta|varepsilon|theta|lambda|mu|nu|xi|pi|rho|sigma|tau|varphi|psi|omega|Gamma|Delta|Phi|Omega|ell|infty)(?![a-zA-Z])|\\[a-zA-Z]+|[A-Za-z0-9]/g,GR=/^\\(?:alpha|beta|gamma|delta|varepsilon|theta|lambda|mu|nu|xi|pi|rho|sigma|tau|varphi|psi|omega|Gamma|Delta|Phi|Omega|ell|infty)$/;
 return setMath(src,true,{text:t=>/[A-Za-z]{3}/.test(t)?Core.mask(t):t,tex:t=>t.replace(RX,m=>m.length===1||GR.test(m)?(k++%2===1||one?'{\\square}':m):m)});
}
/* long formulas shrink a little to fit, then scroll sideways */
function fit(){app.querySelectorAll('.fit').forEach(e=>{e.style.fontSize='';const w=e.scrollWidth,c=e.clientWidth;if(w>c+1){const z=parseFloat(getComputedStyle(e).fontSize);e.style.fontSize=Math.max(z*.66,z*c/w*.98)+'px'}})}

/* ---------- shared bits ---------- */
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>e.style.display='none',5000)}
const ICON={revise:'M3 4h7v14H3zM12 4h7v14h-7zM5 7h3M5 10h3M14 7h3M14 10h3',tank:'M2 11l4-4h7l4 3 3-3v8l-3-3-4 3H6zM6 10h1',shop:'M4 8h14v11H4zM8 8V4h6v4'};
function nav(tab){$('#nav').hidden=!tab;$('#nav').innerHTML=tab?[['revise','Revise'],['tank','Tank'],['shop','Shop']].map(([k,n])=>`<button data-n="${k}" ${k===tab?'aria-current="page"':''}><svg viewBox="0 0 22 22" aria-hidden="true"><path d="${ICON[k]}"/></svg>${n}</button>`).join(''):'';$('#nav').querySelectorAll('button').forEach(b=>b.onclick=()=>({revise:home,tank:tankScreen,shop:shop})[b.dataset.n]())}
function show(html,fn,o={}){document.body.className=(o.drill?'drill ':'')+(o.cls||'');app.innerHTML=html;view=o.drill?view:fn;nav(o.tab);const slot=$('#glass');if(slot)mount(slot,!!o.full);else if(tv)tv.stop();window.scrollTo(0,0);fit();pictures()}
const on=(map)=>app.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const f={...common,...map}[b.dataset.a];if(f)f(b.dataset.v,b)});
const common={home:()=>home(),settings:()=>settings(),goal:()=>goalScreen(),shop:()=>shop(),tank:()=>tankScreen(),apk:()=>openUrl(update.url),restart:()=>N.restart(),backup:()=>exportBackup()};
const openUrl=u=>N?N.openUrl(u):window.open(u,'_blank','noopener');
const tierName=(p,k)=>(p.tiers&&p.tiers[k])||Core.TIERS[k];
const stagesHtml=p=>{const m=Core.mod(S,p.id);return Core.STAGES.map(([k,n])=>`<span class="${m.stages[k]?'on':''}">${m.stages[k]?'✓ ':''}${n}</span>`).join('')};
function examText(p){const e=Core.examOf(S,p);if(!e)return plural(p.cards.length,'card');const n=Core.daysBetween(Core.day(),e);return n>1?`Exam in ${n} days`:n===1?'Exam tomorrow':n===0?'Exam today':'Exam done'}
/* green strong, amber learning, red weak, grey new */
const KINDS=[['strong','strong'],['learning','learning'],['weak','weak'],['new','new']];
const seg=t=>`<span class="seg" role="img" aria-label="${KINDS.map(([k,n])=>t[k]+' '+n).join(', ')}">${KINDS.map(([k])=>t[k]?`<i class="${k}" style="flex-grow:${t[k]}"></i>`:'').join('')}</span>`;
const keyText=t=>KINDS.filter(([k])=>t[k]).map(([k,n])=>`<span class="k ${k}">${t[k]} ${n}</span>`).join('');
const purse=()=>`<span class="purse">${num(Econ.balance(S))} XP</span>`;

/* ---------- the tank ---------- one canvas, moved to whichever screen shows it */
let tv=null,tvCanvas=null,tvKey='',tvFull=false,noGl=false;
function mount(slot,full){
 tvFull=full;if(noGl){slot.innerHTML='<p class="mut nogl">This phone cannot draw the tank. Your animals and XP are still being counted.</p>';return}
 if(!tv||!tvCanvas){
  tvCanvas=document.createElement('canvas');tvCanvas.setAttribute('role','img');tvCanvas.setAttribute('aria-label','Your aquarium');
  tvCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(tv)tv.stop();tv=tvCanvas=null;tvKey='';setTimeout(()=>{const s=$('#glass');if(s&&!document.hidden){s.innerHTML='';mount(s,tvFull)}},400)});
  try{tv=View.tank(tvCanvas,{insets:()=>tvFull?{t:56,b:$('#sheet')&&!$('#sheet').hidden?6:64}:{t:26,b:4},onSelect:s=>{if(view===tankScreen)sheet(s)},onMove:a=>{const b=$('#reset');if(b)b.hidden=!a}})}catch(e){tv=null}
  if(!tv){noGl=true;return mount(slot,full)}
 }
 slot.appendChild(tvCanvas);tvCanvas.style.pointerEvents=full?'auto':'none';if(!full)tv.reset();
 const g=Econ.growth(S),st=Econ.stock(S),key=JSON.stringify([g,st]);
 const go=()=>{if(!tv||!slot.isConnected)return;if(key!==tvKey){const T=Scene.make(g),q=Sim.make(T,st);for(let i=0;i<60;i++)q.step(1/30);tv.load(T,q);tvKey=key}tv.start()};
 if(key===tvKey)go();else setTimeout(go,60);
}
function tankScreen(){
 sess=null;const st=Econ.stock(S),n=st.reduce((a,q)=>a+q.n,0);
 show(`<div id="glass" class="full"></div><div class="over top"><h1>${plural(n,'animal')}</h1>${purse()}</div>
 <div class="over low"><button class="btn quiet" id="reset" hidden>Whole tank</button><p class="mut small" id="tapme">Tap an animal or a plant to meet it. Drag to turn, pinch to zoom.</p></div><section id="sheet" hidden aria-live="polite"></section>`,tankScreen,{tab:'tank',full:true,cls:'tankpage'});
 $('#reset').onclick=()=>{tv&&tv.reset();$('#reset').hidden=true};
}
function sheet(s){
 const e=$('#sheet');if(!e)return;$('#tapme').hidden=!!s;$('#reset').hidden=!s;e.hidden=!s;const g=$('#glass');g.style.bottom='';if(!s)return;
 if(s.animal){const m=s.animal.m,k=m.id,b=Bios[k];e.innerHTML=`<div class="sh"><div><h2>${esc(m.name)}</h2><p class="mut"><i>${esc(m.latin)}</i>${m.form?', '+esc(m.form.toLowerCase()):''}</p></div><button class="txt" id="shut">Close</button></div><p>${esc(b.text)}</p>${facts(b)}<button class="btn quiet" id="more">Colours and numbers</button>`;$('#more').onclick=()=>species(k,Models.out[k].all.findIndex(q=>q.form===m.form))}
 else{const p=Scene.PLANTS[s.plant];e.innerHTML=`<div class="sh"><div><h2>${esc(p[0])}</h2><p class="mut"><i>${esc(p[1])}</i></p></div><button class="txt" id="shut">Close</button></div><p>${esc(p[2])}</p>`}
 $('#shut').onclick=()=>tv.reset();e.scrollTop=0;/* the canvas ends where the card starts */
 g.style.bottom=innerHeight-e.offsetTop+'px';
}
const facts=b=>`<dl class="facts"><dt>Home</dt><dd>${esc(b.home)}</dd><dt>Size</dt><dd>${esc(b.size)}</dd><dt>Lives</dt><dd>${esc(b.life)}</dd><dt>Eats</dt><dd>${esc(b.eats)}</dd></dl>`;
/* still pictures, drawn a few at a time so that scrolling stays smooth */
let picT;function pictures(){clearTimeout(picT);const l=[...app.querySelectorAll('canvas[data-k]')];const go=()=>{const c=l.shift();if(!c)return;if(c.isConnected&&!noGl)try{View.thumb(Models.out[c.dataset.k].all[+c.dataset.f],c)}catch(e){}picT=setTimeout(go,8)};go()}
const pic=(k,f,w,h,cls='')=>`<canvas class="pic ${cls}" data-k="${k}" data-f="${f||0}" width="${w*2}" height="${h*2}" style="width:${w}px;height:${h}px" data-bg="#322938" aria-hidden="true"></canvas>`;

/* ---------- shop ---------- */
const kinds=()=>Object.keys(Econ.SHOP),formsOf=k=>Models.out[k].all;
const countOf=(k,f)=>formsOf(k).reduce((n,_,i)=>n+f(S,k,i),0);
const roomBar=()=>{const r=Econ.room(S);return `<div class="roomy"><span class="meter"><i style="width:${Math.min(100,r/Econ.ROOM*100)}%"></i></span><span class="mut small">${Math.round(r/Econ.ROOM*100)} percent of the tank is in use</span></div>`};
function shop(){
 sess=null;const t=Econ.tokens(S),open=kinds().filter(k=>S.tank.unlocked[k]),shut=kinds().filter(k=>!S.tank.unlocked[k]);
 const row=k=>{const o=countOf(k,Econ.owned),s=countOf(k,Econ.shown),un=S.tank.unlocked[k];return `<button class="item ${un?'':'shut'}" data-a="kind" data-v="${k}">${pic(k,0,92,62)}<span><b>${esc(Models.out[k].name)}</b><span class="mut small">${un?(o?`${s} swimming${o>s?`, ${o-s} resting`:''}`:'None yet'):'Locked'}</span></span><span class="cost">${num(Econ.price(k,0))} XP</span></button>`};
 show(`<div class="bar"><h1>Shop</h1>${purse()}</div>${roomBar()}
 <p class="tokens ${t?'has':''}">${t?`<b>${plural(t,'unlock token')}</b> to spend. Pick any locked species below.`:'Finish a stage of a module (see, practise or master) to earn a token that unlocks a species.'}</p>
 <div class="items">${open.map(row).join('')}</div>${shut.length?`<h2 class="gap">Locked</h2><div class="items">${shut.map(row).join('')}</div>`:''}`,shop,{tab:'shop'});
 on({kind:k=>species(k)});
}
function species(k,f){
 const F=formsOf(k),m=F[f=Math.max(0,f||0)],b=Bios[k],un=S.tank.unlocked[k],wait=Econ.locked(S,k,f),cost=Econ.price(k,f),bal=Econ.balance(S),o=Econ.owned(S,k,f),s=Econ.shown(S,k,f),self=()=>species(k,f),keep=()=>{const y=scrollY;self();window.scrollTo(0,y)};
 const act=!un?(Econ.tokens(S)?`<button class="btn" data-a="unlock">Unlock with a token</button>`:'<p class="mut">You need an unlock token. You get one for each stage of a module: see, practise and master.</p>')
  :wait?`<p class="mut">This form arrives with a ${wait}-day streak. Your best so far is ${plural(S.tank.best,'day')}.</p>`
  :`<button class="btn" data-a="buy" ${bal<cost?'disabled':''}>Buy one for ${num(cost)} XP</button>${bal<cost?`<p class="mut small">${num(cost-bal)} XP to go.</p>`:''}`;
 show(`<div class="bar"><button class="txt" data-a="shop">Back to the shop</button>${purse()}</div>${pic(k,f,320,190,'big')}
 <div class="stack wide"><div><h1>${esc(m.name)}</h1><p class="mut"><i>${esc(m.latin)}</i></p></div>
 ${F.length>1?`<div class="chips" role="group" aria-label="Colour">${F.map((q,i)=>`<button data-a="form" data-v="${i}" aria-pressed="${i===f}">${esc(q.form)}${Econ.owned(S,k,i)?' '+Econ.owned(S,k,i):''}</button>`).join('')}</div>`:''}
 <div class="stack">${act}</div>
 ${o?`<div class="step"><span><b>${s} of ${o}</b> in the tank</span><button data-a="less" aria-label="One fewer in the tank" ${s?'':'disabled'}>−</button><button data-a="more" aria-label="One more in the tank" ${s<o?'':'disabled'}>+</button></div>${roomBar()}`:''}
 <div class="group"><p>${esc(b.text)}</p>${facts(b)}<p class="mut small">${esc(m.does)}.</p></div></div>`,self,{tab:'shop'});
 on({form:i=>species(k,+i),unlock:()=>{if(Econ.unlock(S,k,Core.day())){save();toast(`${m.name} unlocked. You can buy as many as you like.`);keep()}},
  buy:()=>{const e=Econ.buy(S,k,f);if(e)return;save();toast(Econ.shown(S,k,f)>s?`${m.name} added to your tank.`:`${m.name} bought. The tank is full, so it is resting. Take something out to let it swim.`);keep()},
  less:()=>{Econ.display(S,k,f,s-1);save();keep()},more:()=>{if(!Econ.display(S,k,f,s+1))toast('The tank is full. Take something else out first.');save();keep()}});
}

/* ---------- daily goal and streak ---------- */
const minsToday=()=>Math.floor(((S.days[Core.day()]||{}).ms||0)/6e4);
function goalBar(){const t=S.tank,m=minsToday(),met=(S.days[Core.day()]||{}).met||0;return `<button class="goal" data-a="goal"><span class="row"><span>${met>=t.goal?`Goal done, ${plural(m,'minute')} today`:`${m} of ${t.goal} minutes today`}</span><span class="${t.streak?'streak':'mut'}">${t.streak?t.streak+'-day streak':'No streak yet'}</span></span><span class="meter"><i style="width:${Math.min(100,m/t.goal*100)}%"></i></span></button>`}
function goalScreen(){
 const t=S.tank,g=Econ.growth(S),nx=Econ.next(S);
 show(`<div class="bar"><button class="txt" data-a="home">Back</button></div><div class="stack wide"><div><h1>${t.streak?t.streak+'-day streak':'Daily goal'}</h1><p class="mut">${t.best>t.streak?`Your best is ${plural(t.best,'day')}. `:''}Reach the goal to add a day.</p></div>
 <div class="pick3" role="group" aria-label="Minutes a day">${Econ.GOALS.map(n=>`<button data-a="set" data-v="${n}" aria-pressed="${n===t.goal}"><b>${n}</b><span>minutes</span><span class="mut small">+${Econ.GOAL_XP[n]} XP</span></button>`).join('')}</div>
 <p class="mut">Change it whenever you like. If you raise it later the same day, you get the difference.</p>
 <div class="group"><h2>What a streak does</h2><p>Each day you reach the goal, the plants grow. They have grown ${g.days} of 6 times${g.days<6?'':', so the planting is full'}.</p><p>Every day also adds 2 percent to the XP you earn, up to 40 percent. Right now it is ${Math.round((Econ.boost(S)-1)*100)} percent.</p>
 <p>You have ${plural(t.freezes,'streak freeze')}. One covers a missed day by itself, and you earn another every 7 days, up to 3.</p><p class="mut">If a streak ends, no plant or animal is ever lost.</p></div>
 <div class="group"><h2>Milestones</h2>${Econ.MILES.map(([n,,x])=>`<div class="mile ${t.best>=n?'on':''}"><b>${n} days</b><span>${esc(x)}</span></div>`).join('')}${nx?`<p class="mut small">${plural(nx[0]-t.streak,'day')} to the next one.</p>`:''}</div></div>`,goalScreen,{tab:'revise'});
 on({set:v=>{S.tank.goal=+v;const r=Econ.tick(S,Core.day());save();goalScreen();if(r)goalDone(r)}});
}
function goalDone(r){toast(`Daily goal done, +${num(r.xp)} XP.${r.first?` ${r.streak}-day streak, and your plants have grown.`:''}${r.gifts.length?' '+r.gifts.join('. ')+'.':''}`)}

/* ---------- home ---------- */
function home(){
 sess=null;const d=Core.day(),live=packs.filter(p=>!Core.mod(S,p.id).archived),old=packs.filter(p=>Core.mod(S,p.id).archived),due=Core.dueCards(S,packs,d),tk=Econ.tokens(S);
 const next=live.find(p=>Core.counts(S,p.cards).now<p.cards.length),begun=Object.keys(S.cards).length,weak=live.flatMap(p=>Core.weakCards(S,p.cards)).length;
 const line=due.length?`<b>${due.length}</b> ${due.length===1?'card is':'cards are'} ready to review.`:begun?(next?'No reviews due. Learn some new cards.':'Everything is mastered and nothing is due.'):'Learn your first card to start earning XP.';
 show(`<section class="window"><div id="glass"></div><button class="enter" data-a="tank" aria-label="Open your tank"></button><div class="hud"><span class="purse">${num(Econ.balance(S))} XP</span><button class="txt" data-a="settings">Settings</button></div></section>
 ${goalBar()}${updateNote()}
 ${welcome!==null?`<div class="note"><p><b>Your tank is open.</b> Ten neon tetras have moved in${welcome?`, and the revision you have already done earned you ${num(welcome)} XP`:''}. ${tk?`You also have ${plural(tk,'unlock token')} for the shop.`:'Right answers earn XP to spend in the shop.'}</p><button class="btn quiet" data-a="gotit">Got it</button></div>`:tk?`<button class="note link" data-a="shop">You have ${plural(tk,'unlock token')}. Choose a new species.</button>`:''}
 <section class="today"><p class="line">${line}</p>
 ${due.length?`<button class="btn" data-a="review">Review ${plural(due.length,'card')}</button>`:''}
 ${next?`<button class="btn ${due.length?'quiet':''}" data-a="learn" data-v="${next.id}">Learn ${esc(next.title)}</button>`:''}</section>
 ${live.map(p=>{const t=Core.tally(S,p.cards);return `<button class="module" data-a="open" data-v="${p.id}"><span class="row"><h2>${esc(p.title)}</h2><span class="mut">${examText(p)}</span></span>${seg(t)}<span class="row"><span class="mut small">${t.strong} of ${t.total} mastered</span><span class="stages">${stagesHtml(p)}</span></span></button>`}).join('')||'<p class="mut">Every module is archived. Bring one back from Settings.</p>'}
 <p class="legend">${KINDS.map(([k,n])=>`<span class="k ${k}">${n}</span>`).join('')}</p>
 ${old.length?`<p class="mut small">${plural(old.length,'archived module')} in Settings</p>`:''}`,home,{tab:'revise'});
 on({review:()=>start(Core.reviewSession(due),home),learn:id=>start(Core.learnSession(packs.find(p=>p.id===id),'all'),home),open:id=>module(id),gotit:()=>{welcome=null;home()}});
}

/* ---------- one module ---------- */
let tier='all';
function module(id,keep){
 sess=null;const p=packs.find(p=>p.id===id);if(!p)return home();if(!keep)tier='all';
 const d=Core.day(),n=Core.counts(S,p.cards),m=Core.mod(S,id),tiers=['all',...Object.keys(Core.TIERS).filter(k=>p.cards.some(c=>c.tier===k))];
 const set=p.cards.filter(c=>tier==='all'||c.tier===tier),sn=Core.counts(S,set),mastered=set.filter(c=>Core.card(S,c.id).lv>=4),due=Core.dueCards(S,[p],d),weak=Core.weakCards(S,set);
 const topics=[...new Set(set.map(c=>c.topic))],of=t=>set.filter(c=>c.topic===t);
 const st=c=>{const x=Core.card(S,c.id),k=Core.strength(S.cards[c.id]);return `<span class="k ${k}">${x.lv>=4?(x.next<=d?'due now':'next '+new Date(x.next+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'})):k}</span>`};
 show(`<div class="bar"><button class="txt" data-a="home">Back</button><span class="mut">${examText(p)}</span></div>
 <div class="stack wide"><div class="stack"><h1>${esc(p.title)}</h1><p class="mut">${esc(p.intro||'')}</p>
 <div class="ladder">${Core.STAGES.map(([k,name])=>`<div class="r ${m.stages[k]?'on':''}"><span>${name}</span><span class="t"><i style="width:${n[k]/n.total*100}%"></i></span><span class="n">${m.stages[k]?'Done':n[k]+'/'+n.total}</span></div>`).join('')}</div><p class="mut small">Finishing a stage earns an unlock token and up to ${Econ.STAGE_XP.master} XP.</p></div>
 <div class="stack">${tiers.length>2?`<div class="chips" role="group" aria-label="Which cards">${tiers.map(k=>`<button data-a="tier" data-v="${k}" aria-pressed="${k===tier}">${k==='all'?'All cards':tierName(p,k)} ${k==='all'?p.cards.length:p.cards.filter(c=>c.tier===k).length}</button>`).join('')}</div>`:''}
 ${due.length?`<button class="btn" data-a="due">Review ${plural(due.length,'card')} due</button>`:''}
 ${sn.now<sn.total?`<button class="btn ${due.length?'quiet':''}" data-a="learn">${sn.seen?'Keep learning':'Start learning'}</button>`:'<p>Every card here is mastered.</p>'}
 ${weak.length?`<button class="btn quiet weakb" data-a="weak">Practise ${plural(weak.length,'weak card')}</button>`:''}
 ${mastered.length?`<button class="btn quiet" data-a="all">Test me on all ${mastered.length} mastered</button>`:''}</div>
 <div class="group"><h2>Topics</h2>${topics.map((t,i)=>{const y=Core.tally(S,of(t));return `<button class="topic" data-a="topic" data-v="${i}"><span class="row"><b>${esc(t)}</b><span class="mut small">${y.strong}/${y.total}</span></span>${seg(y)}<span class="legend">${keyText(y)}</span></button>`}).join('')}</div>
 <div class="group"><label class="stack"><span>Exam date</span><input type="date" id="exam" value="${Core.examOf(S,p)}"></label><p class="mut small">Mastered cards come back the day before the exam, however far apart their reviews have become.</p></div>
 <div class="group"><h2>Cards</h2>${topics.map(t=>`<details class="tlist"><summary><h3>${esc(t)}</h3><span class="mut small">${of(t).length}</span></summary>${of(t).map(c=>`<details class="card" data-c="${c.id}"><summary><span>${esc(c.q)}</span>${st(c)}</summary></details>`).join('')}</details>`).join('')}</div>
 <div class="group"><button class="btn quiet" data-a="arch">${m.archived?'Bring back this module':'Archive this module'}</button><p class="mut small">Archiving hides a module and stops its reviews. Its progress is kept.</p></div></div>`,()=>module(id,true),{tab:'revise'});
 /* card text is only typeset when it is opened */
 app.querySelectorAll('.tlist').forEach(e=>e.ontoggle=ev=>{if(ev.target!==e||e.done)return;e.done=1;e.querySelectorAll('.card').forEach(x=>{const c=p.cards.find(c=>c.id===x.dataset.c);x.querySelector('summary span').innerHTML=M(c.q);x.ontoggle=()=>{if(!x.done){x.done=1;x.insertAdjacentHTML('beforeend',body(c));fit()}}})});
 const back=()=>module(id,true);
 on({tier:k=>{tier=k;const y=scrollY;module(id,true);window.scrollTo(0,y)},due:()=>start(Core.reviewSession(due),back),learn:()=>start(Core.learnSession(p,tier),back),weak:()=>{const w=new Set(weak.map(c=>c.id));start(Core.learnSession(p,'all',c=>w.has(c.id)),back)},all:()=>start(Core.reviewSession(mastered),back),
  topic:i=>{const l=of(topics[i]),left=l.some(c=>Core.card(S,c.id).lv<4);start(left?Core.learnSession(p,tier,c=>c.topic===topics[i]):Core.reviewSession(l),back)},
  arch:()=>{m.archived=!m.archived;save();toast(m.archived?p.title+' archived.':p.title+' is back.');home()}});
 $('#exam').onchange=e=>{Core.setExam(S,p,e.target.value,d);save();toast(e.target.value?'Exam set for '+nice(e.target.value)+'.':'Exam date removed.')};
}
const body=c=>`<div class="ans fit">${M(c.a,true)}</div>${c.about?`<p>${M(c.about)}</p>`:''}${c.note?`<p class="why">${M(c.note)}</p>`:''}`;

/* ---------- questions ---------- */
const packOf=id=>packs.find(p=>p.id===Core.modOf(id));
const LV={type:['See it','Spot it','Hint','From memory'],choose:['See it','Spot it','Closer options','Closest options']};
function start(s,back){sess=s;sess.xp=0;sess.from=Core.tally(S,s.cards);sessBack=back;touch=Date.now();step()}
const leave=()=>{clearTimeout(enterT);enter=choose=null;const s=sess,b=sessBack;sess=null;save();if(s&&s.asked>=5)summary(s,b);else b()};
let enter=null,choose=null,enterT;
function step(){
 clearTimeout(enterT);const id=Core.pick(S,sess);enter=choose=null;save();if(!id)return finished();
 const p=packOf(id),c=p.cards.find(c=>c.id===id),l=Core.level(S,sess),mode=Core.mode(c),rev=sess.kind==='review',t=Core.tally(S,sess.cards);
 const done=rev?sess.total-sess.queue.length-(sess.isReview?1:0)-sess.relearn.length:0;
 const head=`<div class="bar"><button class="txt" data-a="leave">Stop</button><span class="purse" id="purse">${sess.xp?'+'+num(sess.xp)+' XP':''}</span></div>${rev?`<span class="meter"><i style="width:${done/sess.total*100}%"></i></span>`:seg(t)}
 <p class="where"><span>${esc(c.topic)}</span><span>${rev?`${done} of ${sess.total}`:`${t.strong} of ${t.total}`}</span></p>`;
 const ask=`<div class="ask"><p class="lv">${sess.isReview?'Review':LV[mode][l]}</p><h2 class="q fit">${M(c.q)}</h2></div>`;
 const o={drill:true};
 if(l===0){show(head+`<div class="ask see"><p class="lv">New idea</p><h2 class="q fit">${M(c.q)}</h2>${c.about?`<p class="about">${M(c.about)}</p>`:''}<div class="ans fit">${M(c.a,true)}</div>${c.note?`<p class="why">${M(c.note)}</p>`:''}</div><div class="foot"><button class="btn" id="go">Got it</button></div>`,null,o);const go=()=>{result(true,c,l);step()};$('#go').onclick=go;enter=go}
 else if(l===1||mode==='choose'){
  const ids=Core.options(c,l),two=ids.every(i=>Core.optionText(c,i).length<=15);
  show(head+ask+`<div class="tiles ${two?'two':''}" id="ops">${ids.map(i=>`<button class="opt" data-i="${i}"><span class="fit">${M(Core.optionText(c,i),true)}</span></button>`).join('')}</div><div id="out" aria-live="polite"></div><div class="foot" id="foot"></div>`,null,o);
  const bs=[...app.querySelectorAll('.opt')];
  choose=b=>{if(!b||bs[0].disabled)return;const ok=b.dataset.i==='0';bs.forEach(x=>{x.disabled=true;x.classList.add(x.dataset.i==='0'?'right':x===b?'wrong':'dim')});verdict(ok,c,false,l)};
  bs.forEach(b=>b.onclick=()=>choose(b));choose.list=bs;
 }else{
  show(head+ask+(l===2?`<div class="hint fit" aria-label="Hint: some symbols are hidden">${hint(c.a)}</div>`:'')+`<div class="type dock" id="dock"><input class="in" id="in" aria-label="Your answer" placeholder="Type the answer" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><div class="live" id="live"><span class="mut small">Names work too, such as rho or theta.</span></div><div id="out" aria-live="polite"></div><div class="foot" id="foot"><div class="two"><button class="btn quiet" id="idk">Show me</button><button class="btn" id="ck">Check</button></div><div id="sym"></div></div></div>`,null,o);
  const i=$('#in'),live=()=>{const v=i.value.trim(),h=v&&ktex(preview(v),false);$('#live').innerHTML=h||'<span class="mut small">Names work too, such as rho or theta.</span>'};i.oninput=live;i.focus();
  symbols(i,live);
  const check=give=>{if(i.disabled)return;if(!give&&!i.value.trim()){i.focus();return}const ok=!give&&Core.accepts(c,i.value);i.disabled=true;i.blur();if(give)$('#live').remove();verdict(ok,c,true,l,give)};
  $('#ck').onclick=()=>check(false);$('#idk').onclick=()=>check(true);enter=()=>check(false);
 }
 on({leave});
}
/* what has been typed so far, as a formula. Greek names become letters; plain words stay words */
const NAMES={alpha:'α',beta:'β',gamma:'γ',delta:'δ',theta:'θ',lambda:'λ',omega:'ω',sigma:'σ',rho:'ρ',phi:'φ',psi:'ψ',tau:'τ',pi:'π',mu:'μ',nu:'ν',xi:'ξ',inf:'∞',sqrt:'√',int:'∫',del:'∇'};
function preview(v){v=v.replace(/[A-Za-z]{2,}/g,w=>{if(/^(a?sinh?|a?cosh?|tanh?|cot|ln|det|exp|curl|grad|div|const|arc\w+)$/.test(w))return w;const q=w.replace(/omega|alpha|beta|gamma|delta|theta|lambda|sigma|sqrt|rho|phi|psi|tau|int|inf|del|pi|mu|nu|xi/g,k=>NAMES[k]);return q!==w||w.length<4?q:'"'+w+'"'}).replace(/<=/g,'≤').replace(/>=/g,'≥').replace(/-/g,'−');return /"/.test(v)&&!/[=^/√]/.test(v)?'\\text{'+v.replace(/["\\{}$%#&_^]/g,'')+'}':Tex.maths(v)}
/* Symbol bar: sits above the keyboard. The last group used stays open. */
const SYM={Common:['^','(',')','/','=','+','−','√','²','½','π','∞','·','|','_'],Greek:['α','β','γ','δ','ε','θ','λ','μ','ν','ξ','ρ','σ','τ','φ','ψ','ω','Γ','Δ','Σ','Φ','Ω'],Calculus:['∂','∇','∫','∬','∮','d/dt','d/dx',['ẋ','\u0307'],['ẍ','\u0308'],['x̄','\u0304'],'′','≤','≥','≈','→'],Powers:['⁻¹','²','³','⁴','ⁿ','ᵀ','½','¼','₀','₁','₂','₃','ℓ']};
function symbols(i,live){
 const g=SYM[S.settings.symbols]?S.settings.symbols:'Common',box=$('#sym');
 box.innerHTML=`<div class="tabs" role="group" aria-label="Symbol groups">${Object.keys(SYM).map(k=>`<button tabindex="-1" data-g="${k}" aria-pressed="${k===g}">${k}</button>`).join('')}</div><div class="keys">${SYM[g].map((k,n)=>`<button tabindex="-1" data-n="${n}">${Array.isArray(k)?k[0]:k}</button>`).join('')}</div>`;
 box.querySelectorAll('button').forEach(b=>{b.onmousedown=b.onpointerdown=e=>e.preventDefault();b.onclick=()=>{ /* preventDefault keeps the keyboard open */
  if(b.dataset.g){S.settings.symbols=b.dataset.g;symbols(i,live)}else{const k=SYM[g][b.dataset.n];i.setRangeText(Array.isArray(k)?k[1]:k,i.selectionStart,i.selectionEnd,'end');live()}
  if(document.activeElement!==i)i.focus()}});
}
/* saves the answer and pays for it. A stage finished pays a bonus and, through the stage itself, a token */
function pay(c,l,rev,was,stages){const now=Core.card(S,c.id);let xp=Econ.give(S,Econ.worth(c,l,rev,(was||0)<4&&now.best>=4));const p=packOf(c.id);for(const k of stages){const b=Econ.give(S,Econ.STAGE_XP[k]);xp+=b;toast(`${p.title}: ${Core.STAGES.find(s=>s[0]===k)[1].toLowerCase()} stage complete. +${num(b)} XP and an unlock token.`)}sess.xp+=xp;const e=$('#purse');if(e)e.textContent='+'+num(sess.xp)+' XP';return xp}
function result(ok,c,l){const p=packOf(c.id),rev=sess.isReview,was=Core.card(S,c.id).best,g=Core.answer(S,sess,p,ok,Core.day()),xp=ok?pay(c,l,rev,was,g):0;save();return xp}
function verdict(ok,c,typed,l,give){
 const rev=sess.isReview,was=Core.card(S,c.id).best,xp=result(ok,c,l),done=ok&&Core.card(S,c.id).lv>=4;
 $('#out').innerHTML=`<div class="fb ${ok?'ok':'no'}"><p>${ok?(rev?'Right, still mastered':done?'Right, card mastered':'Right'):give?'Here it is. You will see it again soon':rev?'Not quite. It goes back a step':'Not quite'}</p><span>${ok?'+'+xp+' XP':''}</span></div>${typed?`<div class="ans fit">${M(c.a,true)}</div>`:''}<p class="why">${M(c.note||c.about||'')}</p>`;
 if($('#dock'))$('#dock').classList.remove('dock');$('#foot').innerHTML=`<button class="btn" id="go">Next</button>${typed&&!ok&&!give?'<button class="btn quiet" id="ovr">I was right, count it</button>':''}`;fit();
 choose=null;$('#go').onclick=step;enter=null;enterT=setTimeout(()=>enter=step,250);$('#go').focus({preventScroll:true});$('#go').scrollIntoView({block:'nearest'});
 const o=$('#ovr');if(o)o.onclick=()=>{const p=packOf(c.id),g=Core.overturn(S,sess,p,Core.day()),n=pay(c,l,rev,was,g);save();const f=$('.fb');f.className='fb ok';f.innerHTML=`<p>Counted as right</p><span>+${n} XP</span>`;o.remove()};
}
function finished(){const s=sess,b=sessBack;sess=null;save();summary(s,b,true)}
function summary(s,back,all){
 const rev=s.kind==='review',t=Core.tally(S,s.cards),up=t.strong-s.from.strong;
 const text=rev?(all?`You got ${s.first} of ${s.total} right first time.${s.first<s.total?' The ones you missed are back up to mastered.':''}`:`You got ${s.right} of ${s.asked} right.`):all?`${plural(s.cards.length,'card')} mastered. They come back for review from tomorrow.`:`${s.asked?`${s.right} of ${s.asked} right`:'A good start'}${up>0?`, and ${plural(up,'more card')} mastered`:''}.`;
 show(`<div class="bar"></div><div class="stack wide sum"><div><h1>${all?(rev?'Review finished':'All mastered'):'Good session'}</h1><p>${text}</p></div><p class="won">+${num(s.xp)} XP</p><div class="stack">${seg(t)}<p class="legend">${keyText(t)}</p></div>${goalBar()}</div><div class="foot"><button class="btn" data-a="done">Done</button><button class="btn quiet" data-a="shop">Visit the shop</button></div>`,back,{drill:true});
 view=back;on({done:back});enter=back;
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
 show(`<div class="bar"><button class="txt" data-a="home">Back</button></div><h1 style="margin-bottom:18px">Settings</h1>${updateNote()}
 ${pending?`<div class="note"><p>This backup has ${plural(n(pending),'mastered card')}. Restoring it replaces your current progress, which has ${n(S)}.</p><button class="btn warn" data-a="yes">Replace my progress</button><button class="btn quiet" data-a="no">Keep what I have</button></div>`:''}
 <div class="group"><h2>Daily goal</h2><p class="mut">${S.tank.goal} minutes a day.</p><button class="btn quiet" data-a="goal">Change it</button></div>
 <div class="group"><h2>Backup</h2><p class="mut">Save a copy of your progress to your phone or cloud drive.</p><button class="btn" data-a="backup">Export a backup</button><button class="btn quiet" data-a="file">Open a backup or module file</button></div>
 <div class="group"><h2>Updates</h2><p class="mut">New modules and fixes download by themselves when you are online.</p><button class="btn quiet" data-a="check">Check for updates</button></div>
 <div class="group"><h2>Archived modules</h2>${old.length?old.map(p=>`<button class="btn quiet" data-a="back" data-v="${p.id}">Bring back ${esc(p.title)}</button>`).join(''):'<p class="mut">None. You can archive a module from its page after the exam.</p>'}</div>
 <div class="group mut small"><p>App version ${N?N.shell():'preview'}, screens ${window.WEB_VERSION||0}</p><p>${packs.map(p=>esc(p.title)+' v'+p.version).join('<br>')}</p></div>`,settings,{tab:'revise'});
 on({file:openFile,check:(v,b)=>{b.disabled=true;b.textContent='Checking';checkUpdates(true).finally(()=>{b.disabled=false;b.textContent='Check for updates'})},back:id=>{Core.mod(S,id).archived=false;save();settings()},yes:()=>{store.set('progress-before-restore',JSON.stringify(S));S=pending;pending=null;loadPacks();openTank();welcome=null;home();toast('Progress restored.')},no:()=>{pending=null;settings()},home:()=>{pending=null;home()}});
}

/* ---------- time, keys, back button ---------- */
let touch=0,last=Date.now(),dayNow=Core.day();
['pointerdown','keydown','input'].forEach(e=>addEventListener(e,()=>touch=Date.now(),true));
setInterval(()=>{const now=Date.now(),dt=Math.min(now-last,5000);last=now;if(sess&&!document.hidden&&now-touch<9e4){const d=Core.day();if(d!==dayNow){dayNow=d;Econ.roll(S,d)}Core.today(S,d).ms+=dt;const r=Econ.tick(S,d);if(r){sess.xp+=r.xp;save();goalDone(r)}}},1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();if(tv)tv.stop()}else{if(!sess&&Core.day()!==dayNow){dayNow=Core.day();openTank()}if(!sess&&view===home)home();else if(tv&&$('#glass'))tv.start()}});
addEventListener('resize',()=>fit());
addEventListener('keydown',e=>{if(e.key==='Enter'&&enter&&!(e.target.closest&&e.target.closest('button'))){e.preventDefault();enter()}else if(/^[1-7]$/.test(e.key)&&choose&&choose.list)choose(choose.list[e.key-1])});
window.onBack=()=>{if(sess){leave();return true}if(view===tankScreen&&$('#sheet')&&!$('#sheet').hidden){tv.reset();return true}if(view!==home){pending=null;home();return true}return false};

loadState();loadPacks();openTank();home();
if(N)N.ready();
checkUpdates(false);
