// Friends across groups, contacts, invites and group deletion.
const norm=n=>n.trim().toLowerCase();
function people(){
  const acct={};db.groups.forEach(g=>g.m.forEach((n,j)=>{if(j&&g.k?.[j])acct[norm(n)]=g.k[j]}));
  const out={};
  db.groups.forEach(g=>{const due=mine(g);g.m.forEach((n,j)=>{if(!j||n==='Former member')return;
    const k=g.k?.[j]||acct[norm(n)]||norm(n),p=out[k]=out[k]||{k,n,in:[],t:{}};
    const v=due.reduce((a,d)=>a+(d.from===j?d.a:d.to===j?-d.a:0),0);
    p.in.push({g,j,v});p.t[g.c]=(p.t[g.c]||0)+v})});
  return Object.values(out);
}
const amts=t=>Object.entries(t).filter(e=>e[1]).map(([c,v])=>amt(v>0?'owes you':'you owe',c,v)).join('');
T.friends=()=>shell('Friends',overall()+(people().map(p=>row(av(p.n),esc(p.n),`${p.in.length} group${p.in.length>1?'s':''}`,amts(p.t)||flat,'#f/'+encodeURIComponent(p.k))).join('')||empty('Friends appear here when you create a group.')),'friends');
T.f=()=>{
  const k=decodeURIComponent(location.hash.slice(3)),p=people().find(x=>x.k===k);
  if(!p)return T.friends();
  const open=Object.keys(p.t).filter(c=>p.in.some(x=>x.g.c===c&&x.v));
  shell(esc(p.n),`<section class="card">Net across all groups${open.map(c=>`<p class="sum">${money(c,p.t[c])}</p>${p.t[c]>0?esc(p.n)+' owes you':p.t[c]<0?'You owe '+esc(p.n):'The group balances cancel out'}`).join('')||'<p class="sum">All even</p>'}</section>
  <h2>By group</h2>${p.in.map(x=>row(tile(x.g.t),esc(x.g.n),'',x.v?amt(x.v>0?'owes you':'you owe',x.g.c,x.v):flat,'#g/'+x.g.id)).join('')}
  ${open.map(c=>`<button data-c="${esc(c)}">Settle all in ${esc(c)}</button>`).join('')}`);
  $$('[data-c]').forEach(b=>b.onclick=()=>settleAll(p,b.dataset.c));
};
function settleAll(p,c){
  const list=p.in.filter(x=>x.g.c===c&&x.v),net=list.reduce((a,x)=>a+x.v,0);
  const what=net>0?`Record that ${p.n} paid you ${money(c,net)}?`:net<0?`Record that you paid ${p.n} ${money(c,net)}?`:'These balances cancel out. Settle them with no money changing hands?';
  if(!confirm(`${what} This settles ${list.length} group${list.length>1?'s':''}.`))return;
  for(const{g,j,v}of list){const from=v>0?j:0,to=v>0?0:j,a=Math.abs(v);
    g.x.push({d:'Settlement',pay:1,a,date:today(),pd:g.m.map((m,i)=>i===from?a:0),s:g.m.map((m,i)=>i===to?a:0)});
    log(`${name(g,from)} paid ${name(g,to)} ${money(c,a)} in “${g.n}”`,'cash')}
  save();T.f();
}
async function pickContact(){
  const C=window.Capacitor?.Plugins?.CapacitorContacts;
  if(!C)return alert('Contacts are available in the Android app.');
  try{const c=(await C.pickContact({property:'phoneNumber'})).contacts?.[0];
    const nm=(c?.fullName||[c?.givenName,c?.familyName].filter(Boolean).join(' ')).trim();
    if(nm)return{nm,phone:c.phoneNumbers?.[0]?.value||''}}catch{}
}
const baseNew=T.new;
T.new=()=>{
  baseNew.call(T);const phones={};
  $('main .add').insertAdjacentHTML('afterend','<button class="ghost" id="ct">Add from contacts</button>');
  $('#ct').onclick=async()=>{const c=await pickContact();if(!c)return;phones[c.nm]=c.phone;$('#gm').value=c.nm;$('#plus').click()};
  const make=$('#ok').onclick;
  $('#ok').onclick=()=>{const count=db.groups.length;make();const g=db.groups[count];if(!g)return;
    g.phones=Object.fromEntries(Object.entries(phones).filter(([n,p])=>p&&g.m.includes(n)));save();
    if(Object.keys(g.phones).length)location.replace('#i/'+g.id)};
};
const baseBalances=balancesView;
balancesView=g=>{
  baseBalances(g);let picked;
  $('#nm').parentElement.insertAdjacentHTML('afterend','<button class="ghost" id="ct">Add from contacts</button>');
  $('#ct').onclick=async()=>{picked=await pickContact();if(picked)$('#nm').value=picked.nm};
  const addFriend=$('#ok').onclick;
  $('#ok').onclick=()=>{const n=$('#nm').value.trim(),count=g.m.length;addFriend();
    if(g.m.length>count&&picked?.nm===n&&picked.phone){g.phones={...g.phones,[n]:picked.phone};save();location.hash='#i/'+g.id}};
  if(g.cloud&&!g.owner)return;   // only the creator may delete; others can leave
  const rm=$('#rm');rm.textContent='Delete group';
  rm.onclick=async()=>{if(!confirm(`Delete “${g.n}” for everyone? This cannot be undone.`))return;
    try{if(g.cloud){if(!db.user)return say('Sign in to delete this group.');await call('deleteGroup',{gid:g.id});delete db.base[g.id]}}catch(e){return say(e.message)}
    db.groups.splice(db.groups.indexOf(g),1);save();location.hash=''};
};
const links={};
async function inviteLink(g){
  if(!db.user)return'';
  if(!g.cloud)await sync();
  return links[g.id]=links[g.id]||`${SITE}/?c=${(await call('invite',{gid:g.id})).code}`;
}
const waNumber=p=>{let d=p.replace(/\D/g,'').replace(/^00/,'');if(d.length===11&&d[0]==='0')d=d.slice(1);return d.length===10?'91'+d:d};
T.i=()=>{
  const g=db.groups.find(x=>x.id==location.hash.split('/')[1]);
  if(!g)return T.groups();
  const list=Object.entries(g.phones||{}).filter(([n])=>g.m.includes(n));
  shell('Invite friends',`<p class="mut pad">${db.user?`Invite people to “${esc(g.n)}”.`:'Sign in from the Account tab so the message carries a joining link.'}</p>
  ${list.map(([n,p],j)=>row(av(n),esc(n),esc(p),`<button data-wa="${j}">WhatsApp</button> <button class="ghost" data-sms="${j}">SMS</button>`)).join('')}
  <button id="sh">Share invite link</button><p id="msg" class="mut pad"></p><a class="btn ghost" href="#g/${esc(String(g.id))}">Done</a>`);
  const send=async go=>{try{say('Preparing…');const link=await inviteLink(g);say('');
    await go(`${db.me} added you to “${g.n}” on Even.${link?' Join here: '+link:''}`)}catch(e){say(e.message)}};
  $$('[data-wa]').forEach(b=>b.onclick=()=>send(t=>{location.href=`https://wa.me/${waNumber(list[b.dataset.wa][1])}?text=${encodeURIComponent(t)}`}));
  $$('[data-sms]').forEach(b=>b.onclick=()=>send(t=>{location.href=`sms:${list[b.dataset.sms][1].replace(/[^\d+]/g,'')}?body=${encodeURIComponent(t)}`}));
  $('#sh').onclick=()=>send(async t=>{const S=window.Capacitor?.Plugins?.Share;if(S)await S.share({text:t});else{await navigator.clipboard.writeText(t);say('Invite copied.')}});
};
const baseGroupView=group;
group=g=>{
  baseGroupView(g);
  $('main .chips').insertAdjacentHTML('afterend','<button class="ghost" id="iv">Invite friends</button>');
  $('#iv').onclick=()=>{location.hash='#i/'+g.id};
};
render();
