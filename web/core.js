/* Revision engine. No DOM in here, so tests/ can run it under Node. */
const Core=(()=>{
const LEVELS=['See it','Spot it','Hint','Know it','Mastered'];
const TIERS={K:'Must know',Q:'On the sheet',S:'Using the sheet'};
const ORDER={K:0,Q:1,S:2};
const ACTIVE=7,GAP=[2,3,4,6];
const STEPS=[1,3,7,16,35,80,180]; /* days between retention reviews */
const STAGES=[['see','See',1],['practise','Practise',3],['master','Master',4]];

/* ---------- dates: local calendar days as YYYY-MM-DD ---------- */
const day=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const noon=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
const addDays=(s,n)=>{const d=noon(s);d.setDate(d.getDate()+n);return day(d)};
const daysBetween=(a,b)=>Math.round((noon(b)-noon(a))/864e5);

/* ---------- typed answers ---------- */
const SUP='⁰¹²³⁴⁵⁶⁷⁸⁹',SUB='₀₁₂₃₄₅₆₇₈₉';
const GR=[[/⁻([⁰¹²³⁴⁵⁶⁷⁸⁹])/g,(_,c)=>'^-'+SUP.indexOf(c)],[/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g,c=>'^'+SUP.indexOf(c)],[/[₀-₉]/g,c=>SUB.indexOf(c)],
 [/\u0304/g,'bar'],[/[∫∬∭∮]/g,'int'],[/Σ/g,'sum'],[/‖/g,'|'],[/ℓ/g,'l'],[/ⁿ/g,'^n'],[/ᵀ/g,'^t'],[/′/g,"'"],[/⁺/g,'+'],[/\u0307/g,'dot'],[/\u0308/g,'ddot'],[/½/g,'0.5'],[/\(1\/2\)/g,'0.5'],[/(^|[^\d.])1\/2(?!\d)/g,'$10.5'],[/¼/g,'1/4'],
 [/[Γγ]/g,'gamma'],[/[θϑ]/g,'theta'],[/[ωΩ]/g,'omega'],[/ρ/g,'rho'],[/μ/g,'mu'],[/[φϕΦ]/g,'phi'],[/ψ/g,'psi'],[/ν/g,'nu'],[/β/g,'beta'],[/ξ/g,'xi'],[/σ/g,'sigma'],[/λ/g,'lambda'],[/α/g,'alpha'],[/[δΔ]/g,'delta'],[/ε/g,'eps'],[/τ/g,'tau'],[/π/g,'pi'],[/∞/g,'inf'],[/∇/g,'del'],[/√/g,'sqrt'],[/∂/g,'d'],[/×/g,'x'],[/·/g,'.'],[/[−–]/g,'-'],[/≤/g,'<='],[/≥/g,'>='],[/≈/g,'='],[/ᵢ/g,'i']];
const norm=s=>{s=String(s).normalize('NFD').replace(/\.(?=\^|²)/g,'dot').replace(/⁻(?=[^⁰¹²³⁴⁵⁶⁷⁸⁹])/g,'-');for(const [a,b] of GR)s=s.replace(a,b);return s.toLowerCase().replace(/0\.5/g,'½').replace(/\*\*/g,'^').replace(/[\s*._]/g,'').replace(/^(the|a)(?=[a-z])/,'')};
const bare=s=>s.replace(/[()\[\]{}]/g,'');
const accepts=(card,v)=>{const n=norm(v);if(!n)return false;const al=[card.a,...card.accept].map(norm);return al.includes(n)||al.some(a=>a.length>3&&bare(n)===bare(a))};
/* only the hidden symbols of a hint, in order. Commas, spaces and "and" between them are fine, and a symbol hidden twice may be typed once */
const fills=(gaps,v)=>{if(!gaps.length)return false;const n=norm('='+String(v).replace(/[,;]|\band\b/gi,' '));return n===norm('='+gaps.join(' '))||n===norm('='+[...new Set(gaps)].join(' '))};
const mask=a=>{let k=0;return [...a].map((c,j)=>/[A-Za-z0-9α-ωΑ-Ω]/.test(c)?((k++%2===0||j===0)?c:'_'):c).join('')};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* typed only when the answer is reasonable to type on a phone; otherwise options at every level */
const LONG=20;
const wordy=a=>a.split(/[\s;,]+/).filter(w=>/^[A-Za-z’'-]{3,}$/.test(w)&&!/^(sin|cos|tan|sinh|cosh|det|curl|grad|div)$/.test(w)).length>2;
const mode=c=>c.mode||(c.tier==='S'||wordy(c.a)||!c.accept.length||Math.min(...c.accept.map(a=>a.length))>LONG?'choose':'type');
const choiceOnly=c=>mode(c)==='choose';
/* options for a level: four at first, then more and closer ones. Returns indexes: 0 is right, 1-3 are c.wrong, 4+ are c.near */
function options(c,l){const near=(c.near||[]).map((_,i)=>i+4),wrong=[1,2,3];if(l<=1||!near.length)return shuffle([0,...wrong]);const n=l===2?5:7,pool=l===2?[...near.slice(0,2),...wrong]:[...near,...shuffle(wrong)];return shuffle([0,...pool.slice(0,n-1)])}
const optionText=(c,i)=>i===0?c.a:i<4?c.wrong[i-1]:c.near[i-4];

/* ---------- packs ---------- */
function checkPack(p){
 if(!p||p.kind!=='revision-pack'||p.format!==1)return 'This is not a revision pack.';
 if(!/^[a-z0-9-]{1,24}$/.test(p.id||'')||!Number.isInteger(p.version)||!p.title||!Array.isArray(p.cards)||!p.cards.length)return 'The pack is missing its id, version, title or cards.';
 if(p.exam&&!/^\d{4}-\d\d-\d\d$/.test(p.exam))return 'The exam date must look like 2027-01-04.';
 const ids=new Set();
 for(const c of p.cards){
  if(!c||typeof c.id!=='string'||!c.id.startsWith(p.id+'-')||ids.has(c.id))return 'Card IDs must be unique and start with "'+p.id+'-".';
  ids.add(c.id);
  if(!c.q||!c.a||!c.topic||!TIERS[c.tier]||!Array.isArray(c.accept)||!Array.isArray(c.wrong)||c.wrong.length!==3||new Set([c.a,...c.wrong,...(c.near||[])]).size!==4+(c.near||[]).length||c.mode&&!['type','choose'].includes(c.mode)||c.mode==='type'&&!c.accept.length)return 'Card '+c.id+' is incomplete.';
 }
 return '';
}

/* ---------- progress ---------- */
const freshState=()=>({kind:'revision-backup',v:1,modules:{},cards:{},days:{},settings:{}});
const checkState=s=>!!(s&&s.kind==='revision-backup'&&s.v===1&&['modules','cards','days','settings'].every(k=>s[k]&&typeof s[k]==='object'&&!Array.isArray(s[k])));
const mod=(S,id)=>S.modules[id]||(S.modules[id]={t:0,stages:{},archived:false});
const card=(S,id)=>S.cards[id]||{lv:0,best:0,due:0,seen:false};
const today=(S,d)=>S.days[d]||(S.days[d]={ms:0,right:0,wrong:0,mastered:0,reviews:0});
const examOf=(S,p)=>{const m=S.modules[p.id];return m&&m.exam!==undefined?m.exam:(p.exam||'')};

function nextDate(step,d,exam){
 let n=addDays(d,STEPS[Math.min(step,STEPS.length-1)]);
 /* every mastered card comes back on the day before its exam */
 if(exam){const eve=addDays(exam,-1);if(d<eve&&n>eve)n=eve}
 return n;
}
function counts(S,cards){
 const r={total:cards.length,seen:0,see:0,practise:0,master:0,now:0};
 for(const c of cards){const x=card(S,c.id);if(x.seen)r.seen++;for(const [k,,lv] of STAGES)if(x.best>=lv)r[k]++;if(x.lv>=4)r.now++}
 return r;
}
/* Stages are dated once and never taken away: stage 2 turns each into an unlock token. */
function markStages(S,p,d){
 const m=mod(S,p.id),n=counts(S,p.cards),got=[];
 for(const [k] of STAGES)if(!m.stages[k]&&n[k]===n.total){m.stages[k]=d;got.push(k)}
 return got;
}
/* how well a card is known, for the colour coding */
const strength=x=>!x||!x.seen?'new':x.bad&&x.lv<4?'weak':x.lv>=4?'strong':'learning';
function tally(S,cards){const r={new:0,weak:0,learning:0,strong:0,total:cards.length};for(const c of cards)r[strength(S.cards[c.id])]++;return r}
const weakCards=(S,cards)=>cards.filter(c=>strength(S.cards[c.id])==='weak');
const dueCards=(S,packs,d)=>packs.filter(p=>!mod(S,p.id).archived).flatMap(p=>p.cards.filter(c=>{const x=S.cards[c.id];return x&&x.lv>=4&&x.next<=d}));

/* ---------- sessions ----------
 learn : new cards are fed in a few at a time until the deck is mastered
 review: each queued card is asked once from memory; misses are drilled back up */
const learnSession=(p,tier,only)=>({kind:'learn',cards:p.cards.map((c,i)=>[c,i]).filter(([c])=>(tier==='all'||c.tier===tier)&&(!only||only(c))).sort((a,b)=>ORDER[a[0].tier]-ORDER[b[0].tier]||(a[0].order??a[1])-(b[0].order??b[1])).map(x=>x[0]),cur:null,asked:0,right:0});
const reviewSession=cards=>({kind:'review',cards,queue:shuffle(cards.map(c=>c.id)),relearn:[],t:0,due:{},cur:null,asked:0,right:0,first:0,total:cards.length});

function pick(S,s){
 const prev=s.cur;let id=null,review=false;
 if(s.kind==='review'){
  const by=(a,b)=>s.due[a]-s.due[b];
  const due=s.relearn.filter(i=>s.due[i]<=s.t&&i!==prev).sort(by);
  if(due.length)id=due[0];
  else if(s.queue.length){id=s.queue.shift();review=true}
  else if(s.relearn.length){const o=s.relearn.filter(i=>i!==prev);id=(o.length?o:s.relearn).slice().sort(by)[0]}
 }else{
  const ids=s.cards.map(c=>c.id),lv=i=>card(S,i).lv,learning=ids.filter(i=>card(S,i).seen&&lv(i)<4),nu=ids.find(i=>!card(S,i).seen);
  const t=s.cards.length?mod(S,modOf(s.cards[0].id)).t:0;
  if(learning.length<ACTIVE&&nu)id=nu;
  else if(learning.length){
   const rest=learning.filter(i=>i!==prev),due=rest.filter(i=>card(S,i).due<=t);
   id=(due.length?due:rest.length?rest:learning).slice().sort((a,b)=>card(S,a).due-card(S,b).due||lv(a)-lv(b))[0];
  }
 }
 s.cur=id;s.isReview=review;return id;
}
const modOf=id=>id.replace(/-[^-]+$/,'');
const level=(S,s)=>s.isReview?3:Math.min(3,card(S,s.cur).lv);

function answer(S,s,p,ok,d){
 const id=s.cur,m=mod(S,p.id),x={...card(S,id)},log=today(S,d),exam=examOf(S,p),was=x.lv;
 s.undo={id,x:S.cards[id]?{...S.cards[id]}:null,t:m.t,log:{...log},stages:{...m.stages},s:{t:s.t,asked:s.asked,right:s.right,first:s.first,relearn:s.relearn&&s.relearn.slice(),due:s.due&&{...s.due}},isReview:s.isReview};
 m.t++;x.seen=true;x.last=d;
 if(s.isReview){
  s.t++;s.asked++;log.reviews++;
  if(ok){s.first++;s.right++;log.right++;const early=x.next&&x.next>d;x.step=early?(x.step||0):Math.min((x.step||0)+1,STEPS.length-1);x.next=nextDate(x.step,d,exam)}
  else{log.wrong++;x.lv=2;x.step=0;x.due=m.t+2;delete x.next;s.relearn.push(id);s.due[id]=s.t+2}
 }else{
  if(was>0){s.asked++;if(ok){s.right++;log.right++}else log.wrong++}
  x.lv=ok?Math.min(4,x.lv+1):Math.max(1,x.lv-1);
  const gap=ok?GAP[Math.min(x.lv,3)]:2;x.due=m.t+gap;
  if(s.kind==='review'){s.t++;s.due[id]=s.t+gap;if(x.lv>=4)s.relearn=s.relearn.filter(i=>i!==id)}
  if(x.lv>=4){x.step=0;x.next=nextDate(0,d,exam);if((x.best||0)<4)log.mastered++}
 }
 if(!ok)x.bad=true;else if(x.lv>=3)delete x.bad;
 x.best=Math.max(x.best||0,x.lv);
 S.cards[id]=x;
 return markStages(S,p,d);
}
/* "I was right": put everything back as it was, then count the answer as correct. */
function overturn(S,s,p,d){
 const u=s.undo;if(!u)return [];
 if(u.x)S.cards[u.id]=u.x;else delete S.cards[u.id];
 const m=mod(S,p.id);m.t=u.t;m.stages=u.stages;S.days[d]=u.log;Object.assign(s,u.s);s.isReview=u.isReview;s.cur=u.id;
 return answer(S,s,p,true,d);
}
const setExam=(S,p,exam,d)=>{mod(S,p.id).exam=exam;for(const c of p.cards){const x=S.cards[c.id];if(x&&x.lv>=4&&x.next>d){const n=nextDate(x.step||0,x.last||d,exam);x.next=n>d?n:addDays(d,1)}}};
return {LEVELS,TIERS,STAGES,STEPS,day,addDays,daysBetween,norm,accepts,fills,mask,shuffle,mode,choiceOnly,options,optionText,strength,tally,weakCards,checkPack,freshState,checkState,mod,card,today,examOf,nextDate,counts,markStages,dueCards,learnSession,reviewSession,pick,level,answer,overturn,setExam,modOf};
})();
if(typeof module!=='undefined')module.exports=Core;
