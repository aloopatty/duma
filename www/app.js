const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const db=JSON.parse(localStorage.even2||'{"me":"","cur":"₹","groups":[],"log":[]}');
const save=()=>localStorage.even2=JSON.stringify(db);
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const money=(c,n)=>{const[w,f]=M.fmt(Math.abs(n)).split('.');return c+Number(w).toLocaleString(c==='₹'?'en-IN':'en-US')+'.'+f};
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const CUR=['₹','$','€','£'].map(c=>[c,c]);
const opts=(l,cur)=>l.map(([v,t])=>`<option value="${v}"${String(v)===String(cur)?' selected':''}>${esc(t)}</option>`).join('');
const I={
groups:'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21v-2a5 5 0 015-5h4a5 5 0 015 5v2M16 3.5a4 4 0 010 7M18 14a5 5 0 014 5v2',
user:'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
activity:'M3 12h4l3-8 4 16 3-8h4',
account:'M12 22a10 10 0 100-20 10 10 0 000 20zM12 13a3 3 0 100-6 3 3 0 000 6zM6 19a7 5 0 0112 0',
plus:'M12 5v14M5 12h14',back:'M15 18l-6-6 6-6',
food:'M6 3v6a2 2 0 004 0V3M8 11v10M17 21V3c-4 3-4 9 0 11',
car:'M4 17v-5l2-5h12l2 5v5zM4 12h16M7 17v2M17 17v2',
fuel:'M5 21V4h9v17M3 21h13M5 10h9M14 8l5 4v6a2 2 0 01-3 0',
home:'M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6',
ticket:'M3 7h18v3a2 2 0 000 4v3H3v-3a2 2 0 000-4zM14 7v10',
trip:'M21 3L3 11l7 3 3 7zM10 14l11-11',
bill:'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6',
cash:'M2 6h20v12H2zM12 15a3 3 0 100-6 3 3 0 000 6z'};
const ic=n=>`<svg viewBox="0 0 24 24"><path d="${I[n]||I.bill}"/></svg>`;
const tile=n=>`<i class="tile">${ic(n)}</i>`;
const av=n=>`<i class="av" style="--h:${[...n].reduce((a,c)=>a+c.charCodeAt(0),0)*47%360}">${esc([...n][0].toUpperCase())}</i>`;
const cat=d=>(Object.entries({food:/\b(food|dinner|lunch|breakfast|chai|tea|coffee|lassi|snacks?|pizza)\b/i,fuel:/\b(fuel|petrol|diesel)\b/i,car:/\b(auto|cab|taxi|uber|ola|bus|train|flight|bike|scooty|parking)\b/i,home:/\b(hotel|hostel|room|rent|stay)\b/i,ticket:/\b(tickets?|movie|entry)\b/i}).find(([,r])=>r.test(d))||['bill'])[0];
const name=(g,i)=>i?g.m[i]:'You';
const bal=g=>M.balances(g.m.length,g.x);
const mine=g=>M.settle(bal(g)).filter(d=>!d.from||!d.to);
const amt=(label,c,n)=>`<span class="${n>0?'pos':'neg'}">${label}<strong>${money(c,n)}</strong></span>`;
const flat='<span class="mut">settled up</span>';
const row=(lead,title,sub,right='',href='')=>`<${href?`a href="${href}"`:'div'} class="row">${lead}<div><b>${title}</b><small>${sub}</small></div><em>${right}</em></${href?'a':'div'}>`;
const empty=t=>`<p class="mut pad">${t}</p>`;
const log=(text,i,c,net)=>db.log.unshift({at:Date.now(),text,i,c,net});
const say=t=>{$('#msg').textContent=t};
function shell(title,body,tab){
  const tabs=[['groups','groups'],['friends','user'],['activity','activity'],['account','account']];
  $('#app').innerHTML=`<header>${tab?'':`<a class="ib" onclick="history.back()">${ic('back')}</a>`}<h1>${title}</h1></header><main>${body}</main>`+
  (tab?`${tab==='account'?'':`<a class="fab" href="#add">${ic('plus')}Add expense</a>`}<nav>${tabs.map(([t,i])=>`<a href="#${t}"${t===tab?' class="on"':''}>${ic(i)}${t[0].toUpperCase()+t.slice(1)}</a>`).join('')}</nav>`:'');
}
const overall=()=>{const t={};db.groups.forEach(g=>t[g.c]=(t[g.c]||0)+bal(g)[0]);
  const p=Object.entries(t).filter(e=>e[1]).map(([c,v])=>`${v>0?'you are owed':'you owe'} <span class="${v>0?'pos':'neg'}">${money(c,v)}</span>`);
  return `<p class="hero">${p.length?'Overall, '+p.join(' and '):'You’re all settled up.'}</p>`};

const T={
groups(){shell('Even',overall()+db.groups.map(g=>{const v=bal(g)[0];
  const sub=mine(g).slice(0,2).map(d=>d.from?`${esc(g.m[d.from])} owes you ${money(g.c,d.a)}`:`You owe ${esc(g.m[d.to])} ${money(g.c,d.a)}`).join('<br>');
  return row(tile(g.t),esc(g.n),sub||g.m.length+' people',v?amt(v>0?'you are owed':'you owe',g.c,v):flat,'#g/'+g.id)}).join('')+'<a class="btn ghost" href="#new">Start a new group</a>','groups')},
friends(){const f={};db.groups.forEach(g=>{
    g.m.slice(1).forEach(n=>(f[n]=f[n]||{g:[],t:{}}).g.push(g.n));
    mine(g).forEach(d=>{const t=f[g.m[d.from||d.to]].t;t[g.c]=(t[g.c]||0)+(d.from?d.a:-d.a)})});
  const list=Object.entries(f).map(([n,x])=>row(av(n),esc(n),esc(x.g.join(', ')),Object.entries(x.t).filter(e=>e[1]).map(([c,v])=>amt(v>0?'owes you':'you owe',c,v)).join('')||flat)).join('');
  shell('Friends',overall()+(list||empty('Friends appear here when you create a group.')),'friends')},
activity(){shell('Activity',db.log.map(l=>row(tile(l.i),esc(l.text),new Date(l.at).toLocaleString(undefined,{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}),l.net?amt(l.net>0?'you get back':'you owe',l.c,l.net):'')).join('')||empty('Your expenses and payments will show up here.'),'activity')},
account(){shell('Account',`${row(av(db.me),esc(db.me),'Your data stays on this phone')}<label>Your name<input id="nm" value="${esc(db.me)}"></label><label>Default currency<select id="cu">${opts(CUR,db.cur)}</select></label><button id="ok">Save changes</button>`,'account');
  $('#ok').onclick=()=>{db.me=$('#nm').value.trim()||db.me;db.cur=$('#cu').value;save();T.account()}},
new(){shell('New group',`<label>Group name<input id="gn" placeholder="Goa trip"></label><label>Type<select id="gt">${opts([['trip','Trip'],['home','Home'],['bill','Other']],'trip')}</select></label><label>Currency<select id="gc">${opts(CUR,db.cur)}</select></label><label>Friends<input id="gm" placeholder="Names, separated by commas"></label><p id="msg" class="mut pad"></p><button id="ok">Create group</button>`);
  $('#ok').onclick=()=>{const n=$('#gn').value.trim(),m=['You',...$('#gm').value.split(',').map(s=>s.trim()).filter(Boolean)];
    if(!n||m.length<2||new Set(m.map(s=>s.toLowerCase())).size<m.length)return say('Add a group name and at least one friend, without repeating names.');
    const g={id:Date.now(),n,t:$('#gt').value,c:$('#gc').value,m,x:[]};db.groups.push(g);log(`You created the group “${n}”`,g.t);save();location.replace('#g/'+g.id)}},
add(){if(!db.groups.length)return location.replace('#new');
  if(db.groups.length===1)return location.replace('#e/'+db.groups[0].id);
  shell('Choose a group',db.groups.map(g=>row(tile(g.t),esc(g.n),g.m.length+' people','','#e/'+g.id)).join(''));
  $$('a.row').forEach(a=>a.onclick=e=>{e.preventDefault();location.replace(a.getAttribute('href'))})}
};

function group(g){
  const v=bal(g)[0];let month='';
  const list=g.x.map((e,i)=>[e,i]).sort((a,b)=>b[0].date.localeCompare(a[0].date)||b[1]-a[1]).map(([e,i])=>{
    const d=new Date(e.date+'T00:00'),mon=d.toLocaleDateString(undefined,{month:'long',year:'numeric'}),head=mon===month?'':`<h2>${month=mon}</h2>`;
    const date=`<i class="date">${d.toLocaleDateString(undefined,{month:'short'})}<b>${d.getDate()}</b></i>`,who=e.pd.map((x,j)=>x?j:-1).filter(j=>j>=0),net=e.pd[0]-e.s[0];
    if(e.pay)return head+`<div data-del="${i}">${row(date+tile('cash'),`${esc(name(g,who[0]))} paid ${esc(name(g,e.s.findIndex(x=>x)))}`,'Payment',`<strong>${money(g.c,e.a)}</strong>`)}</div>`;
    return head+row(date+tile(e.cat),esc(e.d),`${who.length>1?who.length+' people':esc(name(g,who[0]))} paid ${money(g.c,e.a)}`,net?amt(net>0?'you lent':'you borrowed',g.c,net):'<span class="mut">not involved</span>',`#e/${g.id}/${i}`)}).join('');
  shell(esc(g.n),`<p class="hero">${v?(v>0?'You are owed ':'You owe ')+`<span class="${v>0?'pos':'neg'}">${money(g.c,v)}</span>`:'You’re settled up here.'}</p><div class="chips"><a class="btn" href="#s/${g.id}">Settle up</a><a class="btn ghost" href="#b/${g.id}">Balances</a></div>${list||empty('No expenses yet. Add the first one.')}<a class="fab low" href="#e/${g.id}">${ic('plus')}Add expense</a>`);
  $$('[data-del]').forEach(x=>x.onclick=()=>{if(confirm('Delete this payment?')){g.x.splice(+x.dataset.del,1);save();group(g)}});
}

function expense(g,i){
  const e=i===null?{d:'',a:0,p:0,k:'equal',date:today()}:g.x[i];
  const line=(j,control)=>`<label class="row">${av(name(g,j))}<div>${esc(name(g,j))}</div>${control}</label>`;
  const input=(c,v)=>`<input class="${c}" inputmode="decimal" placeholder="0" value="${esc(v||'')}">`;
  shell(i===null?'Add expense':'Edit expense',`<p class="mut pad">With you and everyone in <b>${esc(g.n)}</b></p>
  <div class="field"><i class="tile" id="ci">${ic(e.cat)}</i><input id="d" placeholder="Enter a description" value="${esc(e.d)}"></div>
  <div class="field big"><i class="tile">${g.c}</i><input id="a" inputmode="decimal" placeholder="0.00" value="${e.a?M.fmt(e.a):''}"></div>
  <p class="sentence">Paid by <select id="pb">${opts([...g.m.map((m,j)=>[j,name(g,j)]),['m','multiple people']],e.p)}</select> and split <select id="sb">${opts([['equal','equally'],['exact','unequally'],['percent','by percentage'],['shares','by shares'],['adjust','by adjustment']],e.k)}</select></p>
  <div id="pr"></div><h2>Split between</h2><div id="sr"></div><p id="msg" class="mut pad"></p>
  <label>Date<input type="date" id="dt" value="${e.date}"></label><button id="ok">Save expense</button>${i===null?'':'<button class="ghost" id="rm">Delete expense</button>'}`);
  const calc=()=>{
    const a=M.parse($('#a').value),k=$('#sb').value,p=$('#pb').value;
    const read=s=>$$(s).map(x=>x.type==='checkbox'?(x.checked?'1':''):x.value.trim());
    const r=read('.sv'),pr=read('.pv'),num=v=>v===''?0:M.parse(v),total=l=>l.reduce((x,y)=>x+y,0);
    const w=r.map(num),pd=p==='m'?pr.map(num):g.m.map((m,j)=>j==p?a:0);
    const left=n=>money(g.c,n)+(n>0?' left to assign':' over the total');
    if(!a)return say('Enter an amount to see the split.');
    if(w.includes(null)||pd.includes(null))return say('Use numbers with up to 2 decimals.');
    if(total(pd)!==a)return say('Amounts paid: '+left(a-total(pd)));
    if(k==='exact'&&total(w)!==a)return say(left(a-total(w)));
    if(k==='percent'&&total(w)!==10000)return say('Percentages must add up to 100. Now: '+M.fmt(total(w)));
    const s=k==='adjust'?M.adjust(a,w):M.split(a,w);
    if(!s)return say(k==='adjust'?'Adjustments are more than the total.':'Choose at least one person.');
    say(s.map((v,j)=>v?name(g,j)+' '+money(g.c,v):'').filter(Boolean).join(', '));
    return{a,s,pd,p,pr,k,r};
  };
  const payRows=()=>{$('#pr').innerHTML=$('#pb').value==='m'?'<h2>Who paid?</h2>'+g.m.map((m,j)=>line(j,input('pv',e.pr&&e.pr[j]))).join(''):'';calc()};
  const splitRows=()=>{const k=$('#sb').value,old=e.k===k&&e.r;
    $('#sr').innerHTML=g.m.map((m,j)=>line(j,k==='equal'?`<input type="checkbox" class="sv"${!old||old[j]?' checked':''}>`:input('sv',old&&old[j]))).join('');calc()};
  $('#pb').onchange=payRows;$('#sb').onchange=splitRows;
  $('main').oninput=x=>{if(x.target.id==='d')$('#ci').innerHTML=ic(cat(x.target.value));if(x.target.tagName!=='SELECT')calc()};
  splitRows();payRows();
  $('#ok').onclick=()=>{const c=calc(),d=$('#d').value.trim();if(!c)return;if(!d)return say('Add a description.');
    const item={...c,d,cat:cat(d),date:$('#dt').value||today()};
    if(i===null)g.x.push(item);else g.x[i]=item;
    log(`You ${i===null?'added':'updated'} “${d}” in “${g.n}”`,item.cat,g.c,item.pd[0]-item.s[0]);save();history.back()};
  if(i!==null)$('#rm').onclick=()=>{if(confirm('Delete this expense?')){g.x.splice(i,1);log(`You deleted “${e.d}” from “${g.n}”`,e.cat);save();history.back()}};
}

function settleUp(g){
  const due=M.settle(bal(g)),who=g.m.map((m,j)=>[j,name(g,j)]);
  shell('Settle up',(due.map((d,j)=>row(tile('cash'),`${esc(name(g,d.from))} → ${esc(name(g,d.to))}`,money(g.c,d.a),`<button data-j="${j}">Mark paid</button>`)).join('')||empty('Everyone is settled up.'))+
  `<h2>Record another payment</h2><label>From<select id="f">${opts(who,0)}</select></label><label>To<select id="t">${opts(who,1)}</select></label><label>Amount (${g.c})<input id="a" inputmode="decimal" placeholder="0.00"></label><p id="msg" class="mut pad"></p><button id="ok">Record payment</button>`);
  const pay=(from,to,a)=>{g.x.push({d:'Payment',pay:1,a,date:today(),pd:g.m.map((m,j)=>j===from?a:0),s:g.m.map((m,j)=>j===to?a:0)});
    log(`${name(g,from)} paid ${name(g,to)} ${money(g.c,a)} in “${g.n}”`,'cash');save()};
  $$('[data-j]').forEach(b=>b.onclick=()=>{const d=due[b.dataset.j];pay(d.from,d.to,d.a);settleUp(g)});
  $('#ok').onclick=()=>{const a=M.parse($('#a').value),f=+$('#f').value,t=+$('#t').value;
    if(!a||f===t)return say('Choose two different people and an amount.');pay(f,t,a);history.back()};
}

function balancesView(g){
  const b=bal(g);
  shell('Balances',g.m.map((m,j)=>row(av(name(g,j)),esc(name(g,j)),'',b[j]?amt(b[j]>0?'to receive':'to pay',g.c,b[j]):flat)).join('')+
  `<label>Add a friend<input id="nm" placeholder="Name"></label><p id="msg" class="mut pad"></p><button id="ok">Add to group</button><button class="ghost" id="rm">Delete group</button>`);
  $('#ok').onclick=()=>{const n=$('#nm').value.trim();if(!n||g.m.some(m=>m.toLowerCase()===n.toLowerCase()))return say('Enter a new name.');
    g.m.push(n);log(`You added ${n} to “${g.n}”`,g.t);save();balancesView(g)};
  $('#rm').onclick=()=>{if(confirm('Delete this group and all its expenses?')){db.groups.splice(db.groups.indexOf(g),1);save();history.go(-2)}};
}

function welcome(){
  $('#app').innerHTML=`<section class="welcome"><div class="logo">=</div><h1>Split fairly.<br>Stay friends.</h1><p class="mut">Track shared expenses and settle up, exact to the last paisa.</p><label>Your name<input id="nm" placeholder="What friends call you"></label><label>Currency<select id="cu">${opts(CUR,'₹')}</select></label><p id="msg" class="mut pad"></p><button id="ok">Get started</button></section>`;
  $('#ok').onclick=()=>{const n=$('#nm').value.trim();if(!n)return say('Enter your name to continue.');db.me=n;db.cur=$('#cu').value;save();render()};
}

function render(){
  if(!db.me)return welcome();
  const[r,id,i]=location.hash.slice(1).split('/'),g=db.groups.find(x=>x.id==id);
  scrollTo(0,0);
  if(g&&r==='g')group(g);else if(g&&r==='e')expense(g,i===undefined?null:+i);
  else if(g&&r==='s')settleUp(g);else if(g&&r==='b')balancesView(g);else(T[r]||T.groups).call(T);
}
onhashchange=render;render();
