import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,signInAnonymously} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getDatabase,ref,runTransaction,onValue} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';
import {firebaseConfig} from './firebase-config.js';
let auth,db,unsubscribe,session=0;
window.online=async function(mode){
 if(ws)ws.close();const token=++session;
 try{
 if(!firebaseConfig.projectId)throw Error('Firebase belum dikonfigurasi');
 if(!auth){const app=initializeApp(firebaseConfig);auth=getAuth(app);db=getDatabase(app);}
 if(!auth.currentUser)await signInAnonymously(auth);
 const uid=auth.currentUser.uid,room=$('room').value.trim();
 if(!/^[A-Za-z0-9_-]{6,20}$/.test(room))throw Error('Gunakan kode room acak 6–20 karakter');
 const path=ref(db,'rooms/'+mode+'_'+room);
 const result=await runTransaction(path,r=>{
 if(!r)return {host:uid,players:[uid],mode};
 if(r.players.includes(uid))return r;
 if(r.players.length>=4||r.game)return;
 r.players.push(uid);if(r.players.length===4)r.game={...fresh(mode),round:1};return r;
 });
 if(!result.committed)throw Error('Room penuh');
 if(token!==session)return;
 g=null;selected=-1;for(const id of ['hand','board','actions','opponents','log'])$(id).textContent='';$('status').textContent='Menunggu pemain lain';
 ws={close(){session++;unsubscribe?.();ws=null;},send(raw){const m=JSON.parse(raw);runTransaction(path,r=>{
 if(!r?.game)return;const p=r.players.indexOf(uid);if(p<0)return;
 const s=r.game;s.board=s.board||[];s.revealed=s.revealed||[];s.hands=Array.from({length:4},(_,i)=>s.hands?.[i]||[]);
 if(m.type==='move'){if(!move(s,p,m.i,m.side))return;}
 else if(m.type==='reveal'&&s.mode==='qiu'&&!s.done){s.revealed=[...new Set([...s.revealed,p])];if(s.revealed.length===4)finish(s);}
 else if(m.type==='restart'&&s.done){r.game={...fresh(mode),round:(s.round||1)+1};}
 else return;
 return r;
 }).catch(e=>$('network').textContent=e.message);}};
 unsubscribe=onValue(path,snap=>{if(!ws)return;const r=snap.val();if(!r)return;seat=r.players.indexOf(uid);$('network').textContent='Room '+room+' • '+r.players.length+'/4 pemain';if(r.game){const previous=g;g=r.game;if(previous?.done&&previous.round===g.round&&g.done)counted=g;g.board=g.board||[];g.revealed=g.revealed||[];g.hands=Array.from({length:4},(_,i)=>g.hands?.[i]||[]);selected=-1;render();}},e=>$('network').textContent=e.message);
 }catch(e){$('network').textContent=e.message;}
};