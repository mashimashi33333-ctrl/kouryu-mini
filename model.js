export const OWNER='potemaru_appli';
export const fresh=()=>({v:1,expected:27,expectedPeople:null,articles:{},people:{},followPages:{},followDay:null,followComplete:false});
const idOK=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const articleOK=x=>typeof x==='string'&&/^n[0-9a-f]+$/.test(x);
const dateOK=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
const keyDay=x=>new Date(Date.parse(x)+9*3600000).toISOString().slice(0,10);
const uniq=x=>[...new Set(x)];
export function merge(s,record){if(!record||record.owner!==OWNER||!dateOK(record.checked))throw Error('対象アカウントまたは取得日時が不正です');const r=record;
 if(r.kind==='catalog'){if(!Array.isArray(r.articles)||r.articles.length>2000)throw Error('記事一覧の形式が不正');for(const a of r.articles){if(!articleOK(a.id))throw Error('記事IDが不正');const old=s.articles[a.id]||{id:a.id,history:[],ids:[],complete:false};s.articles[a.id]={...old,title:String(a.title||old.title||a.id).slice(0,500),published:dateOK(a.published)?a.published:old.published||null};}return;}
 if(r.kind==='follow'){if(!Number.isInteger(r.page)||r.page<1||r.page>50||!Array.isArray(r.people)||r.people.length>20||!r.people.length||r.people.some(p=>!idOK(p.id)))throw Error('フォロー一覧の形式が不正');let day=keyDay(r.checked);if(s.followDay&&day<s.followDay)return;if(s.followDay!==day){s.followDay=day;s.followPages={};s.followComplete=false;}if(Date.parse(s.followPages[r.page]?.checked||0)>Date.parse(r.checked))return;s.followPages[r.page]={checked:r.checked,ids:uniq(r.people.map(p=>p.id)),last:r.last===true};for(const p of r.people)s.people[p.id]={...s.people[p.id],id:p.id,name:String(p.name||p.id).slice(0,300),following:true};reconcile(s);return;}
 if(r.kind==='follow_observation'){
   if(!Array.isArray(r.people)||r.people.length>1000||r.people.some(p=>!idOK(p.id)||!dateOK(p.at)||Date.parse(p.at)>Date.parse(r.checked)||!s.people[p.id]))throw Error('新規フォロー確認日の形式が不正');
   for(const p of r.people){const person=s.people[p.id];if(!dateOK(person.followObservedAt)||Date.parse(person.followObservedAt)<Date.parse(p.at))person.followObservedAt=p.at;}
   return;
 }
 if(r.kind==='likes'){if(!articleOK(r.id)||!Array.isArray(r.ids)||r.ids.length>10000||r.ids.some(x=>!idOK(x)))throw Error('スキ一覧の形式が不正');let old=s.articles[r.id]||{id:r.id,history:[],ids:[],complete:false};let ids=uniq(r.ids);if(old.checked&&Date.parse(old.checked)>Date.parse(r.checked))return;let complete=r.complete===true&&Number.isInteger(r.total)&&r.total>=0&&Number.isInteger(r.guest)&&r.guest>=0&&r.total===ids.length+r.guest;s.articles[r.id]={...old,title:String(r.title||old.title||r.id).slice(0,500),published:dateOK(r.published)?r.published:old.published||null,history:uniq([...old.history,...ids]),ids:ids,complete,checked:r.checked,total:Number.isInteger(r.total)?r.total:null};return;}throw Error('不明なデータ形式');}
export function reconcile(s){let pages=Object.keys(s.followPages).map(Number).sort((a,b)=>a-b);let ids=pages.flatMap(p=>s.followPages[p].ids);s.followComplete=!!(s.expectedPeople&&pages.length&&pages.every((p,i)=>p===i+1)&&s.followPages[pages.at(-1)].last&&ids.length===s.expectedPeople&&uniq(ids).length===ids.length);if(s.followComplete){let set=new Set(ids);for(const p of Object.values(s.people))p.following=set.has(p.id);}}
export function articles(s){return Object.values(s.articles).sort((a,b)=>(Date.parse(b.published)||0)-(Date.parse(a.published)||0)||a.id.localeCompare(b.id));}
// Confirmed observation, not the actual follow date. Read events remain usable.
export function followObservation(s,p,now=Date.now()){
 let at=dateOK(p.followObservedAt)?p.followObservedAt:null;
 for(const e of s.changes||[])if(e.type==='follow'&&e.personId===p.id&&dateOK(e.at)&&(!at||Date.parse(e.at)>Date.parse(at)))at=e.at;
 if(!at)return {at:null,count:0,mature:0,protected:false};
 const start=Date.parse(at),posts=articles(s).filter(a=>dateOK(a.published)&&Date.parse(a.published)>start&&Date.parse(a.published)<=now);
 const mature=posts.filter(a=>now-Date.parse(a.published)>=86400000).length;
 return {at,count:Math.min(10,posts.length),mature:Math.min(10,mature),protected:mature<10};
}
export function zeroCandidates(s,now=Date.now()){
 const a=articles(s);
 if(!s.followComplete||s.followDay!==keyDay(new Date(now).toISOString())||a.length!==s.expected||!a.every(x=>x.complete&&x.checked&&dateOK(x.published)))return [];
 return Object.values(s.people).filter(p=>p.following!==false&&!p.priority&&!p.excluded&&!p.notWriting&&!followObservation(s,p,now).protected&&a.every(x=>!(x.history||[]).includes(p.id)));
}
export function classify(s,p,now=Date.now()){let a=articles(s),r=a.slice(0,10),h=r.map(x=>x.ids.includes(p.id)?true:x.complete?false:null),five=h.slice(0,5).filter(Boolean).length,ten=h.filter(Boolean).length,total=a.filter(x=>x.history.includes(p.id)).length;let valid=s.followComplete&&s.followDay===keyDay(new Date(now).toISOString())&&a.length===s.expected&&a.every(x=>dateOK(x.published))&&r.length===10&&r.every(x=>x.complete)&&!r.some(x=>now-Date.parse(x.published)<86400000)&&!p.priority;let observation=followObservation(s,p,now);let status=five?'交流あり':p.notWriting?'書いてない人':observation.protected?'新規・観察中':!valid?'判定保留':ten?'様子見':total===0&&a.every(x=>x.complete)?'全記事で反応なし':'除外候補';return {p,h,five,ten,total,status,observation};}
export function isCandidate(x){
 return !x.p.excluded&&!x.p.priority&&!x.p.notWriting&&(!!x.p.manualExclude||(!x.observation.protected&&['除外候補','全記事で反応なし'].includes(x.status)));
}
export function setNotWriting(p,on){
 if(on){p.notWriting=true;p.manualExclude=false;}else delete p.notWriting;
}
export function parse(text){let t=text.trim();if(!t)throw Error('データがありません');try{let v=JSON.parse(t);return Array.isArray(v)?v:[v]}catch{return t.split(/\r?\n/).filter(x=>x.trim()).map(x=>JSON.parse(x))}}

function verifiedFollowers(s){return s.followComplete?Object.values(s.followPages).flatMap(p=>p.ids):null}
export function collectChanges(before,after){
 const baseline=Array.isArray(before.followBaseline)?before.followBaseline:verifiedFollowers(before),current=verifiedFollowers(after);
 if(baseline)after.followBaseline=baseline.slice();
 const events=Array.isArray(after.changes)?after.changes:[],stamp=new Date().toISOString(),known=Object.values(before.articles).some(a=>a.complete);
 const oldTotals=new Map(),newTotals=new Map(),added=new Map();
 for(const a of Object.values(before.articles))for(const id of a.history||[])oldTotals.set(id,(oldTotals.get(id)||0)+1);
 for(const a of Object.values(after.articles)){
   const old=before.articles[a.id],oldHistory=new Set(old?.history||[]),oldIds=new Set(old?.ids||[]);
   for(const id of a.history||[])newTotals.set(id,(newTotals.get(id)||0)+1);
   for(const id of new Set([...(a.history||[]),...(a.ids||[])])){
     const isNew=!oldHistory.has(id),reappeared=old?.complete&&Date.parse(a.checked)>Date.parse(old.checked)&&!oldIds.has(id)&&(a.ids||[]).includes(id);
     if(!isNew&&!reappeared)continue;
     const p=before.people[id],next=after.people[id];if(!p||p.following===false||!next||next.following===false)continue;
     const first=known&&(oldTotals.get(id)||0)===0,excluded=!!p.excluded&&(!p.excludedAt||Date.parse(a.checked)>Date.parse(p.excludedAt));
     if(!first&&!excluded)continue;
     const v=added.get(id)||{first:false,excluded:false,articleIds:[]};v.first||=first;v.excluded||=excluded;v.articleIds.push(a.id);added.set(id,v);
   }
 }
 for(const [personId,v] of added)events.unshift({id:stamp+'-like-'+personId,personId,type:v.excluded?'return':'first',first:v.first,articleIds:[...new Set(v.articleIds)],before:oldTotals.get(personId)||0,after:newTotals.get(personId)||0,at:stamp,read:false});
 if(current){if(baseline){const old=new Set(baseline);for(const personId of current)if(!old.has(personId)){
     const person=after.people[personId];
     const page=Object.values(after.followPages).find(p=>p.ids.includes(personId));
     const at=dateOK(page?.checked)?page.checked:stamp;
     if(person&&(!dateOK(person.followObservedAt)||Date.parse(person.followObservedAt)<Date.parse(at)))person.followObservedAt=at;
     events.unshift({id:stamp+'-follow-'+personId,personId,type:'follow',at,read:false});
   }}after.followBaseline=current.slice();}
 after.changes=events;
}

export function verifyBulkCounts(s,rows,n,p){
 if(!Number.isInteger(n)||n<1||n>2000||!Number.isInteger(p)||p<1||p>1000)return {ok:false,message:'記事総数とフォロー総数を入力してください。'};
 const follow=rows.filter(r=>r.kind==='follow');
 const found=Object.keys(s.articles).length;
 const pages=Object.keys(s.followPages).map(Number).sort((a,b)=>a-b);
 const ids=pages.flatMap(k=>s.followPages[k].ids);
 const unique=new Set(ids).size;
 const pageOK=pages.length>0&&pages.every((k,i)=>k===i+1)&&pages.every((k,i)=>s.followPages[k].last===(i===pages.length-1))&&pages.every((k,i)=>i===pages.length-1||s.followPages[k].ids.length===20)&&unique===ids.length;
 const problems=[];
 if(found!==n)problems.push('記事：確認した '+n+' 本に対し、取得・保存済み '+found+' 本');
 if(!follow.length)problems.push('今回のJSONにフォロー一覧がありません。全ページを含めてください。');
 if(unique!==p)problems.push('フォロー：確認した '+p+' 人に対し、今回取得 '+unique+' 人');
 if(!pageOK)problems.push('フォロー一覧のページが不足・重複しているか、末尾が確認できません。');
 const dates=new Set(follow.map(x=>new Date(Date.parse(x.checked)+9*3600000).toISOString().slice(0,10)));
 if(dates.size!==1)problems.push('フォロー一覧の取得日が統一されていません。');
 if(follow.length&&new Set(follow.map(x=>x.page)).size!==follow.length)problems.push('フォローページの重複があります。');
 return {ok:!problems.length,message:problems.join(' ／ '),found,unique};
}
