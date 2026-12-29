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
 [/[Γγ]/g,'gamma'],[/[θϑ]/g,'theta'],[/[ωΩ]/g,'omega'],[/ρ/g,'rho'],[/μ/g,'mu'],[/[φϕΦ]/g,'phi'],[/ψ/g,'psi'],[/ν/g,'nu'],[/β/g,'beta'],[/ξ/g,'xi'],[/σ/g,'sigma'],[/λ/g,'lambda'],[/α/g,'alpha'],[/[δΔ]/g,'delta'],[/ε/g,'eps'],[/τ/g,'tau'],[/π/g,'pi'],[/∞/g,'inf'],[/∇/g,'del'],[/√/g,'sqrt'],[/∂/g,'d'],[/×/g,'x'],[/[·•∙⋅‧]/g,'.'],[/[−–—‒]/g,'-'],[/÷/g,'/'],[/≤/g,'<='],[/≥/g,'>='],[/≈/g,'='],[/ᵢ/g,'i']];
/* a norm may be typed |x|, ||x|| or ‖x‖, so any run of bars counts as one */
const norm=s=>{s=String(s).normalize('NFD').replace(/\.(?=\^|²)/g,'dot').replace(/⁻(?=[^⁰¹²³⁴⁵⁶⁷⁸⁹])/g,'-');for(const [a,b] of GR)s=s.replace(a,b);return s.toLowerCase().replace(/0\.5/g,'½').replace(/\*\*/g,'^').replace(/[\s*._]/g,'').replace(/\|+/g,'|').replace(/^(the|a)(?=[a-z])/,'')};
const bare=s=>s.replace(/[()\[\]{}]/g,'');
/* "r = …" may be answered with the right side alone when the left is only a name. Never for "… = 0" or "… = 1", where the right side says nothing,
   nor when a wrong option has the same right side, as the name is then what is being tested.
   The '=' stays on while tidying so that a leading "a" is not dropped as an article */
const NAMED=/^\s*([^\s=+\-−*·×√∫∬∭∮|<>≤≥≈,]+)\s*=([^=]+)$/;
const sideOf=q=>{const m=NAMED.exec(q);if(!m)return null;const r=bare(norm('='+m[2]));return r.length>2?{name:m[1],r}:null};
/* the answer as named parts, e.g. "x = r cos θ, y = r sin θ" has two; null when any part is not of that kind */
const sidesOf=a=>{const one=sideOf(a);if(one)return [one];const l=a.split(/,\s+/).map(sideOf);return l.length>1&&l.every(Boolean)?l:null};
const named=card=>{const l=sidesOf(card.a),key=l&&l.map(p=>p.r).join();return l&&!(card.wrong||[]).some(w=>w.includes('=')&&(bare(norm(w.slice(w.indexOf('='))))===key||(sidesOf(w)||[]).map(p=>p.r).join()===key))?l:null};
const rightSide=(card,v)=>{const l=named(card);if(!l)return false;if(l.length===1)return bare(norm('='+v))===l[0].r;const w=String(v).split(/[,;]|\band\b/i).filter(q=>q.trim());return w.length===l.length&&w.every((q,i)=>{const m=/^\s*([^=]+)=([^=]+)$/.exec(q);return m?norm(m[1])===norm(l[i].name)&&bare(norm('='+m[2]))===l[i].r:bare(norm('='+q))===l[i].r})};
/* ---------- the same sum or product in another order ----------
   canon() rewrites a tidied answer with its terms, and the factors above and below the line of each term, in a fixed order, so that
   "cos a sin b + cos b sin a" is "sin a cos b + cos a sin b" and "L²w/8EI" is "wL²/(8EI)". Signs stay with their terms, nothing crosses a division,
   and what follows an integral or sum sign stays behind it. A half may be written in front or as a 2 below the line.
   how: -1 leave alone (answers in words, integrals with limits), 0 terms only (matrices, cross products, ∇), 1 also whole factors (a word among symbols), 2 also single symbols.
   vocab: the card's own symbols of more than one letter (L_b, ṁ, dz, sin α), so that "N_b L_b" is two factors and not four */
const FUNC='sinh|cosh|tanh|sin|cos|tan|sec|cot|sqrt|ln|exp',GREEK=['gamma','theta','omega','rho','mu','phi','psi','nu','beta','xi','sigma','lambda','alpha','delta','eps','tau','pi','inf'];
const symbols=a=>a.normalize('NFD').replace(/_\(?[A-Za-zα-ωΑ-Ω0-9∞]+\)?/g,'');
const orderOf=a=>/\blim|(^|\s)(to|and|or|of|in|on|at|by|is|the|with|from|for)\s/.test(a)||/[∫∬∭∮Σ]/.test(a)&&/[×∇]|[∫∬∭∮Σ][₀-₉_]/.test(a)?-1:/[×∇ᵀ\[]|⁻¹|\^\(?[-−]1|\b(det|div|curl|grad)\b/.test(a)?0:/[A-Za-z]{3}/.test(symbols(a).replace(/sinh?|cosh?|tanh?|sec|cot|sqrt|ln|exp/g,' '))?1:2;
/* norm() runs bars together, so ‖a‖‖b‖ comes out as |a|b| and is parted again here. ″ and " are two dashes */
const bars=s=>s.replace(/\|([^|()=<>+]+)\|([^|()=<>+]+)\|(?![^|()=<>+]*\|)/g,'|$1||$2|');
const tidy=a=>bars(norm('='+a).slice(1)).replace(/⁗/g,"''''").replace(/‴/g,"'''").replace(/[″"]/g,"''");
const PART=/(?<![A-Za-z])[d∂](?=[A-Za-zα-ωΑ-Ω](?![a-z]))[A-Za-zα-ωΑ-Ω]|[A-Za-zα-ωΑ-Ω][\u0304\u0307\u0308]*(?:[₀-₉]+|\d+|ᵢ)?(?:_(?:[a-zα-ω]+|\d+|[A-ZΑ-Ω∞]))?[\u0304\u0307\u0308]*[′″‴⁗'"]*/g;
const escape=t=>t.replace(/[.*+?^$()|[\]{}\\]/g,'\\$&');
const reader=(how,list)=>{
 /* only the functions this card uses, or L N_B would start with ln */
 const v=new Set(),used=FUNC.split('|').filter(f=>list.some(a=>norm('='+a).includes(f))&&!(f==='ln'&&!list.some(a=>/\bln\b/.test(a)))),FN=used.length?new RegExp('^('+used.join('|')+')'):/(?!)/;
 if(how===2)for(const a of list){const d=a.normalize('NFD'),n=tidy(a);for(const p of d.match(PART)||[]){const t=tidy(p);if(t.length>1&&!FN.test(t))v.add(t)}
  /* sin α as one symbol, so that whatever is typed after it is not taken into the angle */
  for(const m of n.matchAll(new RegExp('('+FUNC+')(\\^\\d+)?('+GREEK.join('|')+'|\\d?[a-z])(?![a-z\\d])','g')))v.add(m[0])}
 return {how,FN,dot:list.some(a=>/[·•∙⋅‧]/.test(a)),op:list.some(a=>/[∫∬∭∮Σ]/.test(a)),fns:[...v].filter(t=>FN.test(t)).sort((a,b)=>b.length-a.length),sym:new RegExp('^('+[...v].filter(t=>!FN.test(t)).concat(GREEK).sort((a,b)=>b.length-a.length).map(escape).join('|')+'|½|\\d+|[a-z]\\d*\'*)')}};
/* index just past the bracket or bar that opens at i, or -1 */
const shut=(s,i)=>{if(s[i]==='|'){const j=s.indexOf('|',i+1);return j<0?-1:j+1}let d=0;for(let j=i;j<s.length;j++){if('([{'.includes(s[j]))d++;else if(')]}'.includes(s[j])&&!--d)return j+1}return -1};
/* cut at the top level, before each character that at() picks */
const cut=(s,at)=>{const out=[];let from=0;for(let i=0;i<s.length;){if('([{|'.includes(s[i])){const j=shut(s,i);if(j<0)return null;i=j;continue}if(at(s,i)){out.push(s.slice(from,i));from=i}i++}out.push(s.slice(from));return out};
const inside=(s,rd)=>{const c=canon(s.slice(1,-1),rd);return s[0]==='|'?'|'+c+'|':/^\+[^+\-/=<>,]*$/.test(c)?c.slice(1):'('+c+')'};
const factors=(s,rd)=>{
 const out=[],full=rd.how===2,FN=rd.FN;let i=0;
 const power=()=>{if(s[i]!=='^')return '';let j=i+1;if(s[j]==='-')j++;if(s[j]==='('){const k=shut(s,j),t='^'+s.slice(i+1,j)+inside(s.slice(j,k),rd);i=k;return t}const m=/^(\d+|[a-z]+)/.exec(s.slice(j)),k=j+(m?m[0].length:0),t=s.slice(i,k);i=k||i+1;return t};
 const func=m=>{i+=m.length;let t=m+power();if('([{|'.includes(s[i]||' ')){const k=shut(s,i);t+='('+inside(s.slice(i,k),rd).replace(/^\((.*)\)$/,'$1')+')';i=k}else{const from=i;while(i<s.length&&!'([{|'.includes(s[i])&&!FN.test(s.slice(i)))i++;t+='('+inside('('+s.slice(from,i)+')',rd).replace(/^\((.*)\)$/,'$1')+')'}return t+power()};
 while(i<s.length){
  const at=i,rest=s.slice(i);let m;
  if('([{|'.includes(s[i])){
   const k=shut(s,i),b=s.slice(i,k);i=k;const p=power();
   /* brackets round a plain product or fraction say nothing on their own, except round a dot product: (a·c)b is not (a·b)c */
   const one=!p&&full&&!rd.dot&&b[0]==='('&&!/[=<>,]/.test(b)&&cut(b.slice(1,-1),(s,i)=>/[+-]/.test(s[i])&&(i===0||!/[\^/]/.test(s[i-1])));
   if(one&&one.length===1&&!/\/|int|sum/.test(one[0]))out.push(...factors(one[0],rd));else out.push(inside(b,rd)+p)}
  else if(full&&(m=rd.fns.find(f=>rest.startsWith(f)))){const keep=s,j=i;s=m;i=0;const t=func(FN.exec(m)[0]);s=keep;i=j+m.length;out.push(t+power())}
  else if(m=FN.exec(rest))out.push(func(m[0]));
  else if(full){m=rd.sym.exec(rest);i+=m?m[0].length:1;out.push((m?m[0]:rest[0])+power())}
  else{let t='';while(i<s.length&&!'([{|'.includes(s[i])&&!FN.test(s.slice(i))){if(s[i]==='^')t+=power();else t+=s[i++]}out.push(t)}
  if(i<=at)return [s];
 }
 return out};
const product=(t,rd)=>{
 const k=rd.op&&rd.how===2?t.search(/int|sum/):-1;
 if(k>=0&&(t.slice(0,k).match(/[([{]/g)||[]).length===(t.slice(0,k).match(/[)\]}]/g)||[]).length){const front=t.slice(0,k),half=front==='½';return (half||!front?'':product(front,rd))+(front.endsWith('/')?'/':'')+t.slice(k,k+3)+'{'+canon((half?'½':'')+t.slice(k+3),rd)+'}'}
 const parts=cut(t,(s,i)=>s[i]==='/');if(!parts)return t;
 if(rd.how<2)return parts.map((q,i)=>{const f=rd.how>0?factors(i?q.slice(1):q,rd):[i?q.slice(1):q];return (i?'/':'')+(i?f:f.sort()).join('*')}).join('');
 const top=factors(parts[0],rd).filter(f=>f!=='1'),low=parts.slice(1).flatMap(q=>factors(q.slice(1),rd)),h=top.indexOf('½');
 if(h>=0){top.splice(h,1);const n=low.findIndex(f=>/^\d+$/.test(f));if(n<0)low.push('2');else low[n]=String(2*low[n])}
 return (top.sort().join('*')||'1')+(low.length?'/'+low.sort().join('*'):'')};
function canon(s,rd){
 const rel=cut(s,(s,i)=>/[=<>,]/.test(s[i])&&!(s[i]==='='&&/[<>]/.test(s[i-1]||'')));if(!rel)return s;
 const sides=rel.map(r=>{const op=(/^(<=|>=|[=<>,])/.exec(r)||[''])[0],terms=cut(r.slice(op.length),(s,i)=>/[+-]/.test(s[i])&&i>0&&!/[\^/]/.test(s[i-1]));
  if(!terms)return {op,t:r.slice(op.length)};
  return {op,t:terms.filter(Boolean).map(t=>(t[0]==='-'?'-':'+')+product(t.replace(/^[+-]/,''),rd)).sort().join('')}});
 /* an equation may be written either way round */
 if(sides.length===2&&sides[1].op==='=')return sides.map(x=>x.t).sort().join('=');
 return sides.map(x=>x.op+x.t).join('')}
const reordered=(card,v)=>{const how=orderOf(card.a);if(how<0)return false;const rd=reader(how,[card.a,...card.accept]),c=s=>canon(tidy(s),rd),n=c(v),l=named(card);
 return [card.a,...card.accept].some(a=>c(a)===n)||!!l&&l.length===1&&!String(v).includes('=')&&c(card.a.slice(card.a.indexOf('=')+1))===n};
/* a one-word answer may be put in a sentence: "F is symmetric" for "symmetric". What comes before "is" must be "it", "they" or words from the card itself,
   so "F is not symmetric" and "the inverse is symmetric" stay wrong */
const sentence=(card,v)=>{const m=/^\s*([^=]+?)\s+(?:is|are)\s+([a-z][a-z\s-]{3,})$/i.exec(v);if(!m)return false;
 const words=t=>t.split(/[\s:;,()=]+/).map(norm),own=new Set([...words('it they this the a'),'',...words(card.q),...words(card.a)]);
 return m[1].split(/\s+/).every(w=>own.has(norm(w)))&&[card.a,...card.accept].some(a=>/^[a-z][a-z\s-]{3,}$/i.test(a)&&norm(a)===norm(m[2]))};
const accepts=(card,v)=>{const n=norm(v);if(!n)return false;const al=[card.a,...card.accept].map(norm);return al.includes(n)||al.some(a=>a.length>3&&bare(n)===bare(a))||rightSide(card,v)||reordered(card,v)||sentence(card,v)};
/* only the hidden symbols of a hint, in order. Commas, spaces and "and" between them are fine, and a symbol hidden twice may be typed once */
const fills=(gaps,v)=>{if(!gaps.length)return false;const n=norm('='+String(v).replace(/[,;]|\band\b/gi,' '));return n===norm('='+gaps.join(' '))||n===norm('='+[...new Set(gaps)].join(' '))};
const mask=a=>{let k=0;return [...a].map((c,j)=>/[A-Za-z0-9α-ωΑ-Ω]/.test(c)?((k++%2===0||j===0)?c:'_'):c).join('')};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* typed only when the answer is a formula, symbol or number that is quick to type on a phone; otherwise options at every level.
   An answer in words is about recognising the idea, not spelling it, so it is always chosen */
const LONG=20;
const wordy=a=>a.replace(/_[A-Za-z]+/g,'').replace(/f\((start|end)\)/g,'').split(/[^A-Za-z]+/).some(w=>/^[A-Za-z]?[a-z]{2,}$/.test(w)&&w.length>2&&!/^(and|a?sinh?|a?cosh?|tanh?|sec|cot|exp|det|curl|grad|div|with|length)$/.test(w));
/* a long formula is put together from blocks, with near-miss blocks mixed in. Such a card also has mode 'choose', for screens older than this */
const mode=c=>c.blocks?'build':c.mode||(c.tier==='S'||wordy(c.a)||!c.accept.length||Math.min(...c.accept.map(a=>a.length))>LONG?'choose':'type');
const pool=(c,l)=>shuffle([...c.blocks,...(l>2?c.decoys:[])]);
/* right in the order given, or in any other order that means the same */
const built=(c,l)=>l.length>0&&(l.join('|')===c.blocks.join('|')||l.length===c.blocks.length&&l.slice().sort().join('|')===c.blocks.slice().sort().join('|')&&(accepts(c,l.join(' '))||!!c.lead&&accepts(c,c.lead+' '+l.join(' '))));
const choiceOnly=c=>mode(c)==='choose';
/* options for a level: four at first, then more and closer ones. Returns indexes: 0 is right, 1-3 are c.wrong, 4+ are c.near */
function options(c,l){const near=(c.near||[]).map((_,i)=>i+4),wrong=[1,2,3];if(l<=1||!near.length)return shuffle([0,...wrong]);const n=l===2?5:7,pool=l===2?[...near.slice(0,2),...wrong]:[...near,...shuffle(wrong)];return shuffle([0,...pool.slice(0,n-1)])}
/* what a typed answer should look like, for when nothing else on the screen says so: the names to complete, then card.ask.
   An ask that starts with a small letter carries on from the names; one with a capital stands alone. Empty when the question ends in "= …" and has no ask */
function cue(c){
 const l=named(c),names=l&&l.map(p=>p.name+' = …').join(', '),k=c.ask||'';
 if(/^[^a-z]/.test(k))return k;
 if(names)return names+(k?', '+k:'');
 if(k)return 'Formula '+k;
 if(/= …$/.test(c.q))return '';
 if(/^[−-]?[\d.]+$/.test(c.a))return 'Give a number';
 if(/[=≤≥]/.test(c.a))return /=/.test(c.a)?'Whole equation':'Whole inequality';
 const w=c.a.replace(/\b(sinh?|cosh?|tanh?|sec|det|ln|crit|eff)/g,'');
 if(/[A-Za-z]{3}/.test(w)||/^[a-z]+( [a-z]+)*$/.test(w)&&w.length>1&&!/[\d/^]/.test(c.a)&&c.a===w)return /\s/.test(c.a)?'Answer in words':'One word';
 return 'Give a formula or value';
}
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
  if(!c.q||!c.a||!c.topic||!TIERS[c.tier]||!Array.isArray(c.accept)||!Array.isArray(c.wrong)||c.wrong.length!==3||new Set([c.a,...c.wrong,...(c.near||[])]).size!==4+(c.near||[]).length||c.mode&&!['type','choose'].includes(c.mode)||c.mode==='type'&&!c.accept.length||c.blocks&&!(Array.isArray(c.blocks)&&c.blocks.length>1&&Array.isArray(c.decoys)&&c.decoys.length>2&&!c.decoys.some(b=>c.blocks.includes(b))))return 'Card '+c.id+' is incomplete.';
 }
 return '';
}

/* ---------- progress ---------- */
const freshState=()=>({kind:'revision-backup',v:1,modules:{},cards:{},days:{},settings:{}});
const checkState=s=>!!(s&&s.kind==='revision-backup'&&s.v===1&&['modules','cards','days','settings'].every(k=>s[k]&&typeof s[k]==='object'&&!Array.isArray(s[k])));
const mod=(S,id)=>S.modules[id]||(S.modules[id]={t:0,stages:{},archived:false});
/* the cards an exam cannot be done without. A pack that marks none counts every card */
const essentials=p=>{const l=p.cards.filter(c=>c.essential);return l.length?l:p.cards};
const others=p=>{const e=new Set(essentials(p));return p.cards.filter(c=>!e.has(c))};
const inTier=(c,t)=>t==='all'||(t==='E'?!!c.essential:c.tier===t);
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
/* Which module the Learn button offers. Modules take turns, and one with a nearer exam or more cards left gets more of them.
   A module drops out once it is mastered or its exam has passed. `turn` is what a module is owed; the first time, it comes from past answers. */
function shares(S,packs,d){
 const l=packs.filter(p=>{const e=examOf(S,p),n=counts(S,p.cards);return !mod(S,p.id).archived&&n.now<n.total&&!(e&&e<d)}).map(p=>{const e=examOf(S,p),n=counts(S,p.cards),days=e?Math.max(1,daysBetween(d,e)):60;return {p,w:(n.total-n.now)/days**2}});
 const all=l.reduce((a,x)=>a+x.w,0);for(const x of l)x.w/=all;return l;
}
function owed(S,l){
 const fresh=l.every(x=>mod(S,x.p.id).turn===undefined),t=l.reduce((a,x)=>a+mod(S,x.p.id).t,0);
 return l.map(x=>({...x,o:(fresh?(t?-mod(S,x.p.id).t/t:0):mod(S,x.p.id).turn||0)+x.w}));
}
function suggest(S,packs,d){const l=owed(S,shares(S,packs,d));return l.length?l.reduce((a,x)=>x.o>a.o+1e-9?x:a).p:null}
/* one short session of module `id` was done */
function tookTurn(S,packs,id,d){for(const x of owed(S,shares(S,packs,d)))mod(S,x.p.id).turn=Math.max(-1.5,Math.min(1.5,x.o-(x.p.id===id?1:0)))}
const weakCards=(S,cards)=>cards.filter(c=>strength(S.cards[c.id])==='weak');
const dueCards=(S,packs,d)=>packs.filter(p=>!mod(S,p.id).archived).flatMap(p=>p.cards.filter(c=>{const x=S.cards[c.id];return x&&x.lv>=4&&x.next<=d}));

/* new cards a day that would finish a module the day before its exam, leaving that last day for reviews. 0 when there is no exam ahead or nothing left */
function pace(S,p,d){const e=examOf(S,p),n=counts(S,p.cards),left=n.total-n.now,days=e?daysBetween(d,e):0;return left&&days>0?Math.ceil(left/Math.max(1,days-1)):0}

/* How many essential cards of a module were mastered when day `d` began, so that the day's target stays put as cards are mastered.
   Kept from the first answer of the day, by pack version, because an update can change which cards are essential. A day begun before this was kept is worked out from the cards first mastered on it */
const startKey=p=>p.id+'@'+p.version,seenKey=p=>startKey(p)+':seen';
function atStart(S,p,d){const f=S.days[d]&&S.days[d].from;if(f&&Number.isInteger(f[startKey(p)]))return f[startKey(p)];const e=examOf(S,p),l=essentials(p);return counts(S,l).now-l.filter(c=>{const x=card(S,c.id);return x.lv>=4&&x.last===d&&!x.step&&x.next===nextDate(0,d,e)}).length}
/* today's share of the essential cards of a module that has an exam: {need,done,slipped}, or null when nothing is asked. A mastered card that is missed and not yet
   won back takes one off what is done; past nothing, it is added to what is needed */
function quota(S,p,d){
 const e=examOf(S,p),days=e?daysBetween(d,e):0;if(days<1)return null;
 const from=atStart(S,p,d),l=essentials(p),net=counts(S,l).now-from,slipped=Math.max(0,-net),need=Math.ceil(Math.max(0,l.length-from)/Math.max(1,days-1))+slipped;
 return need?{need,done:Math.max(0,net),slipped}:null;
}

/* the rest of the cards only have to be seen once before the exam. {need,done}, or null when there are none left to see */
const seenAtStart=(S,p,d)=>{const f=S.days[d]&&S.days[d].from,k=seenKey(p);return f&&Number.isInteger(f[k])?f[k]:counts(S,others(p)).seen};
function seeQuota(S,p,d){
 const e=examOf(S,p),days=e?daysBetween(d,e):0;if(days<1)return null;
 const l=others(p),from=seenAtStart(S,p,d),need=Math.ceil(Math.max(0,l.length-from)/Math.max(1,days-1));
 return need?{need,done:counts(S,l).seen-from}:null;
}
/* look : new cards shown once each, with no questions, until today's share has been seen */
function lookSession(S,p,d){const q=seeQuota(S,p,d),n=q?Math.max(0,q.need-q.done):0,rest=new Set(others(p));const cards=learnSession(p,'all',c=>rest.has(c)&&!card(S,c.id).seen).cards.slice(0,n);return {kind:'look',cards,cur:null,asked:0,right:0,total:cards.length}}

/* ---------- sessions ----------
 learn : new cards are fed in a few at a time until the deck is mastered
 review: each queued card is asked once from memory; misses are drilled back up */
const learnSession=(p,tier,only)=>({kind:'learn',cards:p.cards.map((c,i)=>[c,i]).filter(([c])=>inTier(c,tier)&&(!only||only(c))).sort((a,b)=>!!b[0].essential-!!a[0].essential||ORDER[a[0].tier]-ORDER[b[0].tier]||(a[0].order??a[1])-(b[0].order??b[1])).map(x=>x[0]),cur:null,asked:0,right:0});
const reviewSession=cards=>({kind:'review',cards,queue:shuffle(cards.map(c=>c.id)),relearn:[],t:0,due:{},cur:null,asked:0,right:0,first:0,total:cards.length});

/* short : LENGTH steps, a few minutes, then stop, whatever is left. Every step moves the bar on, right or wrong.
   Old cards (half learned, or mastered and due for a review) alternate with new ones, and each card comes back
   a little later in the same session. The more that is half learned, the fewer new cards are started. */
const LENGTH=15,REVIEW=12,LATE=3;
function shortSession(S,p,d,tier='all',only,length=LENGTH){
 const s={...learnSession(p,tier,only),kind:'short',length,at:0,day:d,first:0,t:0,due:{},relearn:[],mine:[],fresh:0},inside=new Set(s.cards.map(c=>c.id)),x=c=>card(S,c.id);
 const half=s.cards.filter(c=>x(c).seen&&x(c).lv<4).sort((a,b)=>!!b.essential-!!a.essential||(strength(x(b))==='weak')-(strength(x(a))==='weak')||x(a).due-x(b).due).slice(0,5);
 /* reviews come from this topic first, then from the rest of the module */
 const due=p.cards.filter(c=>x(c).lv>=4&&x(c).next<=d).sort((a,b)=>inside.has(b.id)-inside.has(a.id)||(x(a).next<x(b).next?-1:1)).slice(0,only&&half.length===s.cards.length?0:half.length>2?3:5);
 const room=Math.floor((length-half.length*1.6-due.length)/3.4),nu=s.cards.filter(c=>!x(c).seen).slice(0,Math.max(half.length<5?1:0,Math.min(4,room)));
 const old=[];for(let i=0;i<Math.max(half.length,due.length);i++){if(due[i])old.push(due[i]);if(half[i])old.push(half[i])}
 s.plan=[];for(let i=0;i<Math.max(old.length,nu.length);i++){if(old[i])s.plan.push(old[i].id);if(nu[i])s.plan.push(nu[i].id)}
 return s;
}
/* until : one short session after another without a stop, until the module's share for the day is mastered. Only essential cards are asked. It keeps the day it began on,
   so going past midnight does not start a new target. Each round is planned afresh, so half-learned cards still come first */
function untilSession(S,p,d){return {...shortSession(S,{...p,cards:essentials(p)},d),until:p,all:new Set()}}
const reached=(S,s)=>{const q=quota(S,s.until,s.day);return !q||q.done>=q.need};
function pickUntil(S,s){
 if(reached(S,s))return null;
 const id=pickShort(S,s);if(id)return id;
 const n=shortSession(S,{...s.until,cards:s.cards},s.day);Object.assign(s,{plan:n.plan,at:0,mine:[],turned:false});return pickShort(S,s);
}
function pickShort(S,s){
 if(s.at>=s.length||!s.cards.length)return null;
 const prev=s.cur,x=i=>card(S,i),t=mod(S,modOf(s.cards[0].id)).t,late=s.at>s.length-LATE,fine=i=>i!==prev&&(x(i).seen||!late),by=(a,b)=>x(a).due-x(b).due||x(a).lv-x(b).lv;
 const again=s.mine.filter(i=>x(i).lv<4&&i!==prev).sort(by),take=l=>l.find(i=>!s.mine.includes(i)&&fine(i)),ids=s.cards.map(c=>c.id);
 const raw=again.filter(i=>x(i).lv<2); /* no third new idea until one of the last two has been asked */
 return again.find(i=>x(i).due<=t)||(raw.length>1?raw[0]:null)||take(s.plan)||take(ids.filter(i=>x(i).seen&&x(i).lv<4))||(again.length<2&&take(ids.filter(i=>!x(i).seen)))||again[0]
  ||take(ids.filter(i=>x(i).lv>=4).sort((a,b)=>x(a).next<x(b).next?-1:1))||s.mine.find(i=>x(i).lv<4)||(late&&ids.some(i=>!x(i).seen)&&s.mine.find(i=>i!==prev))||null; /* too late for a new idea and nothing half learned: go over one again */
}

function pick(S,s){
 if(s.kind==='short'){const id=s.until?pickUntil(S,s):pickShort(S,s);if(id&&s.all)s.all.add(id);if(id&&!s.mine.includes(id)){s.mine.push(id);if(!card(S,id).seen)s.fresh++}s.cur=id;s.isReview=!!id&&card(S,id).lv>=4;return id}
 if(s.kind==='look'){const c=s.cards.find(c=>!card(S,c.id).seen);s.isReview=false;return s.cur=c?c.id:null}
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
/* right answers that count towards today's goal. Days from before this was kept have only the plain total */
const goalCount=day=>day?day.done??day.right??0:0;
const modOf=id=>id.replace(/-[^-]+$/,'');
const level=(S,s)=>s.isReview?3:Math.min(3,card(S,s.cur).lv);

function answer(S,s,p,ok,d){
 const id=s.cur,m=mod(S,p.id),x={...card(S,id)},log=today(S,d),exam=examOf(S,p),was=x.lv,again=s.isReview&&x.last===d;
 log.done=goalCount(log);log.from={...log.from,[startKey(p)]:atStart(S,p,d),[seenKey(p)]:seenAtStart(S,p,d)};
 s.undo={id,x:S.cards[id]?{...S.cards[id]}:null,t:m.t,log:{...log},stages:{...m.stages},s:{t:s.t,asked:s.asked,right:s.right,first:s.first,at:s.at,relearn:s.relearn&&s.relearn.slice(),due:s.due&&{...s.due}},isReview:s.isReview};
 m.t++;x.seen=true;x.last=d;if(s.kind==='short')s.at++;
 if(s.isReview){
  s.t++;s.asked++;log.reviews++;
  if(ok){s.first++;s.right++;log.right++;const early=x.next&&x.next>d;x.step=early?(x.step||0):Math.min((x.step||0)+1,STEPS.length-1);x.next=nextDate(x.step,d,exam)}
  else{log.wrong++;x.lv=2;x.step=0;x.due=m.t+2;delete x.next;s.relearn.push(id);s.due[id]=s.t+2}
 }else{
  if(was>0){s.asked++;if(ok){s.right++;log.right++}else log.wrong++}
  /* a card that is typed goes from the options straight to memory, so that it is typed once. The hint is for when that goes wrong */
  const skip=ok&&was===1&&!choiceOnly(p.cards.find(c=>c.id===id));
  x.lv=ok?Math.min(4,x.lv+(skip?2:1)):Math.max(1,x.lv-1);
  const gap=ok?GAP[Math.min(x.lv,3)]:2;x.due=m.t+gap;
  if(s.kind==='review'){s.t++;s.due[id]=s.t+gap;if(x.lv>=4)s.relearn=s.relearn.filter(i=>i!==id)}
  if(x.lv>=4){x.step=0;x.next=nextDate(0,d,exam);if((x.best||0)<4)log.mastered++}
 }
 /* the daily goal: right answers only. Reading a new card is not an answer, and a mastered card counts once a day */
 if(ok&&was>0&&!again)log.done++;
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
return {LEVELS,TIERS,STAGES,STEPS,day,addDays,daysBetween,norm,canon,accepts,fills,cue,mask,shuffle,mode,choiceOnly,pool,built,options,optionText,strength,tally,weakCards,suggest,tookTurn,checkPack,freshState,checkState,mod,card,today,examOf,nextDate,counts,markStages,dueCards,learnSession,reviewSession,shortSession,untilSession,reached,LENGTH,REVIEW,pick,level,answer,overturn,setExam,modOf,pace,quota,seeQuota,lookSession,essentials,inTier,goalCount};
})();
if(typeof module!=='undefined')module.exports=Core;
