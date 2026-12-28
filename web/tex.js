/* Turns the plain formulas on the cards (and whatever is being typed) into TeX. Tex.mixed(text) finds the maths inside a sentence
   and wraps it in $...$; Tex.maths(text) converts a pure formula. Wording is never changed. */
const Tex=(()=>{
const GREEK={α:'\\alpha',β:'\\beta',γ:'\\gamma',δ:'\\delta',ε:'\\varepsilon',θ:'\\theta',λ:'\\lambda',μ:'\\mu',ν:'\\nu',ξ:'\\xi',π:'\\pi',ρ:'\\rho',σ:'\\sigma',τ:'\\tau',φ:'\\varphi',ψ:'\\psi',ω:'\\omega',Γ:'\\Gamma',Δ:'\\Delta',Σ:'\\sum ',Φ:'\\Phi',Ω:'\\Omega',ℓ:'\\ell',μ:'\\mu',ϕ:'\\varphi'};
const OPS={'−':'-','–':'-','×':'\\times ','·':'\\cdot ','•':'\\cdot ','∙':'\\cdot ','⋅':'\\cdot ','‧':'\\cdot ','—':'-','‒':'-','÷':'/','≤':'\\le ','≥':'\\ge ','≈':'\\approx ','≠':'\\ne ','±':'\\pm ','→':'\\to ','↔':'\\leftrightarrow ','↦':'\\mapsto ','⇒':'\\Rightarrow ','∝':'\\propto ','…':'\\dots ','∞':'\\infty ','∇':'\\nabla ','∂':'\\partial ','%':'\\%'};
const SUP='⁰¹²³⁴⁵⁶⁷⁸⁹',SUPX={'⁻':'-','⁺':'+','ⁿ':'n','ᵐ':'m','ᵗ':'t','ˣ':'x','ᵀ':'\\mathsf T'},SUB='₀₁₂₃₄₅₆₇₈₉';
const FN=['arcsinh','arcsin','arccos','arctan','sinh','cosh','tanh','sin','cos','tan','cot','ln','log','det','exp'],WORDFN={curl:1,grad:1,div:1,const:1};
const INT={'∫':'\\int ','∬':'\\iint ','∭':'\\iiint ','∮':'\\oint '};
const LETTER=/[A-Za-zα-ωΑ-Ωϕℓ]/;
/* lexer: returns factors {k:'atom'|'op'|'open'|'close'|'slash'|'space'|'sep', t} */
function lex(s){s=s.normalize('NFC');const out=[],push=(k,t,x={})=>out.push({k,t,...x});let i=0,bars={'|':0,'‖':0};
 const sub=()=>{ /* after a letter: digits, infinity, or _name */
  let r='';if(s[i]==='_'){i++;let m=/^\{[^}]*\}|^[A-Za-z0-9α-ωΩ∂∞]+/.exec(s.slice(i));if(m){i+=m[0].length;let w=m[0].replace(/[{}]/g,'');r=/^[A-Za-z]{2,}$/.test(w)&&!/^(ij|ji|nn|nm|mm|mn|xx|yy|zz|xy|yz|zx)$/.test(w)?'\\mathrm{'+w+'}':[...w].map(c=>c==='∂'?'\\partial ':GREEK[c]&&c!=='Σ'?GREEK[c]+' ':c==='∞'?'\\infty':c).join('')}}
  else{let m=/^[0-9]+/.exec(s.slice(i));if(m){i+=m[0].length;r=m[0]}else if(s[i]==='∞'){i++;r='\\infty'}else{m=/^[₀-₉]+/.exec(s.slice(i));if(m){i+=m[0].length;r=[...m[0]].map(c=>SUB.indexOf(c)).join('')}}}
  if(r&&/^[0-9]$/.test(s[i])&&/^\\mathrm|^[a-z]$/.test(r)===false)0;return r};
 const sup=()=>{let r='';while(i<s.length){if(SUP.includes(s[i])){r+=SUP.indexOf(s[i]);i++}else if(SUPX[s[i]]){r+=SUPX[s[i]];i++}else if(s[i]==='^'){i++;if(s[i]==='{'){const j=s.indexOf('}',i);if(j<0)break;r+=expr(s.slice(i+1,j));i=j+1}else if(s[i]==='('){let d=0,j=i;do{if(s[j]==='(')d++;if(s[j]===')')d--;j++}while(d&&j<s.length);r+=expr(s.slice(i+1,j-(d?0:1)));i=j}else{const m=/^[-−]?[0-9.]+|^[-−]?./.exec(s.slice(i));if(!m)break;r+=m[0].length>1?m[0].replace('−','-'):one(m[0]);i+=m[0].length}}else if(s[i]==='*'){r+='*';i++}else break}return r};
 const one=c=>GREEK[c]||OPS[c]||c;
 const marks=()=>{let a='',b='';while('\u0307\u0308\u0304'.includes(s[i])&&s[i]){const m={'\u0307':'\\dot{','\u0308':'\\ddot{','\u0304':'\\bar{'}[s[i]];a=m+a;b+='}';i++}return[a,b]};
 const primes=()=>{let p='';for(;;){const c=s[i];if(c==='′'||c==="'")p+="'";else if(c==='″')p+="''";else if(c==='‴')p+="'''";else if(c==='⁗')p+="''''";else break;i++}return p};
 while(i<s.length){const c=s[i],rest=s.slice(i);
  if(c===' '||c==='\u00a0'){i++;if(c===' ')push('space',' ');continue}
  if(c==='½'||c==='¼'){i++;push('atom',c==='½'?'\\tfrac{1}{2}':'\\tfrac{1}{4}');continue}
  if(/[0-9]/.test(c)){const m=/^[0-9]+(\.[0-9]+)?(e-?[0-9]+)?/.exec(rest);i+=m[0].length;let t=m[0].replace(/e(-?\d+)/,'\\times10^{$1}');if(s[i]==='°'){i++;t+='^\\circ'}const p=sup();push('atom',p?t+'^{'+p+'}':t);continue}
  const quoted=/^"([^"]*)"/.exec(rest);if(quoted){i+=quoted[0].length;push('atom','\\text{'+quoted[1]+'}');continue}
  const fn=FN.find(f=>rest.startsWith(f)&&!/^[A-Z]/.test(rest[f.length]||''));if(fn&&(i===0||!/[A-Za-z]/.test(s[i-1])||out.length&&out[out.length-1].fn)){i+=fn.length;const p=sup();push('atom',(({arcsinh:'\\operatorname{arcsinh}'})[fn]||'\\'+fn)+(p?'^{'+p+'}':'')+' ',{fn:1});continue}
  const wf=/^(curl|grad|div|const|Re)\b/.exec(rest);if(wf){i+=wf[0].length;push('atom','\\operatorname{'+wf[0]+'}',{fn:1});continue}
  if(INT[c]){i++;let t=INT[c].trim(),lo='',hi='';if(s[i]==='_'){i++;const m=/^\{[^}]*\}|^[A-Za-z0-9∂Ω]+/.exec(s.slice(i));if(m){i+=m[0].length;lo=[...m[0].replace(/[{}]/g,'')].map(q=>one(q)).join('')}}else lo=sub();if(s[i]==='^'){const p=sup();hi=p}else if(SUPX[s[i]]||SUP.includes(s[i]))hi=sup();if(/^\{/.test(s.slice(i))){}push('atom',t+(lo?'_{'+lo+'}':'')+(hi?'^{'+hi+'}':'')+' ',{big:1});continue}
  if(c==='√'){i++;if(s[i]==='('){let d=0,j=i;do{if(s[j]==='(')d++;if(s[j]===')')d--;j++}while(d&&j<s.length);const t=expr(s.slice(i+1,j-(d?0:1)));i=j;push('atom','\\sqrt{'+t+'}')}else{const m=/^[0-9]+|^[A-Za-zα-ω][0-9]*/.exec(s.slice(i));if(m){i+=m[0].length;push('atom','\\sqrt{'+expr(m[0])+'}')}else push('atom','\\sqrt{\\;}')}continue}
  if(LETTER.test(c)||'ṁṙṫẋẏżẍÿ'.includes(c)){i++;const d=c.normalize('NFD');let base=GREEK[d[0]]||d[0],pre='',post='';for(const q of d.slice(1)){pre=({'\u0307':'\\dot{','\u0308':'\\ddot{','\u0304':'\\bar{'})[q]+pre;post+='}'}const[a,b]=marks();
   let t=a+pre+base+post+b;let special=/^(p|U|M|V|C|c)(?=[A-Za-zθ])/.test(c+(s[i]||''))?c+s[i]:'';let lowr='';
   if(['Cp','CL','CD','CN','Vr','Vθ','Ve','pe','pB','Ae','Me','Ms','pb'].includes(special)&&!/[a-z]/.test(s[i+1]||'')){lowr=one(s[i]);i++;const m=/^[0-9]+/.exec(s.slice(i));if(m){lowr+=m[0];i+=m[0].length}}
   const lo=lowr||sub(),star=s[i]==='*'&&!/[A-Za-z0-9(]/.test(s[i+1]||' '),pr=primes(),p=star||s[i]!=='*'?sup():'';if(lo)t+='_{'+lo+'}';t+=pr;if(p)t+='^{'+p+'}';push('atom',t+(t.startsWith('\\')&&!/[}\d']$/.test(t)?' ':''),{raw:c});continue}
  if('([{'.includes(c)){i++;push('open',c);continue}
  if(')]}'.includes(c)){i++;const p=sup(),pr=primes();push('close',c+pr+(p?'^{'+p+'}':''));continue}
  if(c==='|'||c==='‖'){i++;const open=bars[c]=1-bars[c],n=c==='|'?'\\lvert ':'\\lVert ',m=c==='|'?'\\rvert ':'\\rVert ';if(open)push('open',n);else{const lo=sub(),p=sup();push('close',m.trim()+(p?'^{'+p+'}':'')+' ')}continue}
  if(c==='/'){i++;push('slash','/');continue}
  if(c==='∂'){i++;push('atom','\\partial ',{pd:1});continue}
  if(c==='∇'){i++;const p=sup();push('atom','\\nabla'+(p?'^{'+p+'}':'')+' ');continue}
  if(c==='∞'){i++;push('atom','\\infty ');continue}
  if(',;:'.includes(c)){i++;push('sep',c+'\\;');continue}
  i++;push('op',OPS[c]||(c==='*'?'\\cdot ':c==='_'?'\\_':c==='&'?'\\&':c==='#'?'\\#':c==='$'?'\\$':c==='\\'?'\\backslash ':c==='^'?'\\hat{\\;}':c))}
 return out}
/* group brackets, then turn a/b into fractions: each side is the run of factors touching the slash */
function expr(s){const L=lex(s);let i=0;const group=end=>{const items=[];while(i<L.length){const q=L[i];if(q.k==='close'){if(end){i++;return{items,close:q.t}}i++;items.push({k:'atom',t:q.t});continue}
   if(q.k==='open'){i++;const g=group(true),o=q.t==='{'?'\\{':q.t,c=g.close===undefined?'':g.close.replace(/^\}/,'\\}'),inner=join(g.items),tall=/\\frac|\\int|\\sqrt\{\\frac/.test(inner)&&/^[(\[\\]/.test(o)&&c;items.push({k:'atom',t:tall?'\\left'+o+inner+'\\right'+c.replace(/^(\\rvert|\\rVert|.)/,'$1'):o+inner+c,inner:/^[(]$/.test(q.t)&&/^\)$/.test(c)?inner:null});continue}
   items.push(q);i++}return{items}};
 return join(group(false).items)}
function join(a){a=a.slice();
 const solid=q=>q&&q.k==='atom';
 for(let i=0;i<a.length;i++)if(a[i].k==='slash'){let l=i-1,r=i+1,dv=false;if(a[l]&&a[l].k==='space'&&a[r]&&a[r].inner!=null)l--;const L1=l;while(solid(a[l])&&!a[l].big)l--;l++;
   while(a[r]&&a[r].k==='space'&&0)r++;const R0=r;if(a[i-1]&&(a[i-1].raw==='d'&&a[i-1].t.trim()==='d'||a[i-1].pd)&&(i<2||!solid(a[i-2]))&&a[r]&&(a[r].raw==='d'||a[r].pd)){dv=true;r+=2}
   while(!dv&&solid(a[r])&&!(r>R0&&a[r].inner!=null&&!(a[r-1].fn)&&a[r-1].inner!=null)&&!(r>R0&&/^\[|^\\left\[/.test(a[r].t)))r++;
   /* sin x/(y) means (sin x)/y here, so a function just before the top belongs to it */
   if(!dv&&a[l-1]&&a[l-1].k==='space'&&a[l-2]&&a[l-2].fn&&!/operatorname/.test(a[l-2].t))l-=2;
   if(l>L1||r===R0){a[i]={k:'op',t:'/'};continue}
   /* (1/r)∂f/∂x: keep a leading bracket out of the derivative on its right */
   let s0=l;const pd=a.slice(l,i).findIndex(q=>q.pd);if(pd>0)s0=l+pd;const d=a.slice(l,i).findIndex((q,n)=>q.raw==='d'&&n>0);if(pd<0&&d>0&&a[R0].raw==='d')s0=l+d;
   const strip=(x)=>x.length===1&&x[0].inner!=null&&!/,/.test(x[0].inner)?x[0].inner:x.map(q=>q.t).join('');a.splice(s0,r-s0,{k:'atom',t:'\\frac{'+strip(a.slice(s0,i))+'}{'+strip(a.slice(R0,r))+'}'});i=s0}
 let o='';a.forEach((q,i)=>{if(q.k==='space'){const p=a[i-1],n=a[i+1];o+=p&&n&&p.k==='atom'&&n.k==='atom'?'\\,':' '}else o+=q.t});return o.trim()}
/* ---------- finding the maths in a sentence ---------- */
const VAR=/^(EI|EA|GA|AE|ML|PL|MEI|EAδ|cs|dz|dt|dx|dy|dr|ds|du|dv|dA|dV|dq|dp|dS|dM|dM|dF|ad|xy|yz|zx|pq|Re|Cp|CL|CD|Vr|kL|bh|md|mgℓ|ku|fg|fF|ab|yz|sin|cos|tan|sinh|cosh|ln|det|curl|grad|div|Mq|Pv|iv|iu|iy|pe|Me|Ms|ku|pB|\(?pB\)Ae|(a\db\d)+|(sinh|cosh|sin|cos|tan)[⁻¹²]*(\d?[a-zθφαβ]|\d+[a-z]?)?)$/;
const MARK=/[=≤≥<>±²³⁴⁻⁰¹√∫∮∬∭∂∇Σ×‖|α-ωΓΔΦΨΩᵀ½¼→↔↦⇒∞^′″‴⁗ℓ∝≈ⁿᵐᵗˣ₀-₉·]|[\u0304\u0307\u0308]|_/,PROSE=/^[("“‘]*[A-Za-z’'“”"-]{2,}[).,;:?!’”"]*$/;
const strip=w=>w.replace(/^[("“‘[]+|[).,;:?!’”"\]]+$/g,'');
function isMath(w,prev,next){if(/^(sink|sine|cosine|tank)s?[.,]?$/.test(w))return false;if(/^\$.+\$[.,;:]?$/.test(w))return true;if(w==='A'&&(/^[A-Z][a-z]{2,}$/.test(prev||'')||/^sink/.test(next||'')))return false;if(w==='A,'&&/^[A-Z]$/.test(next||''))return true;const n=w.normalize('NFD'),b=strip(w);if(w.includes('\u00a0'))return true;if(/^\d+-[a-z]{3,}|^2d$/.test(b))return false;if(/^(curl|div)\(/.test(w))return true;if(b==='a'&&/(sin|cos)$|^radius$|^[><≤]$/.test(prev||'')||b==='a'&&/^[≤<]/.test(next||'')||w==='a'&&!prev&&!next)return true;if(!b)return /^[+−=–…]$/.test(w)?null:false;if(/^[+−=/…×·<>|‖-]$/.test(b))return null;if(/^(1-D|2-D|3-D|Q\d.*|PS\d|Tut|K\)|20\d\d|[a-z]\)|DoFs?|MDOF|SDOF|PM|LE|TE|ISA|BAC|CAB|BC|M_DD:?|N-DoF|J\/kg)$/.test(b))return b.startsWith('M_DD');
 if(/^[A-Za-z]{3,}[-/–][A-Za-z]{3,}/.test(b)&&!/^(sin|cos|tan)/.test(b))return false;if(VAR.test(b))return true;if(MARK.test(n)&&!/^[A-Za-z]{4,}/.test(b))return true;if((b==='A'||b==='I')&&w===b&&(prev&&!/[.?!:]$/.test(prev)&&!/^(and|but)$/.test(prev)||b==='I'&&next==='is'))return true;if(/^[A-Za-z]$/.test(b))return b==='A'&&/^(sin|cos)h?\b/.test(next||'')?true:b==='a'||b==='A'||b==='I'?null:true;if(/^[A-Z]\d[a-z]$/.test(b))return true;
 if(/^[A-Za-z]{1,2}\d{1,2}[*]?([+\-−/*(].*)?$/.test(b)&&!/^Q\d/.test(b))return true;if(/^\d+(\.\d+)?(°|%)?$/.test(b))return /°/.test(b)||null;if(/^[−-]?\d/.test(b)&&/[A-Za-z(/*]/.test(b)&&!/^\d+(st|nd|rd|th)$/.test(b))return true;if(/[(\[/*]/.test(b)&&/^[^ ]*$/.test(b)&&!/[A-Za-z]{3,}/.test(b.replace(/sinh|cosh|sin|cos|tan|det|crit|eff/g,'')))return true;if(/^[−]\S/.test(b))return true;return false}
/* [a b; c d] is a matrix */
function mixed(s){if(!s)return'';s=s.replace(/c_pT/g,'c_p T').replace(/\)Ae\b/g,')A_e').replace(/θmax/g,'θ_max').replace(/θ([ct])²/g,'θ_$1²').replace(/\((?:[−-]?[^\s(),]{1,12},\s?)+[−±-]?[^\s(),]{1,12}\)/g,m=>/[A-Za-z]{4,}/.test(m.replace(/cos|sin/g,''))?m:m.replace(/, ?/g,',\u00a0'));if(/\[[^\[\]]*;[^\[\]]*\]/.test(s)){const m=/^(.*?)((?:1\/\([^)]*\) )?)\[([^\[\]]*;[^\[\]]*)\](.*)$/.exec(s),body=m[3].split(';').map(q=>q.trim().split(/\s+/).map(expr).join('&')).join('\\\\');return(mixed(m[1].trim())+' $'+(m[2]?expr(m[2].trim()):'')+'\\begin{bmatrix}'+body+'\\end{bmatrix}$ '+mixed(m[4].trim())).trim()}
 const W=s.split(' '),k=W.map((w,i)=>isMath(w,W[i-1],W[i+1]));
 /* undecided words (operators, plain numbers, a, I) join the maths beside them */
 for(let r=0;r<2;r++)W.forEach((w,i)=>{if(k[i]!==null)return;const b=strip(w),endPrev=/[.;?]$|,$/.test(W[i-1]||''),L=k[i-1]===true&&!/[.;:?]$/.test(W[i-1]),N=k[i+1]===true;if(/^[+−=/×·<>≈]$/.test(w))k[i]=L||N||null;else if(/^\d/.test(b))k[i]=(L&&!/,$/.test(W[i-1])&&/^[=+−×/≈<>·→≥≤]$/.test(W[i-1]))||(N&&/^[=+−×/·≈<>]$/.test(W[i+1]))||k[i];else k[i]=(L&&/^[=+−×/·]$/.test(W[i-1]))||(N&&/^[=+−×/·≈→]$/.test(W[i+1]))||k[i]});
 let out=[],i=0;while(i<W.length){if(k[i]!==true){out.push(W[i]);i++;continue}let j=i;while(j+1<W.length&&k[j+1]===true&&!(/^\(/.test(W[j+1])&&W.slice(j+1).join(' ').split(')')[0].includes('=')&&!/^[=+−×·/]$/.test(W[j]))&&!(/[.;?]$/.test(W[j])&&!/\d\.$/.test('x'))&&!/[a-z\d)]:$/.test(W[j]))j++;let run=W.slice(i,j+1).join(' '),pre='',post='';let m;
  while(m=/[.,;:?!’”"]$/.exec(run)){post=m[0]+post;run=run.slice(0,-1)}const bal=()=>{let d=0,lead=0;for(const c of run){if('(['.includes(c))d++;if(')]'.includes(c)){d--;if(d<0){lead++;d=0}}}return[d,lead]};
  for(let guard=0;guard<4;guard++){const[o1]=bal();if(o1<=0||/^[(\[]/.test(run)&&o1===1&&!/ [(\[]/.test(run))break;const cut=Math.max(run.lastIndexOf(' ('),run.lastIndexOf(' ['));if(cut<0)break;const tail=run.slice(cut+1),n=tail.split(' ').length;run=run.slice(0,cut);j-=n;post=''}
  let[o,c]=bal();while(c>0&&/[)\]]$/.test(run)){post=run.slice(-1)+post;run=run.slice(0,-1);[o,c]=bal()}while(o>0&&/^[(\[]/.test(run)){pre+=run[0];run=run.slice(1);[o,c]=bal()}while(m=/^[“‘"]/.exec(run)){pre+=m[0];run=run.slice(1)}while(m=/[.,;:?!]$/.exec(run)){post=m[0]+post;run=run.slice(0,-1)}
  run=run.replace(/\$/g,'');out.push(pre+(run?'$'+expr(run)+'$':'')+post);i=j+1}
 return out.join(' ').replace(/ {2,}/g,' ')}
/* the hint: every other symbol becomes an empty box, and a number counts as one symbol unless it is the whole answer. gaps holds what was hidden, in reading order, and is left empty when words are part of the hint */
const LETTERS='alpha|beta|gamma|delta|varepsilon|theta|lambda|mu|nu|xi|pi|rho|sigma|tau|varphi|psi|omega|Gamma|Delta|Phi|Omega|ell|infty';
const PIECE=new RegExp('\\\\(?:mathrm|operatorname|text|begin|end)\\{[^}]*\\}|\\\\mathsf T|\\\\(?:'+LETTERS+')(?![a-zA-Z])|\\\\[a-zA-Z]+|\\d+(?:\\.\\d+)?|[A-Za-z]','g'),ALONE=new RegExp('^\\\\(?:'+LETTERS+')$');
const TYPED={varepsilon:'ε',varphi:'φ',ell:'ℓ',infty:'∞'};
function gaps(a,mask){const src=mixed(a),digits=!/[A-Za-z]/.test(src.replace(/\\[a-zA-Z]+/g,'')),one=(src.replace(/\\[a-zA-Z]+/g,'x').match(/[A-Za-z0-9]/g)||[]).length<2,out=[];let k=0,words=false;
 const shown=src.split(/(\$[^$]*\$)/).map(q=>q[0]==='$'?q.replace(digits?/\\[a-zA-Z]+|\d/g:PIECE,m=>{if(!(m.length===1||/^\d/.test(m)||ALONE.test(m))||!(k++%2===1||one))return m;const n=m.replace('\\','');out.push(TYPED[n]||n);return'{\\square}'}):/[A-Za-z]{3}/.test(q)?(words=true,mask(q)):q).join('');
 return{src:shown,gaps:words?[]:out}}
return{maths:s=>expr(String(s)),mixed,gaps}})();
if(typeof module!=='undefined')module.exports=Tex;
