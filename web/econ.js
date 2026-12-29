/* XP, unlock tokens, the shop, daily goals and streaks. No DOM in here, so tests/ can run it under Node.
   Everything lives in S.tank, which older backups simply do not have. Nothing here ever takes an animal or a plant away. */
const Econ=(()=>{
const C=typeof Core!=='undefined'?Core:require('./core.js');
/* price in XP, room taken in the tank. Half an hour of cards a day earns 600 to 800 XP, so a shoal is about a day's work,
   a centrepiece fish one to four days', and the tanks come after days, weeks, then months */
const SHOP={neon:[40,1],cardinal:[60,1],shrimp:[40,.5],snail:[40,.5],hatchet:[90,1],cory:[110,1.5],ram:[150,1.5],puffer:[320,2],amazonpuffer:[240,1.5],dwarfpuffer:[110,.5],pleco:[350,3],angelfish:[420,3],archer:[450,3],discus:[700,4],axolotl:[1000,5],ray:[2000,7],
 guppy:[60,1],rummy:[80,1],pencil:[80,1],apisto:[180,1.5],gourami:[220,2],halfbeak:[90,1],glass:[100,1],kuhli:[120,1],stick:[280,2],betta:[250,2],loach:[280,2],crayfish:[400,2],piranha:[650,4],knife:[900,4],oscar:[1300,6],arowana:[2500,8],
 keyhole:[200,1.5],firemouth:[350,2],severum:[550,3],eartheater:[600,3],uaru:[800,4],dollar:[260,2],fahaka:[1200,5],bichir:[800,4],peacock:[2200,8],pacu:[2000,8],mbu:[2400,9],eel:[2400,9],gar:[2600,10],redtail:[2800,14],arapaima:[2800,16],
 amano:[70,.5],bamboo:[150,1],mystery:[90,.5],crab:[120,.5]};
/* the tanks, small to river. Each is bought once with XP and kept for good, so small fish can have a small home.
   room: how much fits. NEED: the smallest tank a species can live in; anything not listed is happy in all of them */
const TANKS=[{price:0,room:20},{price:2500,room:42},{price:15000,room:75},{price:40000,room:135},{price:90000,room:240}];
const NEED={halfbeak:1,angelfish:1,puffer:1,amazonpuffer:1,archer:1,pleco:1,stick:1,loach:1,axolotl:1,discus:2,oscar:2,piranha:2,knife:2,ray:3,arowana:3,firemouth:1,severum:1,eartheater:2,uaru:2,dollar:2,fahaka:2,bichir:2,peacock:3,pacu:3,mbu:3,eel:3,gar:3,redtail:4,arapaima:4};
/* goals are named by the minutes they take but met by right answers, so an open screen or a run of wrong answers never
   meets one. RIGHTS comes from simulated short sessions: 8 to 10 right answers in 5 minutes at 65 to 80 percent right */
const GOALS=[5,15,45],RIGHTS={5:8,15:25,45:75},GOAL_XP={5:25,15:70,45:200},STAGE_XP={see:50,practise:120,master:250};
const XP={see:1,spot:3,choose:4,type:7,knowChoose:6,knowType:10,reviewChoose:5,reviewType:8,early:2,mastered:10};
/* streak rewards. They are kept for good once reached */
/* plants: each day the goal is met adds GROW, so they are full after 7 days at 45 minutes, 14 at 15 and 21 at 5.
   A missed day takes back one day's growth at the goal that was missed. STAGE is one of the seven stages the tank draws.
   Every WEEK days of a streak earns an unlock token, whatever the goal */
const FULL=42,GROW={5:2,15:3,45:6},STAGE=6,WEEK=7;
const MILES=[[14,'shrimp','Your shrimp breed: three free cherry shrimp'],[30,'flower','The giant water lily flowers'],[60,'rare','The albino stingray appears in the shop'],[100,'platinum','The platinum alligator gar appears in the shop']];
/* challenges: real colour forms, and one species, that only come with a particular kind of effort. They are kept for good once reached.
   streak: best streak in days. kept: reviews answered right on the day they were due or later. hours: study timer hours. modules: modules with every card mastered */
const CHALLENGES=[{k:'severum',f:1,by:'modules',n:1,name:'Gold severum'},{k:'peacock',f:1,by:'kept',n:150,name:'Speckled peacock bass'},{k:'bichir',f:1,by:'hours',n:25,name:'Albino Senegal bichir'},{k:'ray',f:2,by:'streak',n:60,name:'Albino river stingray'},{k:'gar',f:1,by:'streak',n:100,name:'Platinum alligator gar'},{k:'arapaima',f:0,by:'kept',n:400,name:'Arapaima'},{k:'arapaima',f:1,by:'kept',n:1000,name:'Albino arapaima'}];
const have=(S,by)=>by==='streak'?S.tank.best:by==='kept'?S.tank.kept||0:by==='hours'?Math.floor((S.tank.studied||0)/60):Object.values(S.modules).filter(m=>m.stages&&m.stages.master).length;
const challenge=(k,f)=>CHALLENGES.find(c=>c.k===k&&c.f===(f||0))||null;
/* every KEEP reviews answered on time earn a token, so the fish keep coming once everything is mastered */
const KEEP=40;
const key=(k,f)=>k+':'+(f||0);
function ready(S,d){if(S.tank)return false;let xp=0;for(const q of Object.values(S.days))xp+=(q.right||0)*4+(q.mastered||0)*10;for(const m of Object.values(S.modules))for(const k in m.stages||{})xp+=STAGE_XP[k]||0;
 S.tank={v:1,gained:xp,spent:0,unlocked:{neon:d},used:0,own:{'neon:0':10},tanks:[{'neon:0':10}],at:0,goal:15,streak:0,best:0,plants:0,extra:0,freezes:2,checked:d,gifts:{}};return xp}
const balance=S=>S.tank.gained-S.tank.spent;
const boost=S=>1+Math.min(20,S.tank.streak)*.02;
const give=(S,n)=>{const x=Math.round(n*boost(S));S.tank.gained+=x;return x};
/* what a right answer is worth. level is the level the card was asked at. A mastered card asked before it is due earns a little,
   so that repeating easy cards is never the quickest way to XP */
function worth(c,level,review,mastered,early){if(review&&early)return XP.early;const t=C.mode(c)!=='choose',b=review?(t?XP.reviewType:XP.reviewChoose):level===0?XP.see:level===1?XP.spot:level===2?(t?XP.type:XP.choose):(t?XP.knowType:XP.knowChoose);return b+(mastered?XP.mastered:0)}
/* ---------- tokens and buying ---------- */
/* and one for every HOURS minutes of finished study timer sessions, added up over any number of days */
const HOURS=120;
/* a token for every EVERY cards ever mastered, whatever their module. best never falls, so neither does this */
const EVERY=15,mastered=S=>Object.values(S.cards||{}).filter(c=>c.best>=4).length;
const earned=S=>Math.floor(mastered(S)/EVERY)+Object.values(S.modules).reduce((n,m)=>n+Object.keys(m.stages||{}).length,0)+(S.tank.extra||0)+Math.floor((S.tank.studied||0)/HOURS)+Math.floor((S.tank.kept||0)/KEEP);
const tokens=S=>Math.max(0,earned(S)-S.tank.used);
/* a species that is itself a challenge needs no token: reaching the challenge opens it */
function unlock(S,k,d){if(!SHOP[k]||S.tank.unlocked[k])return false;if(challenge(k,0)){if(locked(S,k,0))return false;S.tank.unlocked[k]=d;return true}if(tokens(S)<1)return false;S.tank.unlocked[k]=d;S.tank.used++;return true}
const price=(k,f)=>Math.round(SHOP[k][0]*(f?challenge(k,f)?2:1.4:1)/5)*5;
/* the challenge still to be reached for this form, or null */
const locked=(S,k,f)=>{const c=challenge(k,f);return c&&have(S,c.by)<c.n?c:null};
/* a review answered right on or after its due day. Returns whether it earned a token and any challenge it reached */
function keep(S){const t=S.tank;t.kept=(t.kept||0)+1;return{token:t.kept%KEEP===0,reached:CHALLENGES.filter(c=>c.by==='kept'&&c.n===t.kept)}}
const owned=(S,k,f)=>S.tank.own[key(k,f)]||0,shown=(S,k,f,i=S.tank.at)=>(S.tank.tanks[i]||{})[key(k,f)]||0;
const swimming=(S,k,f)=>S.tank.tanks.reduce((n,_,i)=>n+shown(S,k,f,i),0),resting=(S,k,f)=>owned(S,k,f)-swimming(S,k,f);
const need=k=>NEED[k]||0,size=S=>S.tank.tanks.length-1; /* the largest tank so far */
const room=(S,i=S.tank.at)=>Object.keys(S.tank.tanks[i]).reduce((n,q)=>{const[k,f]=q.split(':');return SHOP[k]?n+shown(S,k,+f,i)*SHOP[k][1]:n},0);
const fits=(S,k,i=S.tank.at)=>i>=need(k)&&room(S,i)+SHOP[k][1]<=TANKS[i].room;
/* a new animal goes into the tank being looked at, or the next one with space for it, or waits. Returns the tank, or -1 */
const place=(S,k,f)=>{const i=[S.tank.at,...S.tank.tanks.keys()].find(i=>fits(S,k,i));if(i===undefined)return -1;const t=S.tank.tanks[i],q=key(k,f);t[q]=(t[q]||0)+1;return i};
const add=(S,k,f,n)=>{const q=key(k,f);let at=-1;S.tank.own[q]=(S.tank.own[q]||0)+n;for(let i=0;i<n;i++)at=place(S,k,f);return at};
function buy(S,k,f=0){if(!SHOP[k]||!S.tank.unlocked[k])return'locked';if(need(k)>size(S))return'tank';if(locked(S,k,f))return'challenge';if(balance(S)<price(k,f))return'xp';S.tank.spent+=price(k,f);add(S,k,f,1);return''}
/* how many of these swim in one tank. More come from those resting, never out of another tank */
function display(S,k,f,n,i=S.tank.at){const was=shown(S,k,f,i);n=Math.max(0,Math.min(was+resting(S,k,f),n));if(n>was&&(i<need(k)||room(S,i)+(n-was)*SHOP[k][1]>TANKS[i].room))return false;S.tank.tanks[i][key(k,f)]=n;return true}
const stock=(S,i=S.tank.at)=>Object.keys(S.tank.tanks[i]).map(q=>{const[k,f]=q.split(':');return{kind:k,form:+f,n:SHOP[k]?shown(S,k,+f,i):0}}).filter(q=>q.n>0);
const nextTank=S=>TANKS[size(S)+1]?{i:size(S)+1,...TANKS[size(S)+1]}:null;
/* the animals move into the new tank together. The old one stays, empty and ready to be stocked again */
function upgrade(S){const n=nextTank(S);if(!n)return'most';if(balance(S)<n.price)return'xp';S.tank.spent+=n.price;const old=size(S);S.tank.tanks.push(S.tank.tanks[old]);S.tank.tanks[old]={};S.tank.at=n.i;return''}
/* what each tank's bed is made of: a free choice, by number, see View.BEDS */
const bed=(S,i=S.tank.at)=>(S.tank.beds||[])[i]||0;
function setBed(S,n,i=S.tank.at){if(!Array.isArray(S.tank.beds))S.tank.beds=[];for(let k=0;k<=i;k++)S.tank.beds[k]=S.tank.beds[k]||0;S.tank.beds[i]=n}
function visit(S,i){if(S.tank.tanks[i])S.tank.at=i}
/* ---------- study timer ----------
   It runs on the clock, not on the screen, so a sleeping phone changes nothing. Leaving for other apps for longer than GRACE ends it unpaid */
const STUDY=[15,25,45,60,90],GRACE=60,PER_MIN=6,SHORT=5,LONG=240;
/* any whole number of minutes from SHORT to LONG */
const length=n=>Math.min(LONG,Math.max(SHORT,Math.round(+n)||SHORT));
function begin(S,mins,now){mins=length(mins);S.study={from:now,to:now+mins*6e4,mins,at:S.tank.at};return S.study}
const left=(S,now)=>S.study?Math.max(0,S.study.to-now):0;
/* away: longest spell in other apps, in seconds. Returns null while it is still going */
function check(S,now,away,d){const q=S.study;if(!q)return null;if(away>GRACE){delete S.study;return{done:false,why:'left'}}if(now<q.to)return null;delete S.study;const day=C.today(S,d);day.study=(day.study||0)+q.mins; /* study-timer minutes are kept apart from the daily goal, which counts right answers in the app */const had=Math.floor((S.tank.studied||0)/HOURS);S.tank.studied=(S.tank.studied||0)+q.mins;return{done:true,mins:q.mins,token:Math.floor(S.tank.studied/HOURS)>had,xp:give(S,q.mins*PER_MIN),today:day.study}}
const stop=S=>{delete S.study};
/* ---------- daily goal and streak ---------- */
function gifts(S,d){const got=[];for(const[n,id,text]of MILES)if(S.tank.best>=n&&!S.tank.gifts[id]){S.tank.gifts[id]=d;if(id==='shrimp'){S.tank.unlocked.shrimp=S.tank.unlocked.shrimp||d;add(S,'shrimp',0,3)}got.push(text)}return got}
/* call often: pays out once the day's right answers are in, and tops up if the goal is raised later the same day */
function tick(S,d){const day=S.days[d],t=S.tank,g=t.goal;if(!day||C.goalCount(day)<RIGHTS[g]||(day.met||0)>=g)return null;const first=!day.met,had=t.plants;let token=false;const xp0=GOAL_XP[day.met]||0;t.plants=Math.min(FULL,had+Math.max(0,GROW[g]-(GROW[day.met]||0)));day.met=g;if(first){t.streak++;if(t.streak%WEEK===0){t.extra++;token=true}t.best=Math.max(t.best,t.streak);if(t.streak%7===0)t.freezes=Math.min(3,t.freezes+1)}
 return{first,token,grew:t.plants>had,full:t.plants>had&&t.plants===FULL,xp:give(S,GOAL_XP[g]-xp0),streak:t.streak,gifts:gifts(S,d)}}
/* on opening: look back over the days since last time. A freeze covers a missed day by itself, for the streak and the plants.
   With none left the streak restarts, and each day missed takes back one day's growth at the present goal. The plants never drop straight to nothing.
   back: how many days' growth went */
function roll(S,d){const t=S.tank,out={froze:0,lost:0,back:0};if(d<=t.checked)return out;let q=t.checked,n=0;while(q<d&&n++<4000){const day=S.days[q];if((t.streak>0||t.plants>0)&&!(day&&day.met)){if(t.freezes>0){t.freezes--;out.froze++}else{if(t.streak){out.lost=t.streak;t.streak=0}if(t.plants){t.plants=Math.max(0,t.plants-GROW[t.goal]);out.back++}}}q=C.addDays(q,1)}t.checked=d;return out}
const growth=(S,i=S.tank.at)=>({size:i,days:Math.min(6,S.tank.plants/STAGE),stems:S.tank.plants>=FULL,flower:S.tank.best>=30});
const next=S=>MILES.find(([n])=>n>S.tank.best)||null;
/* a spare that is wrong is worse than none: repair odd values, keep everything the user has */
function mend(S,d){const t=S.tank;
 /* plants used to be counted in seven whole steps, as grown: the same growth carries over */
 if(!Number.isFinite(t.plants))t.plants=Math.min(7,Math.max(0,+t.grown||0))*STAGE;delete t.grown;
 for(const k of['gained','spent','used','streak','best','plants','extra','freezes','studied','kept'])if(!Number.isFinite(t[k])||t[k]<0)t[k]=0;for(const k of['unlocked','own','gifts'])if(!t[k]||typeof t[k]!=='object')t[k]={};
 /* before there were several tanks, one list held them all: it becomes the first tank, and whatever no longer fits rests until there is a larger one */
 if(!Array.isArray(t.tanks)||!t.tanks.length)t.tanks=[t.show&&typeof t.show==='object'?t.show:{}];delete t.show;t.tanks=t.tanks.slice(0,TANKS.length).map(q=>q&&typeof q==='object'?q:{});if(!t.tanks[t.at])t.at=0;
 const used={};t.tanks.forEach((q,i)=>{let r=0;for(const id of Object.keys(q)){const[k,f]=id.split(':');if(!SHOP[k]){delete q[id];continue}let n=Math.min(Math.max(0,Math.floor(q[id])||0),owned(S,k,+f)-(used[id]||0));if(need(k)>i)n=0;n=Math.min(n,Math.floor((TANKS[i].room-r)/SHOP[k][1]));q[id]=n;used[id]=(used[id]||0)+n;r+=n*SHOP[k][1]}});
 if(S.study&&!(S.study.to>S.study.from&&S.study.mins>0))delete S.study;t.plants=Math.min(FULL,t.plants);if(!GOALS.includes(t.goal))t.goal=15;if(!/^\d{4}-\d\d-\d\d$/.test(t.checked||''))t.checked=d;t.unlocked.neon=t.unlocked.neon||d}
return{KEEP,CHALLENGES,challenge,have,keep,HOURS,EVERY,mastered,SHOP,TANKS,NEED,GOALS,RIGHTS,GOAL_XP,STAGE_XP,MILES,FULL,GROW,WEEK,XP,STUDY,SHORT,LONG,length,GRACE,PER_MIN,ready,mend,balance,boost,give,worth,earned,tokens,unlock,price,locked,owned,shown,swimming,resting,need,size,room,fits,buy,display,stock,nextTank,upgrade,visit,bed,setBed,begin,left,check,stop,tick,roll,growth,next};
})();
if(typeof module!=='undefined')module.exports=Econ;
