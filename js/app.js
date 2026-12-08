const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const fmt = t => new Date(t).toLocaleDateString('id-ID', {day:'numeric', month:'short', year:'numeric'});
const normWA = v => v.replace(/[\s-]/g, '').replace(/^\+?62/, '0');
const validWA = v => /^08\d{8,11}$/.test(normWA(v));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const KEY = 'barangberdaya.v1';
const CATS = ['Pakaian','Buku dan Alat Tulis','Elektronik','Peralatan Rumah Tangga','Perlengkapan Sekolah','Lainnya'];
const KONDISI = ['Baru','Sangat Baik','Baik','Cukup Baik'];
const LOKASI = ['Jakarta Selatan','Jakarta Timur','Jakarta Barat','Jakarta Utara','Jakarta Pusat','Depok','Tangerang','Bekasi'];
const EMO = {'Pakaian':'👕','Buku dan Alat Tulis':'📚','Elektronik':'🔌','Peralatan Rumah Tangga':'🍳','Perlengkapan Sekolah':'🎒','Lainnya':'📦'};
const ST = {menunggu:['Menunggu moderasi','b-wait'], tersedia:['Tersedia','b-ok'], serah:['Menunggu serah terima','b-proc'], sukses:['Berhasil disalurkan','b-done'], ditolak:['Ditolak','b-no']};
const REQ = {menunggu:'Menunggu', disetujui:'Disetujui', ditolak:'Ditolak', selesai:'Serah terima selesai'};
const REQCLS = {menunggu:'b-wait', disetujui:'b-proc', ditolak:'b-no', selesai:'b-done'};

const SEED = {
  items: [
    {id:'i1', nama:'Kemeja Kerja Pria Size M', kategori:'Pakaian', kondisi:'Baik', deskripsi:'Kemeja lengan panjang, bersih, dan masih nyaman dipakai.', lokasi:'Jakarta Selatan', pemberi:'Rina', wa:'081200000001', emoji:'👕', foto:'', status:'tersedia', created:Date.now()-6e7},
    {id:'i2', nama:'Buku Pelajaran IPA SMP Kelas 8', kategori:'Buku dan Alat Tulis', kondisi:'Sangat Baik', deskripsi:'Buku lengkap tanpa coretan, cocok untuk belajar mandiri.', lokasi:'Depok', pemberi:'Dimas', wa:'081200000002', emoji:'📚', foto:'', status:'tersedia', created:Date.now()-5e7},
    {id:'i3', nama:'Kipas Angin Meja', kategori:'Elektronik', kondisi:'Sangat Baik', deskripsi:'Berfungsi normal, tiga tingkat kecepatan, sudah dibersihkan.', lokasi:'Jakarta Timur', pemberi:'Hendra', wa:'081200000003', emoji:'🔌', foto:'', status:'tersedia', created:Date.now()-4e7},
    {id:'i4', nama:'Rice Cooker 1,8 Liter', kategori:'Peralatan Rumah Tangga', kondisi:'Cukup Baik', deskripsi:'Masih memasak dengan baik, ada sedikit goresan di bagian luar.', lokasi:'Tangerang', pemberi:'Yuni', wa:'081200000004', emoji:'🍳', foto:'', status:'tersedia', created:Date.now()-3e7},
    {id:'i5', nama:'Tas Sekolah Anak', kategori:'Perlengkapan Sekolah', kondisi:'Baik', deskripsi:'Tas ransel anak, resleting dan tali masih kuat.', lokasi:'Jakarta Barat', pemberi:'Maya', wa:'081200000005', emoji:'🎒', foto:'', status:'tersedia', created:Date.now()-2e7},
    {id:'i6', nama:'Sepatu Anak No. 32', kategori:'Pakaian', kondisi:'Baik', deskripsi:'Sepatu sekolah hitam, sol masih baik.', lokasi:'Bekasi', pemberi:'Andi', wa:'081200000006', emoji:'👟', foto:'', status:'menunggu', created:Date.now()-1e7},
    {id:'i7', nama:'Sepeda Lipat', kategori:'Lainnya', kondisi:'Baik', deskripsi:'Sepeda lipat ringan, rem dan rantai sudah dicek.', lokasi:'Jakarta Utara', pemberi:'Budi', wa:'081200000007', emoji:'🚲', foto:'', status:'sukses', created:Date.now()-9e7}
  ],
  requests: [
    {id:'r1', nama:'Sari', wa:'081300000001', lokasi:'Jakarta Barat', barang:'Tas Sekolah Anak', alasan:'Anak saya akan masuk SD dan belum punya tas.', penggunaan:'Dipakai setiap hari untuk sekolah.', riwayat:'Belum pernah', metode:'Mengambil di lokasi pemberi', itemId:'i5', status:'menunggu', created:Date.now()-1e7},
    {id:'r2', nama:'Pak Joko', wa:'081300000002', lokasi:'Bekasi', barang:'Sepatu anak', alasan:'Anak membutuhkan sepatu sekolah baru.', penggunaan:'Untuk kegiatan sekolah.', riwayat:'Pernah, lebih dari 6 bulan lalu', metode:'Bertemu di lokasi umum yang disepakati', itemId:'i6', status:'menunggu', created:Date.now()-5e6}
  ]
};

let state = load();
let tab = 'dash';
let pendingItemId = null;
let fotoData = {donasi:'', ajukan:''};

function load(){
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.items)) return d; } catch(e){}
  return structuredClone(SEED);
}
function save(){
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
  catch(e){ toast('Penyimpanan penuh. Coba gunakan foto yang lebih kecil.', 'err'); return false; }
}

function toast(msg, type='ok'){
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  $('#toasts').append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3200);
}

function modal(title, body, foot=''){
  const m = $('#modal');
  m.querySelector('.modal-box').innerHTML = `<div class="mh"><h3>${title}</h3><button class="icon-btn" data-close aria-label="Tutup">✕</button></div><div class="mb">${body}</div>${foot ? `<div class="mf">${foot}</div>` : ''}`;
  m.classList.add('open');
}
const closeModal = () => $('#modal').classList.remove('open');
function ask(text, fn){
  modal('Konfirmasi', `<p>${text}</p>`, `<button class="btn ghost" data-close>Batal</button><button class="btn danger" id="yes">Ya, lanjutkan</button>`);
  $('#yes').onclick = () => { closeModal(); fn(); };
}

const thumb = i => i.foto ? `<img src="${i.foto}" alt="${esc(i.nama)}">` : `<span class="emo">${i.emoji || '📦'}</span>`;
const thumbSm = i => i.foto ? `<div class="thumb-sm"><img src="${i.foto}" alt=""></div>` : `<div class="thumb-sm">${i.emoji || '📦'}</div>`;

function card(i){
  return `<article class="card reveal"><div class="thumb">${thumb(i)}</div><div class="ib">
    <span class="tag">${esc(i.kategori)}</span><h3>${esc(i.nama)}</h3>
    <p class="meta">Kondisi: ${esc(i.kondisi)} · ${esc(i.lokasi)}</p>
    <div class="row"><span class="badge ${ST[i.status][1]}">${ST[i.status][0]}</span><button class="btn ghost sm" data-detail="${i.id}">Lihat Detail</button></div>
  </div></article>`;
}

function detailHTML(i, admin){
  return `<div class="dthumb">${thumb(i)}</div>
  <span class="tag">${esc(i.kategori)}</span>
  <h3 class="dname">${esc(i.nama)}</h3>
  <span class="badge ${ST[i.status][1]}">${ST[i.status][0]}</span>
  <dl class="dl">
    <dt>Kondisi</dt><dd>${esc(i.kondisi)}</dd>
    <dt>Lokasi umum</dt><dd>${esc(i.lokasi)}</dd>
    <dt>Deskripsi</dt><dd>${esc(i.deskripsi)}</dd>
    ${admin ? `<dt>Pemberi</dt><dd>${esc(i.pemberi)}</dd><dt>WhatsApp</dt><dd>${esc(i.wa)}</dd>` : ''}
    <dt>Tanggal masuk</dt><dd>${fmt(i.created)}</dd>
  </dl>`;
}
function showDetail(id, admin=false){
  const i = state.items.find(x => x.id === id); if (!i) return;
  const foot = !admin && i.status === 'tersedia' ? `<button class="btn" data-ajukan="${i.id}">Ajukan Barang</button>` : '';
  modal(admin ? 'Detail Barang (Admin)' : 'Detail Barang', detailHTML(i, admin), foot);
}

/* ---------- Beranda ---------- */
function animateCount(el, to){
  if (reduced) { el.textContent = to; return; }
  let start = null;
  const step = t => { if (!start) start = t; const p = Math.min((t - start) / 900, 1); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function renderHome(){
  const tersedia = state.items.filter(i => i.status === 'tersedia').length;
  const sukses = state.items.filter(i => i.status === 'sukses').length;
  const users = new Set([...state.items.map(i => normWA(i.wa)), ...state.requests.map(r => normWA(r.wa))]).size;
  const vals = [tersedia, sukses, users];
  $$('#home-stats [data-count]').forEach((el, idx) => animateCount(el, vals[idx]));
  const latest = state.items.filter(i => i.status === 'tersedia').sort((a,b) => b.created - a.created).slice(0, 3);
  $('#home-latest').innerHTML = latest.map(card).join('') || '<div class="empty">Belum ada barang tersedia.</div>';
  observe();
}

/* ---------- Katalog ---------- */
function fillSelect(sel, label, opts){
  sel.innerHTML = `<option value="">${label}</option>` + opts.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('');
}
function renderCatalog(){
  const q = $('#q').value.trim().toLowerCase(), k = $('#fk').value, l = $('#fl').value, c = $('#fc').value;
  const list = state.items.filter(i =>
    ['tersedia','serah','sukses'].includes(i.status) &&
    (!q || i.nama.toLowerCase().includes(q) || i.deskripsi.toLowerCase().includes(q)) &&
    (!k || i.kategori === k) && (!l || i.lokasi === l) && (!c || i.kondisi === c)
  ).sort((a,b) => b.created - a.created);
  $('#grid').innerHTML = list.length ? list.map(card).join('') : '<div class="empty">Tidak ada barang yang sesuai. Coba ubah pencarian atau filter.</div>';
  observe();
}

/* ---------- Validasi ---------- */
function check(form, rules){
  let ok = true;
  form.querySelectorAll('[data-err]').forEach(e => e.textContent = '');
  form.querySelectorAll('[data-f].invalid').forEach(f => f.classList.remove('invalid'));
  for (const [name, fn] of Object.entries(rules)){
    const el = form.elements[name];
    const msg = fn(el ? el.value.trim() : '');
    if (msg){
      ok = false;
      const err = form.querySelector(`[data-err="${name}"]`);
      if (err) err.textContent = msg;
      const wrap = form.querySelector(`[data-f="${name}"]`);
      if (wrap) wrap.classList.add('invalid');
    }
  }
  return ok;
}
const req = (min, msg) => v => v.length < min ? msg : '';
const RULES_DONASI = {
  nama: req(3, 'Nama barang minimal 3 karakter.'),
  kategori: v => v ? '' : 'Pilih kategori.',
  kondisi: v => v ? '' : 'Pilih kondisi barang.',
  deskripsi: req(10, 'Deskripsi minimal 10 karakter.'),
  lokasi: v => v ? '' : 'Pilih lokasi umum.',
  pemberi: req(2, 'Isi nama pemberi.'),
  wa: v => validWA(v) ? '' : 'Nomor WhatsApp tidak valid (contoh: 081234567890).'
};
const RULES_AJUKAN = {
  nama: req(3, 'Isi nama lengkap Anda.'),
  wa: v => validWA(v) ? '' : 'Nomor WhatsApp tidak valid (contoh: 081234567890).',
  lokasi: v => v ? '' : 'Pilih lokasi umum.',
  barang: req(3, 'Tulis barang yang diajukan.'),
  alasan: req(15, 'Jelaskan alasan minimal 15 karakter.'),
  penggunaan: req(10, 'Jelaskan penggunaan barang minimal 10 karakter.'),
  riwayat: v => v ? '' : 'Pilih riwayat penerimaan.',
  metode: v => v ? '' : 'Pilih metode serah terima.'
};

/* ---------- Foto ---------- */
function readImg(file){
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const s = Math.min(1, 640 / Math.max(im.width, im.height));
        const c = document.createElement('canvas');
        c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', 0.8));
      };
      im.onerror = rej; im.src = r.result;
    };
    r.onerror = rej; r.readAsDataURL(file);
  });
}
$('#d-foto').addEventListener('change', async e => {
  const f = e.target.files[0]; const err = e.target.closest('.field').querySelector('[data-err="foto"]');
  err.textContent = ''; fotoData.donasi = '';
  const prev = $('#d-prev'); prev.style.display = 'none';
  if (!f) return;
  if (!f.type.startsWith('image/')) { err.textContent = 'File harus berupa gambar.'; e.target.value = ''; return; }
  if (f.size > 3 * 1024 * 1024) { err.textContent = 'Ukuran foto maksimal 3 MB.'; e.target.value = ''; return; }
  try { fotoData.donasi = await readImg(f); prev.src = fotoData.donasi; prev.style.display = 'block'; }
  catch(_) { err.textContent = 'Foto tidak dapat dibaca.'; }
});

/* ---------- Submit ---------- */
function setLoading(btn, on){ btn.disabled = on; btn.classList.toggle('loading', on); }

$('#f-donasi').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target;
  if (!check(f, RULES_DONASI)) { toast('Periksa kembali isian formulir.', 'err'); return; }
  const btn = $('#btn-donasi'); setLoading(btn, true);
  await sleep(700);
  const v = k => f.elements[k].value.trim();
  const item = {
    id: uid('i'), nama: v('nama'), kategori: v('kategori'), kondisi: v('kondisi'), deskripsi: v('deskripsi'),
    lokasi: v('lokasi'), pemberi: v('pemberi'), wa: v('wa'), emoji: EMO[v('kategori')] || '📦',
    foto: fotoData.donasi, owner: session()?.username, status: 'menunggu', created: Date.now()
  };
  state.items.push(item);
  setLoading(btn, false);
  if (!save()) { state.items.pop(); return; }
  f.reset(); fotoData.donasi = ''; $('#d-prev').style.display = 'none';
  $('#ok-donasi').classList.add('show');
  toast('Donasi berhasil dikirim dan menunggu moderasi admin.');
});

function openRequest(itemId){
  pendingItemId = itemId;
  if (location.hash === '#ajukan') route(); else location.hash = 'ajukan';
}

$('#f-ajukan').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target;
  if (!check(f, RULES_AJUKAN)) { toast('Periksa kembali isian formulir.', 'err'); return; }
  const btn = $('#btn-ajukan'); setLoading(btn, true);
  await sleep(700);
  const v = k => f.elements[k].value.trim();
  const r = {
    id: uid('r'), nama: v('nama'), wa: v('wa'), lokasi: v('lokasi'), barang: v('barang'), alasan: v('alasan'),
    penggunaan: v('penggunaan'), riwayat: v('riwayat'), metode: f.elements.metode.value, itemId: v('itemId') || null, owner: session()?.username,
    status: 'menunggu', created: Date.now()
  };
  state.requests.push(r);
  setLoading(btn, false);
  if (!save()) { state.requests.pop(); return; }
  f.reset(); $('#a-item').value = ''; $('#a-pick').classList.remove('show');
  $('#ok-ajukan').classList.add('show');
  toast('Pengajuan terkirim dan menunggu tinjauan admin.');
});

function renderCek(){
  const wa = $('#cek-wa').value.trim();
  const box = $('#cek-hasil');
  if (!validWA(wa)) { box.innerHTML = '<div class="error">Masukkan nomor WhatsApp yang valid.</div>'; return; }
  const list = state.requests.filter(r => normWA(r.wa) === normWA(wa)).sort((a,b) => b.created - a.created);
  box.innerHTML = list.length ? list.map(r => {
    const it = r.itemId ? state.items.find(i => i.id === r.itemId) : null;
    const st = it ? ST[it.status] : null;
    return `<div class="res"><div><b>${esc(r.barang)}</b><br><span class="muted">Diajukan ${fmt(r.created)}</span></div>
      <div style="text-align:right"><span class="badge ${REQCLS[r.status]}">Pengajuan: ${REQ[r.status]}</span>${st ? `<br><small class="muted">Barang: ${st[0]}</small>` : ''}</div></div>`;
  }).join('') : '<div class="muted">Belum ada pengajuan dengan nomor tersebut.</div>';
}
$('#btn-cek').addEventListener('click', renderCek);

/* ---------- Admin ---------- */
function setItemStatus(id, s){
  if (!requireAdmin()) return;
  const it = state.items.find(x => x.id === id); if (!it) return;
  it.status = s;
  if (!save()) return;
  toast(`Status "${it.nama}" diubah menjadi ${ST[s][0]}.`);
  renderAdmin();
}
function setReqStatus(id, s){
  if (!requireAdmin()) return;
  const r = state.requests.find(x => x.id === id); if (!r) return;
  r.status = s;
  const it = r.itemId ? state.items.find(x => x.id === r.itemId) : null;
  if (it){
    if (s === 'disetujui') it.status = 'serah';
    if (s === 'selesai') it.status = 'sukses';
    if (s === 'ditolak' && it.status === 'serah') it.status = 'tersedia';
  }
  if (!save()) return;
  toast('Status pengajuan diperbarui.');
  renderAdmin();
}

function tblItems(list = state.items){
  const rows = [...list].sort((a,b) => b.created - a.created).map(i => `<tr>
    <td>${thumbSm(i)}</td>
    <td><b>${esc(i.nama)}</b><br><small class="muted">${esc(i.pemberi)} · ${esc(i.wa)}</small></td>
    <td>${esc(i.kategori)}</td><td>${esc(i.kondisi)}</td><td>${esc(i.lokasi)}</td>
    <td><select class="sel" data-item-status="${i.id}" aria-label="Ubah status">${Object.entries(ST).map(([k,[l]]) => `<option value="${k}" ${k === i.status ? 'selected' : ''}>${l}</option>`).join('')}</select></td>
    <td><div class="acts">
      ${i.status === 'menunggu' ? `<button class="btn sm" data-setitem="${i.id}:tersedia">Setujui</button><button class="btn ghost sm" data-setitem="${i.id}:ditolak">Tolak</button>` : ''}
      <button class="btn ghost sm" data-adetail="${i.id}">Detail</button>
      <button class="btn ghost sm danger" data-delitem="${i.id}">Hapus</button>
    </div></td></tr>`).join('');
  return `<div class="table-wrap"><table><thead><tr><th>Foto</th><th>Barang</th><th>Kategori</th><th>Kondisi</th><th>Lokasi</th><th>Status</th><th>Aksi</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="7" class="empty">Belum ada barang masuk.</td></tr>'}</tbody></table></div>`;
}
function tblReq(list, editable){
  const rows = list.map(r => `<tr>
    <td>${fmt(r.created)}</td>
    <td><b>${esc(r.nama)}</b><br><small class="muted">${esc(r.wa)} · ${esc(r.lokasi)}</small></td>
    <td>${esc(r.barang)}${r.itemId ? '<br><small class="muted">Dari katalog</small>' : ''}</td>
    <td><button class="btn ghost sm" data-reason="${r.id}">Lihat alasan</button></td>
    <td>${editable
      ? `<select class="sel" data-req-status="${r.id}" aria-label="Ubah status pengajuan">${Object.entries(REQ).map(([k,l]) => `<option value="${k}" ${k === r.status ? 'selected' : ''}>${l}</option>`).join('')}</select>`
      : `<span class="badge ${REQCLS[r.status]}">${REQ[r.status]}</span>`}</td></tr>`).join('');
  return `<div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>Pemohon</th><th>Barang</th><th>Alasan</th><th>Status</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="5" class="empty">Tidak ada data.</td></tr>'}</tbody></table></div>`;
}
function reasonModal(id){
  const r = state.requests.find(x => x.id === id); if (!r) return;
  modal('Alasan Pengajuan', `<dl class="dl">
    <dt>Alasan</dt><dd>${esc(r.alasan)}</dd>
    <dt>Penggunaan</dt><dd>${esc(r.penggunaan)}</dd>
    <dt>Riwayat</dt><dd>${esc(r.riwayat)}</dd>
    <dt>Metode</dt><dd>${esc(r.metode)}</dd>
    <dt>Kontak</dt><dd>${esc(r.wa)}</dd></dl>`);
}

function renderAdmin(){
  if (!isAdmin()) return;
  const c = s => state.items.filter(i => i.status === s).length;
  $('#admin-stats').innerHTML = [
    ['Total barang', state.items.length], ['Barang tersedia', c('tersedia')],
    ['Menunggu moderasi', c('menunggu')], ['Berhasil disalurkan', c('sukses')], ['Total pengajuan', state.requests.length]
  ].map(([l,v]) => `<div class="stat-box"><b>${v}</b><span>${l}</span></div>`).join('');
  $$('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const all = [...state.requests].sort((a,b) => b.created - a.created);
  let body;
  if (tab === 'dash') body = `<div class="panel" style="margin-bottom:20px"><h3>Selamat datang, ${esc(session().nama)}</h3><p class="muted" style="margin:0">Pilih menu di samping untuk memoderasi barang, memeriksa pengajuan, atau meninjau riwayat penyaluran.</p></div><h3>Pengajuan terbaru</h3>${tblReq(all.slice(0, 5), false)}`;
  else if (tab === 'barang') body = tblItems(state.items.filter(i => i.status === 'menunggu'));
  else if (tab === 'pengajuan') body = tblReq(all.filter(r => r.status === 'menunggu' || r.status === 'disetujui').reverse(), true);
  else if (tab === 'data') body = tblItems();
  else body = tblRiwayat();
  $('#admin-body').innerHTML = body;
  observe();
}

/* ---------- Routing & UI ---------- */
const PAGES = ['login','beranda','katalog','donasi','ajukan','pengajuan','profil','tentang','admin'];
const SESSION = 'barangberdaya.session';
const session = () => { try { return JSON.parse(localStorage.getItem(SESSION)); } catch(e){ return null; } };
function go(p){ history.replaceState(null, '', '#' + p); route(); }
function route(){
  const s = session();
  let p = location.hash.slice(1) || 'beranda';
  if (!PAGES.includes(p)) p = 'beranda';
  if (!s) p = 'login';
  else if (p === 'login') p = s.role === 'admin' ? 'admin' : 'beranda';
  else if (s.role === 'admin' && p !== 'admin') p = 'admin';
  else if (s.role === 'user' && p === 'admin'){ toast('Akses ditolak: halaman ini hanya untuk admin.', 'err'); p = 'beranda'; }
  if (location.hash.slice(1) !== p) history.replaceState(null, '', '#' + p);
  document.body.classList.toggle('auth', !s);
  document.body.classList.toggle('role-admin', s?.role === 'admin');
  document.body.classList.toggle('role-user', s?.role === 'user');
  $('#who').textContent = s ? `${s.nama} (${s.role === 'admin' ? 'Admin' : 'User'})` : '';
  $$('.page').forEach(x => x.classList.toggle('active', x.id === 'p-' + p));
  $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === p));
  if (p === 'beranda') renderHome();
  if (p === 'katalog') renderCatalog();
  if (p === 'admin') renderAdmin();
  if (p === 'pengajuan') renderMy();
  if (p === 'profil') renderProfil();
  if (p === 'ajukan'){
    const id = pendingItemId; pendingItemId = null;
    const it = id ? state.items.find(x => x.id === id) : null;
    if (it && it.status === 'tersedia'){
      $('#a-item').value = it.id; $('#a-barang').value = it.nama;
      $('#a-pick').innerHTML = `Barang dipilih dari katalog: <b>${esc(it.nama)}</b>`;
      $('#a-pick').classList.add('show');
    } else { $('#a-item').value = ''; $('#a-pick').classList.remove('show'); }
    $('#ok-ajukan').classList.remove('show');
    $('#ok-donasi').classList.remove('show');
  }
  window.scrollTo(0, 0);
  $('#menu').classList.remove('open');
  setTimeout(observe, 0);
}
function observe(){
  const els = $$('.reveal:not(.in)');
  if (reduced || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
  const io = observe.io || (observe.io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); }
  }), {threshold: .12}));
  els.forEach(e => io.observe(e));
}

/* ---------- Autentikasi & role (prototype, bukan keamanan produksi) ---------- */
async function sha(s){ const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2,'0')).join(''); }
async function ensureUsers(){
  if (Array.isArray(state.users) && state.users.length) return;
  state.users = [
    {username:'admin', nama:'Administrator', role:'admin', hash: await sha('admin'), wa:''},
    {username:'rapimiscan', nama:'Rapi Miscan', role:'user', hash: await sha('123'), wa:''}
  ];
  save();
}
const READY = ensureUsers();
const isAdmin = () => session()?.role === 'admin';
function requireAdmin(){
  if (isAdmin()) return true;
  toast('Akses ditolak: hanya admin yang dapat melakukan tindakan ini.', 'err');
  return false;
}
function deleteItem(id){
  if (!requireAdmin()) return;
  state.items = state.items.filter(x => x.id !== id);
  state.requests.forEach(r => { if (r.itemId === id) r.itemId = null; });
  if (!save()) return;
  toast('Barang dihapus dari data.');
  renderAdmin();
}
function tblRiwayat(){
  return tblReq(state.requests.filter(r => r.status === 'selesai').sort((a,b) => b.created - a.created), false)
    + '<p class="note">Riwayat berisi pengajuan yang serah terimanya sudah dikonfirmasi admin.</p>';
}
function renderProfil(){
  const s = session(); const acc = state.users.find(x => x.username === s?.username); if (!acc) return;
  $('#pf-user').value = acc.username; $('#pf-role').value = acc.role === 'admin' ? 'Admin' : 'User';
  $('#pf-nama').value = acc.nama; $('#pf-wa').value = acc.wa || '';
}
function renderMy(){
  const u = session()?.username;
  const dons = state.items.filter(i => i.owner === u).sort((a,b) => b.created - a.created);
  const reqs = state.requests.filter(r => r.owner === u).sort((a,b) => b.created - a.created);
  $('#my-don').innerHTML = dons.length ? dons.map(i => `<div class="res"><div><b>${esc(i.nama)}</b><br><span class="muted">${fmt(i.created)}</span></div><span class="badge ${ST[i.status][1]}">${ST[i.status][0]}</span></div>`).join('') : '<div class="muted">Belum ada donasi.</div>';
  $('#my-req').innerHTML = reqs.length ? reqs.map(r => `<div class="res"><div><b>${esc(r.barang)}</b><br><span class="muted">${fmt(r.created)}</span></div><span class="badge ${REQCLS[r.status]}">${REQ[r.status]}</span></div>`).join('') : '<div class="muted">Belum ada permintaan.</div>';
}

$('#f-login').addEventListener('submit', async e => {
  e.preventDefault();
  await READY;
  const u = $('#l-user').value.trim().toLowerCase(), p = $('#l-pass').value;
  const acc = u && p ? state.users.find(x => x.username === u) : null;
  const card = $('#l-card');
  if (!acc || acc.hash !== await sha(p)){
    $('#l-err').classList.add('show');
    card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
    return;
  }
  $('#l-err').classList.remove('show');
  setLoading($('#btn-login'), true); await sleep(400); setLoading($('#btn-login'), false);
  localStorage.setItem(SESSION, JSON.stringify({username: acc.username, role: acc.role, nama: acc.nama}));
  $('#l-pass').value = '';
  toast(`Selamat datang, ${acc.nama}.`);
  go(acc.role === 'admin' ? 'admin' : 'beranda');
});

$('#f-profil').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, s = session();
  if (!check(f, {nama: req(3, 'Nama minimal 3 karakter.'), wa: v => validWA(v) ? '' : 'Nomor WhatsApp tidak valid (contoh: 081234567890).'})){ toast('Periksa kembali isian profil.', 'err'); return; }
  const acc = state.users.find(x => x.username === s.username);
  acc.nama = f.elements.nama.value.trim(); acc.wa = f.elements.wa.value.trim();
  if (!save()) return;
  localStorage.setItem(SESSION, JSON.stringify({...s, nama: acc.nama}));
  toast('Profil berhasil disimpan.');
  route();
});

document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('#l-toggle')){
    const i = $('#l-pass'), show = i.type === 'password';
    i.type = show ? 'text' : 'password'; t.textContent = show ? 'Sembunyikan' : 'Tampilkan';
    return;
  }
  if (t.closest('[data-logout]')){
    localStorage.removeItem(SESSION);
    toast('Anda telah logout.');
    history.replaceState(null, '', '#login');
    route();
    return;
  }
  const dl = t.closest('[data-delitem]');
  if (dl){ ask('Hapus barang ini secara permanen dari data?', () => deleteItem(dl.dataset.delitem)); }
});

/* ---------- Pendaftaran akun user baru ---------- */
function setAuthMode(mode){
  const daftar = mode === 'daftar';
  $('#f-login').classList.toggle('show', !daftar);
  $('#f-daftar').classList.toggle('show', daftar);
  $('#l-switch').style.display = daftar ? 'none' : '';
  $('#d-switch').style.display = daftar ? '' : 'none';
  $('#l-title').textContent = daftar ? 'Buat Akun Baru' : 'Selamat Datang Kembali';
  $('#l-desc').textContent = daftar
    ? 'Daftar sebagai pengguna untuk memberi atau mengajukan barang.'
    : 'Masuk untuk mengelola atau mengajukan barang di platform Barang Berdaya.';
  $('#l-err').classList.remove('show');
}

$('#f-daftar').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target;
  await READY;
  const rules = {
    nama: req(3, 'Nama minimal 3 karakter.'),
    username: v => {
      const u = v.toLowerCase();
      if (!/^[a-z0-9_.]{4,20}$/.test(u)) return 'Username 4–20 karakter: huruf, angka, titik, atau _.';
      return state.users.some(x => x.username === u) ? 'Username sudah dipakai.' : '';
    },
    password: req(3, 'Password minimal 3 karakter.'),
    konfirmasi: v => v === f.elements.password.value ? '' : 'Password tidak sama.'
  };
  if (!check(f, rules)){ toast('Periksa kembali isian pendaftaran.', 'err'); return; }
  const btn = $('#btn-daftar');
  setLoading(btn, true);
  await sleep(500);
  const username = f.elements.username.value.trim().toLowerCase();
  if (state.users.some(x => x.username === username)){
    setLoading(btn, false);
    toast('Username sudah dipakai. Pilih username lain.', 'err');
    return;
  }
  const acc = {
    username,
    nama: f.elements.nama.value.trim(),
    role: 'user',
    hash: await sha(f.elements.password.value),
    wa: ''
  };
  state.users.push(acc);
  setLoading(btn, false);
  if (!save()){ state.users.pop(); return; }
  localStorage.setItem(SESSION, JSON.stringify({username, role: 'user', nama: acc.nama}));
  f.reset();
  setAuthMode('login');
  toast(`Akun berhasil dibuat. Selamat datang, ${acc.nama}.`);
  go('beranda');
});

document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('#btn-to-daftar')){ setAuthMode('daftar'); return; }
  if (t.closest('#btn-to-login')){ setAuthMode('login'); return; }
  const pw = t.closest('[data-pwtoggle]');
  if (pw){
    const i = document.getElementById(pw.dataset.pwtoggle);
    const show = i.type === 'password';
    i.type = show ? 'text' : 'password';
    pw.textContent = show ? 'Sembunyikan' : 'Tampilkan';
  }
});

window.addEventListener('hashchange', route);
$('#burger').addEventListener('click', () => $('#menu').classList.toggle('open'));

['#fk'].forEach(s => fillSelect($(s), 'Semua kategori', CATS));
fillSelect($('#fl'), 'Semua lokasi', LOKASI);
fillSelect($('#fc'), 'Semua kondisi', KONDISI);
fillSelect($('#d-kat'), 'Pilih kategori', CATS);
fillSelect($('#d-kon'), 'Pilih kondisi', KONDISI);
fillSelect($('#d-lok'), 'Pilih lokasi umum', LOKASI);
fillSelect($('#a-lok'), 'Pilih lokasi umum', LOKASI);

document.addEventListener('input', e => {
  if (e.target.classList.contains('catfilter')) renderCatalog();
  const f = e.target.closest('[data-f]');
  if (f && f.classList.contains('invalid')){
    f.classList.remove('invalid');
    const err = f.querySelector('[data-err]'); if (err) err.textContent = '';
  }
});
document.addEventListener('change', e => {
  if (e.target.classList.contains('catfilter')) renderCatalog();
  if (e.target.dataset.itemStatus) setItemStatus(e.target.dataset.itemStatus, e.target.value);
  if (e.target.dataset.reqStatus) setReqStatus(e.target.dataset.reqStatus, e.target.value);
});
document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('[data-close]') || t.id === 'modal'){ closeModal(); return; }
  const d = t.closest('[data-detail]'); if (d){ showDetail(d.dataset.detail, false); return; }
  const ad = t.closest('[data-adetail]'); if (ad){ showDetail(ad.dataset.adetail, true); return; }
  const aj = t.closest('[data-ajukan]'); if (aj){ closeModal(); openRequest(aj.dataset.ajukan); return; }
  const si = t.closest('[data-setitem]');
  if (si){
    const [id, s] = si.dataset.setitem.split(':');
    if (s === 'ditolak') ask('Tolak barang ini? Barang tidak akan tampil di katalog.', () => setItemStatus(id, s));
    else setItemStatus(id, s);
    return;
  }
  const rs = t.closest('[data-reason]'); if (rs){ reasonModal(rs.dataset.reason); return; }
  const tb = t.closest('[data-tab]'); if (tb){ tab = tb.dataset.tab; renderAdmin(); return; }
  if (t.closest('#btn-reset')){
    ask('Reset semua data ke contoh awal? Data yang Anda tambahkan akan hilang.', () => {
      if (requireAdmin()){ state = {...structuredClone(SEED), users: state.users}; save(); toast('Data dikembalikan ke contoh awal.'); renderAdmin(); }
    });
  }
});

READY.then(route);
