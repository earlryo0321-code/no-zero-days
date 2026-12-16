export const VERSION=1;
export const uid=()=>crypto.randomUUID();
export const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const days=(a,b=today())=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
export const rm=(w,r)=>w>0&&r>0?(r===1?w:w*(1+r/30)):0;
export const best=r=>Math.max(0,...r.sets.map(s=>rm(+s.w,+s.r)));
export const volume=r=>r.sets.reduce((v,s)=>v+(+s.w||0)*+s.r,0);
export const visits=s=>[...new Set([...s.visits,...s.records.map(r=>r.date)])].sort();
export const bodyDays=(s,id)=>[...new Set(s.records.filter(r=>r.bodyId===id).map(r=>r.date))].sort();
export const exerciseTrend=(s,id)=>s.records.filter(r=>r.exerciseId===id&&best(r)>0).sort((a,b)=>a.date.localeCompare(b.date)).map(r=>({date:r.date,value:best(r)}));
export function saveWorkout(s,{exerciseId,date,sets,memo=''}){
 const exercise=s.exercises.find(e=>e.id===exerciseId);
 if(!exercise||!/^\d{4}-\d{2}-\d{2}$/.test(date)||isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||date>today())throw Error('種目と記録日を確認してください');
 const complete=sets.filter(v=>!(String(v.w).trim()===''&&String(v.r).trim()===''));
 if(!complete.length||complete.some(v=>String(v.w).trim()===''||String(v.r).trim()===''||!Number.isFinite(+v.w)||+v.w<0||+v.w>10000||!Number.isInteger(+v.r)||+v.r<1||+v.r>10000))throw Error('1セット以上の重量（0〜10000kg）と回数（1〜10000回の整数）を入力してください');
 const old=s.records.find(r=>r.exerciseId===exerciseId&&r.date===date),body=s.bodies.find(b=>b.id===exercise.bodyId);
 const record={id:old?.id||uid(),exerciseId,date,bodyId:old?.bodyId||body.id,bodyName:old?.bodyName||body.name,sets:complete.map(v=>({w:+v.w,r:+v.r})),memo};
 s.records=s.records.filter(r=>r.id!==record.id);s.records.push(record);delete s.drafts[exerciseId+'|'+date];
 return record;
}
export function initial(){return {version:VERSION,bodies:['胸','背中','脚','肩','上腕二頭筋','上腕三頭筋','腹筋','前腕','その他'].map((name,i)=>({id:'body-'+i,name,color:['#E57676','#6499E8','#70B78A','#DE9B60','#A17BE8','#D782B3','#D4BE68','#68C2CD','#9CA3AF'][i],icon:i,collapsed:false})),exercises:[],records:[],drafts:{},visits:[],photos:[],settings:{step:2.5,theme:'dark',backup:null}};}
export function validate(s,{allowPhotoMetadata=false}={}){
 if(!s||s.version!==1)throw Error('対応していないバックアップ形式です');
 const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
 const str=x=>typeof x==='string';
 for(const k of ['bodies','exercises','records','visits','photos'])if(!Array.isArray(s[k]))throw Error('データ構造が不正です: '+k);
 for(const k of ['bodies','exercises','records','photos']){const ids=s[k].map(x=>x.id);if(ids.some(x=>!str(x)||!x)||new Set(ids).size!==ids.length)throw Error('IDが不正です');}
 if(!s.bodies.length||s.bodies.some(x=>!str(x.name)||!/^#[0-9a-f]{6}$/i.test(x.color)||!Number.isInteger(x.icon)||x.icon<0||x.icon>8))throw Error('部位データが不正です');
 if(s.exercises.some(x=>!str(x.name)||!s.bodies.some(b=>b.id===x.bodyId)||!str(x.memo)))throw Error('種目データが不正です');
 const validSets=a=>Array.isArray(a)&&a.length>0&&a.every(x=>x&&typeof x.w==='number'&&typeof x.r==='number'&&Number.isFinite(+x.w)&&+x.w>=0&&+x.w<=10000&&Number.isInteger(+x.r)&&+x.r>0&&+x.r<=10000);
 if(s.records.some(x=>!date(x.date)||!str(x.bodyId)||!str(x.bodyName)||!str(x.memo)||!s.exercises.some(e=>e.id===x.exerciseId)||!validSets(x.sets)))throw Error('記録データが不正です');
 if(new Set(s.records.map(x=>x.date+'|'+x.exerciseId)).size!==s.records.length)throw Error('記録が重複しています');
 if(s.visits.some(x=>!date(x)))throw Error('来館日が不正です');
 if(s.photos.some(x=>!date(x.date)||!str(x.memo)||!(allowPhotoMetadata&&x.data===undefined)&&!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x.data)||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x.thumb)))throw Error('写真データが不正です');
 if(!s.settings||!Number.isFinite(+s.settings.step)||+s.settings.step<=0||+s.settings.step>1000||(s.settings.backup!==null&&(typeof s.settings.backup!=='string'||!Number.isFinite(Date.parse(s.settings.backup))))||!['dark','light'].includes(s.settings.theme)||!s.drafts||typeof s.drafts!=='object'||Array.isArray(s.drafts))throw Error('設定・下書きが不正です');
 for(const [key,d] of Object.entries(s.drafts)){if(!d||!str(d.memo)||!Array.isArray(d.sets)||!d.sets.length||!date(key.slice(key.lastIndexOf('|')+1))||!d.sets.every(x=>typeof x==='object'&&['string','number'].includes(typeof x.w)&&['string','number'].includes(typeof x.r)))throw Error('下書きが不正です');if(!s.exercises.some(e=>key.startsWith(e.id+'|')))throw Error('下書きの種目が不正です');}
 return s;
}
export function csv(s){const q=v=>'"'+String(v??'').replaceAll('"','""')+'"';return '\uFEFF'+[['日付','部位','種目','セット','重量kg（自重を含まない）','回数','推定1RMkg','当日メモ'],...s.records.flatMap(r=>r.sets.map((v,i)=>[r.date,r.bodyName,s.exercises.find(e=>e.id===r.exerciseId)?.name,i+1,v.w,v.r,(+v.w>0?rm(+v.w,+v.r).toFixed(1):''),r.memo]))].map(row=>row.map(v=>q(typeof v==='string'&&/^[=+@\-\t\r]/.test(v)?"'"+v:v)).join(',')).join('\r\n');}
