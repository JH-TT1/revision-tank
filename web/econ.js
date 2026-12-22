/* XP, unlock tokens, the shop, daily goals and streaks. No DOM in here, so tests/ can run it under Node.
   Everything lives in S.tank, which older backups simply do not have. Nothing here ever takes an animal or a plant away. */
const Econ=(()=>{
const C=typeof Core!=='undefined'?Core:require('./core.js');
/* price in XP, room taken in the tank */
const SHOP={neon:[15,1],cardinal:[25,1],shrimp:[20,.5],snail:[20,.5],hatchet:[35,1],cory:[40,1.5],ram:[50,1.5],puffer:[100,2],pleco:[100,3],angelfish:[110,3],archer:[120,3],discus:[170,4],axolotl:[260,5],ray:[420,7]};
const ROOM=75,GOALS=[5,15,45],GOAL_XP={5:25,15:70,45:200},STAGE_XP={see:50,practise:120,master:250};
const XP={see:1,spot:3,choose:4,type:7,knowChoose:6,knowType:10,reviewChoose:5,reviewType:8,mastered:10};
/* streak rewards. They are kept for good once reached */
const MILES=[[7,'stems','Plants grow up out of the water'],[14,'shrimp','Your shrimp breed: three free cherry shrimp'],[30,'flower','The giant water lily flowers'],[60,'rare','The albino stingray appears in the shop']];
const RARE={ray:{2:60}};
const key=(k,f)=>k+':'+(f||0);
function ready(S,d){if(S.tank)return false;let xp=0;for(const q of Object.values(S.days))xp+=(q.right||0)*4+(q.mastered||0)*10;for(const m of Object.values(S.modules))for(const k in m.stages||{})xp+=STAGE_XP[k]||0;
 S.tank={v:1,gained:xp,spent:0,unlocked:{neon:d},used:0,own:{'neon:0':10},show:{'neon:0':10},goal:15,streak:0,best:0,grown:0,freezes:2,checked:d,gifts:{}};return xp}
const balance=S=>S.tank.gained-S.tank.spent;
const boost=S=>1+Math.min(20,S.tank.streak)*.02;
const give=(S,n)=>{const x=Math.round(n*boost(S));S.tank.gained+=x;return x};
/* what a right answer is worth. level is the level the card was asked at */
function worth(c,level,review,mastered){const t=C.mode(c)==='type',b=review?(t?XP.reviewType:XP.reviewChoose):level===0?XP.see:level===1?XP.spot:level===2?(t?XP.type:XP.choose):(t?XP.knowType:XP.knowChoose);return b+(mastered?XP.mastered:0)}
/* ---------- tokens and buying ---------- */
const earned=S=>Object.values(S.modules).reduce((n,m)=>n+Object.keys(m.stages||{}).length,0);
const tokens=S=>Math.max(0,earned(S)-S.tank.used);
function unlock(S,k,d){if(!SHOP[k]||S.tank.unlocked[k]||tokens(S)<1)return false;S.tank.unlocked[k]=d;S.tank.used++;return true}
const price=(k,f)=>Math.round(SHOP[k][0]*(f?RARE[k]&&RARE[k][f]?2:1.4:1)/5)*5;
const locked=(S,k,f)=>RARE[k]&&RARE[k][f]>S.tank.best?RARE[k][f]:0;
const owned=(S,k,f)=>S.tank.own[key(k,f)]||0,shown=(S,k,f)=>Math.min(owned(S,k,f),S.tank.show[key(k,f)]||0);
const room=S=>Object.keys(S.tank.show).reduce((n,q)=>{const[k,f]=q.split(':');return SHOP[k]?n+shown(S,k,+f)*SHOP[k][1]:n},0);
const add=(S,k,f,n)=>{const q=key(k,f);S.tank.own[q]=(S.tank.own[q]||0)+n;for(let i=0;i<n;i++)if(room(S)+SHOP[k][1]<=ROOM)S.tank.show[q]=(S.tank.show[q]||0)+1};
function buy(S,k,f=0){if(!SHOP[k]||!S.tank.unlocked[k])return'locked';if(locked(S,k,f))return'streak';if(balance(S)<price(k,f))return'xp';S.tank.spent+=price(k,f);add(S,k,f,1);return''}
function display(S,k,f,n){const q=key(k,f),was=shown(S,k,f);n=Math.max(0,Math.min(owned(S,k,f),n));if(n>was&&room(S)+(n-was)*SHOP[k][1]>ROOM)return false;S.tank.show[q]=n;return true}
const stock=S=>Object.keys(S.tank.show).map(q=>{const[k,f]=q.split(':');return{kind:k,form:+f,n:SHOP[k]?shown(S,k,+f):0}}).filter(q=>q.n>0);
/* ---------- daily goal and streak ---------- */
function gifts(S,d){const got=[];for(const[n,id,text]of MILES)if(S.tank.best>=n&&!S.tank.gifts[id]){S.tank.gifts[id]=d;if(id==='shrimp'){S.tank.unlocked.shrimp=S.tank.unlocked.shrimp||d;add(S,'shrimp',0,3)}got.push(text)}return got}
/* call often: pays out once the day's minutes are done, and tops up if the goal is raised later the same day */
function tick(S,d){const day=S.days[d],t=S.tank,g=t.goal;if(!day||day.ms<g*6e4||(day.met||0)>=g)return null;const first=!day.met,xp0=GOAL_XP[day.met]||0;day.met=g;if(first){t.streak++;t.grown++;t.best=Math.max(t.best,t.streak);if(t.streak%7===0)t.freezes=Math.min(3,t.freezes+1)}
 return{first,xp:give(S,GOAL_XP[g]-xp0),streak:t.streak,gifts:gifts(S,d)}}
/* on opening: look back over days since last time. A freeze covers a missed day by itself; with none left the streak restarts */
function roll(S,d){const t=S.tank,out={froze:0,lost:0};if(d<=t.checked)return out;let q=t.checked,n=0;while(q<d&&n++<4000){const day=S.days[q];if(t.streak>0&&!(day&&day.met)){if(t.freezes>0){t.freezes--;out.froze++}else{out.lost=t.streak;t.streak=0;break}}q=C.addDays(q,1)}t.checked=d;return out}
const growth=S=>({days:Math.min(6,S.tank.grown),stems:S.tank.best>=7,flower:S.tank.best>=30});
const next=S=>MILES.find(([n])=>n>S.tank.best)||null;
/* a spare that is wrong is worse than none: repair odd values, keep everything the user has */
function mend(S,d){const t=S.tank;for(const k of['gained','spent','used','streak','best','grown','freezes'])if(!Number.isFinite(t[k])||t[k]<0)t[k]=0;for(const k of['unlocked','own','show','gifts'])if(!t[k]||typeof t[k]!=='object')t[k]={};if(!GOALS.includes(t.goal))t.goal=15;if(!/^\d{4}-\d\d-\d\d$/.test(t.checked||''))t.checked=d;t.unlocked.neon=t.unlocked.neon||d}
return{SHOP,ROOM,GOALS,GOAL_XP,STAGE_XP,MILES,XP,ready,mend,balance,boost,give,worth,earned,tokens,unlock,price,locked,owned,shown,room,buy,display,stock,tick,roll,growth,next};
})();
if(typeof module!=='undefined')module.exports=Econ;
