const test=require('node:test'),A=require('node:assert'),fs=require('fs'),path=require('path');
const T=require('../web/tex.js'),K=require('../web/vendor/katex/katex.min.js');
const dir=path.join(__dirname,'../content/packs'),cards=fs.readdirSync(dir).flatMap(f=>JSON.parse(fs.readFileSync(path.join(dir,f))).cards);
test('every formula on every card can be typeset',()=>{for(const c of cards)for(const s of [c.q,c.a,...c.wrong,...(c.near||[]),c.note||'',c.about||'',c.key||'',c.lead||'',...(c.blocks||[]),...(c.decoys||[])])for(const m of T.mixed(s).match(/\$[^$]*\$/g)||[])A.doesNotThrow(()=>K.renderToString(m.slice(1,-1),{throwOnError:true,strict:false}),c.id+' '+m)});
test('fractions, powers and matrices keep their meaning',()=>{for(const [a,b] of [['π²EI/L²','\\frac{\\pi^{2}EI}{L^{2}}'],['∂u/∂y','\\frac{\\partial u}{\\partial y}'],['sin ω_u(t − τ)/(mω_u)','\\frac{\\sin \\omega_{u}(t - \\tau)}{m\\omega_{u}}']])A.equal(T.maths(a).replace(/\\,/g,'').replace(/  +/g,' '),b);A.equal(T.mixed('[a b; c d]'),'$\\begin{bmatrix}a&b\\\\c&d\\end{bmatrix}$')});
test('ordinary words are left alone',()=>{const s='For a sink the point is downstream. A sine is not a sign.';A.equal(T.mixed(s),s)});
test('every card explains itself and chosen cards have near misses',()=>{const C=require('../web/core.js');for(const c of cards){A.ok(c.about,c.id);if(C.choiceOnly(c))A.ok((c.near||[]).length,c.id)}});
test('a hint takes the missing symbols as well as the whole answer',()=>{const C=require('../web/core.js'),g=a=>T.gaps(a,C.mask);
 A.deepEqual(g('R = K r').gaps,['K']);A.ok(C.fills(g('R = K r').gaps,'k'));A.ok(!C.fills(g('R = K r').gaps,'r'));A.ok(!C.fills([],'anything'));A.ok(!C.fills(['K'],''));
 A.ok(C.fills(['θ','2'],'theta, 2'));A.ok(C.fills(['a','b'],'a and b'));A.ok(!C.fills(['a','b'],'b'));
 A.deepEqual(g('PL³/(48EI)').gaps,['L','48','I']); /* a single gap can match a distractor honestly: the gap in 4a is a */
 for(const c of cards){if(C.mode(c)!=='type')continue;const h=g(c.a);A.equal((h.src.match(/square/g)||[]).length>=h.gaps.length,true);if(h.gaps.length){A.ok(C.fills(h.gaps,h.gaps.join(' ')),c.id);A.ok(C.fills(h.gaps,h.gaps.join(', ')),c.id);if(h.gaps.length>1)for(const w of c.wrong)A.ok(!C.fills(h.gaps,w),c.id+' '+w)}
  for(const m of h.src.match(/\$[^$]*\$/g)||[])A.doesNotThrow(()=>K.renderToString(m.slice(1,-1),{throwOnError:true,strict:false}),c.id)}});
test('a half keeps its own top and bottom in a hint',()=>{const C=require('../web/core.js');
 for(const c of cards)A.doesNotMatch(T.gaps(c.a,C.mask).src,/frac(?!\{)/,c.id);
 const c=cards.find(q=>q.id==='a2-001');A.match(T.gaps(c.a,C.mask).src,/\\tfrac\{[^ρ]*\}\{(2|\{\\square\})\}\s*(\\rho|\{\\square\})/);
 for(const v of ['(p-p_∞)/(1/2 ρ V_∞²)','(p-p_∞)/(1/2 ρ U_∞²)'])A.ok(C.accepts(c,v),v)});
