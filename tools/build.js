/* Builds content/web/index.html and content/manifest.json.
   node tools/build.js          write them (bumps web version when the screens changed)
   node tools/build.js --check  fail if they are out of date */
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.join(__dirname,'..'),R=(f,e='utf8')=>fs.readFileSync(path.join(root,f),e);
const sha=t=>crypto.createHash('sha256').update(t).digest('hex');
const Core=require('../web/core.js'),check=process.argv.includes('--check');
const MIN_SHELL=1; /* raise this when the screens need a feature that only a newer APK has */
/* a page that does not parse would leave the app blank, so it is never written or passed */
for(const f of ['core','econ','tex','app',...['models','scene','sim','view','bios'].map(f=>'tank/'+f)])new (require('vm').Script)(R('web/'+f+'.js'),{filename:'web/'+f+'.js'});
const files=fs.readdirSync(path.join(root,'content/packs')).filter(f=>f.endsWith('.json')).sort();
const packs=files.map(f=>{const t=R('content/packs/'+f),p=JSON.parse(t),e=Core.checkPack(p);if(e||f!==p.id+'.json')throw Error(f+': '+(e||'file name must match the pack id'));return {f,t,p}});
const font=(n,f,w,r)=>`@font-face{font-family:${n};font-weight:${w};src:url(data:font/woff2;base64,${R('web/'+f,'base64')}) format("woff2")${r?';unicode-range:'+r:''}}`;
const fonts=font('Source','serif-400.woff2',400)+font('Source','serif-600.woff2',600)+font('Source','serif-italic.woff2',400).replace('font-weight','font-style:italic;font-weight')+font('Sans','sans-400.woff2',400)+font('Sans','sans-600.woff2',600)+font('Mono','mono-latin.woff2',500)+font('Mono','mono-greek.woff2',500,'U+0370-03FF');
/* KaTeX sets the formulas. Only the fonts the cards use are kept, and they go inside the page because the app works offline */
const katexCss=R('web/vendor/katex/katex.min.css').replace(/@font-face\{[^}]*\}/g,m=>{const f=/KaTeX_[A-Za-z0-9]+-[A-Za-z]+(?=\.woff2)/.exec(m)[0],p='web/vendor/katex/fonts/'+f+'.woff2';return fs.existsSync(path.join(root,p))?m.replace(/src:[^}]*/,`src:url(data:font/woff2;base64,${R(p,'base64')}) format("woff2")`):''});
const TANK=['models','scene','sim','view','bios'].map(f=>R('web/tank/'+f+'.js')).join('\n');
const safe=s=>s.replace(/<\/(script)/gi,'<\\/$1').replace(/<!--/g,'<\\!--');
const make=v=>{let h=R('web/index.html');for(const [k,s] of [['FONTS',fonts],['KATEXCSS',katexCss],['CSS',R('web/style.css')],['DATA',safe(`window.WEB_VERSION=${v};window.BUNDLED=${JSON.stringify(packs.map(x=>x.p))};`)],['CORE',safe(R('web/core.js'))],['KATEX',safe(R('web/vendor/katex/katex.min.js'))],['TEX',safe(R('web/tex.js'))],['ECON',safe(R('web/econ.js'))],['TANK',safe(TANK)],['APP',safe(R('web/app.js'))]])h=h.replace(`/*${k}*/`,()=>s);return h};
let old=null;try{old=JSON.parse(R('content/manifest.json'))}catch(e){}
let v=old?old.web.version:1,html=make(v);
if(old&&sha(html)!==old.web.sha256){if(check)throw Error('content/ is out of date: run node tools/build.js');html=make(++v)}
for(const x of packs){const o=old&&old.packs.find(q=>q.id===x.p.id);if(o&&o.version===x.p.version&&o.sha256!==sha(x.t))throw Error(`${x.f} changed: raise its "version" so phones download it`)}
const m=JSON.stringify({web:{version:v,minShell:MIN_SHELL,path:'web/index.html',sha256:sha(html)},packs:packs.map(x=>({id:x.p.id,version:x.p.version,path:'packs/'+x.f,sha256:sha(x.t)}))},null,1)+'\n';
if(check){if(R('content/manifest.json')!==m||R('content/web/index.html')!==html)throw Error('content/ is out of date: run node tools/build.js');console.log('content is up to date');process.exit()}
fs.mkdirSync(path.join(root,'content/web'),{recursive:true});fs.writeFileSync(path.join(root,'content/web/index.html'),html);fs.writeFileSync(path.join(root,'content/manifest.json'),m);
console.log('web v'+v,Math.round(html.length/1024)+' KB,',packs.length,'packs');
