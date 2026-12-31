// Sign-in, sync and invites (Appwrite).
const API='https://sgp.cloud.appwrite.io/v1',PID='6b3117d80022b9e9b2c3',SITE='https://even-join.appwrite.network';
const aw=new Appwrite.Client().setEndpoint(API).setProject(PID);
const auth=new Appwrite.Account(aw),fns=new Appwrite.Functions(aw);
db.base=db.base||{};
const uuid=()=>crypto.randomUUID();
const store=()=>{localStorage.even2=JSON.stringify(db)};
const route=()=>location.hash.slice(1).split('/')[0];
const FORMS=['e','tx','new','s','b','budget','goals','join'];
async function call(action,data={}){
  const r=await fns.createExecution({functionId:'even-api',body:JSON.stringify({action,...data})});
  let out={};try{out=JSON.parse(r.responseBody||'{}')}catch{}
  if(r.status==='failed'||r.responseStatusCode>=400)throw new Error(out.error||'Could not reach the server');
  return out;
}
const payload=(g,x)=>({id:x.id,d:x.d,a:x.a,cat:x.cat||'bill',date:x.date,k:x.k||'exact',pay:x.pay?1:0,
  shares:g.ids.map((m,j)=>({m,paid:x.pd[j]||0,owed:x.s[j]||0,input:JSON.stringify([x.r?.[j]||'',x.pr?.[j]||''])})).filter(s=>s.paid||s.owed||s.input!=='["",""]')});
const snap=g=>Object.fromEntries(g.x.map(x=>[x.id=x.id||uuid(),JSON.stringify(payload(g,x))]));
const sorted=o=>JSON.stringify(Object.entries(o).sort());
const dirty=g=>{const b=db.base[g.id];return !b||g.m.length!==b.ids.length||sorted(snap(g))!==sorted(b.x)};
async function push(g){
  const b=db.base[g.id],attempt=async f=>{try{await f();store()}catch(e){db.err=e.message}};
  for(let j=0;j<g.m.length;j++){g.ids[j]=g.ids[j]||uuid();
    if(!b.ids.includes(g.ids[j]))await attempt(async()=>{await call('addMember',{gid:g.id,id:g.ids[j],name:g.m[j]});b.ids.push(g.ids[j])})}
  const now=snap(g);
  for(const id in now)if(b.x[id]!==now[id])await attempt(async()=>{await call('save',{gid:g.id,item:JSON.parse(now[id])});b.x[id]=now[id]});
  for(const id in b.x)if(!(id in now))await attempt(async()=>{await call('delete',{gid:g.id,id});delete b.x[id]});
}
async function upload(g){
  g.cid=g.cid||uuid();g.ids=g.ids||g.m.map(()=>uuid());store();
  await call('create',{id:g.cid,ids:g.ids,name:g.n,type:g.t,currency:g.c,me:db.me,friends:g.m.slice(1)});
  const old=String(g.id);g.id=g.cid;g.cloud=true;db.base[g.id]={ids:g.ids.slice(),x:{}};
  if(location.hash.includes(old))history.replaceState(null,'',location.hash.replace(old,g.id));
  store();await push(g);
}
function apply(groups){
  for(const r of groups){
    const g=db.groups.find(x=>x.id===r.id);
    if(g&&dirty(g)||!g&&db.base[r.id])continue;   // keep changes not yet sent
    if(g)Object.assign(g,r);else db.groups.push(r);
    db.base[r.id]={ids:r.ids.slice(),x:snap(r)};
  }
  const live=new Set(groups.map(r=>r.id));
  db.groups=db.groups.filter(g=>!g.cloud||live.has(g.id));
  for(const id in db.base)if(!live.has(id))delete db.base[id];
}
async function syncPersonal(){
  const r=(await call('personal')).data;
  if(r&&db.pbase===undefined){const o=JSON.parse(r),seen=new Set((o.tx||[]).map(t=>t.id));o.tx=[...(o.tx||[]),...db.p.tx.filter(t=>!seen.has(t.id))];Object.assign(db.p,o)}
  else if(r&&r!==db.pbase&&JSON.stringify(db.p)===db.pbase)Object.assign(db.p,JSON.parse(r));
  const now=JSON.stringify(db.p);
  if(now!==r)await call('personal',{data:now});
  db.pbase=now;
}
let busy=null,again=false;
function sync(){
  if(!db.user||!navigator.onLine||FORMS.includes(route()))return Promise.resolve();
  if(busy){again=true;return busy}
  return busy=(async()=>{
    db.err='';const before=JSON.stringify([db.groups,db.p]);
    try{
      for(const g of db.groups.filter(g=>!g.cloud))await upload(g);
      for(const gid in db.base){const g=db.groups.find(x=>x.id===gid);if(g)await push(g);else{await call('leave',{gid});delete db.base[gid]}}
      const{groups}=await call('pull');
      if(!FORMS.includes(route())){apply(groups);await syncPersonal();db.synced=Date.now()}
    }catch(e){db.err=e.message}
    busy=null;store();
    if(JSON.stringify([db.groups,db.p])!==before&&!FORMS.includes(route())&&route()!=='account'){const y=scrollY;render();scrollTo(0,y)}
    if(again){again=false;await sync()}
  })();
}
const baseSave=save;save=()=>{baseSave();setTimeout(sync,400)};
addEventListener('online',sync);addEventListener('hashchange',()=>setTimeout(sync,50));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
setInterval(()=>{if(!document.hidden)sync()},30000);

function signOut(){db.user=null;db.groups=db.groups.filter(g=>!g.cloud);db.base={};delete db.pbase;store();T.account()}
function google(){
  const n=uuid();localStorage.evenNonce=n;const back=encodeURIComponent(`${SITE}/?auth=${n}`);
  location.href=`${API}/account/tokens/oauth2/google?project=${PID}&success=${back}&failure=${back}%26fail%3D1`;
}
async function signedIn(){
  const u=await auth.get();db.me=db.me||u.name||u.email.split('@')[0];
  if(!u.name)await auth.updateName({name:db.me}).catch(()=>{});
  db.user=u.email;const code=db.pending;delete db.pending;store();
  if(code)location.hash='#join/'+code;else render();
  await sync();if(route()==='account')T.account();
}
let lastLink;
async function openLink(url){
  const m=String(url).match(/^even:\/\/(join|auth)\/?([^?]*)\??(.*)$/);
  if(!m||url===lastLink)return;lastLink=url;
  if(m[1]==='join'){location.hash='#join/'+encodeURIComponent(m[2]);return}
  const q=new URLSearchParams(m[3]);
  if(q.get('auth')!==localStorage.evenNonce||q.get('fail'))return alert('Google sign-in did not finish. Please try again.');
  if(!q.get('tokenId')||!q.get('secret'))return alert('Google sign-in returned incomplete credentials. Please check the Appwrite OAuth redirect configuration and try again.');
  delete localStorage.evenNonce;
  try{await auth.deleteSession({sessionId:'current'}).catch(()=>{});await auth.createSession({tokenId:q.get('tokenId'),secret:q.get('secret')});await signedIn()}catch(e){alert(e.message)}
}
const item=(id,label,hint,cls='')=>`<button class="item ${cls}" id="${id}"><span>${label}</span><small>${hint}</small></button>`;
T.account=()=>{
  const who=db.user?db.user:'Not signed in';
  shell('Account',`<section class="card who">${av(db.me)}<div><b>${esc(db.me)}</b><small>${esc(who)}</small></div></section>
  ${db.user?`<h2>Sync</h2>${item('sy','Sync now',db.err?esc(db.err):db.synced?'Updated '+new Date(db.synced).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'')}`
  :`<h2>Sign in</h2><button id="gg">Continue with Google</button><label>Or use your email<input id="em" type="email" placeholder="you@example.com"></label><button class="ghost" id="sc">Email me a code</button><div id="cd" hidden><label>Code from the email<input id="otp" inputmode="numeric" autocomplete="one-time-code"></label><button id="vf">Verify</button></div><p id="am" class="mut pad"></p>`}
  <h2>Profile</h2><label>Display name<input id="nm" value="${esc(db.me)}"></label><label>Default currency<select id="cu">${opts(CUR,db.cur)}</select></label><button class="ghost" id="ok">Save profile</button>
  <h2>Your data</h2>${item('csv','Export personal entries','CSV')}
  ${db.user?`<h2>Account</h2>${item('so','Sign out','')}${item('da','Delete account','Permanent','neg')}`
  :`${item('bk','Copy backup','')}<label>Restore from backup<input id="rs" placeholder="Paste backup"></label><button class="ghost" id="rb">Restore</button>`}<p id="msg" class="mut pad"></p>`,'account');
  const copy=t=>navigator.clipboard.writeText(t).then(()=>say('Copied to clipboard.'),()=>say('Could not copy.'));
  $('#ok').onclick=()=>{db.me=$('#nm').value.trim()||db.me;db.cur=$('#cu').value;save();if(db.user)auth.updateName({name:db.me}).catch(()=>{});T.account()};
  $('#csv').onclick=()=>copy(['date,type,category,amount,paid with,note',...entries().map(t=>[t.date,t.type==='i'?'income':'expense',t.cat,M.fmt(t.a),t.pay||'',t.note].map(v=>`"${String(v).replace(/"/g,'""')}"`).join(','))].join('\n'));
  if(db.user){
    $('#sy').onclick=async()=>{await sync();T.account()};
    $('#so').onclick=async()=>{await auth.deleteSession({sessionId:'current'}).catch(()=>{});signOut()};
    $('#da').onclick=async()=>{if(!confirm('Delete your account? In shared groups your past entries stay under “Former member”.'))return;
      try{await call('deleteAccount');signOut()}catch(e){alert(e.message)}};
    return;
  }
  $('#bk').onclick=()=>copy(JSON.stringify(db));
  $('#rb').onclick=()=>{try{const d=JSON.parse($('#rs').value);if(!d.me||!Array.isArray(d.groups)||!Array.isArray(d.log))throw 0;
    if(confirm('Replace everything on this phone with this backup?')){localStorage.even2=JSON.stringify(d);location.reload()}}catch{say('That is not an Even backup.')}};
  let token;const tell=t=>{$('#am').textContent=t};
  $('#gg').onclick=google;
  $('#sc').onclick=async()=>{const email=$('#em').value.trim();if(!email)return tell('Enter your email.');tell('Sending…');
    try{token=await auth.createEmailToken({userId:Appwrite.ID.unique(),email});$('#cd').hidden=false;tell('Check your email for the code.')}catch(e){tell(e.message)}};
  $('#vf').onclick=async()=>{try{await auth.deleteSession({sessionId:'current'}).catch(()=>{});
    if(!token?.$id)return tell('Request a new email code first.');
    const secret=$('#otp').value.trim();if(!secret)return tell('Enter the code from your email.');
    await auth.createSession({tokenId:token.$id,secret});await signedIn()}catch(e){tell(e.message)}};
};
const baseGroup=group;
group=g=>{
  baseGroup(g);
  $('main .chips').insertAdjacentHTML('afterend','<button class="ghost" id="iv">Invite friends</button><p id="im" class="mut pad"></p>');
  $('#iv').onclick=async()=>{
    if(!db.user)return location.hash='#account';
    const tell=t=>{$('#im').textContent=t};
    try{tell('Creating a code…');if(!g.cloud)await sync();
      const{code}=await call('invite',{gid:g.id});
      const link=`${SITE}/?c=${code}`,text=`Join “${g.n}” on Even: ${link}\n(or enter code ${code} in the app)`;
      navigator.clipboard?.writeText(link).catch(()=>{});
      $('#im').innerHTML=`Link copied, valid for 7 days. <a href="https://wa.me/?text=${encodeURIComponent(text)}"><u>Send on WhatsApp</u></a><br>Code: <b>${esc(code)}</b>`;
    }catch(e){tell(e.message)}
  };
};
T.join=()=>{
  const linked=decodeURIComponent(location.hash.split('/')[1]||'');
  if(!db.user){if(linked){db.pending=linked;store()}shell('Join a group','<p class="mut pad">Sign in to see the invite and join.</p><a class="btn" href="#account">Sign in</a>');return}
  shell('Join a group',`<label>Invite code<input id="jc" autocapitalize="off" autocomplete="off" value="${esc(linked)}"></label><button id="jp">Find group</button><div id="jr"></div><p id="msg" class="mut pad"></p>`);
  const find=async()=>{const code=$('#jc').value.trim();say('Looking…');
    try{const p=await call('preview',{code});say('');
      $('#jr').innerHTML=`<h2>You’re invited to</h2><p class="hero">${esc(p.group)}</p>`+(p.member?'<p class="mut pad">You are already in this group.</p>':
        '<p class="mut pad">Do you want to join? Members will see your name and you will see the group’s expenses.</p>'+p.open.map(m=>`<button class="ghost" data-c="${esc(m.id)}">Yes, I’m ${esc(m.name)}</button>`).join('')+'<button data-c="">Yes, join as myself</button>')+'<a class="btn ghost" href="#">Not now</a>';
      $$('[data-c]').forEach(b=>b.onclick=async()=>{try{const{id}=await call('join',{code,memberId:b.dataset.c||null,me:db.me});
        history.replaceState(null,'','#');await sync();location.hash='#g/'+id}catch(e){say(e.message)}});
    }catch(e){say(e.message)}};
  $('#jp').onclick=find;if(linked)find();
};
const baseHome=T.groups;
T.groups=()=>{baseHome.call(T);$('main').insertAdjacentHTML('beforeend','<a class="btn ghost" href="#join">Join a group with a code</a>')};
const App=window.Capacitor?.Plugins?.App;
if(App){App.addListener('appUrlOpen',e=>openLink(e.url));
  App.getLaunchUrl().then(r=>{if(r?.url&&sessionStorage.launched!==r.url){sessionStorage.launched=r.url;openLink(r.url)}})}
render();sync();
