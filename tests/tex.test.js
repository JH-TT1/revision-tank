const test=require('node:test'),A=require('node:assert'),fs=require('fs'),path=require('path');
const T=require('../web/tex.js'),K=require('../web/vendor/katex/katex.min.js');
const dir=path.join(__dirname,'../content/packs'),cards=fs.readdirSync(dir).flatMap(f=>JSON.parse(fs.readFileSync(path.join(dir,f))).cards);
test('every formula on every card can be typeset',()=>{for(const c of cards)for(const s of [c.q,c.a,...c.wrong,...(c.near||[]),c.note||'',c.about||''])for(const m of T.mixed(s).match(/\$[^$]*\$/g)||[])A.doesNotThrow(()=>K.renderToString(m.slice(1,-1),{throwOnError:true,strict:false}),c.id+' '+m)});
test('fractions, powers and matrices keep their meaning',()=>{for(const [a,b] of [['π²EI/L²','\\frac{\\pi^{2}EI}{L^{2}}'],['∂u/∂y','\\frac{\\partial u}{\\partial y}'],['sin ω_u(t − τ)/(mω_u)','\\frac{\\sin \\omega_{u}(t - \\tau)}{m\\omega_{u}}']])A.equal(T.maths(a).replace(/\\,/g,'').replace(/  +/g,' '),b);A.equal(T.mixed('[a b; c d]'),'$\\begin{bmatrix}a&b\\\\c&d\\end{bmatrix}$')});
test('ordinary words are left alone',()=>{const s='For a sink the point is downstream. A sine is not a sign.';A.equal(T.mixed(s),s)});
test('every card explains itself and chosen cards have near misses',()=>{const C=require('../web/core.js');for(const c of cards){A.ok(c.about,c.id);if(C.choiceOnly(c))A.ok((c.near||[]).length,c.id)}});
