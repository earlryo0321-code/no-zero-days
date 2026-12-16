// DB v2 separates large photographs from frequently saved training drafts.
// A failed v1 -> v2 upgrade aborts atomically and retains the original DB.
let db,knownPhotos=new Map();
export function open(databaseName='no-zero-days'){return new Promise((resolve,reject)=>{
 const req=indexedDB.open(databaseName,2);
 req.onupgradeneeded=event=>{const database=req.result,tx=req.transaction;
  if(event.oldVersion===0)database.createObjectStore('state');
  const photos=database.createObjectStore('photos');
  if(event.oldVersion===1){const store=tx.objectStore('state'),old=store.get('main');old.onsuccess=()=>{const s=old.result;if(!s)return;const metadata=s.photos.map(p=>{photos.put(p.data,p.id);const {data,...rest}=p;return rest;});store.put({...s,photos:metadata},'main');};}
 };
 req.onblocked=()=>reject(Error('別の画面が旧版を開いています。閉じてから再読み込みしてください。'));
 req.onerror=()=>reject(req.error);
 req.onsuccess=()=>{db=req.result;db.onversionchange=()=>db.close();resolve(db);};
});}
export function read(){return new Promise((resolve,reject)=>{
 const tx=db.transaction(['state','photos']),r=tx.objectStore('state').get('main');let result;
 r.onsuccess=()=>{result=r.result;if(!result)return;for(const p of result.photos){const photo=tx.objectStore('photos').get(p.id);photo.onsuccess=()=>{p.data=photo.result;};}};
 tx.oncomplete=()=>{knownPhotos=new Map((result?.photos||[]).map(p=>[p.id,p.data]));resolve(result);};
 tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('読み込みが中断されました'));
});}
export function write(state){
 const snapshot=structuredClone(state),nextPhotos=new Map(snapshot.photos.map(p=>[p.id,p.data]));
 return new Promise((resolve,reject)=>{const tx=db.transaction(['state','photos'],'readwrite'),photos=tx.objectStore('photos');
  try{for(const p of snapshot.photos)if(knownPhotos.get(p.id)!==p.data)photos.put(p.data,p.id);
  for(const id of knownPhotos.keys())if(!nextPhotos.has(id))photos.delete(id);
  snapshot.photos=snapshot.photos.map(({data,...metadata})=>metadata);
  tx.objectStore('state').put(snapshot,'main');}catch(error){tx.abort();reject(error);return;}
  tx.oncomplete=()=>{knownPhotos=nextPhotos;resolve();};tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('保存が中断されました'));
 });
}
