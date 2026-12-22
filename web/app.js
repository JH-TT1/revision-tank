const REPO='JH-TT1/revision-tank',RAW='https://raw.githubusercontent.com/'+REPO+'/main/content/';
const N=window.Native||null;
/* Storage: a private file on the phone, or localStorage when previewed in a browser. */
const store={get:k=>{try{return N?N.load(k):localStorage.getItem('rt-'+k)||''}catch(e){return ''}},set:(k,v)=>{try{if(N)return N.save(k,v);localStorage.setItem('rt-'+k,v);return true}catch(e){return false}}};
const parse=t=>{try{return JSON.parse(t)}catch(e){return null}};
const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
const nice=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'long'});
let S,packs=[],view=null,sess=null,sessBack=null,update=null,toastT;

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
 if(web&&!update)update={kind:'web'};
 if(got.length)loadPacks();
 if(!sess&&(got.length||update)&&view)view();
 if(got.length)toast(got.join('. ')+'.');else if(manual)toast(update?'An update is ready.':'Everything is up to date.');
}
function updateNote(){
 if(!update)return '';
 return update.kind==='apk'?`<div class="note"><p>${esc(update.name)} is ready. Export a backup first, then download it and tap Update.</p><button class="btn quiet" data-a="backup">Export a backup</button><button class="btn" data-a="apk">Download the update</button></div>`
 :`<div class="note"><p>A small update is ready. Restarting takes a second and keeps your progress.</p><button class="btn" data-a="restart">Restart now</button></div>`;
}

/* ---------- shared bits ---------- */
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>e.style.display='none',4500)}
function show(html,fn,drill){document.body.classList.toggle('drill',!!drill);app.innerHTML=html;view=drill?view:fn;window.scrollTo(0,0)}
const on=(map)=>app.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const f={...common,...map}[b.dataset.a];if(f)f(b.dataset.v,b)});
const common={home:()=>home(),settings:()=>settings(),apk:()=>openUrl(update.url),restart:()=>N.restart(),backup:()=>exportBackup()};
const openUrl=u=>N?N.openUrl(u):window.open(u,'_blank','noopener');
const tierName=(p,k)=>(p.tiers&&p.tiers[k])||Core.TIERS[k];
const stagesHtml=p=>{const m=Core.mod(S,p.id);return Core.STAGES.map(([k,n])=>`<span class="${m.stages[k]?'on':''}">${m.stages[k]?'✓ ':''}${n}</span>`).join('')};
function paint(){app.querySelectorAll('canvas[data-m]').forEach(c=>{const p=packs.find(p=>p.id===c.dataset.m),n=Core.counts(S,p.cards);drawTank(c,p,n.see/n.total,n.now/n.total)})}
function examText(p){const e=Core.examOf(S,p);if(!e)return plural(p.cards.length,'card');const n=Core.daysBetween(Core.day(),e);return n>1?`Exam in ${n} days`:n===1?'Exam tomorrow':n===0?'Exam today':'Exam done'}

/* ---------- home ---------- */
function home(){
 sess=null;const d=Core.day(),live=packs.filter(p=>!Core.mod(S,p.id).archived),old=packs.filter(p=>Core.mod(S,p.id).archived),due=Core.dueCards(S,packs,d),t=S.days[d]||{ms:0,mastered:0},mins=Math.floor(t.ms/6e4);
 const next=live.find(p=>Core.counts(S,p.cards).now<p.cards.length),begun=Object.keys(S.cards).length;
 const line=due.length?`<b>${due.length}</b> ${due.length===1?'card is':'cards are'} ready to review.`:begun?(next?'No reviews due. Learn some new cards.':'Everything is mastered and nothing is due.'):'Your tanks are empty. Learn a card to plant the first one.';
 show(`<div class="bar"><h1>Revision tank</h1><button class="txt" data-a="settings">Settings</button></div>${updateNote()}
 <section class="today"><p class="line">${line}</p>
 ${due.length?`<button class="btn" data-a="review">Review ${plural(due.length,'card')}</button>`:''}
 ${next?`<button class="btn ${due.length?'quiet':''}" data-a="learn" data-v="${next.id}">Learn ${esc(next.title)}</button>`:''}
 ${mins||t.mastered?`<p class="mut">Today: ${plural(mins,'minute')}, ${plural(t.mastered,'card')} mastered</p>`:''}</section>
 ${live.map(p=>{const n=Core.counts(S,p.cards);return `<button class="module" data-a="open" data-v="${p.id}"><canvas data-m="${p.id}" aria-hidden="true"></canvas><span><h2>${esc(p.title)}</h2><span class="mut">${n.now} of ${n.total} mastered</span><br><span class="mut">${examText(p)}</span><span class="stages">${stagesHtml(p)}</span></span></button>`}).join('')||'<p class="mut">Every module is archived. Bring one back from Settings.</p>'}
 ${old.length?`<p class="mut small" style="margin-top:20px">${plural(old.length,'archived module')} in Settings</p>`:''}`,home);
 paint();on({review:()=>start(Core.reviewSession(due),home),learn:id=>start(Core.learnSession(packs.find(p=>p.id===id),'all'),home),open:id=>module(id)});
}

/* ---------- one module ---------- */
let tier='all';
function module(id,keep){
 sess=null;const p=packs.find(p=>p.id===id);if(!p)return home();if(!keep)tier='all';
 const d=Core.day(),n=Core.counts(S,p.cards),m=Core.mod(S,id),tiers=['all',...Object.keys(Core.TIERS).filter(k=>p.cards.some(c=>c.tier===k))];
 const set=p.cards.filter(c=>tier==='all'||c.tier===tier),sn=Core.counts(S,set),mastered=set.filter(c=>Core.card(S,c.id).lv>=4),due=Core.dueCards(S,[p],d);
 const topics=[...new Set(set.map(c=>c.topic))];
 const st=c=>{const x=Core.card(S,c.id);return x.lv>=4?`<span class="st m">${x.next<=d?'Due now':'Next '+new Date(x.next+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'})}</span>`:`<span class="st">${x.seen?Core.LEVELS[x.lv]:'New'}</span>`};
 show(`<div class="bar"><button class="txt" data-a="home">Back</button></div>
 <canvas class="hero" data-m="${id}" aria-hidden="true"></canvas>
 <div class="stack wide"><div class="stack"><h1>${esc(p.title)}</h1><p class="mut">${esc(p.intro||'')}</p>
 <div class="ladder">${Core.STAGES.map(([k,name])=>`<div class="r ${m.stages[k]?'on':''}"><span>${name}</span><span class="t"><i style="width:${n[k]/n.total*100}%"></i></span><span class="n">${n[k]}/${n.total}</span></div>`).join('')}</div></div>
 <div class="stack">${tiers.length>2?`<div class="chips" role="group" aria-label="Which cards">${tiers.map(k=>`<button data-a="tier" data-v="${k}" aria-pressed="${k===tier}">${k==='all'?'All cards':tierName(p,k)} ${k==='all'?p.cards.length:p.cards.filter(c=>c.tier===k).length}</button>`).join('')}</div>`:''}
 ${due.length?`<button class="btn" data-a="due">Review ${plural(due.length,'card')} due</button>`:''}
 ${sn.now<sn.total?`<button class="btn ${due.length?'quiet':''}" data-a="learn">${sn.seen?'Keep learning':'Start learning'}</button>`:'<p>Every card here is mastered.</p>'}
 ${mastered.length?`<button class="btn quiet" data-a="all">Test me on all ${mastered.length} mastered</button>`:''}</div>
 <div class="group"><label class="stack"><span>Exam date</span><input type="date" id="exam" value="${Core.examOf(S,p)}"></label><p class="mut small">Mastered cards come back the day before the exam, however far apart their reviews have become.</p></div>
 <div class="group"><h2>Cards</h2>${topics.map(t=>`<div><h3 style="margin:14px 0 6px;font-size:16px">${esc(t)}</h3>${set.filter(c=>c.topic===t).map(c=>`<details class="card"><summary><span>${esc(c.q)}</span>${st(c)}</summary><div class="ans">${esc(c.a)}</div><p class="why">${esc(c.note||'')}</p></details>`).join('')}</div>`).join('')}</div>
 <div class="group"><button class="btn quiet" data-a="arch">${m.archived?'Bring back this module':'Archive this module'}</button><p class="mut small">Archiving hides a module and stops its reviews. Its progress is kept.</p></div></div>`,()=>module(id,true));
 paint();const back=()=>module(id,true);
 on({tier:k=>{tier=k;const y=scrollY;module(id,true);window.scrollTo(0,y)},due:()=>start(Core.reviewSession(due),back),learn:()=>start(Core.learnSession(p,tier),back),all:()=>start(Core.reviewSession(mastered),back),arch:()=>{m.archived=!m.archived;save();toast(m.archived?p.title+' archived.':p.title+' is back.');home()}});
 $('#exam').onchange=e=>{Core.setExam(S,p,e.target.value,d);save();toast(e.target.value?'Exam set for '+nice(e.target.value)+'.':'Exam date removed.')};
}

/* ---------- drill ---------- */
const packOf=id=>packs.find(p=>p.id===Core.modOf(id));
function start(s,back){sess=s;sessBack=back;touch=Date.now();step()}
const leave=()=>{clearTimeout(enterT);enter=choose=null;const b=sessBack;sess=null;save();b()};
function progress(){if(sess.kind==='learn'){const n=Core.counts(S,sess.cards);return [n.now/n.total,`${n.now} of ${n.total} mastered`]}const done=sess.total-sess.queue.length-(sess.isReview?1:0)-sess.relearn.length;return [done/sess.total,`${done} of ${sess.total} reviewed`]}
let enter=null,choose=null,enterT;
function step(){
 clearTimeout(enterT);const id=Core.pick(S,sess);enter=choose=null;save();if(!id)return finished();
 const p=packOf(id),c=p.cards.find(c=>c.id===id),l=Core.level(S,sess),[f,txt]=progress();
 const head=`<div class="bar"><button class="txt" data-a="leave">Stop</button><span class="mut small">${txt}</span></div><div class="prog"><i style="width:${f*100}%"></i></div>
 <div class="tags"><span class="lv">${sess.isReview?'Review':Core.LEVELS[l]}</span><span class="t${c.tier}">${tierName(p,c.tier)}</span><span>${esc(c.topic)}</span></div><h2 class="q">${esc(c.q)}</h2>`;
 if(l===0){show(head+`<div class="ans">${esc(c.a)}</div><p class="why">${esc(c.note||'')}</p><div class="foot"><button class="btn" id="go">Got it</button></div>`,null,true);const go=()=>{result(true);step()};$('#go').onclick=go;enter=go}
 else if(l===1||Core.choiceOnly(c)){
  show(head+`<div class="stack" id="ops">${Core.shuffle([c.a,...c.wrong]).map(o=>`<button class="opt">${esc(o)}</button>`).join('')}</div><div id="out" aria-live="polite"></div><div class="foot" id="foot"></div>`,null,true);
  const bs=[...app.querySelectorAll('.opt')];
  choose=b=>{if(!b||bs[0].disabled)return;const ok=b.textContent===c.a;bs.forEach(x=>{x.disabled=true;if(x.textContent===c.a)x.classList.add('right')});if(!ok)b.classList.add('wrong');verdict(ok,c,false,l)};
  bs.forEach(b=>b.onclick=()=>choose(b));choose.list=bs;
 }else{
  show(head+(l===2?`<p class="hint" aria-label="Hint">${esc(Core.mask(c.a))}</p>`:'')+`<input class="in" id="in" aria-label="Your answer" placeholder="Type the answer" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><p class="mut small" id="tip">Names work too, such as rho or theta.</p><div id="out" aria-live="polite"></div><div class="foot dock" id="foot"><div class="two"><button class="btn quiet" id="idk">Show me</button><button class="btn" id="ck">Check</button></div><div id="sym"></div></div>`,null,true);
  const i=$('#in');i.focus();
  symbols(i);
  const check=give=>{if(i.disabled)return;if(!give&&!i.value.trim()){i.focus();return}const ok=!give&&Core.accepts(c,i.value);i.disabled=true;i.blur();$('#tip').remove();verdict(ok,c,true,l,give)};
  $('#ck').onclick=()=>check(false);$('#idk').onclick=()=>check(true);enter=()=>check(false);
 }
 on({leave});
}
/* Symbol bar: sits above the keyboard. The last group used stays open. */
const SYM={Common:['^','(',')','/','=','+','−','√','²','½','π','∞','·','|','_'],Greek:['α','β','γ','δ','ε','θ','λ','μ','ν','ξ','ρ','σ','τ','φ','ψ','ω','Γ','Δ','Σ','Φ','Ω'],Calculus:['∂','∇','∫','∬','∮','d/dt','d/dx',['ẋ','\u0307'],['ẍ','\u0308'],['x̄','\u0304'],'′','≤','≥','≈','→'],Powers:['⁻¹','²','³','⁴','ⁿ','ᵀ','½','¼','₀','₁','₂','₃','ℓ']};
function symbols(i){
 const g=SYM[S.settings.symbols]?S.settings.symbols:'Common',box=$('#sym');
 box.innerHTML=`<div class="tabs" role="group" aria-label="Symbol groups">${Object.keys(SYM).map(k=>`<button tabindex="-1" data-g="${k}" aria-pressed="${k===g}">${k}</button>`).join('')}</div><div class="keys">${SYM[g].map((k,n)=>`<button tabindex="-1" data-n="${n}">${Array.isArray(k)?k[0]:k}</button>`).join('')}</div>`;
 box.querySelectorAll('button').forEach(b=>{b.onmousedown=b.onpointerdown=e=>e.preventDefault();b.onclick=()=>{ /* preventDefault keeps the keyboard open */
  if(b.dataset.g){S.settings.symbols=b.dataset.g;symbols(i)}else{const k=SYM[g][b.dataset.n];i.setRangeText(Array.isArray(k)?k[1]:k,i.selectionStart,i.selectionEnd,'end')}
  if(document.activeElement!==i)i.focus()}});
}
let gained=[];
function result(ok){const p=packOf(sess.cur);const g=Core.answer(S,sess,p,ok,Core.day());gained=g.map(k=>[p,k]);save();if(g.length)cheer()}
const cheer=()=>{const [p,k]=gained[gained.length-1],n=Core.STAGES.find(s=>s[0]===k)[1];toast(`${p.title}: ${n} stage complete.`)};
function verdict(ok,c,typed,l,give){
 const rev=sess.isReview;result(ok);
 const done=ok&&Core.card(S,c.id).lv>=4;
 $('#out').innerHTML=`<p class="fb ${ok?'ok':'no'}">${ok?(rev?'Right, still mastered.':done?'Right, card mastered.':'Right.'):give?'Here it is. You will see it again soon.':rev?'Not quite. It goes back to the hint level.':'Not quite.'}</p>${typed?`<div class="ans">${esc(c.a)}</div>`:''}<p class="why">${esc(c.note||'')}</p>`;
 $('#foot').classList.remove('dock');$('#foot').innerHTML=`<button class="btn" id="go">Next</button>${typed&&!ok&&!give?'<button class="btn quiet" id="ovr">I was right, count it</button>':''}`;
 choose=null;$('#go').onclick=step;enter=null;enterT=setTimeout(()=>enter=step,250);$('#go').focus({preventScroll:true});$('#go').scrollIntoView({block:'nearest'});
 const o=$('#ovr');if(o)o.onclick=()=>{const p=packOf(c.id),g=Core.overturn(S,sess,p,Core.day());gained=g.map(k=>[p,k]);save();if(g.length)cheer();const f=$('.fb');f.className='fb ok';f.textContent='Counted as right.';o.remove()};
}
function finished(){
 const s=sess,back=sessBack,rev=s.kind==='review',p=rev?null:packOf(s.cards[0].id);sess=null;save();
 show(`<div class="bar"></div>${p?`<canvas class="hero" data-m="${p.id}" aria-hidden="true"></canvas>`:''}<div class="stack"><h1>${rev?'Review finished':'All mastered'}</h1><p>${rev?`You got ${s.right} of ${s.total} right first time.${s.right<s.total?' The ones you missed are back up to mastered.':''}`:`You have mastered ${plural(s.cards.length,'card')} in ${esc(p.title)}. They come back for review from tomorrow.`}</p></div><div class="foot"><button class="btn" data-a="done">Done</button></div>`,back,true);
 view=back;paint();on({done:back});enter=back;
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
 <div class="group"><h2>Backup</h2><p class="mut">Save a copy of your progress to your phone or cloud drive.</p><button class="btn" data-a="backup">Export a backup</button><button class="btn quiet" data-a="file">Open a backup or module file</button></div>
 <div class="group"><h2>Updates</h2><p class="mut">New modules and fixes download by themselves when you are online.</p><button class="btn quiet" data-a="check">Check for updates</button></div>
 <div class="group"><h2>Archived modules</h2>${old.length?old.map(p=>`<button class="btn quiet" data-a="back" data-v="${p.id}">Bring back ${esc(p.title)}</button>`).join(''):'<p class="mut">None. You can archive a module from its page after the exam.</p>'}</div>
 <div class="group mut small"><p>App version ${N?N.shell():'preview'}, screens ${window.WEB_VERSION||0}</p><p>${packs.map(p=>esc(p.title)+' v'+p.version).join('<br>')}</p></div>`,settings);
 on({file:openFile,check:(v,b)=>{b.disabled=true;b.textContent='Checking';checkUpdates(true).finally(()=>{b.disabled=false;b.textContent='Check for updates'})},back:id=>{Core.mod(S,id).archived=false;save();settings()},yes:()=>{store.set('progress-before-restore',JSON.stringify(S));S=pending;pending=null;save();loadPacks();home();toast('Progress restored.')},no:()=>{pending=null;settings()},home:()=>{pending=null;home()}});
}

/* ---------- time, keys, back button ---------- */
let touch=0,last=Date.now();
['pointerdown','keydown','input'].forEach(e=>addEventListener(e,()=>touch=Date.now(),true));
setInterval(()=>{const now=Date.now(),dt=Math.min(now-last,5000);last=now;if(sess&&!document.hidden&&now-touch<9e4)Core.today(S,Core.day()).ms+=dt},1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)save();else if(!sess&&view===home)home()});
addEventListener('keydown',e=>{if(e.key==='Enter'&&enter&&!(e.target.closest&&e.target.closest('button'))){e.preventDefault();enter()}else if(/^[1-4]$/.test(e.key)&&choose&&choose.list)choose(choose.list[e.key-1])});
window.onBack=()=>{if(sess){leave();return true}if(view!==home){pending=null;home();return true}return false};

loadState();loadPacks();home();
if(N)N.ready();
checkUpdates(false);
