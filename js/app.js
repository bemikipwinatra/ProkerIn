'use strict';
/* ProkerIn: monitoring program kerja ormawa.
   Front-end saja. Backend (Google Apps Script) dan struktur database tidak berubah.
   Mode demo otomatis aktif bila PROKERIN_API di js/config.js belum diisi. */
const API=window.PROKERIN_API,DEMO_ON=!API||API.startsWith('GANTI');
const $=s=>document.querySelector(s),app=$('#app'),PAGE=document.body.dataset.page||'',SK='prokerin';

/* ---------- util ---------- */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url=u=>/^https?:\/\//i.test(u||'')?esc(u):'';
const wa=n=>{let d=String(n||'').replace(/\D/g,'');if(d.startsWith('0'))d='62'+d.slice(1);return d?'https://wa.me/'+d:''};
const ISO=/^\d{4}-\d\d-\d\d/;
const fmt=d=>{const x=new Date(d);return isNaN(x)?esc(d):x.toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})};
const dt=v=>ISO.test(v)?fmt(v):esc(v||'-');
const rp=v=>v!==''&&v!=null&&!isNaN(v)?'Rp '+Number(v).toLocaleString('id-ID'):'-';
const ses=()=>{try{return JSON.parse(sessionStorage.getItem(SK))}catch(e){return null}};
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const norm=s=>String(s||'').trim().toLowerCase();
const cut=(s,n=110)=>{s=String(s||'');return esc(s.length>n?s.slice(0,n)+'...':s)};
const DASH=r=>r==='admin'?'admin.html':r==='kemahasiswaan'?'kemahasiswaan.html':'ormawa.html';
const ROLE={admin:'Super Admin',kemahasiswaan:'Kemahasiswaan',ormawa:'Ormawa'};

/* ---------- penjaga halaman ---------- */
let STOP=false;
{const s=ses();
 if(PAGE==='login'&&s){STOP=true;location.replace(DASH(s.user.role))}
 else if(PAGE.startsWith('dash-')){
  if(!s){STOP=true;location.replace('index.html')}
  else if(s.user.role!==PAGE.slice(5)){STOP=true;location.replace(DASH(s.user.role))}}}
if(DEMO_ON&&$('#demo'))$('#demo').hidden=false;

/* ---------- toast + modal ---------- */
function toast(msg,ok=true){const el=document.createElement('div');el.className='toast '+(ok?'ok':'er');el.setAttribute('role','status');
  el.innerHTML=`<div class="tb"><i class="bi ${ok?'bi-check-circle-fill':'bi-exclamation-triangle-fill'}"></i><span class="flex-grow-1">${esc(msg)}</span><button class="btn-close" data-bs-dismiss="toast" aria-label="Tutup"></button></div>`;
  $('#tc').append(el);el.addEventListener('hidden.bs.toast',()=>el.remove());new bootstrap.Toast(el,{delay:3600}).show()}
const MD=new bootstrap.Modal('#m');
const modal=(t,b,f='')=>{$('#mt').textContent=t;$('#mb').innerHTML=b;$('#mf').innerHTML=f;MD.show()};
const cancelBtn='<button class="btn-px alt" data-bs-dismiss="modal">Batal</button>';

/* ---------- API (+ simulasi demo) ---------- */
const GENERIC='Terjadi gangguan. Silakan coba lagi nanti.';
const friendly=m=>/Cannot read|undefined|null|getDataRange|getRange|TypeError|ReferenceError|Exception|tidak dikenal|Syntax|Service|Script|Failed to fetch|NetworkError|Load failed|JSON|Unexpected/i.test(String(m))?(console.error('[server]',m),GENERIC):m;
function expire(){sessionStorage.removeItem(SK);sessionStorage.setItem(SK+'_msg','Sesi berakhir, silakan masuk lagi.');location.replace('index.html')}
async function post(b){
  try{
    if(DEMO_ON)return await demo(b);
    const s=ses();if(s)b.token=s.token;
    const r=await (await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(b)})).json();
    if(!r.ok){if(/Sesi/.test(r.error))expire();throw new Error(r.error)}
    return r;
  }catch(e){throw new Error(friendly(e.message))}}
const C={};
const bust=()=>{Object.keys(C).forEach(k=>delete C[k])};
async function list(sheet){const c=C[sheet];if(c&&Date.now()-c.t<60000)return c.d;const r=await post({action:'list',sheet});C[sheet]={t:Date.now(),d:r.data};return r.data}

const DEMO_PW={admin:'admin123',kemahasiswaan:'kem123',ormawa:'ormawa123'};
async function demo(b){
  await new Promise(r=>setTimeout(r,180));
  const DB=JSON.parse(sessionStorage.getItem(SK+'_db')||'null')||structuredClone(window.DEMO),sv=()=>sessionStorage.setItem(SK+'_db',JSON.stringify(DB));
  if(b.action==='login'){
    const u=DB.users.find(x=>x.username===b.username);
    if(!u||(DEMO_PW[u.username]||u.pw||'demo123')!==b.password)throw new Error('Username atau kata sandi salah');
    return{ok:true,token:'demo',user:{username:u.username,role:u.role,nama:u.nama,ormawa:u.ormawa}}}
  const u=ses()?.user;if(!u)throw new Error('Sesi berakhir, silakan masuk lagi');
  const A=u.role==='admin',t=DB[b.sheet]=DB[b.sheet]||[],k=b.sheet==='users'?'username':'id',same=(x,id)=>String(x[k])===String(id);
  if(b.sheet==='users'&&!A)throw new Error('Tidak punya akses');
  if(b.action==='list'){
    let d=t;if(b.sheet==='users')d=t.map(({pw,...r})=>r);
    else if(u.role==='kemahasiswaan')d=t.map(({kritik_saran,...r})=>r);
    else if(!A)d=t.filter(x=>x.pemilik===u.username);
    return{ok:true,data:structuredClone(d)}}
  if(b.action==='save'){
    const old=t.find(x=>b.row[k]&&same(x,b.row[k])),row={...old,...b.row};
    if(b.sheet==='users'){
      if(!row.username)throw new Error('Username wajib diisi');
      if(!old&&!b.row.password)throw new Error('Kata sandi wajib untuk akun baru');
      if(!old&&t.some(x=>x.username===row.username))throw new Error('Username sudah dipakai');
      row.pw=b.row.password||old?.pw;delete row.password}
    else{
      if(old&&!A&&old.pemilik!==u.username)throw new Error('Data bukan milik Anda');
      if(!A)Object.assign(row,{pemilik:u.username,ormawa:u.ormawa,status:'Ditinjau',catatan:'',status_kem:'',catatan_kem:'',nominal_acc:''});
      else if(!old||old.pemilik==='admin')Object.assign(row,{pemilik:'admin',ormawa:'BEM',status:'Diterima',status_kem:'Menunggu',catatan:'',catatan_kem:'',nominal_acc:''});
      if(row.jenis==='Non Dana')row.anggaran='';
      if(b.sheet==='lpj'){const pr=(DB.proker||[]).find(x=>String(x.id)===String(row.proker_id)&&x.pemilik===row.pemilik&&x.status_kem==='Disetujui');row.nominal_acc=pr?(pr.nominal_acc||''):''}
      if(!old)row.dibuat=today()}
    if(!row[k])row[k]=String(Date.now());
    const i=t.findIndex(x=>same(x,row[k]));i<0?t.push(row):t[i]=row;sv();return{ok:true,id:row[k]}}
  const r=t.find(x=>same(x,b.id));
  if(b.action==='arsip'){if(r&&(A||r.pemilik===u.username))r.arsip=b.val?'ya':'';sv();return{ok:true}}
  if(b.action==='tinjau'){if(!A)throw new Error('Tidak punya akses');if(r){r.status=b.status;r.catatan=b.catatan;r.status_kem=b.status==='Diterima'?(r.status_kem||'Menunggu'):'';if(b.status!=='Diterima')r.catatan_kem=''}sv();return{ok:true}}
  if(b.action==='decide_kem'){if(u.role!=='kemahasiswaan')throw new Error('Tidak punya akses');if(r){r.status_kem=b.status;r.catatan_kem=b.catatan;if(b.sheet==='proker')r.nominal_acc=b.status==='Disetujui'&&r.jenis==='Dana'?(b.nominal_acc||''):''}sv();return{ok:true}}
  if(b.action==='remove'){if(!A)throw new Error('Tidak punya akses');DB[b.sheet]=t.filter(x=>!same(x,b.id));sv();return{ok:true}}
  throw new Error('Aksi tidak dikenal')}

/* ---------- logika status proker ---------- */
const isAdm=x=>x.pemilik==='admin'||x.ormawa==='BEM';
const needsFix=x=>x.arsip!=='ya'&&(x.status==='Revisi'||x.status_kem==='Revisi');
/* tahap: s = status tiga langkah (Diajukan, Super Admin, Kemahasiswaan); c = nada */
function stage(x){
  const a=x.status||'Ditinjau',k=x.status_kem||'';
  if(a==='Ditinjau')return{t:'Menunggu tinjauan Super Admin',c:'wait',s:['ok','wait','idle']};
  if(a==='Revisi')return{t:'Perlu revisi (Super Admin)',c:'rev',s:['ok','rev','idle']};
  if(a==='Ditolak')return{t:'Ditolak Super Admin',c:'no',s:['ok','no','idle']};
  if(k==='Disetujui')return{t:'Disetujui Kemahasiswaan',c:'ok',s:['ok','ok','ok']};
  if(k==='Revisi')return{t:'Perlu revisi (Kemahasiswaan)',c:'rev',s:['ok','ok','rev']};
  if(k==='Ditolak')return{t:'Ditolak Kemahasiswaan',c:'no',s:['ok','ok','no']};
  return{t:'Menunggu putusan Kemahasiswaan',c:'wait',s:['ok','ok','wait']}}
const trk=x=>{const g=stage(x);return`<span class="trk3" aria-hidden="true">${g.s.map(c=>`<i class="${c}"></i>`).join('')}</span><span class="stg">${g.t}</span>`};
const stepper=x=>{const g=stage(x),L=[['Diajukan','Ormawa'],['Tinjauan','Super Admin'],['Putusan','Kemahasiswaan']];
  return`<div class="stp">${L.map((l,i)=>`<div class="sp"><i class="${g.s[i]}">${i+1}</i><b>${l[0]}</b><small>${l[1]}</small></div>`).join('')}</div><p class="stg mb-3">${g.t}</p>`};
const lpjOf=(p,lp)=>lp.find(l=>String(l.proker_id||'')===String(p.id))||lp.find(l=>!l.proker_id&&l.ormawa===p.ormawa&&norm(l.program)===norm(p.program));
const due=x=>ISO.test(x.waktu||'')&&x.waktu.slice(0,10)<=today();
const noLpj=(p,lp)=>stage(p).c==='ok'&&due(p)&&!lpjOf(p,lp);
const hari=x=>{if(x.arsip==='ya'||!ISO.test(x.waktu||''))return'';const n=Math.round((new Date(x.waktu.slice(0,10))-new Date(today()))/864e5);return n>=0&&n<=30?` <span class="hb soon">${n?'H-'+n:'Hari ini'}</span>`:''};
const noteCell=x=>{const a=x.catatan?`<b>Super Admin:</b> ${cut(x.catatan,90)}`:'',k=x.catatan_kem?`<b>Kemahasiswaan:</b> ${cut(x.catatan_kem,90)}`:'';return[a,k].filter(Boolean).join('<br>')||'-'};

/* ---------- komponen ---------- */
const head=(t,p)=>`<section class="ph"><span class="pxb" style="right:6%;top:32px"></span><div class="container"><h1>${t}</h1><p>${p||''}</p></div></section>`;
const empty=t=>`<div class="note">${t}</div>`;
const stat=(t,v)=>`<div class="card"><small>${t}</small><b>${v}</b></div>`;
const skel=()=>`<section class="sec"><div class="container"><div class="grid g3">${'<div class="sk"></div>'.repeat(3)}</div></div></section>`;
const searchBar=(extra='')=>`<div class="bar"><input class="form-control" id="q" type="search" placeholder="Cari data..." aria-label="Cari" style="max-width:320px"><span class="acts">${extra}</span></div>`;

/* ---------- halaman masuk ---------- */
function loginPage(){
  const m=sessionStorage.getItem(SK+'_msg');sessionStorage.removeItem(SK+'_msg');
  const ST=[['Ormawa mengajukan','Kirim proposal kegiatan, lalu LPJ setelah kegiatan selesai.'],['Super Admin meninjau','Proposal dan LPJ diterima, direvisi, atau ditolak disertai catatan.'],['Kemahasiswaan memutuskan','Putusan akhir dan nominal dana yang di-ACC, langsung terlihat oleh ormawa.']];
  return`<section class="hero"><span class="pxb a"></span><span class="pxb b"></span><div class="container"><div class="lg-grid">
  <div class="lg-i"><span class="eyebrow">MONITORING PROGRAM KERJA</span><h1>Proker<em>In</em></h1><h2>Pantau proker dari ajuan sampai LPJ</h2>
   <p>Satu tempat untuk mengajukan, meninjau, dan memantau status program kerja organisasi mahasiswa.</p>
   <ol class="steps">${ST.map((s,i)=>`<li><span class="n">${i+1}</span><span><b>${s[0]}</b><small>${s[1]}</small></span></li>`).join('')}</ol></div>
  <div class="lg-f"><form class="card" id="loginForm"><h2>Masuk</h2>${m?`<div class="hint">${esc(m)}</div>`:''}
   <label>Username<input class="form-control" name="username" required autocomplete="username" autocapitalize="none"></label>
   <label>Kata sandi<input class="form-control" name="password" type="password" required autocomplete="current-password"></label>
   <button class="btn-px" type="submit">Masuk</button>
   <p class="mb-0 small">${DEMO_ON?'Mode demo:<br>Super Admin: <b>admin</b> / <b>admin123</b><br>Kemahasiswaan: <b>kemahasiswaan</b> / <b>kem123</b><br>Ormawa: <b>ormawa</b> / <b>ormawa123</b>':'Gunakan username dan kata sandi yang diberikan kepada ormawa Anda.'}</p></form></div>
  </div></div></section>`}

/* ---------- konfigurasi dasbor ---------- */
const TABS={
  admin:[['ringkasan','Ringkasan'],['tinjau','Tinjau Proposal'],['tinjau_lpj','Tinjau LPJ'],['proker_adm','Proposal Admin'],['lpj_adm','LPJ Admin'],['users','Pengguna']],
  ormawa:[['monitor','Monitoring'],['proker','Proposal Kegiatan'],['lpj','LPJ']]};
const SHEET={tinjau:'proker',proker_adm:'proker',proker:'proker',tinjau_lpj:'lpj',lpj_adm:'lpj',lpj:'lpj',users:'users'};
const NAME={proker:'Proposal Kegiatan',lpj:'LPJ',users:'Pengguna'};
const HINT={
  tinjau:'Proposal dari ormawa. Pilih Tinjau untuk membuka dokumen dan memutuskan Diterima, Revisi, atau Ditolak. Yang Diterima otomatis diteruskan ke Kemahasiswaan.',
  tinjau_lpj:'LPJ dari ormawa. Kritik dan saran ormawa hanya terlihat oleh Super Admin. LPJ yang Diterima diteruskan ke Kemahasiswaan.',
  proker_adm:'Proposal kegiatan milik Super Admin sendiri. Langsung diteruskan ke Kemahasiswaan tanpa tinjauan.',
  lpj_adm:'LPJ kegiatan milik Super Admin sendiri. Langsung diteruskan ke Kemahasiswaan tanpa tinjauan.',
  proker:'Setiap kali dokumen diubah, proposal dikirim ulang dari awal dan catatan sebelumnya dikosongkan. Gunakan Arsipkan bila kegiatan sudah selesai.',
  lpj:'Pilih kegiatan dari proposal yang sudah disetujui Kemahasiswaan, datanya terisi otomatis. Mengubah LPJ berarti mengirim ulang dari awal.'};
const S={tab:null,view:'aktif',uf:'Semua',form:null,edit:null,kemSheet:'proker',pk:[],lp:[]};
const FIELDS={
  proker:[['program','Nama kegiatan'],['pj','Nama PJ kegiatan'],['kontak','No. WhatsApp PJ kegiatan','tel'],['waktu','Tanggal pelaksanaan kegiatan','date'],['jenis','Jenis proposal','select:Dana,Non Dana'],['anggaran','Nominal ajuan dana (Rp)','number'],['tautan','Tautan proposal (Google Drive)','url'],['deskripsi','Keterangan (opsional)','area']],
  lpj:[['proker_id','Kegiatan (dari proposal yang sudah disetujui)','pk'],['program','Nama kegiatan'],['pj','Nama PJ kegiatan'],['kontak','No. WhatsApp PJ kegiatan','tel'],['waktu','Tanggal pelaksanaan kegiatan','date'],['jenis','Jenis LPJ','select:Dana,Non Dana'],['anggaran','Nominal ajuan dana (Rp)','number'],['nominal_acc','Nominal di-ACC Kemahasiswaan','ro'],['tautan','Tautan LPJ (Google Drive)','url'],['kritik_saran','Kritik dan saran','area']],
  users:[['username','Username'],['password','Kata sandi','password'],['nama','Nama'],['role','Peran','select:ormawa,admin,kemahasiswaan'],['ormawa','Nama ormawa']]};

/* ---------- dasbor ---------- */
async function dash(kind){
  const s=ses();S.kind=kind;
  $('#who').innerHTML=`<b>${esc(s.user.nama)}</b><span>${esc(kind==='ormawa'&&s.user.ormawa?s.user.ormawa:ROLE[kind])}</span>`;
  if(kind==='kemahasiswaan')return kemDash();
  const tabs=TABS[kind];if(!tabs.some(t=>t[0]===S.tab))S.tab=tabs[0][0];
  let err='';try{[S.pk,S.lp]=await Promise.all([list('proker'),list('lpj')])}catch(e){S.pk=[];S.lp=[];err=e.message}
  const A=kind==='admin',pend=t=>{
    if(A)return t==='tinjau'?S.pk.filter(x=>!isAdm(x)&&x.arsip!=='ya'&&x.status==='Ditinjau').length:t==='tinjau_lpj'?S.lp.filter(x=>!isAdm(x)&&x.arsip!=='ya'&&x.status==='Ditinjau').length:0;
    return t==='proker'?S.pk.filter(needsFix).length:t==='lpj'?S.lp.filter(needsFix).length:0};
  let body='';
  try{body=err?empty(esc(err)):S.tab==='ringkasan'?await viewRingkasan():S.tab==='monitor'?viewMonitor():S.tab==='users'?await viewUsers():viewDocs()}catch(e){body=empty(esc(e.message))}
  return head(A?'Dasbor Super Admin':'Dasbor Ormawa',`Masuk sebagai ${esc(s.user.nama)}${s.user.ormawa?' ('+esc(s.user.ormawa)+')':''}`)+
  `<section class="sec"><div class="container"><div class="dash"><nav class="side" aria-label="Menu dasbor">${tabs.map(([k,l])=>`<button class="chip ${k===S.tab?'on':''}" data-tab="${k}">${l}${pend(k)?`<span class="cnt" title="Perlu tindakan">${pend(k)}</span>`:''}</button>`).join('')}<span class="sep"></span><button class="chip" data-act="refresh"><i class="bi bi-arrow-repeat"></i> Muat ulang</button></nav><div>${body}</div></div></div></section>`}

/* --- ringkasan (super admin) --- */
async function viewRingkasan(){
  let us=[];try{us=await list('users')}catch(e){}
  const pk=S.pk.filter(x=>!isAdm(x)),lp=S.lp.filter(x=>!isAdm(x)),names=new Set(us.filter(u=>u.role==='ormawa'&&u.ormawa).map(u=>u.ormawa));
  [...pk,...lp].forEach(x=>x.ormawa&&names.add(x.ormawa));
  const rows=[...names].sort((a,b)=>a.localeCompare(b)).map(n=>{const p=pk.filter(x=>x.ormawa===n),l=lp.filter(x=>x.ormawa===n),g=k=>p.filter(x=>stage(x).c===k).length;
    return{n,tot:p.length,wait:g('wait'),ok:g('ok'),bad:g('rev')+g('no'),ltot:l.length,lok:l.filter(x=>stage(x).c==='ok').length,nl:p.filter(x=>noLpj(x,lp)).length}});
  const sum=k=>rows.reduce((a,r)=>a+r[k],0),antreP=pk.filter(x=>x.arsip!=='ya'&&x.status==='Ditinjau').length,antreL=lp.filter(x=>x.arsip!=='ya'&&x.status==='Ditinjau').length;
  return`<div class="stats">${stat('Proposal ormawa',pk.length)}${stat('Perlu ditinjau',antreP+antreL)}${stat('Menunggu Kemahasiswaan',pk.filter(x=>x.arsip!=='ya'&&x.status==='Diterima'&&stage(x).c==='wait').length)}${stat('Proposal disetujui',sum('ok'))}${stat('Belum LPJ',sum('nl'))}</div>
  <div class="note mb-3"><b>Antrean tinjauan:</b> ${antreP} proposal dan ${antreL} LPJ menunggu Super Admin. <span class="acts mt-2"><button class="btn-px sm" data-tab="tinjau">Tinjau proposal</button><button class="btn-px sm alt" data-tab="tinjau_lpj">Tinjau LPJ</button></span></div>
  ${searchBar()}
  ${rows.length?`<div class="tablewrap"><table class="tbl tbl-sm"><thead><tr><th>Ormawa</th><th class="num">Proposal</th><th class="num">Menunggu</th><th class="num">Disetujui</th><th class="num">Revisi / Ditolak</th><th class="num">LPJ</th><th class="num">LPJ disetujui</th><th class="num">Belum LPJ</th></tr></thead><tbody>${rows.map(r=>`<tr data-flt><td data-l="Ormawa"><b>${esc(r.n)}</b>${r.tot?'':' <span class="badge Menunggu">Belum mengajukan</span>'}</td><td class="num" data-l="Proposal">${r.tot}</td><td class="num" data-l="Menunggu">${r.wait}</td><td class="num" data-l="Disetujui">${r.ok}</td><td class="num" data-l="Revisi / Ditolak">${r.bad}</td><td class="num" data-l="LPJ">${r.ltot}</td><td class="num" data-l="LPJ disetujui">${r.lok}</td><td class="num" data-l="Belum LPJ">${r.nl?`<span class="badge Revisi">${r.nl}</span>`:0}</td></tr>`).join('')}</tbody></table></div><p class="hint mt-3 mb-0">Belum LPJ = proposal sudah disetujui, tanggal pelaksanaan sudah lewat, tetapi LPJ belum dikirim.</p>`:empty('Belum ada data ormawa.')}`}

/* --- monitoring (ormawa) --- */
function viewMonitor(){
  const all=S.pk,act=all.filter(x=>x.arsip!=='ya'),c=k=>act.filter(x=>stage(x).c===k).length;
  const rows=all.filter(x=>(x.arsip==='ya')===(S.view==='arsip')).sort((a,b)=>String(b.waktu||'').localeCompare(a.waktu||''));
  const card=p=>{const l=lpjOf(p,S.lp),g=stage(p),fb=[p.status!=='Diterima'&&p.catatan?['Super Admin',p.catatan]:null,p.status_kem&&p.status_kem!=='Disetujui'&&p.catatan_kem?['Kemahasiswaan',p.catatan_kem]:null].filter(Boolean);
    return`<div class="card mc" data-flt><span class="tag">${esc(p.jenis||'Proposal')}${p.jenis==='Dana'?' &middot; '+rp(p.anggaran):''}${p.nominal_acc?' &middot; di-ACC '+rp(p.nominal_acc):''}</span><h3>${esc(p.program)}</h3>
    <div class="meta"><span><i class="bi bi-calendar-event"></i> ${dt(p.waktu)}${hari(p)}</span>${p.pj?`<span><i class="bi bi-person"></i> ${esc(p.pj)}</span>`:''}</div>
    <div class="mrow"><div><small>Proposal</small>${trk(p)}</div></div>
    <div class="mrow"><div><small>LPJ</small>${l?trk(l):(g.c==='ok'?`<span class="stg">${due(p)?'Belum dikirim':'Belum ada'}</span>`:'<span class="stg">Menunggu proposal disetujui</span>')}</div>${!l&&g.c==='ok'?`<button class="btn-px sm" data-act="newlpj" data-id="${esc(p.id)}">Buat LPJ</button>`:''}</div>
    ${fb.map(f=>`<div class="fb"><b>Catatan ${f[0]}:</b> ${esc(f[1])}</div>`).join('')}
    <div class="acts"><button class="btn-px sm alt" data-act="detail" data-id="${esc(p.id)}" data-sh="proker">Detail</button><button class="btn-px sm" data-act="edit" data-id="${esc(p.id)}" data-sh="proker">Ubah</button><button class="btn-px sm alt" data-act="arsip" data-sh="proker" data-id="${esc(p.id)}" data-v="${p.arsip==='ya'?0:1}">${p.arsip==='ya'?'Aktifkan':'Arsipkan'}</button></div></div>`};
  return`<div class="stats">${stat('Proposal aktif',act.length)}${stat('Menunggu',c('wait'))}${stat('Disetujui',c('ok'))}${stat('Perlu revisi / ditolak',c('rev')+c('no'))}${stat('Belum LPJ',act.filter(x=>noLpj(x,S.lp)).length)}</div>
  ${S.pk.some(needsFix)?`<div class="note"><b>Ada proposal yang perlu direvisi.</b> Buka Detail untuk membaca catatan, lalu ubah di menu Proposal Kegiatan.</div>`:''}
  ${searchBar('<button class="btn-px" data-act="new" data-sh="proker"><i class="bi bi-plus-lg"></i> Ajukan proposal</button>')}${viewChips(all)}
  ${rows.length?`<div class="grid g2">${rows.map(card).join('')}</div>`:empty(S.view==='arsip'?'Belum ada proker yang diarsipkan.':'Belum ada proposal. Pilih Ajukan proposal untuk memulai.')}`}

/* --- tabel proposal / LPJ --- */
const viewChips=all=>`<div class="chips">${[['aktif','Aktif'],['arsip','Arsip (selesai)']].map(([v,l])=>`<button class="chip ${S.view===v?'on':''}" data-view="${v}">${l} (${all.filter(x=>(x.arsip==='ya')===(v==='arsip')).length})</button>`).join('')}</div>`;
function viewDocs(){
  const t=S.tab,sh=SHEET[t],L=sh==='lpj',tj=t.startsWith('tinjau'),all=(L?S.lp:S.pk).filter(x=>tj?!isAdm(x):t.endsWith('_adm')?isAdm(x):true);
  S.all=all;
  let rows=all.filter(x=>(x.arsip==='ya')===(S.view==='arsip'));
  rows.sort(tj?(a,b)=>(a.status==='Ditinjau'?0:1)-(b.status==='Ditinjau'?0:1)||String(b.dibuat||'').localeCompare(a.dibuat||''):(a,b)=>String(b.dibuat||'').localeCompare(a.dibuat||''));
  S.rows=rows;
  const COL={Ormawa:x=>esc(x.ormawa),Kegiatan:x=>`<b>${esc(x.program)}</b>${x.pj?`<br><small>PJ: ${esc(x.pj)}</small>`:''}`,Pelaksanaan:x=>dt(x.waktu)+hari(x),Jenis:x=>esc(x.jenis)||'-','Nominal ajuan':x=>rp(x.anggaran),'Di-ACC':x=>rp(x.nominal_acc),Progres:x=>`<div>${trk(x)}</div>`,Catatan:noteCell};
  const cols=tj?['Ormawa','Kegiatan','Pelaksanaan','Jenis','Nominal ajuan','Progres','Catatan']:['Kegiatan','Pelaksanaan','Jenis','Nominal ajuan','Di-ACC','Progres','Catatan'];
  const acts=x=>{const id=esc(x.id);return(tj?`<button class="btn-px sm" data-act="tinjau" data-id="${id}">Tinjau</button>`:`<button class="btn-px sm alt" data-act="detail" data-id="${id}" data-sh="${sh}">Detail</button><button class="btn-px sm" data-act="edit" data-id="${id}">Ubah</button>`)
    +`<button class="btn-px sm alt" data-act="arsip" data-sh="${sh}" data-id="${id}" data-v="${x.arsip==='ya'?0:1}">${x.arsip==='ya'?'Aktifkan':'Arsipkan'}</button>`+(S.kind==='admin'?`<button class="btn-px sm del" data-act="del" data-sh="${sh}" data-id="${id}">Hapus</button>`:'')};
  const stats=tj?[[L?'LPJ ormawa':'Proposal ormawa',all.length],['Perlu ditinjau',all.filter(x=>x.arsip!=='ya'&&x.status==='Ditinjau').length],['Diterima',all.filter(x=>x.status==='Diterima').length],['Revisi / Ditolak',all.filter(x=>['Revisi','Ditolak'].includes(x.status)).length]]
    :[['Total '+NAME[sh],all.length],['Menunggu',all.filter(x=>stage(x).c==='wait').length],['Disetujui',all.filter(x=>stage(x).c==='ok').length],['Revisi / Ditolak',all.filter(x=>['rev','no'].includes(stage(x).c)).length]];
  return`<div class="stats">${stats.map(s=>stat(...s)).join('')}</div>${HINT[t]?`<p class="hint">${HINT[t]}</p>`:''}
  ${searchBar(tj?'':`<button class="btn-px" data-act="new" data-sh="${sh}"><i class="bi bi-plus-lg"></i> Tambah</button>`)}${viewChips(all)}
  ${rows.length?`<div class="tablewrap"><table class="tbl tbl-sm"><thead><tr>${cols.map(c=>`<th>${c}</th>`).join('')}<th>Aksi</th></tr></thead><tbody>${rows.map(x=>`<tr data-flt>${cols.map(c=>`<td data-l="${c}">${COL[c](x)}</td>`).join('')}<td><div class="acts">${acts(x)}</div></td></tr>`).join('')}</tbody></table></div>`:empty(S.view==='arsip'?'Arsip masih kosong.':'Belum ada data.')}`}

/* --- pengguna (super admin) --- */
async function viewUsers(){
  const us=await list('users'),me=ses().user.username;S.rows=us;
  const rows=us.filter(u=>S.uf==='Semua'||u.role===S.uf).sort((a,b)=>a.role.localeCompare(b.role)||a.username.localeCompare(b.username));
  const n=r=>us.filter(u=>r==='Semua'||u.role===r).length;
  return`<div class="stats">${stat('Total pengguna',us.length)}${stat('Ormawa',n('ormawa'))}${stat('Super Admin',n('admin'))}${stat('Kemahasiswaan',n('kemahasiswaan'))}</div>
  <p class="hint">Kelola akun masuk. Kata sandi disimpan terenkripsi dan tidak pernah ditampilkan. Kosongkan kolom kata sandi saat mengubah bila tidak ingin menggantinya.</p>
  ${searchBar('<button class="btn-px" data-act="new" data-sh="users"><i class="bi bi-plus-lg"></i> Tambah pengguna</button>')}
  <div class="chips">${[['Semua','Semua'],['ormawa','Ormawa'],['admin','Super Admin'],['kemahasiswaan','Kemahasiswaan']].map(([v,l])=>`<button class="chip ${S.uf===v?'on':''}" data-uf="${v}">${l} (${n(v)})</button>`).join('')}</div>
  ${rows.length?`<div class="tablewrap"><table class="tbl"><thead><tr><th>Username</th><th>Nama</th><th>Peran</th><th>Ormawa</th><th>Aksi</th></tr></thead><tbody>${rows.map(u=>`<tr data-flt><td data-l="Username"><b>${esc(u.username)}</b></td><td data-l="Nama">${esc(u.nama)||'-'}</td><td data-l="Peran"><span class="badge">${esc(ROLE[u.role]||u.role)}</span></td><td data-l="Ormawa">${esc(u.ormawa)||'-'}</td><td><div class="acts"><button class="btn-px sm" data-act="edit" data-id="${esc(u.username)}">Ubah</button>${u.username===me?'':`<button class="btn-px sm del" data-act="del" data-sh="users" data-id="${esc(u.username)}">Hapus</button>`}</div></td></tr>`).join('')}</tbody></table></div>`:empty('Belum ada pengguna.')}`}

/* ---------- modal: detail & tinjau ---------- */
function detailRows(r,sh){
  const L=sh==='lpj',w=wa(r.kontak),lk=url(r.tautan),k=ses().user.role!=='kemahasiswaan';
  return`<dl class="det"><dt>Ormawa</dt><dd>${esc(r.ormawa)}</dd><dt>Pelaksanaan</dt><dd>${dt(r.waktu)}</dd><dt>Tgl ajuan</dt><dd>${dt(r.dibuat)}</dd><dt>Nama PJ</dt><dd>${esc(r.pj)||'-'}${w?` | <a href="${w}" target="_blank" rel="noopener">WhatsApp</a>`:''}</dd><dt>Jenis</dt><dd>${esc(r.jenis)||'-'}</dd>${r.jenis==='Dana'?`<dt>Nominal ajuan</dt><dd>${rp(r.anggaran)}</dd>`:''}${r.nominal_acc!==''&&r.nominal_acc!=null?`<dt>Nominal di-ACC</dt><dd>${rp(r.nominal_acc)}</dd>`:''}${!L&&r.deskripsi?`<dt>Keterangan</dt><dd>${esc(r.deskripsi)}</dd>`:''}
  <dt>Catatan Super Admin</dt><dd>${esc(r.catatan)||'-'}</dd><dt>Catatan Kemahasiswaan</dt><dd>${esc(r.catatan_kem)||'-'}</dd></dl>
  ${L&&k&&r.kritik_saran?`<div class="note mb-3"><b>Kritik dan saran ormawa</b><br>${esc(r.kritik_saran)}</div>`:''}
  ${lk?`<p class="mb-0"><a class="btn-px alt sm" href="${lk}" target="_blank" rel="noopener"><i class="bi bi-file-earmark-text"></i> Buka dokumen ${L?'LPJ':'proposal'}</a></p>`:'<p class="small mb-0">Tautan dokumen belum diisi.</p>'}`}
function detail(r,sh){
  let extra='';
  if(sh==='proker'){const l=lpjOf(r,S.lp);extra=`<p class="mb-3"><b>LPJ:</b> ${l?trk(l):'belum ada'}</p>`}
  modal(r.program,stepper(r)+extra+detailRows(r,sh),'<button class="btn-px alt" data-bs-dismiss="modal">Tutup</button>')}
function tinjauForm(r){
  const L=SHEET[S.tab]==='lpj';S.edit=r;
  modal((L?'Tinjau LPJ: ':'Tinjau proposal: ')+r.program,stepper(r)+detailRows(r,SHEET[S.tab])+`<form id="tinjauForm" class="mt-3"><label>Keputusan Super Admin<select class="form-select" name="status">${['Diterima','Revisi','Ditolak'].map(o=>`<option ${o===r.status?'selected':''}>${o}</option>`).join('')}</select></label><label>Catatan untuk ormawa<textarea class="form-control" name="catatan" rows="3">${esc(r.catatan)}</textarea></label></form>`,
  `${cancelBtn}<button class="btn-px" type="submit" form="tinjauForm">Simpan keputusan</button>`)}

/* ---------- form tambah / ubah ---------- */
const syncJenis=()=>{const f=$('#crudForm');if(!f)return;const j=f.elements.jenis,a=f.elements.anggaran;if(j&&a){const nd=j.value==='Non Dana';a.disabled=nd;if(nd)a.value='';a.closest('label').style.opacity=nd?.45:1}};
async function form(sh,rec,init={},bem=false){
  S.form={sh,rec,bem};const doc=sh!=='users',A=ses().user.role==='admin';
  const hide=bem?['kritik_saran']:[],req=['program','username','nama',...(doc?['pj','kontak','waktu','tautan']:[])];
  S.pk2=[];
  if(sh==='lpj'){try{S.pk2=(await list('proker')).filter(x=>x.status_kem==='Disetujui'&&(bem?isAdm(x):!isAdm(x)))}catch(e){}}
  const v0=k=>init[k]??rec?.[k]??'';
  const inp=([k,l,t])=>{if(hide.includes(k))return'';const v=v0(k),b=`class="form-control" name="${k}"`;
    if(sh==='users'&&k==='password')return`<label>${l}${rec?' (kosongkan jika tidak diubah)':''}<input ${b} type="password" autocomplete="new-password" ${rec?'':'required'}></label>`;
    if(sh==='users'&&k==='username')return`<label>${l}<input ${b} required autocapitalize="none" value="${esc(v)}" ${rec?'readonly tabindex="-1"':''}></label>`;
    if(t==='ro')return`<label>${l}<input ${b} value="${esc(v)}" readonly tabindex="-1" placeholder="Diisi otomatis dari proposal"></label>`;
    if(t==='pk')return`<label>${l}<select class="form-select" name="${k}"><option value="">Kegiatan lain (isi manual)</option>${S.pk2.map(p=>`<option value="${esc(p.id)}" ${String(p.id)===String(v)?'selected':''}>${esc(p.program)}</option>`).join('')}</select></label>`;
    if(t==='area')return`<label>${l}<textarea ${b} rows="3">${esc(v)}</textarea></label>`;
    if(t?.startsWith('select'))return`<label>${l}<select class="form-select" name="${k}">${doc&&k==='jenis'?'<option value="">Pilih jenis</option>':''}${t.slice(7).split(',').map(o=>`<option value="${o}" ${o===v?'selected':''}>${k==='role'?ROLE[o]:o}</option>`).join('')}</select></label>`;
    return`<label>${l}<input ${b} type="${t||'text'}" ${t==='tel'?'inputmode="tel"':''} ${t==='number'?'min="0"':''} value="${esc(v)}" ${req.includes(k)||(doc&&k==='jenis')?'required':''}></label>`};
  const warn=rec&&!A&&rec.status==='Diterima'?'<p class="hint">Dokumen ini sudah ditinjau. Menyimpan perubahan akan mengirim ulang dari awal.</p>':'';
  modal((rec?'Ubah ':'Tambah ')+NAME[sh],`${warn}<form id="crudForm">${FIELDS[sh].map(inp).join('')}</form>`,`${cancelBtn}<button class="btn-px" type="submit" form="crudForm">Simpan</button>`);
  if(doc){const j=$('#crudForm [name=jenis]');if(j&&!j.value)j.value='';syncJenis()}}

/* ---------- dasbor kemahasiswaan ---------- */
async function kemDash(){
  S.kemErr={};
  const [pk,lp]=await Promise.all(['proker','lpj'].map(n=>list(n).then(d=>d.filter(x=>x.status==='Diterima')).catch(e=>{S.kemErr[n]=e.message;return[]})));
  S.kemAll={proker:pk,lpj:lp};S.rows=S.kemAll[S.kemSheet];
  const L=S.kemSheet==='lpj',st=x=>x.status_kem||'Menunggu',n=k=>S.rows.filter(x=>st(x)===k).length,tit=L?'LPJ':'Proposal Kegiatan';
  const lk=(x,d)=>url(x.tautan)&&x.jenis===d?`<a href="${url(x.tautan)}" target="_blank" rel="noopener">Buka</a>`:'-';
  const w=x=>wa(x.kontak)?`<a href="${wa(x.kontak)}" target="_blank" rel="noopener">${esc(x.kontak)}</a>`:esc(x.kontak||'-');
  const cols=x=>L?[['Ormawa',esc(x.ormawa)],['Nama kegiatan',esc(x.program)],['Tgl pelaksanaan',dt(x.waktu)],['Nama PJ',esc(x.pj)||'-'],['WhatsApp PJ',w(x)],['Tgl ajuan',dt(x.dibuat)],['Nominal ajuan',rp(x.anggaran)],['Nominal di-ACC',rp(x.nominal_acc)],['LPJ Dana',lk(x,'Dana')],['LPJ Non Dana',lk(x,'Non Dana')]]
    :[['Ormawa',esc(x.ormawa)],['Nama kegiatan',esc(x.program)],['Nama PJ',esc(x.pj)||'-'],['WhatsApp PJ',w(x)],['Tgl pelaksanaan',dt(x.waktu)],['Tgl ajuan',dt(x.dibuat)],['Nominal ajuan',rp(x.anggaran)],['Nominal di-ACC',rp(x.nominal_acc)],['Proposal Dana',lk(x,'Dana')],['Proposal Non Dana',lk(x,'Non Dana')]];
  const hd=cols({}).map(c=>c[0]).concat(['Putusan','Keterangan']);
  return head('Dasbor Kemahasiswaan',`${tit} yang sudah diterima Super Admin, siap diputuskan dan dicetak`)+`<section class="sec"><div class="container"><div class="chips kt">${[['proker','Proposal Kegiatan'],['lpj','LPJ']].map(([k,l])=>`<button class="chip ${S.kemSheet===k?'on':''}" data-kt="${k}">${l} (${S.kemAll[k].length})</button>`).join('')}</div>
  <div class="stats">${stat('Total '+tit,S.rows.length)}${stat('Menunggu putusan',n('Menunggu'))}${stat('Disetujui',n('Disetujui'))}${stat('Revisi / Ditolak',n('Revisi')+n('Ditolak'))}</div>
  <div class="bar"><div class="chips mb-0">${['Semua','Menunggu','Disetujui','Revisi','Ditolak'].map((k,i)=>`<button class="chip ${i?'':'on'}" data-kf="${k}">${k}</button>`).join('')}</div><span class="acts"><input class="form-control" id="q" type="search" placeholder="Cari data..." aria-label="Cari" style="width:220px"><button class="btn-px alt" data-act="refresh"><i class="bi bi-arrow-repeat"></i> Muat ulang</button><button class="btn-px alt" data-act="print"><i class="bi bi-printer"></i> Cetak daftar</button></span></div>
  <h2 class="h5 print-t">Daftar ${tit} yang diterima Super Admin</h2>
  ${S.rows.length?`<div class="tablewrap"><table class="tbl tbl-sm"><thead><tr>${hd.map(h=>`<th>${h}</th>`).join('')}<th class="noprint">Aksi</th></tr></thead><tbody>${S.rows.map(x=>`<tr data-flt data-s="${esc(st(x))}">${cols(x).map(c=>`<td data-l="${c[0]}">${c[1]}</td>`).join('')}<td data-l="Putusan"><span class="badge ${esc(st(x))}">${esc(st(x))}</span></td><td data-l="Keterangan">${esc(x.catatan_kem)||'-'}</td><td class="noprint"><div class="acts"><button class="btn-px sm alt" data-act="detail" data-id="${esc(x.id)}" data-sh="${S.kemSheet}">Detail</button><button class="btn-px sm" data-act="kem" data-id="${esc(x.id)}">Beri putusan</button></div></td></tr>`).join('')}</tbody></table></div>`:empty(S.kemErr[S.kemSheet]?esc(S.kemErr[S.kemSheet]):`Belum ada ${tit} yang diterima Super Admin.`)}</div></section>`}
const syncAcc=()=>{const f=$('#kemForm'),bx=$('#accBox');if(!f||!bx)return;const ag=Number(S.edit.anggaran||0),on=f.elements.status.value==='Disetujui',m=f.elements.acc_mode.value,i=f.elements.nominal_acc;bx.style.display=on?'':'none';i.disabled=!on;f.elements.acc_mode.disabled=!on;if(m==='Full')i.value=ag;else if(m==='Setengah')i.value=Math.round(ag/2);i.readOnly=m!=='Bebas'};
function kemForm(r){
  const L=S.kemSheet==='lpj',dana=!L&&r.jenis==='Dana',ag=Number(r.anggaran||0),na=r.nominal_acc!==''&&r.nominal_acc!=null?Number(r.nominal_acc):ag,mode=na===ag?'Full':na===Math.round(ag/2)?'Setengah':'Bebas';S.edit=r;
  modal(L?'Putusan LPJ':'Putusan proposal',`<p class="small mb-2"><b>${esc(r.program)}</b><br>${esc(r.ormawa)} | ${esc(r.jenis)||'-'}${r.jenis==='Dana'?' | Ajuan '+rp(r.anggaran):''}${L&&r.nominal_acc!==''&&r.nominal_acc!=null?' | Di-ACC '+rp(r.nominal_acc):''}</p><form id="kemForm"><label>Putusan<select class="form-select" name="status">${['Disetujui','Revisi','Ditolak'].map(o=>`<option ${o===r.status_kem?'selected':''}>${o}</option>`).join('')}</select></label>${dana?`<div id="accBox"><label>Nominal di-ACC<select class="form-select" name="acc_mode">${['Full','Setengah','Bebas'].map(o=>`<option ${o===mode?'selected':''}>${o}</option>`).join('')}</select></label><label>Nominal dana yang di-ACC (Rp)<input class="form-control" type="number" min="0" name="nominal_acc" value="${na}"></label></div>`:''}<label>Keterangan untuk ormawa<textarea class="form-control" name="catatan" rows="4">${esc(r.catatan_kem)}</textarea></label></form>`,
  `${cancelBtn}<button class="btn-px" type="submit" form="kemForm">Simpan putusan</button>`);syncAcc()}

/* ---------- router ---------- */
async function route(){
  if(PAGE==='login'){app.innerHTML=loginPage();return}
  app.innerHTML=skel();
  try{app.innerHTML=await dash(PAGE.slice(5))}catch(e){app.innerHTML=`<section class="sec"><div class="container">${empty(esc(e.message||e))}<p><button class="btn-px" onclick="location.reload()">Muat ulang</button></p></div></section>`}}
const refresh=()=>{bust();route()};
const rowOf=(id,sh)=>{const pool=sh==='lpj'?S.lp:sh==='proker'?S.pk:S.rows;return(S.kind==='kemahasiswaan'?S.rows:pool).find(x=>String(x[sh==='users'?'username':'id'])===String(id))};

addEventListener('scroll',()=>{$('#top').classList.toggle('sm',scrollY>24);$('#up').classList.toggle('on',scrollY>400)},{passive:true});
$('#up').onclick=()=>scrollTo({top:0});
document.addEventListener('input',e=>{if(e.target.id==='q'){const v=e.target.value.toLowerCase();document.querySelectorAll('[data-flt]').forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(v))}});
document.addEventListener('change',e=>{
  if(e.target.name==='jenis')syncJenis();
  if(e.target.closest&&e.target.closest('#kemForm'))syncAcc();
  if(e.target.name==='proker_id'){const p=(S.pk2||[]).find(x=>String(x.id)===e.target.value),f=$('#crudForm');if(!p||!f)return;['program','pj','kontak','waktu','jenis','anggaran','nominal_acc'].forEach(k=>{if(f.elements[k]&&p[k]!=null)f.elements[k].value=p[k]});syncJenis()}});

document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-tab],[data-act],[data-kf],[data-view],[data-kt],[data-uf]');if(!b)return;const d=b.dataset;
  if(d.kf){document.querySelectorAll('[data-kf]').forEach(c=>c.classList.toggle('on',c===b));document.querySelectorAll('.tbl tbody tr').forEach(r=>r.hidden=!(d.kf==='Semua'||r.dataset.s===d.kf));return}
  if(d.kt){S.kemSheet=d.kt;return route()}
  if(d.view){S.view=d.view;return route()}
  if(d.uf){S.uf=d.uf;return route()}
  if(d.tab){S.tab=d.tab;S.view='aktif';MD.hide();return route()}
  if(d.act==='logout'){sessionStorage.removeItem(SK);location.href='index.html';return}
  if(d.act==='refresh')return refresh();
  if(d.act==='print')return print();
  if(d.act==='new'){const sh=d.sh,bem=S.kind==='admin'&&['proker_adm','lpj_adm'].includes(S.tab);return form(sh,null,{},bem)}
  if(d.act==='newlpj'){const p=S.pk.find(x=>String(x.id)===d.id);if(!p)return;return form('lpj',null,{proker_id:p.id,program:p.program,pj:p.pj,kontak:p.kontak,waktu:p.waktu,jenis:p.jenis,anggaran:p.anggaran,nominal_acc:p.nominal_acc},false)}
  if(d.act==='arsip'){try{await post({action:'arsip',sheet:d.sh,id:d.id,val:d.v==='1'});toast(d.v==='1'?'Diarsipkan: program selesai':'Diaktifkan kembali');refresh()}catch(err){toast(err.message,false)}return}
  if(d.act==='confirm'){const t=S.del;try{await post({action:'remove',sheet:t.sh,id:t.id});MD.hide();toast('Data dihapus');refresh()}catch(err){toast(err.message,false)}return}
  const sh=d.sh||SHEET[S.tab],row=rowOf(d.id,sh);
  if(!row&&d.act!=='confirm')return;
  if(d.act==='detail')return detail(row,sh);
  if(d.act==='kem')return kemForm(row);
  if(d.act==='tinjau')return tinjauForm(row);
  if(d.act==='edit')return form(sh,row,{},S.kind==='admin'&&['proker_adm','lpj_adm'].includes(S.tab));
  if(d.act==='del'){S.del={sh,id:d.id};modal('Hapus data?',`<p class="mb-0">Data <b>${esc(row.program||row.username||d.id)}</b> akan dihapus permanen dan tidak bisa dikembalikan.</p>`,`${cancelBtn}<button class="btn-px del" data-act="confirm">Hapus</button>`)}
});

document.addEventListener('submit',async e=>{
  e.preventDefault();const o=Object.fromEntries(new FormData(e.target)),id=e.target.id,btn=document.querySelector(`[form="${id}"]`)||e.target.querySelector('[type=submit]');
  if(btn)btn.disabled=true;
  try{
    if(id==='loginForm'){const r=await post({action:'login',...o});sessionStorage.setItem(SK,JSON.stringify(r));location.href=DASH(r.user.role);return}
    if(id==='tinjauForm'){const sh=SHEET[S.tab];if(o.status!=='Diterima'&&!o.catatan.trim())throw new Error('Isi catatan alasan untuk ormawa');
      await post({action:'tinjau',sheet:sh,id:S.edit.id,status:o.status,catatan:o.catatan,nominal_acc:sh==='lpj'?(S.edit.nominal_acc||''):''});MD.hide();toast('Keputusan tersimpan');refresh()}
    if(id==='kemForm'){const sh=S.kemSheet;if(o.status!=='Disetujui'&&!o.catatan.trim())throw new Error('Isi keterangan untuk ormawa');
      if(sh!=='lpj'&&o.status==='Disetujui'&&S.edit.jenis==='Dana'&&(o.nominal_acc===undefined||o.nominal_acc===''))throw new Error('Isi nominal dana yang di-ACC');
      await post({action:'decide_kem',sheet:sh,id:S.edit.id,status:o.status,catatan:o.catatan,nominal_acc:o.nominal_acc||''});MD.hide();toast('Putusan tersimpan');refresh()}
    if(id==='crudForm'){const {sh,rec}=S.form;
      if(sh==='users'){if(o.role==='ormawa'&&!String(o.ormawa||'').trim())throw new Error('Nama ormawa wajib diisi untuk peran ormawa');if(o.role!=='ormawa')o.ormawa='';if(rec&&!o.password)delete o.password}
      else{if(o.jenis==='Non Dana')o.anggaran=''}
      if(rec)o[sh==='users'?'username':'id']=rec[sh==='users'?'username':'id'];
      await post({action:'save',sheet:sh,row:o});MD.hide();toast('Tersimpan');refresh()}
  }catch(err){toast(err.message||'Gagal',false)}
  finally{if(btn)btn.disabled=false}
});

if(!STOP)route();
