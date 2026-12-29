const test=require('node:test'),A=require('node:assert'),fs=require('fs'),path=require('path');
const C=require('../web/core.js');
const dir=path.join(__dirname,'../content/packs');
const packs=fs.readdirSync(dir).map(f=>JSON.parse(fs.readFileSync(path.join(dir,f))));
const D='2026-12-22';
const learn=(S,p,tier='all',right=()=>true,d=D)=>{const s=C.learnSession(p,tier);let n=0,id;while((id=C.pick(S,s))){C.answer(S,s,p,right(n),d);if(++n>20000)throw Error('never ends')}return n};

test('packs are valid and card IDs are unique across packs',()=>{const ids=packs.flatMap(p=>{A.equal(C.checkPack(p),'');return p.cards.map(c=>c.id)});A.equal(new Set(ids).size,ids.length)});
test('typed answers: right ones pass, distractors fail',()=>{for(const p of packs)for(const c of p.cards){for(const v of [c.a,...c.accept])A.ok(C.accepts(c,v),c.id+' rejects '+v);if(C.mode(c)==="type")for(const w of c.wrong)A.ok(!C.accepts(c,w),c.id+' accepts wrong answer '+w)}});
test('half, powers and Greek names are interchangeable',()=>{A.equal(C.norm('½ρU²'),C.norm('1/2 rho U^2'));A.equal(C.norm('0.5rhoU^2'),C.norm('(1/2)ρU²'));A.equal(C.norm('K⁻¹'),C.norm('k^-1'));A.equal(C.norm('½Jθ̇²'),C.norm('0.5 J theta.^2'));A.notEqual(C.norm('½Jθ̇²'),C.norm('½Jθ²'));A.notEqual(C.norm('11/2'),C.norm('1½'));A.notEqual(C.norm('05'),C.norm('0.5'))});
test('norms may be typed with two plain bars',()=>{const c=packs.flatMap(p=>p.cards).find(c=>c.id==='m2-001');A.ok(C.accepts(c,'||x+y||²+||x-y||²=2||x||²+2||y||²'));A.ok(!C.accepts(c,'||x+y||²+||x-y||²=||x||²+||y||²'));for(const p of packs)for(const c of p.cards)for(const v of [c.a,...c.accept])A.ok(C.accepts(c,v.replace(/‖/g,'||')),c.id+' rejects '+v+' with plain bars')});
test("a phone keyboard's own dots, dashes and division sign are understood",()=>{const all=packs.flatMap(p=>p.cards),c=all.find(c=>c.id==='m2-080');A.ok(C.accepts(c,'a • b = 0'));A.ok(!C.accepts(c,'a × b = 0'));for(const c of all)for(const v of [c.a,...c.accept]){for(const d of '•∙⋅‧')A.ok(C.accepts(c,v.replace(/·/g,d)),c.id+' rejects '+v+' with '+d);A.ok(C.accepts(c,v.replace(/[−–]/g,'—')),c.id+' rejects '+v+' with a long dash')}A.equal(C.norm('M ÷ I'),C.norm('M/I'))});
test('symbol bar input is understood',()=>{A.equal(C.norm('∫ M_i M̄_j/EI dz'),C.norm('int(MiMbarj/EI dz)').replace(/[()]/g,''));A.equal(C.norm('ℓ⁴'),C.norm('l^4'));A.equal(C.norm('∇²φ'),C.norm('del^2phi'));A.equal(C.norm('θ\u0307'),C.norm('thetadot'))});
test('learning a module reaches all three stages',()=>{for(const p of packs){const S=C.freshState();const n=learn(S,p);A.equal(n,p.cards.reduce((a,c)=>a+(C.choiceOnly(c)?4:3),0));A.deepEqual(Object.keys(S.modules[p.id].stages),['see','practise','master']);A.equal(S.days[D].mastered,p.cards.length)}});
test('learning still finishes with mistakes',()=>{const S=C.freshState();learn(S,packs[0],'all',n=>n%3!==0);A.equal(C.counts(S,packs[0].cards).now,packs[0].cards.length)});
test('at most 7 cards are in play',()=>{const S=C.freshState(),p=packs[0],s=C.learnSession(p,'all');for(let i=0;i<150;i++){if(!C.pick(S,s))break;C.answer(S,s,p,true,D);A.ok(p.cards.filter(c=>{const x=C.card(S,c.id);return x.seen&&x.lv<4}).length<=7)}});
test('review: due tomorrow, a miss is relearned, stages are kept',()=>{const S=C.freshState(),p=packs[0];learn(S,p);A.equal(C.dueCards(S,[p],D).length,0);const d='2026-12-23',due=C.dueCards(S,[p],d);A.equal(due.length,p.cards.length);const s=C.reviewSession(due);let first=true,n=0;while(C.pick(S,s)){C.answer(S,s,p,!first,d);first=false;n++}A.equal(n,due.length+2);A.equal(s.first,due.length-1);A.equal(C.dueCards(S,[p],d).length,0);A.equal(S.modules[p.id].stages.master,D)});
test('overturning a wrong answer equals having been right',()=>{const p=packs[0],a=C.freshState(),b=C.freshState();for(const S of [a,b])learn(S,p);const d='2026-12-23',c=[p.cards[0]],sa=C.reviewSession(c),sb=C.reviewSession(c);C.pick(a,sa);C.pick(b,sb);C.answer(a,sa,p,true,d);C.answer(b,sb,p,false,d);C.overturn(b,sb,p,d);A.deepEqual(b,a);A.equal(C.pick(b,sb),null)});
test('intervals grow but never skip the day before the exam',()=>{A.equal(C.nextDate(2,'2026-12-30','2027-01-04'),'2027-01-03');A.equal(C.nextDate(0,'2026-12-22','2027-01-04'),'2026-12-23');A.equal(C.nextDate(1,'2027-01-03','2027-01-04'),'2027-01-06');A.equal(C.nextDate(3,'2027-02-01',''),'2027-02-17')});
test('archived modules drop out of reviews',()=>{const S=C.freshState(),p=packs[0];learn(S,p);C.mod(S,p.id).archived=true;A.equal(C.dueCards(S,[p],'2027-03-01').length,0)});
test('a pack update keeps progress, even for reworded cards',()=>{const S=C.freshState(),p=packs[0];learn(S,p);const q=JSON.parse(JSON.stringify(p));q.version=2;q.cards[0].q='Reworded';q.cards.push({...q.cards[1],id:p.id+'-900',q:'New'});A.equal(C.checkPack(q),'');const n=C.counts(S,q.cards);A.equal(n.now,p.cards.length);A.equal(C.pick(S,C.learnSession(q,'all')),p.id+'-900');A.equal(C.mod(S,p.id).stages.master,D)});
test('bad packs and backups are refused',()=>{A.ok(C.checkPack({}));A.ok(C.checkPack({...packs[0],cards:[packs[0].cards[0],packs[0].cards[0]]}));A.ok(!C.checkState({kind:'revision-backup',v:1}));A.ok(C.checkState(JSON.parse(JSON.stringify(C.freshState()))))});
test('long answers are chosen, short ones typed, and options grow closer',()=>{const all=packs.flatMap(p=>p.cards);for(const c of all){if(C.mode(c)==='type')A.ok(Math.min(...c.accept.map(a=>a.length))<=20||c.mode==='type',c.id);for(const l of[1,2,3]){const o=C.options(c,l);A.ok(o.includes(0));A.equal(new Set(o.map(i=>C.optionText(c,i))).size,o.length)}if((c.near||[]).length>2)A.ok(C.options(c,3).length>C.options(c,1).length)}});
test('strength follows the last answers',()=>{const S=C.freshState(),p=packs[0],s=C.learnSession(p,'all');const id=C.pick(S,s);A.equal(C.strength(S.cards[id]),'new');C.answer(S,s,p,true,D);A.equal(C.strength(S.cards[id]),'learning');s.cur=id;C.answer(S,s,p,false,D);A.equal(C.strength(S.cards[id]),'weak');A.equal(C.weakCards(S,p.cards).length,1);for(let i=0;i<3;i++){s.cur=id;C.answer(S,s,p,true,D)}A.equal(C.strength(S.cards[id]),'strong')});

const quick=(S,p,d,right=()=>true,only)=>{const s=C.shortSession(S,p,d,'all',only),seq=[];let id;while((id=C.pick(S,s))){const lv=C.card(S,id).lv,isNew=!C.card(S,id).seen;seq.push({id,lv,isNew,rev:s.isReview});C.answer(S,s,p,right(seq.length),d);A.ok(seq.length<=C.LENGTH)}return{s,seq}};
test('a short session stops on time, right or wrong, and never asks the same card twice running',()=>{for(const p of packs)for(const right of[()=>true,()=>false,n=>n%3>0]){const S=C.freshState();for(let k=0;k<12;k++){const{seq}=quick(S,p,C.addDays(D,k),right);A.equal(seq.length,C.LENGTH);seq.forEach((q,i)=>i&&A.notEqual(q.id,seq[i-1].id));A.ok(!seq.slice(-2).some(q=>q.isNew),'a new idea needs time to be asked again');A.ok(seq.filter(q=>q.isNew).length<=4)}}});
test('later sessions mix new ideas, half-learned cards and reviews',()=>{const S=C.freshState(),p=packs[0];let mixed=0;for(let k=0;k<12;k++){const{seq}=quick(S,p,C.addDays(D,k),n=>n%5>0),had=new Set(seq.filter(q=>q.isNew).map(q=>q.id));if(k>2&&had.size&&seq.some(q=>!had.has(q.id)))mixed++}A.ok(mixed>=6,'mixed '+mixed)});
test('short sessions on one topic master it and then finish early',()=>{for(const p of packs)for(const t of new Set(p.cards.map(c=>c.topic))){const S=C.freshState(),only=c=>c.topic===t,l=p.cards.filter(only);let k=0;while(l.some(c=>C.card(S,c.id).lv<4)){A.ok(++k<60,p.id+' '+t);const{seq}=quick(S,p,D,()=>true,only);A.ok(seq.every(q=>q.rev||l.some(c=>c.id===q.id)))}}});
test('counting a wrong answer as right does not use up another step',()=>{const S=C.freshState(),p=packs[0],s=C.shortSession(S,p,D);C.pick(S,s);C.answer(S,s,p,true,D);C.pick(S,s);C.answer(S,s,p,false,D);A.equal(s.at,2);C.overturn(S,s,p,D);A.equal(s.at,2)});

const YEAR=['s2','m2','a2'].map(id=>packs.find(p=>p.id===id));
const turns=(S,n,d)=>Array.from({length:n},()=>{const p=C.suggest(S,YEAR,d);C.tookTurn(S,YEAR,p.id,d);return p.id});
test('the Learn button rotates between modules, nearest exam most often',()=>{const S=C.freshState(),got=turns(S,30,'2026-12-23'),n=id=>got.filter(x=>x===id).length;A.equal(got[0],'s2');for(const p of YEAR)A.ok(n(p.id)>=8,got.join(' '));A.ok(n('s2')>=n('m2')&&n('s2')>=n('a2'));for(let i=0;i<26;i++)A.equal(new Set(got.slice(i,i+5)).size,3)});
test('the rotation starts with the modules left behind',()=>{const S=C.freshState();C.mod(S,'s2').t=150;C.mod(S,'m2').t=8;const got=turns(S,4,'2026-12-23');A.notEqual(got[0],'s2');A.notEqual(got[1],'s2');A.ok(got.includes('s2'))});
test('a module leaves the rotation when mastered, archived or past its exam',()=>{let S=C.freshState();A.ok(!turns(S,12,'2027-01-05').includes('s2'));A.ok(turns(S,4,'2027-01-08').every(x=>x==='a2'));A.equal(C.suggest(S,YEAR,'2027-01-09'),null);S=C.freshState();learn(S,YEAR[0]);A.ok(!turns(S,8,'2026-12-23').includes('s2'));S=C.freshState();C.mod(S,'m2').archived=true;A.ok(!turns(S,8,'2026-12-23').includes('m2'))});
test("today's share stays put as cards are mastered, and says when it is enough",()=>{
 const p={...packs[0],exam:'2027-01-04'},d='2026-12-24',S=C.freshState(),n=p.cards.length,need=Math.ceil(n/10);A.deepEqual(C.quota(S,p,d),{need,done:0,slipped:0});
 const master=(c,day)=>{const s=C.learnSession({...p,cards:[c]},'all');while(C.card(S,c.id).lv<4){C.pick(S,s);C.answer(S,s,p,true,day)}};
 for(let i=0;i<need;i++){A.equal(C.quota(S,p,d).done,i);master(p.cards[i],d);A.equal(C.quota(S,p,d).need,need)}A.equal(C.quota(S,p,d).done,need);
 delete S.days[d].from;A.deepEqual(C.quota(S,p,d),{need,done:need,slipped:0});
 const e='2026-12-25',miss=c=>{const s=C.reviewSession([c]);C.pick(S,s);C.answer(S,s,p,false,e);return s},then=Math.ceil((n-need)/9);A.deepEqual(C.quota(S,p,e),{need:then,done:0,slipped:0});
 const s=miss(p.cards[0]);A.deepEqual(C.quota(S,p,e),{need:then+1,done:0,slipped:1});C.overturn(S,s,p,e);A.deepEqual(C.quota(S,p,e),{need:then,done:0,slipped:0});
 miss(p.cards[1]);master(p.cards[1],e);A.deepEqual(C.quota(S,p,e),{need:then,done:0,slipped:0});A.ok(C.checkState(JSON.parse(JSON.stringify(S))));
 A.equal(C.quota(S,p,'2027-01-04'),null);A.equal(C.quota(S,{...p,exam:''},d),null)});
test('meeting the share every day masters a module by the day before its exam',()=>{const p={...packs[0],exam:'2027-01-04'},S=C.freshState();let d='2026-12-24',i=0;while(d<'2027-01-03'){const q=C.quota(S,p,d);for(let k=q?q.need:0;k>0&&i<p.cards.length;k--){const s=C.learnSession({...p,cards:[p.cards[i]]},'all');while(C.card(S,p.cards[i].id).lv<4){C.pick(S,s);C.answer(S,s,p,true,d)}i++}d=C.addDays(d,1)}A.equal(C.counts(S,p.cards).now,p.cards.length)});
test('keep going stops exactly when the share for the day is mastered, even with mistakes',()=>{
 for(const p0 of packs)for(const every of [0,4,2]){const p={...p0,exam:'2027-01-04'},S=C.freshState(),d='2026-12-28';
  for(const c of p.cards.slice(0,20))S.cards[c.id]={lv:4,best:4,seen:true,due:0,step:0,next:d,last:'2026-12-27'};
  const s=C.untilSession(S,p,d),need=C.quota(S,p,d).need,met=new Set();let id,n=0,prev=null,twice=0;
  while((id=C.pick(S,s))){A.ok(!C.reached(S,s));if(id===prev)twice++;prev=id;met.add(id);C.answer(S,s,p,!every||++n%every!==0,d);A.ok(++n<20000)}
  const q=C.quota(S,p,d);A.ok(q.done>=q.need);A.ok(q.need>=need);A.equal(s.all.size,met.size);A.ok(twice<=2,p.id+' repeats '+twice);A.equal(C.pick(S,s),null)}});
test('keep going past midnight keeps the target it began with',()=>{const p={...packs[0],exam:'2027-01-04'},S=C.freshState(),d='2026-12-28',s=C.untilSession(S,p,d);let n=0;while(C.pick(S,s)){C.answer(S,s,p,true,n++<20?d:'2026-12-29');A.ok(n<5000)}A.equal(C.counts(S,p.cards).now,C.quota(S,p,d).need)});
test('the daily pace finishes a module the day before its exam',()=>{const p={...packs[0],exam:'2027-01-04'},S=C.freshState(),n=p.cards.length;A.equal(C.pace(S,p,'2026-12-24'),Math.ceil(n/10));A.equal(C.pace(S,p,'2027-01-03'),n);A.equal(C.pace(S,p,'2027-01-04'),0);A.equal(C.pace(S,{...p,exam:''},'2026-12-24'),0);learn(S,p);A.equal(C.pace(S,p,'2026-12-24'),0)});

test('a formula may be typed without its "r ="',()=>{const all=packs.flatMap(p=>p.cards),by=id=>all.find(c=>c.id===id);
 A.ok(C.accepts(by('s2-009'),'ΣN_b N̄_b L_b/(E_b A_b)'));A.ok(C.accepts(by('m2-134'),'2a cosθ'));A.ok(C.accepts(by('m2-124'),'a tan t'));
 A.ok(!C.accepts(by('m2-124'),'tan t'));A.ok(!C.accepts(by('m2-133'),'π/4'));A.ok(!C.accepts(by('s2-009'),'ΣN_b L_b/(E_b A_b)'));
 for(const id of ['a2-125','m2-055','m2-126','s2-022'])for(const v of ['0','1'])A.ok(!C.accepts(by(id),v),id);
 for(const c of all)if(C.mode(c)==="type")for(const w of c.wrong){const i=w.indexOf('=');const v=w.slice(i+1);if(i>0&&!c.accept.some(a=>C.norm(a)===C.norm(v)))A.ok(!C.accepts(c,v),c.id+' accepts part of '+w)}});
test('from memory, every typed card says what to give without giving it away',()=>{const all=packs.flatMap(p=>p.cards),by=id=>all.find(c=>c.id===id);
 for(const c of all){if(C.choiceOnly(c))continue;const k=C.cue(c);A.ok(k||/= …$/.test(c.q),c.id+' says nothing');A.ok(!k||!C.accepts(c,k),c.id);if(C.norm(c.a).length>4)A.ok(!C.norm(k).includes(C.norm(c.a)),c.id+' gives the answer away: '+k)}
 A.equal(C.cue(by('m2-084')),'x = …, y = …, using r and θ');A.equal(C.cue(by('a2-020')),'Formula using ρ, V, L and μ');A.equal(C.cue(by('m2-137')),'One word');
 const p=by('m2-084');for(const v of ['x = r cos θ, y = r sin θ','r cos θ, r sin θ','rcostheta and rsintheta','x=rcosθ; y=rsinθ'])A.ok(C.accepts(p,v),v);
 for(const v of ['r sin θ, r cos θ','y = r cos θ, x = r sin θ','r cos θ','x = r cos θ'])A.ok(!C.accepts(p,v),v)});

test('the order of terms and factors does not matter, but signs, divisions and vectors do',()=>{
 const all=packs.flatMap(p=>p.cards),by=id=>all.find(c=>c.id===id);
 const yes={'m2-120':['cos a sin b + cos b sin a','cosasinb+cosbsina','cos(b) sin(a) + sin(b) cos(a)','sin b cos a + sin a cos b'],'s2-014':['r + b − 2j','m = r − 2j + b','b + r − 2j = m'],'m2-121':['−sin a sin b + cos a cos b','cos b cos a − sin b sin a'],'m2-180':['√(b² + a²)'],'a2-195':['2/(1 + γ)'],'a2-193':['½V² + c_pT'],'a2-119':['½ρV² + p = p₀','p₀ = p + ½ρV²','p + ½V²ρ = p₀'],'a2-160':['i sinθ + cosθ'],'m2-089':['(cos 2t + 1)/2']};
 const no={'m2-120':['cos a sin b − cos b sin a','cos a sin a + cos b sin b','sin b sin a + cos b cos a'],'m2-121':['sin a sin b − cos a cos b'],'s2-014':['2j − b − r','r − b − 2j'],'a2-195':['(1 + γ)/2'],'a2-119':['p₀ + ½ρV² = p']};
 for(const id in yes)for(const v of yes[id])A.ok(C.accepts(by(id),v),id+' rejects '+v);
 for(const id in no)for(const v of no[id])A.ok(!C.accepts(by(id),v),id+' accepts '+v);
 const card=(a,accept=[])=>({a,accept,wrong:[]});
 for(const [a,v] of [['a × b','b × a'],['[B]ᵀ[D][B]','[D][B][B]ᵀ'],['(A + B)⁻¹(C + D)','(C + D)(A + B)⁻¹'],['a/b','b/a'],['x − y','y − x'],['x^2 y','x y^2'],['N_a L_b','N_b L_a'],['a1b2','a2b1']])A.ok(!C.accepts(card(a),v),a+' accepts '+v);
 for(const c of all)if(C.mode(c)==="type")for(const w of [...c.wrong,...(c.near||[])])if(!['m2-161 M = ∭ ρ dA','a2-200 p₀A'].includes(c.id+' '+w))A.ok(!C.accepts(c,w),c.id+' accepts '+w); /* those two: norm() reads every integral sign alike and a star as multiply */
 for(const c of all)for(const v of ['(','a+','|','^','^(','sin','/','=','a^-',')(','+-','a=(','sin^','[x)'])C.accepts(c,v)});

test('subscripts, integrals, derivatives and halves may be typed in any correct order, along x or z',()=>{const all=packs.flatMap(p=>p.cards),by=id=>all.find(c=>c.id===id);
 const yes={'s2-082':['PL/AE','LP/EA','PL/(AE)'],'s2-088':['∫M²/2EI dx','∫M²/2EI dz','∫M²/(2IE)dx','U=∫M²/2EIdx','½∫M²/(EI) dz'],'s2-009':['ΣL_bN̄_bN_b/(A_bE_b)','r = Σ N̄_b N_b L_b/A_bE_b'],'s2-138':['ΣLN_B²/(AE)'],'s2-008':['∫M̄_jM_i/IE dx'],'a2-164':['∬dA ω'],'a2-056':['∂p/∂n=U²ρ/R','U²ρ/R'],'a2-057':['-ωUρ'],'a2-118':['VAρ'],'a2-047':['sinβ M₁','M₁sin(β)'],'a2-089':['sinα C_N'],'m2-175':['‖b‖‖a‖ sinθ','||b||||a||sinθ','sinθ|a||b|'],'m2-079':['b·a/(‖b‖‖a‖)'],'m2-024':['dA = r dθ dr'],'m2-085':['r dz dr dθ'],'s2-092':['L⁴w/8IE'],'s2-086':['kx²/2','x²k/2'],'s2-083':['Ad²+I_c','d²A+I_c'],'s2-034':['dS/dx=-w','-w=dS/dz'],'s2-066':['S=dM/dx'],'s2-163':['sin(πnx/L)'],'a2-027':['sinα 2π','2πsin(α)'],'a2-193':['V²/2+Tc_p'],'s2-182':['√(E/σ_Y)π'],'s2-142':['ω_uξ'],'s2-137':['-δ_A/δ_B'],'s2-187':[],'a2-011':['Γ/(4πRU)','Γ/4RUπ'],'s2-067':["-v''IE"],'m2-029':['1/M ∬ρx dA'],'a2-021':['½r²Ω²ρ+p_c'],'s2-044':['EIπ²/L²'],'s2-036':['C4 cos λx + C1 sinh λx + C2 cosh λx + C3 sin λx'],'m2-161':['∬dAρ']};
 const no={'s2-088':['∫M/2EI dx','∫M²/EI dx','∫M²/2EI','∫M²EI/2 dx'],'s2-082':['PA/LE','PE/AL','AE/PL'],'s2-009':['ΣN_bL_b/(E_bA_b)','ΣN_bN̄_bE_b/(L_bA_b)'],'s2-137':['-δ_B/δ_A'],'s2-008':['∫M_i/EI dx'],'a2-061':['∂y/∂ψ'],'s2-034':['dS/dx=w'],'m2-029':['∬ρx dA'],'m2-161':['ρ∬dA'],'s2-119':['rashe force']};
 for(const id in yes)for(const v of yes[id])A.ok(C.accepts(by(id),v),id+' rejects '+v);
 for(const id in no)for(const v of no[id])A.ok(!C.accepts(by(id),v),id+' accepts '+v);
 A.ok(!C.accepts(by('m2-059'),'(a·b)c − (a·c)b'));A.ok(!C.accepts(by('m2-162'),'∫ f dx / ∫ g dy'))});

test('a one-word answer may be typed as a sentence, but not with the wrong subject or a "not"',()=>{const all=packs.flatMap(p=>p.cards),c=all.find(c=>c.id==='s2-012');
 for(const v of ['F is symmetric','it is symmetric','The matrix is symmetric','They are equal','Fij = Fji','F_ij = F_ji, F is symmetric'])A.ok(C.accepts(c,v),'rejects '+v);
 for(const v of ['F is not symmetric','F is antisymmetric','the inverse is symmetric','not equal','Fij = -Fji'])A.ok(!C.accepts(c,v),'accepts '+v);
 for(const k of all)if(!C.choiceOnly(k))for(const w of k.wrong)A.ok(!C.accepts(k,'it is '+w),k.id+' accepts it is '+w)});

test('an answer in words is chosen, and a typed card is typed once unless it is missed',()=>{const all=packs.flatMap(p=>p.cards),by=id=>all.find(c=>c.id===id);
 for(const id of ['s2-069','a2-106','m2-137','s2-028'])A.ok(C.choiceOnly(by(id)),id);for(const id of ['s2-014','s2-044','s2-054','a2-001','m2-024'])A.ok(!C.choiceOnly(by(id)),id);
 const p=packs.find(p=>p.id==='s2'),run=oks=>{const S=C.freshState(),s=C.learnSession(p,'all',c=>c.id==='s2-044');return oks.map(ok=>{C.pick(S,s);const l=C.level(S,s);C.answer(S,s,p,ok,D);return l})};
 A.deepEqual(run([true,true,true]),[0,1,3]);A.deepEqual(run([true,true,false,true,true]),[0,1,3,2,3])});
test('the key never gives the answer away',()=>{for(const c of packs.flatMap(p=>p.cards))if(c.key&&C.norm(c.a).length>3)A.ok(!C.norm(c.key).includes(C.norm(c.a)),c.id)});

test('formulas built from blocks: only the right blocks in a right order pass',()=>{const all=packs.flatMap(p=>p.cards).filter(c=>c.blocks);A.ok(all.length>40);
 for(const c of all){A.equal(c.mode,'choose');A.ok(C.built(c,c.blocks),c.id);A.ok(!C.built(c,[]));A.ok(!C.built(c,c.blocks.slice(1)),c.id);A.deepEqual(C.pool(c,3).sort(),[...c.blocks,...c.decoys].sort());A.equal(C.pool(c,2).length,c.blocks.length);
  c.blocks.forEach((b,i)=>c.decoys.forEach(d=>{const l=c.blocks.slice();l[i]=d;A.ok(!C.built(c,l),c.id+' takes '+l.join(' '))}))}
 const by=id=>all.find(c=>c.id===id);A.ok(C.built(by('m2-017'),['∂F3/∂z','+','∂F1/∂x','+','∂F2/∂y']));A.ok(!C.built(by('s2-015'),['F_nn','−','F_mn','F_mm⁻¹','F_nm']));A.ok(!C.built(by('m2-018'),['∂F1/∂y','−','∂F2/∂x']))});
