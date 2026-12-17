(() => {
  const KEY = 'koskita-app-v1';
  const SESS_KEY = 'koskita-session-v1';
  const DB = window.KosKitaDB || { isCloud: () => false };
  const H = 36e5;
  const D = 864e5;
  const KAT = ['AC', 'Toilet', 'Listrik', 'Air', 'Kunci/smart lock', 'Lainnya'];

  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const isImgUrl = u => typeof u === 'string' && (u.startsWith('data:') || u.startsWith('http://') || u.startsWith('https://'));
  const rp = n => 'Rp' + Number(n || 0).toLocaleString('id-ID');
  const tgl = t => new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  const hari = t => new Date(t).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
  const jam = t => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');
  const dur = ms => {
    ms = Math.abs(ms);
    const d = Math.floor(ms / D), h = Math.floor(ms % D / H), m = Math.round(ms % H / 6e4);
    if (d) return d + ' hari' + (h ? ' ' + h + ' jam' : '');
    if (h) return h + ' jam' + (m && h < 3 ? ' ' + m + ' mnt' : '');
    return Math.max(m, 1) + ' menit';
  };
  const addM = (t, m) => { const d = new Date(t); d.setMonth(d.getMonth() + m); return d.getTime(); };
  const sod = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const per = (t, b) => {
    const f = x => new Date(x).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
    return f(t) + ' – ' + f(addM(t, b) - D);
  };
  const iso = t => {
    const d = new Date(t), p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  };
  const hm = t => {
    const d = new Date(t), p = n => String(n).padStart(2, '0');
    return p(d.getHours()) + ':' + p(d.getMinutes());
  };
  const wa = (hp, txt) => 'https://wa.me/62' + String(hp).replace(/\D/g, '').replace(/^0/, '') + '?text=' + encodeURIComponent(txt);
  const uidGen = pfx => pfx + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  const P = {
    home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    tool: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z',
    door: 'M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M3 21h18M15 12h.01',
    wallet: 'M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l12-3v3M16 13.5h2',
    dots: 'M5 12h.01M12 12h.01M19 12h.01',
    plus: 'M12 5v14M5 12h14',
    bell: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',
    chat: 'M4 5h16v11H8l-4 4z',
    moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
    clock: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
    check: 'M5 12l5 5 9-10',
    dl: 'M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2'
  };
  const ic = (n, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${n === 'dots' ? 3.2 : 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;

  const CH = {
    'Diterima': 'c1', 'Dijadwalkan': 'c2', 'Selesai': 'c3',
    'Belum bayar': 'c4', 'Menunggu konfirmasi': 'c2', 'Lunas': 'c3',
    'Terisi': 'c3', 'Kosong': 'c0',
    'Pulang telat': 'c1', 'Pulang kampung': 'c2'
  };
  const chip = s => `<span class="chip ${CH[s] || 'c0'}">${esc(s)}</span>`;
  const empty = m => `<div class="empty">${m}</div>`;

  const SAMPLE = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420" viewBox="0 0 300 420">' +
    '<rect width="300" height="420" fill="#fff"/><rect width="300" height="70" fill="#1F4A80"/>' +
    '<g font-family="sans-serif"><text x="20" y="44" font-size="20" fill="#fff" font-weight="bold">Transfer Berhasil</text>' +
    '<text x="20" y="120" font-size="13" fill="#555">Penerima</text>' +
    '<text x="20" y="142" font-size="16" fill="#111">Tantri - The Hanna Kost</text>' +
    '<text x="20" y="190" font-size="13" fill="#555">Nominal</text>' +
    '<text x="20" y="214" font-size="22" fill="#111" font-weight="bold">Rp4.500.000</text>' +
    '<text x="20" y="262" font-size="13" fill="#555">Berita</text>' +
    '<text x="20" y="284" font-size="16" fill="#111">Sewa Kamar A-01</text>' +
    '<text x="20" y="390" font-size="12" fill="#999">Contoh bukti transfer (data demo)</text></g></svg>'
  );

  function seed() {
    const t = Date.now();
    const at = (d, h) => { const x = new Date(t + d * D); x.setHours(h, 0, 0, 0); return x.getTime(); };
    const ago = h => t - h * H;
    const penghuni = [
      ['p1', 'Trixie'], ['p2', 'Jasmine Ruhmoatih'], ['p3', 'Nadia Putri'],
      ['p4', 'Dimas Arya'], ['p5', 'Salsa Nabila'], ['p6', 'Fikri Hamdan'],
      ['p7', 'Laras Ayu'], ['p8', 'Bima Sakti'], ['p9', 'Rani Maharani'], ['p10', 'Yoga Pratama']
    ].map(([id, nama], i) => ({ id, nama, hp: (i < 9 ? '08130000000' : '0813000000') + (i + 1), pw: 'kos123' }));

    const kamar = [
      ['A-01', 'AC + KM Dalam', 1500000, 'p1'], ['A-02', 'AC + KM Dalam', 1500000, 'p2'],
      ['A-03', 'Kipas + KM Luar', 1200000, 'p9'], ['A-04', 'AC + KM Luar', 1350000, 'p3'],
      ['A-05', 'Kipas + KM Luar', 1200000, 'p10'], ['B-01', 'AC + KM Dalam', 1500000, 'p4'],
      ['B-02', 'AC + KM Dalam', 1500000, 'p5'], ['B-03', 'Kipas + KM Dalam', 1300000, 'p6'],
      ['B-04', 'AC + KM Luar', 1350000, 'p7'], ['B-05', 'AC + KM Dalam', 1500000, 'p8']
    ].map(([no, fas, harga, pid]) => ({ no, fas, harga, pid }));

    const K = (id, no, pid, kat, des, dil, o = {}) => ({
      id, no, pid, kat, des, foto: null, status: 'Diterima', dil,
      jp: null, jadwal: null, sel: null, wa: false, waAt: null, ...o
    });
    const soon = Math.ceil((t + 2 * H) / H) * H;
    const keluhan = [
      K('k1', 'A-02', 'p2', 'Air', 'Keran kamar mandi bocor', ago(8)),
      K('k2', 'B-05', 'p8', 'AC', 'AC tidak dingin sejak kemarin malam', ago(27)),
      K('k3', 'B-02', 'p5', 'Listrik', 'Stopkontak dekat meja tidak ada arus', ago(30)),
      K('k4', 'A-04', 'p3', 'Toilet', 'Flush toilet macet, air terus mengalir', ago(20), { status: 'Dijadwalkan', jp: ago(18), waAt: ago(18), jadwal: at(1, 10), wa: true }),
      K('k5', 'A-01', 'p1', 'Kunci/smart lock', 'Smart lock sering error saat dibuka', ago(5), { status: 'Dijadwalkan', jp: ago(4), waAt: ago(4), jadwal: soon, wa: true }),
      K('k6', 'B-01', 'p4', 'Listrik', 'Lampu kamar mati', ago(240), { status: 'Selesai', jp: ago(238), waAt: ago(238), jadwal: ago(226), sel: ago(222), wa: true }),
      K('k7', 'A-02', 'p2', 'AC', 'AC meneteskan air ke lantai', ago(360), { status: 'Selesai', jp: ago(355), waAt: ago(355), jadwal: ago(316), sel: ago(312), wa: true }),
      K('k8', 'B-03', 'p6', 'Air', 'Air kamar mandi kecil', ago(170), { status: 'Selesai', jp: ago(160), waAt: ago(160), jadwal: ago(142), sel: ago(140), wa: true }),
      K('k9', 'B-04', 'p7', 'Lainnya', 'Engsel pintu lemari lepas', ago(120), { status: 'Selesai', jp: ago(116), waAt: ago(116), jadwal: ago(84), sel: ago(82), wa: true })
    ];

    const plan = {
      p1: ['Menunggu konfirmasi', 4], p2: ['Belum bayar', 5], p3: ['Lunas', -20],
      p4: ['Belum bayar', 2], p5: ['Lunas', -35], p6: ['Belum bayar', -2],
      p7: [null, 10], p8: ['Lunas', -50], p9: ['Lunas', -10], p10: ['Belum bayar', 1]
    };
    const jb = [], tagihan = [];
    penghuni.forEach(p => {
      const k = kamar.find(x => x.pid === p.id);
      const [st, dd] = plan[p.id];
      const mulai = at(dd, 0);
      const nom = k.harga * 3;
      if (st) {
        tagihan.push({
          id: 't' + p.id, pid: p.id, mulai, bulan: 3, nom, status: st,
          bukti: st === 'Menunggu konfirmasi' ? SAMPLE : null,
          bayar: st === 'Lunas' ? mulai - 3 * D : null,
          auto: false, tolak: null, ingat: null
        });
      }
      jb.push({ pid: p.id, nom, bulan: 3, berikut: st ? addM(mulai, 3) : mulai });
    });

    return {
      v: 1, seq: 100,
      users: {
        pemilik: { nama: 'Ibu Tantri', hp: '087751414853', email: 'tantri@hannakost.id', pw: 'kos123' },
        penjaga: { nama: 'Pak Endra', hp: '088215027946', pw: 'kos123' }
      },
      penghuni, kamar, keluhan, tagihan, jb,
      target: { 'AC': 72, 'Toilet': 24, 'Listrik': 24, 'Air': 24, 'Kunci/smart lock': 12, 'Lainnya': 72 },
      telat: [
        { id: 'l1', pid: 'p2', jenis: 'Pulang telat', tgl: at(0, 0), jam: '23:30', sampai: null, cat: 'Kerja kelompok di kampus', dibuat: ago(2) },
        { id: 'l2', pid: 'p4', jenis: 'Pulang kampung', tgl: at(2, 0), jam: '', sampai: at(5, 0), cat: 'Acara keluarga di Kediri', dibuat: ago(20) }
      ],
      rawat: [
        { id: 'r1', nama: 'Servis AC semua kamar', kat: 'AC', no: '', tiap: 3, berikut: at(12, 9), last: addM(at(12, 9), -3) },
        { id: 'r2', nama: 'Cek baterai smart lock', kat: 'Kunci/smart lock', no: '', tiap: 1, berikut: at(4, 9), last: addM(at(4, 9), -1) },
        { id: 'r3', nama: 'Kuras tandon air', kat: 'Air', no: '', tiap: 6, berikut: at(40, 9), last: addM(at(40, 9), -6) },
        { id: 'r4', nama: 'Cek flush & saluran toilet', kat: 'Toilet', no: 'A-04', tiap: 6, berikut: at(-1, 9), last: addM(at(-1, 9), -6) }
      ],
      rawatLog: [
        { id: 'rl1', nama: 'Servis AC semua kamar', kat: 'AC', no: '', ts: addM(at(12, 9), -3) },
        { id: 'rl2', nama: 'Cek baterai smart lock', kat: 'Kunci/smart lock', no: '', ts: addM(at(4, 9), -1) },
        { id: 'rl3', nama: 'Kuras tandon air', kat: 'Air', no: '', ts: addM(at(40, 9), -6) }
      ],
      pesan: [],
      sess: null
    };
  }

  let S = null;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!S || S.v !== 1) S = seed();
  if (!S.rawatLog) S.rawatLog = [];
  if (S.users.penjaga.hp === '082222222222') S.users.penjaga.hp = '088215027946';
  if (S.users.pemilik.hp === '081111111111') S.users.pemilik.hp = '087751414853';
  S.rawat.forEach(r => { if (!r.kat) r.kat = 'Lainnya'; if (r.no == null) r.no = ''; });

  const saveSess = () => {
    try { localStorage.setItem(SESS_KEY, JSON.stringify(S.sess || null)); } catch (e) {}
  };
  const loadSess = () => {
    try { return JSON.parse(localStorage.getItem(SESS_KEY)); } catch (e) { return null; }
  };
  const save = () => {
    saveSess();
    if (!DB.isCloud()) {
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    }
  };

  let cloudReady = false;
  let cloudErr = '';
  const fresh = () => ({ tab: '', sub: null, draft: null, f: {}, q: {}, lap: { kat: '', des: '', foto: null }, tl: { jenis: 'Pulang telat' }, lrole: 'pemilik', lid: '', lerr: '' });
  let U = fresh();

  const kel = id => S.keluhan.find(k => k.id === id);
  const penh = id => S.penghuni.find(p => p.id === id);
  const kamarOf = pid => S.kamar.find(k => k.pid === pid);
  const nama = pid => (penh(pid) || { nama: '-' }).nama;
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;

  const sisaH = t => Math.round((sod(t.mulai) - sod(Date.now())) / D);
  const hLabel = t => {
    if (t.status !== 'Belum bayar') return null;
    const n = sisaH(t);
    return n < 0 ? 'Lewat' : n === 0 ? 'Hari ini' : n <= 3 ? 'H-' + n : null;
  };
  const hChip = t => {
    const h = hLabel(t);
    return h ? `<span class="chip ${h === 'Lewat' || h === 'Hari ini' ? 'c4' : 'c1'}">${h}</span>` : '';
  };
  const rawatSt = r => {
    const s = r.berikut - Date.now();
    return s < 0 ? ['Terlambat', 'c4'] : s < 7 * D ? ['Segera', 'c2'] : ['Terjadwal', 'c3'];
  };
  const lokasi = no => no ? 'Kamar ' + no : 'Semua kamar';

  function autoTagihan() {
    let ch = 0;
    const addedTg = [];
    const updatedJb = [];
    S.jb.forEach(j => {
      if (!kamarOf(j.pid)) return;
      let g = 0, touched = false;
      while (Date.now() >= j.berikut - 14 * D && g++ < 4) {
        if (!S.tagihan.some(t => t.pid === j.pid && t.mulai === j.berikut)) {
          const nt = {
            id: uidGen('t'), pid: j.pid, mulai: j.berikut, bulan: j.bulan,
            nom: j.nom, status: 'Belum bayar', bukti: null, bayar: null,
            auto: true, tolak: null, ingat: null
          };
          S.tagihan.push(nt);
          addedTg.push(nt);
          ch = 1;
        }
        j.berikut = addM(j.berikut, j.bulan);
        touched = true;
      }
      if (touched) updatedJb.push(j);
    });
    if (ch) {
      save();
      if (DB.isCloud() && cloudReady) {
        Promise.all([
          ...addedTg.map(t => DB.upsertTagihan(t)),
          ...updatedJb.map(j => DB.upsertJb(j))
        ]).catch(e => console.warn('Sync autoTagihan:', e.message));
      }
    }
  }

  async function syncFromCloud(silent = false) {
    if (!DB.isCloud()) return;
    try {
      const data = await DB.loadAll(SAMPLE);
      if (data) {
        const currentSess = S.sess || loadSess();
        S = { ...data, sess: currentSess };
        cloudReady = true;
        cloudErr = '';
        autoTagihan();
        render();
      }
    } catch (e) {
      cloudErr = e.message || 'Gagal terhubung ke Supabase';
      if (!silent) toast('Gagal memuat data Supabase: ' + cloudErr);
      render();
    }
  }

  /* ===== Rentang waktu penyelesaian keluhan ===== */
  function rg(k) {
    const tgt = (S.target[k.kat] || 72) * H;
    const now = Date.now();
    const end = k.sel || now;
    const d = end - k.dil;
    const batas = k.dil + tgt;
    let st;
    if (k.sel) st = d <= tgt ? 'ok' : 'late';
    else st = now > batas ? 'late' : (batas - now < tgt * 0.3 ? 'warn' : 'run');
    return { tgt, d, batas, st };
  }

  function wb(k) {
    const r = rg(k), now = Date.now();
    let t;
    if (k.sel) t = `Selesai dalam ${dur(r.d)} · ` + (r.st === 'ok' ? 'tepat waktu' : 'lewat ' + dur(r.d - r.tgt) + ' dari target');
    else if (r.st === 'late') t = `Berjalan ${dur(r.d)} · lewat target ${dur(now - r.batas)}`;
    else t = `Berjalan ${dur(r.d)} · sisa ${dur(r.batas - now)} dari target ${dur(r.tgt)}`;
    return `<div class="wt ${r.st}">${ic('clock', 14)}<span>${t}</span></div>`;
  }

  function timeline(k) {
    const r = rg(k);
    const steps = [
      ['Dilaporkan', k.dil, ''],
      ['Dijadwalkan', k.jp, k.jp ? 'Waktu respon ' + dur(k.jp - k.dil) : ''],
      ['Selesai', k.sel, k.sel && k.jp ? 'Waktu perbaikan ' + dur(k.sel - k.jp) : '']
    ];
    return `<div class="card"><ol class="tl">${steps.map(([n, t, x]) =>
      `<li class="${t ? 'done' : ''}"><b>${n}</b><span class="sm">${t ? hari(t) + ' · ' + jam(t) : 'Belum'}</span>${x ? `<span class="dur">${x}</span>` : ''}</li>`
    ).join('')}</ol>
    <div class="row0 mt"><span class="sm">Target ${esc(k.kat)}: ${dur(r.tgt)}</span><span class="sm b">${k.sel ? 'Total ' + dur(r.d) : 'Berjalan ' + dur(r.d)}</span></div>
    <div class="bar mt"><span class="${r.st === 'late' ? 'late' : ''}" style="width:${Math.min(100, r.d / r.tgt * 100)}%"></span></div>${wb(k)}
    ${k.sel ? '' : `<p class="sm mt">Batas target selesai: ${hari(r.batas)} · ${jam(r.batas)}</p>`}</div>`;
  }

  function statWaktu() {
    const sel = S.keluhan.filter(k => k.sel), jp = S.keluhan.filter(k => k.jp);
    const tot = avg(sel.map(k => k.sel - k.dil));
    const resp = avg(jp.map(k => k.jp - k.dil));
    const on = sel.length ? Math.round(sel.filter(k => rg(k).st === 'ok').length / sel.length * 100) : 0;
    const lewat = S.keluhan.filter(k => !k.sel && rg(k).st === 'late').length;
    const rows = KAT.map(c => {
      const a = sel.filter(k => k.kat === c);
      if (!a.length) return '';
      const v = avg(a.map(k => k.sel - k.dil)), t = S.target[c] * H;
      return `<div class="kr"><div class="row0"><b class="sm" style="color:var(--ink)">${esc(c)}</b><span class="sm">rata-rata ${dur(v)} / target ${dur(t)}</span></div><div class="bar"><span class="${v > t ? 'late' : ''}" style="width:${Math.min(100, v / t * 100)}%"></span></div></div>`;
    }).join('');
    return `<h3 class="sec">Rentang Waktu Penyelesaian</h3><div class="card"><div class="m3">
      <div><span class="big">${sel.length ? dur(tot) : '–'}</span><span class="sm">rata-rata lapor sampai selesai</span></div>
      <div><span class="big">${jp.length ? dur(resp) : '–'}</span><span class="sm">rata-rata waktu respon</span></div>
      <div><span class="big">${sel.length ? on + '%' : '–'}</span><span class="sm">selesai tepat waktu</span></div></div>
      ${lewat ? `<div class="wt late">${ic('clock', 14)}<span>${lewat} keluhan aktif sudah lewat target</span></div>` : ''}
      ${rows}<button class="lnk" data-act="goTab" data-t="lainnya">Atur target waktu per kategori ›</button></div>`;
  }

  function houseSvg() {
    const lit = new Set(S.kamar.filter(k => k.pid).map(k => k.no));
    const rows = ['A', 'B'];
    const win = rows.map((r, ri) => [1, 2, 3, 4, 5].map(i => {
      const no = r + '-0' + i, x = 58 + (i - 1) * 50, y = ri ? 116 : 76, on = lit.has(no);
      return `<rect x="${x}" y="${y}" width="34" height="26" rx="4" fill="${on ? '#FFD43B' : '#F3D3A6'}"/><rect x="${x}" y="${y + 20}" width="34" height="6" rx="2" fill="${on ? '#F0B400' : '#E6BE88'}"/>`;
    }).join('')).join('');
    return `<svg viewBox="0 0 340 196" role="img" aria-label="Ilustrasi rumah kos dengan 10 kamar">
      <rect x="0" y="178" width="340" height="18" rx="9" fill="#C95E00"/>
      <polygon points="24,66 170,8 316,66" fill="#8A3A00"/><polygon points="24,66 170,8 170,20 44,66" fill="#A84800"/>
      <rect x="128" y="34" width="84" height="18" rx="9" fill="#FFF5DC"/><text x="170" y="47" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-size="9" font-weight="800" fill="#8A3A00">THE HANNA KOST</text>
      <rect x="40" y="62" width="260" height="118" fill="#FFF5DC"/><rect x="40" y="62" width="260" height="6" fill="#F3DDB0"/><rect x="40" y="108" width="260" height="3" fill="#F3DDB0"/>
      ${win}
      <rect x="156" y="148" width="28" height="32" rx="4" fill="#8A3A00"/><circle cx="178" cy="165" r="2" fill="#FFD43B"/>
      <circle cx="30" cy="172" r="14" fill="#3F8F4E"/><circle cx="46" cy="176" r="10" fill="#55A862"/><circle cx="310" cy="172" r="14" fill="#3F8F4E"/><circle cx="294" cy="176" r="10" fill="#55A862"/>
    </svg>`;
  }

  const TABS = {
    pemilik: [
      { id: 'beranda', l: 'Beranda', i: 'home' },
      { id: 'keluhan', l: 'Keluhan', i: 'tool' },
      { id: 'kamar', l: 'Kamar', i: 'door' },
      { id: 'tagihan', l: 'Tagihan', i: 'wallet' },
      { id: 'lainnya', l: 'Lainnya', i: 'dots' }
    ],
    penghuni: [
      { id: 'beranda', l: 'Kamar', i: 'home' },
      { id: 'lapor', l: 'Lapor', i: 'plus' },
      { id: 'keluhan', l: 'Keluhan', i: 'tool' },
      { id: 'tagihan', l: 'Tagihan', i: 'wallet' },
      { id: 'lainnya', l: 'Lainnya', i: 'bell' }
    ],
    penjaga: [
      { id: 'tugas', l: 'Tugas', i: 'tool' },
      { id: 'wa', l: 'Pesan WA', i: 'chat' },
      { id: 'telat', l: 'Pulang telat', i: 'moon' }
    ]
  };

  function tabBadge(role, tabId) {
    if (role === 'pemilik') {
      if (tabId === 'keluhan') return S.keluhan.filter(k => k.status === 'Diterima').length;
      if (tabId === 'tagihan') return S.tagihan.filter(t => t.status !== 'Lunas' && penh(t.pid)).length;
    }
    if (role === 'penjaga' && tabId === 'tugas') {
      return S.keluhan.filter(k => k.status === 'Dijadwalkan').length;
    }
    if (role === 'penghuni' && tabId === 'tagihan') {
      return S.tagihan.filter(t => t.pid === S.sess.uid && t.status === 'Belum bayar').length;
    }
    return 0;
  }

  function render(restoreSearchKey) {
    const app = $('#app');
    if (!S.sess) {
      app.className = 'app';
      app.innerHTML = U.started ? vLogin() : vCover();
      return;
    }
    const r = S.sess.role;
    const tabs = TABS[r];
    if (!tabs.some(t => t.id === U.tab)) U.tab = tabs[0].id;
    if (r === 'penghuni' && !penh(S.sess.uid)) {
      S.sess = null;
      save();
      return render();
    }
    app.className = 'app r-' + r;
    const activeTab = tabs.find(t => t.id === U.tab);
    app.innerHTML = `<div class="shell">
      ${sidebar(r, tabs)}
      <div class="workspace">
        ${header(activeTab ? activeTab.l : 'KosKita')}
        <main>${V[r][U.tab]()}</main>
      </div>
    </div>
    <nav class="bn">${tabs.map(t => `<button class="nb ${t.id === U.tab ? 'on' : ''}" data-act="tab" data-t="${t.id}"><i>${ic(t.i, 21)}</i>${t.l}</button>`).join('')}</nav>`;

    if (restoreSearchKey) {
      const inp = document.querySelector(`[data-q="${restoreSearchKey}"]`);
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    }
  }

  function sidebar(r, tabs) {
    const userName = r === 'penghuni' ? me().nama : S.users[r].nama;
    const roleLabel = r[0].toUpperCase() + r.slice(1);
    let prop = 'The Hanna Kost';
    if (r === 'penghuni') {
      const k = kamarOf(S.sess.uid);
      if (k) prop = 'Kamar ' + k.no + ' · The Hanna Kost';
    }
    return `<aside class="sidebar">
      <div class="sb-head">
        <div class="logo"><span class="lg">${ic('home', 19)}</span><b>Kos<em>Kita</em></b></div>
        <div class="sb-prop">${esc(prop)}</div>
      </div>
      <nav class="sb-nav" aria-label="Navigasi utama">
        ${tabs.map(t => {
          const b = tabBadge(r, t.id);
          return `<button class="snb ${t.id === U.tab ? 'on' : ''}" data-act="tab" data-t="${t.id}">${ic(t.i, 19)}<span>${t.l}</span>${b ? `<span class="badge">${b}</span>` : ''}</button>`;
        }).join('')}
      </nav>
      <div class="sb-foot">
        <div class="sb-user">
          <span class="ava" style="width:36px;height:36px">${ic('user', 18)}</span>
          <div style="min-width:0"><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(userName)}</b><span>${roleLabel}</span></div>
        </div>
        <button class="btn s o" style="width:100%" data-act="menu">Akun &amp; Pengaturan</button>
      </div>
    </aside>`;
  }

  function header(pageTitle) {
    const r = S.sess.role;
    let pill = 'The Hanna Kost · Pemilik';
    if (r === 'penjaga') pill = 'The Hanna Kost · Penjaga';
    if (r === 'penghuni') {
      const k = kamarOf(S.sess.uid);
      pill = (k ? 'Kamar ' + k.no + ' · ' : '') + 'The Hanna Kost';
    }
    return `<header class="top">
      <div class="top-left">
        <div class="logo"><span class="lg">${ic('home', 17)}</span><b>Kos<em>Kita</em></b></div>
        <h2 class="top-title">${esc(pageTitle)}</h2>
      </div>
      <div class="top-right">
        <div class="pill">${esc(pill)}</div>
        <button class="ava" data-act="menu" aria-label="Akun">${ic('user', 20)}</button>
      </div>
    </header>`;
  }

  function vCover() {
    return `<div class="cover"><div class="cv-wrap">
      <div class="cv-nav cv-in">
        <div>
          <h1 class="cv-brand">kos<em>kita</em></h1>
          <div class="cv-sub">THE HANNA KOST</div>
        </div>
        <button class="cv-go" style="min-height:44px;padding:0 22px;font-size:14px" data-act="start">Masuk Aplikasi</button>
      </div>
      <div class="cv-grid">
        <div class="cv-in" style="animation-delay:.08s">
          <h2 class="cv-h">Ruang nyaman.<br>Urusan tenang.</h2>
          <p class="cv-p">Satu tempat untuk mengelola kos, melaporkan kerusakan, dan mengurus pembayaran.</p>
          <div class="cv-card">
            <small>TERHUBUNG DALAM SATU RUMAH</small>
            <b>${S.kamar.length} kamar, banyak cerita.</b>
            <p>Pemilik, penghuni, dan penjaga saling terhubung. Lebih tertata, lebih saling menjaga.</p>
          </div>
          <div class="cv-actions">
            <button class="cv-go" data-act="start">Mulai Sekarang</button>
          </div>
        </div>
        <div class="cv-art cv-in" style="animation-delay:.16s">
          ${houseSvg()}
        </div>
      </div>
      <div class="cv-foot"><span>KosKita Web · The Hanna Kost</span><span>Kelompok 9</span></div>
    </div></div>`;
  }

  function vLogin() {
    const r = U.lrole;
    const DEMO = [
      ['pemilik', 'Pemilik · Ibu Tantri', '087751414853'],
      ['penjaga', 'Penjaga · Pak Endra', '088215027946'],
      ['penghuni', 'Penghuni · Jasmine (A-02)', '081300000002']
    ];
    return `<div class="login-page">
      <div class="login-side">
        <div>
          <div class="cv-brand">kos<em>kita</em></div>
          <div class="cv-sub">THE HANNA KOST</div>
          <h2>Ruang nyaman.<br>Urusan tenang.</h2>
          <p>Kelola kamar, jadwalkan perbaikan, pantau rentang waktu penyelesaian, dan konfirmasi pembayaran dalam satu tampilan web.</p>
          <div class="cv-art">${houseSvg()}</div>
        </div>
        <div class="cv-sub" style="margin-top:20px">KosKita · Kelompok 9</div>
      </div>
      <div class="login-main">
        <div class="login-card">
          <button class="back" data-act="cover" style="font-size:14px">‹ Kembali ke halaman depan</button>
          <div class="logo xl"><span class="lg">${ic('home', 24)}</span><b>Kos<em>Kita</em></b></div>
          <h1 class="hero">Masuk ke akun Anda</h1>
          <p class="sm" style="font-size:13.5px">Pilih peran lalu masukkan nomor HP atau email terdaftar.</p>
          <form id="fLogin">
            <label class="f">Masuk sebagai</label>
            <div class="roles">${[['pemilik', 'Pemilik'], ['penjaga', 'Penjaga'], ['penghuni', 'Penghuni']].map(([v, l]) => `<button type="button" class="fc2 ${r === v ? 'on' : ''}" data-act="role" data-r="${v}">${l}</button>`).join('')}</div>
            <label class="f" for="lid">Nomor HP atau email</label>
            <input class="in" id="lid" name="ident" autocomplete="username" value="${esc(U.lid)}" placeholder="08xxxxxxxxxx">
            <label class="f" for="lpw">Kata sandi</label>
            <input class="in" id="lpw" name="pw" type="password" autocomplete="current-password">
            <div class="err" role="alert">${esc(U.lerr)}</div>
            <button class="btn blk mt">Masuk</button>
          </form>
          <div class="demo">
            <b>Akun contoh</b> · kata sandi <b>kos123</b> (klik untuk mengisi)
            ${DEMO.map(([rr, l, id]) => `<button class="dm" data-act="demo" data-r="${rr}" data-id="${id}"><span>${l}</span><span>${id}</span></button>`).join('')}
          </div>
        </div>
      </div>
    </div>`;
  }

  /* ===== PEMILIK ===== */
  function pBeranda() {
    const n = S.kamar.length;
    const isi = S.kamar.filter(k => k.pid).length;
    const cnt = s => S.keluhan.filter(k => k.status === s).length;
    const dekat = S.keluhan.filter(k => k.status === 'Dijadwalkan').sort((a, b) => a.jadwal - b.jadwal).slice(0, 3);
    autoTagihan();
    const belum = S.tagihan.filter(t => t.status !== 'Lunas' && penh(t.pid)).sort((a, b) => a.mulai - b.mulai);
    const baru = cnt('Diterima');
    const sg = S.rawat.filter(r => r.berikut - Date.now() < 7 * D).sort((a, b) => a.berikut - b.berikut);

    return `<div class="page-head">
      <div><h1 class="hi">Halo, ${esc(S.users.pemilik.nama)}</h1><div class="sm">Ringkasan operasional The Hanna Kost · ${n} kamar</div></div>
      <button class="btn s" data-act="goKel" data-f="Diterima">${ic('tool', 15)} Kelola Keluhan</button>
    </div>

    <div class="tiles kpi-4">
      <div class="tile"><b>Kamar Terisi</b><span class="n">${isi}</span><span class="sm">dari ${n} kamar</span></div>
      <div class="tile"><b>Kamar Kosong</b><span class="n ink">${n - isi}</span><span class="sm">dari ${n} kamar</span></div>
      <div class="tile white"><b>Keluhan Aktif</b><span class="n">${baru + cnt('Dijadwalkan')}</span><span class="sm">${baru} baru · ${cnt('Dijadwalkan')} terjadwal</span></div>
      <div class="tile white"><b>Belum Lunas</b><span class="n red">${belum.length}</span><span class="sm">tagihan aktif</span></div>
    </div>

    ${baru ? `<div class="banner"><div><b>${baru} keluhan baru belum dijadwalkan</b><div class="sm">Segera jadwalkan perbaikan agar sesuai target waktu</div></div><button class="btn s" data-act="goKel" data-f="Diterima">Jadwalkan</button></div>` : ''}

    <div class="dash-grid mt2">
      <div>
        <h3 class="sec sec-top">Keluhan per Status</h3>
        <div class="st3">${['Diterima', 'Dijadwalkan', 'Selesai'].map(s => `<button class="stc" data-act="goKel" data-f="${s}">${chip(s)}<span class="n n-${s}">${cnt(s)}</span></button>`).join('')}</div>
        ${statWaktu()}
      </div>
      <div>
        <h3 class="sec sec-top">Perbaikan Terdekat</h3>
        ${dekat.length ? dekat.map(k => `<div class="card kc" data-act="openKel" data-id="${k.id}"><span class="dot">${ic('tool', 16)}</span><div><h4>Kamar ${esc(k.no)} · ${esc(k.kat)}</h4><p>${esc(k.des)}</p><p class="or b">${hari(k.jadwal)} · ${jam(k.jadwal)}</p><div class="row" style="justify-content:flex-end">${chip(k.status)}</div></div></div>`).join('') : empty('Belum ada perbaikan terjadwal.')}

        ${sg.length ? `<h3 class="sec">Pengingat Pemeliharaan</h3><div class="card">${sg.map(r => {
          const [l, c] = rawatSt(r);
          return `<div class="li"><div><b class="h4">${esc(r.nama)}</b><div class="sm">${esc(r.kat)} · ${esc(lokasi(r.no))} · ${hari(r.berikut)}</div></div><span class="chip ${c}">${l}</span></div>`;
        }).join('')}<button class="lnk" data-act="goTab" data-t="lainnya">Kelola pemeliharaan ›</button></div>` : ''}

        <h3 class="sec">Penghuni Belum Lunas</h3>
        ${belum.length ? `<div class="card">${belum.map(t => `<div class="li"><div><b class="h4">${esc(nama(t.pid))}</b><div class="sm">Kamar ${esc((kamarOf(t.pid) || {}).no || '-')} · jatuh tempo ${tgl(t.mulai)}</div></div>${chip(t.status)}</div>`).join('')}<button class="lnk" data-act="goTab" data-t="tagihan">Buka tagihan ›</button></div>` : empty('Semua penghuni sudah lunas.')}
      </div>
    </div>`;
  }

  function pKeluhan() {
    if (U.sub) return pDetail(U.sub);
    const f = U.f.kel || 'Semua', rng = U.f.rng || 'all', q = (U.q.keluhan || '').trim().toLowerCase();
    const limits = { '4h': 4 * H, '24h': 24 * H, '48h': 48 * H, '7d': 7 * D };
    const now = Date.now();
    const a = S.keluhan.filter(k => {
      if (f !== 'Semua' && k.status !== f) return false;
      if (limits[rng] && (now - k.dil) > limits[rng]) return false;
      if (!q) return true;
      return (k.no + ' ' + k.kat + ' ' + k.des + ' ' + nama(k.pid)).toLowerCase().includes(q);
    }).sort((x, y) => y.dil - x.dil);

    return `<div class="page-head">
      <div><h1 class="t">Kelola Keluhan</h1><div class="sm">${a.length} keluhan ditampilkan</div></div>
    </div>
    <div class="toolbar">
      <div class="fchips">${['Semua', 'Diterima', 'Dijadwalkan', 'Selesai'].map(s => `<button class="fc ${s === f ? 'on' : ''}" data-act="fKel" data-f="${s}">${s}</button>`).join('')}</div>
      <div class="toolbar-r">
        <input class="search-in" type="search" data-q="keluhan" value="${esc(U.q.keluhan || '')}" placeholder="Cari kamar, kategori, penghuni..." aria-label="Cari keluhan">
        <div class="sortr"><span class="sm">Waktu:</span><select class="in" data-ch="rng" aria-label="Filter rentang waktu">${[['all', 'Semua waktu'], ['4h', '4 jam terakhir'], ['24h', '24 jam terakhir'], ['48h', '48 jam terakhir'], ['7d', '7 hari terakhir']].map(([v, l]) => `<option value="${v}" ${v === rng ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      </div>
    </div>
    ${a.length ? `<div class="grid-2">${a.map(k => {
      const b = k.status === 'Diterima' ? 'Jadwalkan' : k.status === 'Dijadwalkan' ? 'Ubah Status' : 'Detail';
      return `<div class="card kc" data-act="openKel" data-id="${k.id}"><span class="dot">${ic('tool', 16)}</span><div><h4>Kamar ${esc(k.no)} · ${esc(k.kat)}</h4><p>${esc(k.des)}</p><p>${k.status === 'Dijadwalkan' ? 'Jadwal: ' + tgl(k.jadwal) + ' · ' + jam(k.jadwal) : k.sel ? 'Selesai ' + tgl(k.sel) : 'Dilaporkan ' + tgl(k.dil) + ' · ' + jam(k.dil)}</p>${wb(k)}<div class="row">${chip(k.status)}<span class="btn s">${b}</span></div></div></div>`;
    }).join('')}</div>` : empty('Tidak ada keluhan di rentang waktu ini.')}`;
  }

  function waTugas(k) {
    const r = rg(k);
    return `Halo ${S.users.penjaga.nama}, ada tugas perbaikan:\n• Kamar: ${k.no}\n• Kerusakan: ${k.kat} – ${k.des}\n• Jadwal: ${hari(k.jadwal)} pukul ${jam(k.jadwal)}\n• Target selesai: ${hari(r.batas)} ${jam(r.batas)}\nLihat halaman tugas: ${location.href.split('#')[0]}`;
  }

  function pDetail(id) {
    const k = kel(id);
    if (!k) { U.sub = null; return pKeluhan(); }
    if (!U.draft || U.draft.id !== id) {
      U.draft = { id, status: k.status, tg: k.jadwal ? iso(k.jadwal) : '', jm: k.jadwal ? hm(k.jadwal) : '10:00' };
    }
    const d = U.draft;
    const foto = k.foto ? (isImgUrl(k.foto) ? `<img class="foto" src="${esc(k.foto)}" alt="Foto kerusakan">` : `<p class="sm mt">Video terlampir: ${esc(k.foto.slice(6))}</p>`) : '';

    return `<button class="back" data-act="back">‹ Kembali ke Daftar Keluhan</button>
    <div class="detail-grid">
      <div>
        <div class="card">
          <div class="row0"><h4>Kamar ${esc(k.no)} · ${esc(nama(k.pid))}</h4>${chip(k.status)}</div>
          <p class="sm mt">Kategori: ${esc(k.kat)}</p>
          <p style="font-size:15px">${esc(k.des)}</p>
          ${foto || '<div class="row"><span class="ph">Tanpa foto</span></div>'}
          <p class="sm mt" style="text-align:right">Dilaporkan ${tgl(k.dil)} · ${jam(k.dil)}</p>
        </div>
        <h3 class="sec">Rentang Waktu Penyelesaian</h3>
        ${timeline(k)}
      </div>
      <div>
        <div class="card">
          <h3 class="sec sec-top">Jadwalkan Perbaikan</h3>
          <label class="f" for="tg">Tanggal Perbaikan</label>
          <input class="in" type="date" id="tg" data-d="tg" value="${d.tg}">
          <label class="f" for="jm">Jam Perbaikan</label>
          <input class="in" type="time" id="jm" data-d="jm" value="${d.jm}">
          <label class="f">Ubah Status</label>
          <div class="fchips">${['Diterima', 'Dijadwalkan', 'Selesai'].map(s => `<button class="fc2 ${d.status === s ? 'on' : ''}" data-act="dStat" data-s="${s}">${s}</button>`).join('')}</div>
          <div class="err" id="derr" role="alert"></div>
          <button class="btn blk mt" data-act="saveKel">Simpan Jadwal</button>
          ${k.status === 'Dijadwalkan' && k.jadwal
            ? `<a class="btn blk wa mt" href="${esc(wa(S.users.penjaga.hp, waTugas(k)))}" target="_blank" rel="noopener" data-act="sentWa" data-id="${k.id}">${ic('chat', 18)} Kirim ke WA ${esc(S.users.penjaga.nama)}</a>${k.wa ? `<p class="sm mt" style="text-align:center">Sudah dikirim ke ${esc(S.users.penjaga.nama)}${k.waAt ? ' · ' + tgl(k.waAt) + ' ' + jam(k.waAt) : ''}</p>` : ''}`
            : `<p class="sm mt">Setelah jadwal disimpan dengan status Dijadwalkan, tombol kirim tugas ke WA ${esc(S.users.penjaga.nama)} akan muncul.</p>`}
          <button class="btn blk o mt" data-act="back">Batal</button>
        </div>
      </div>
    </div>`;
  }

  function pKamar() {
    const n = S.kamar.length, isi = S.kamar.filter(k => k.pid).length;
    const f = U.f.km || 'Semua', q = (U.q.kamar || '').trim().toLowerCase();
    const list = S.kamar.slice().sort((a, b) => a.no.localeCompare(b.no)).filter(k => {
      const st = k.pid ? 'Terisi' : 'Kosong';
      if (f !== 'Semua' && st !== f) return false;
      if (!q) return true;
      const p = penh(k.pid);
      return (k.no + ' ' + k.fas + ' ' + (p ? p.nama : '')).toLowerCase().includes(q);
    });
    return `<div class="page-head">
      <div><h1 class="t">Data Kamar</h1><div class="sm">${n} kamar · ${isi} terisi · ${n - isi} kosong</div></div>
      <button class="btn s" data-act="editKamar" data-no="">+ Tambah Kamar</button>
    </div>
    <div class="toolbar">
      <div class="fchips">${['Semua', 'Terisi', 'Kosong'].map(s => `<button class="fc ${s === f ? 'on' : ''}" data-act="fKm" data-f="${s}">${s}</button>`).join('')}</div>
      <input class="search-in" type="search" data-q="kamar" value="${esc(U.q.kamar || '')}" placeholder="Cari nomor kamar, fasilitas, penghuni..." aria-label="Cari kamar">
    </div>
    ${list.length ? `<div class="grid-3">
      ${list.map(k => {
        const p = penh(k.pid);
        return `<div class="card">
          <div class="row0"><h4 style="font-size:17px">Kamar ${esc(k.no)}</h4>${chip(p ? 'Terisi' : 'Kosong')}</div>
          <p class="sm mt">${esc(k.fas)}</p>
          <p class="or b" style="font-size:16px;margin-top:8px">${rp(k.harga)} <span class="sm">/ bulan</span></p>
          <div class="row0" style="margin-top:auto;padding-top:12px;border-top:1px solid var(--line)">
            <span class="sm">Penghuni: <b style="color:var(--ink)">${p ? esc(p.nama) : '-'}</b></span>
            <button class="btn s o" data-act="editKamar" data-no="${esc(k.no)}">Ubah</button>
          </div>
        </div>`;
      }).join('')}
    </div>` : empty('Tidak ada kamar yang cocok.')}`;
  }

  function remText(t) {
    const k = kamarOf(t.pid) || {};
    return `Halo ${nama(t.pid)}, ini pengingat dari ${S.users.pemilik.nama} (The Hanna Kost). Tagihan sewa Kamar ${k.no || '-'} periode ${per(t.mulai, t.bulan)} sebesar ${rp(t.nom)} jatuh tempo ${hari(t.mulai)}. Silakan transfer lalu unggah bukti di aplikasi KosKita. Terima kasih.`;
  }

  function pTagihan() {
    autoTagihan();
    const f = U.f.tg || 'Semua', q = (U.q.tagihan || '').trim().toLowerCase(), now = Date.now();
    const ord = { 'Menunggu konfirmasi': 0, 'Belum bayar': 1, 'Lunas': 2 };
    const all = S.tagihan.filter(t => penh(t.pid));
    const cnt = s => all.filter(t => t.status === s).length;
    const a = all.filter(t => {
      if (f !== 'Semua' && t.status !== f) return false;
      if (!q) return true;
      const k = kamarOf(t.pid) || {};
      return (nama(t.pid) + ' ' + (k.no || '') + ' ' + per(t.mulai, t.bulan)).toLowerCase().includes(q);
    }).sort((x, y) => ord[x.status] - ord[y.status] || x.mulai - y.mulai);

    return `<div class="page-head">
      <div><h1 class="t">Tagihan &amp; Pembayaran</h1><div class="sm">Pantau pembayaran sewa dan konfirmasi bukti transfer penghuni</div></div>
      <button class="btn s xls" data-act="xlsTagihan">${ic('dl', 15)} Ekspor Excel</button>
    </div>
    <div class="st3 mb">
      <div class="stc">${chip('Belum bayar')}<span class="n red">${cnt('Belum bayar')}</span></div>
      <div class="stc">${chip('Menunggu konfirmasi')}<span class="n n-Dijadwalkan">${cnt('Menunggu konfirmasi')}</span></div>
      <div class="stc">${chip('Lunas')}<span class="n n-Selesai">${cnt('Lunas')}</span></div>
    </div>
    <div class="toolbar">
      <div class="fchips">${['Semua', 'Belum bayar', 'Menunggu konfirmasi', 'Lunas'].map(s => `<button class="fc ${s === f ? 'on' : ''}" data-act="fTg" data-f="${s}">${s === 'Menunggu konfirmasi' ? 'Menunggu' : s}</button>`).join('')}</div>
      <input class="search-in" type="search" data-q="tagihan" value="${esc(U.q.tagihan || '')}" placeholder="Cari penghuni, kamar, periode..." aria-label="Cari tagihan">
    </div>
    ${a.length ? `<div class="grid-2">${a.map(t => {
      const k = kamarOf(t.pid) || {}, late = t.status === 'Belum bayar' && t.mulai < now;
      let act = '';
      if (t.status === 'Belum bayar') act = `<a class="btn s wa" href="${esc(wa(penh(t.pid).hp, remText(t)))}" target="_blank" rel="noopener" data-act="remind" data-id="${t.id}">${ic('chat', 14)} Kirim pengingat WA</a>`;
      else if (t.status === 'Menunggu konfirmasi') act = `<button class="btn s" data-act="cekBukti" data-id="${t.id}">Lihat bukti &amp; konfirmasi</button>`;
      else act = `<span class="sm">Lunas${t.bayar ? ' · dibayar ' + tgl(t.bayar) : ''}</span>`;
      return `<div class="card">
        <div class="row0"><h4>${esc(nama(t.pid))}</h4><span style="display:flex;gap:6px">${hChip(t)}${chip(t.status)}</span></div>
        <p class="sm">Kamar ${esc(k.no || '-')} · Periode ${per(t.mulai, t.bulan)}</p>
        <div class="row0 mt"><span class="or b" style="font-size:17px">${rp(t.nom)}</span><span class="sm ${late ? 'red b' : ''}">${late ? 'Terlambat ' + dur(now - t.mulai) : 'Jatuh tempo ' + tgl(t.mulai)}</span></div>
        ${t.auto ? '<p class="sm">Dibuat otomatis dari jadwal pembayaran</p>' : ''}
        ${t.tolak ? `<p class="sm red">Bukti sebelumnya ditolak: ${esc(t.tolak)}</p>` : ''}
        ${t.ingat ? `<p class="sm">Pengingat terakhir: ${tgl(t.ingat)} ${jam(t.ingat)}</p>` : ''}
        <div class="row" style="margin-top:auto;padding-top:10px">${act}</div>
      </div>`;
    }).join('')}</div>` : empty('Tidak ada tagihan yang cocok.')}

    <h3 class="sec">Jadwal Pembayaran</h3>
    <p class="sm">Tagihan dibuat otomatis 2 minggu sebelum periode baru dimulai.</p>
    <div class="card mt">
      <div class="grid-2">
        ${S.jb.filter(j => kamarOf(j.pid)).map(j => `<div class="li" style="border:1px solid var(--line);border-radius:12px;padding:12px 14px">
          <div>
            <b class="h4">${esc(nama(j.pid))} · ${esc(kamarOf(j.pid).no)}</b>
            <div class="sm">${rp(j.nom)} per ${j.bulan} bulan</div>
            <div class="sm">Berikutnya ${tgl(j.berikut)} · dibuat ${tgl(j.berikut - 14 * D)}</div>
          </div>
          <button class="btn s o" data-act="editJb" data-pid="${j.pid}">Ubah</button>
        </div>`).join('')}
      </div>
    </div>`;
  }

  function pLainnya() {
    const now = Date.now(), today = sod(now);
    const tl = S.telat.filter(l => (l.sampai || l.tgl) >= today - D).sort((a, b) => a.tgl - b.tgl);
    const rk = U.f.rk || '', rc = U.f.rc || '';
    const riw = S.keluhan.filter(k => k.sel && (!rk || k.no === rk) && (!rc || k.kat === rc)).map(k => ({ ts: k.sel, k }))
      .concat(S.rawatLog.filter(l => (!rk || !l.no || l.no === rk) && (!rc || l.kat === rc)).map(l => ({ ts: l.ts, l })))
      .sort((a, b) => b.ts - a.ts);

    return `<div class="page-head">
      <div><h1 class="t">Pengaturan &amp; Lainnya</h1><div class="sm">Laporan pulang telat, target waktu, pengingat pemeliharaan, dan riwayat perbaikan</div></div>
    </div>
    <div class="dash-grid">
      <div>
        <h3 class="sec sec-top">Laporan Pulang Telat &amp; Pulang Kampung</h3>
        ${tl.length ? tl.map(telatCard).join('') : empty('Belum ada laporan.')}

        <h3 class="sec">Pengingat Pemeliharaan</h3>
        <p class="sm mb">Pengingat muncul 7 hari sebelum jadwal (di Beranda pemilik dan halaman penjaga). Yang sudah dikerjakan masuk ke Riwayat Perbaikan.</p>
        ${S.rawat.slice().sort((a, b) => a.berikut - b.berikut).map(r => {
          const [l, c] = rawatSt(r);
          return `<div class="card"><div class="row0"><h4>${esc(r.nama)}</h4><span class="chip ${c}">${l}</span></div><p class="sm">${esc(r.kat)} · ${esc(lokasi(r.no))} · setiap ${r.tiap} bulan · berikutnya ${hari(r.berikut)}${r.last ? ' · terakhir ' + tgl(r.last) : ''}</p><div class="row"><button class="btn s o" data-act="rawatDel" data-id="${r.id}">Hapus</button><button class="btn s o" data-act="rawatDone" data-id="${r.id}">Sudah dikerjakan</button></div></div>`;
        }).join('')}

        <form id="fRawat" class="card">
          <b class="h4">Tambah pengingat</b>
          <label class="f" for="rn">Nama pekerjaan</label>
          <input class="in" id="rn" name="nama" placeholder="Contoh: Cek pompa air">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div><label class="f" for="rk2">Fasilitas</label><select class="in" id="rk2" name="kat">${KAT.map(c => `<option>${esc(c)}</option>`).join('')}</select></div>
            <div><label class="f" for="rno">Lokasi</label><select class="in" id="rno" name="no"><option value="">Semua kamar</option>${S.kamar.slice().sort((a, b) => a.no.localeCompare(b.no)).map(k => `<option>${esc(k.no)}</option>`).join('')}</select></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div><label class="f" for="rt">Setiap</label><select class="in" id="rt" name="tiap"><option value="1">1 bulan</option><option value="3" selected>3 bulan</option><option value="6">6 bulan</option><option value="12">12 bulan</option></select></div>
            <div><label class="f" for="rm">Mulai</label><input class="in" id="rm" name="mulai" type="date" value="${iso(now + 7 * D)}"></div>
          </div>
          <div class="err" id="rerr"></div>
          <button class="btn blk o">Tambah Pengingat</button>
        </form>
      </div>

      <div>
        <h3 class="sec sec-top">Target Waktu Penyelesaian Keluhan</h3>
        <form id="fTarget" class="card">
          <p class="sm">Batas waktu dari keluhan dilaporkan sampai selesai diperbaiki, per kategori (dalam jam).</p>
          ${KAT.map((c, i) => `<div class="li"><label for="tg${i}" class="b" style="font-size:13.5px">${esc(c)}</label><div style="display:flex;align-items:center;gap:6px"><input class="in" id="tg${i}" name="k${i}" type="number" min="1" max="720" value="${S.target[c]}" style="width:92px;padding:8px 10px"><span class="sm">jam</span></div></div>`).join('')}
          <button class="btn blk mt">Simpan Target</button>
        </form>

        <div class="row0" style="margin:24px 0 10px">
          <h3 class="sec m0">Riwayat Perbaikan</h3>
          <button class="btn s xls" data-act="xlsRiwayat">${ic('dl', 14)} Ekspor Excel</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px" class="mb">
          <select class="in" data-ch="rk" aria-label="Filter kamar"><option value="">Semua kamar</option>${S.kamar.map(k => `<option ${k.no === rk ? 'selected' : ''}>${esc(k.no)}</option>`).join('')}</select>
          <select class="in" data-ch="rc" aria-label="Filter kategori"><option value="">Semua kategori</option>${KAT.map(c => `<option ${c === rc ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
        </div>
        ${riw.length ? riw.map(({ k, l }) => k
          ? `<div class="card"><div class="row0"><h4>Kamar ${esc(k.no)} · ${esc(k.kat)}</h4><span class="sm">${tgl(k.sel)}</span></div><p class="sm">Perbaikan dari keluhan · ${esc(k.des)}</p>${wb(k)}</div>`
          : `<div class="card"><div class="row0"><h4>${esc(lokasi(l.no))} · ${esc(l.kat)}</h4><span class="sm">${tgl(l.ts)}</span></div><p class="sm">Pemeliharaan rutin · ${esc(l.nama)}</p></div>`
        ).join('') : empty('Belum ada riwayat untuk filter ini.')}
      </div>
    </div>`;
  }

  function telatCard(l) {
    const k = kamarOf(l.pid) || {}, tonight = sod(l.tgl) === sod(Date.now());
    return `<div class="card"><div class="row0"><h4>${esc(nama(l.pid))} · ${esc(k.no || '-')}</h4>${chip(l.jenis)}</div><p class="b ${tonight ? 'or' : ''}">${l.jenis === 'Pulang telat' ? (tonight ? 'Malam ini' : hari(l.tgl)) + ' · sekitar pukul ' + esc(String(l.jam).replace(':', '.')) : hari(l.tgl) + ' sampai ' + hari(l.sampai)}</p>${l.cat ? `<p class="sm">${esc(l.cat)}</p>` : ''}</div>`;
  }

  /* ===== PENGHUNI ===== */
  const me = () => penh(S.sess.uid);

  function hBeranda() {
    const p = me(), k = kamarOf(p.id);
    autoTagihan();
    const next = S.keluhan.filter(x => x.pid === p.id && x.status === 'Dijadwalkan').sort((a, b) => a.jadwal - b.jadwal)[0];
    const t = S.tagihan.filter(x => x.pid === p.id && x.status !== 'Lunas').sort((a, b) => a.mulai - b.mulai)[0];
    const pm = S.users.pemilik, pj = S.users.penjaga;

    return `<div class="page-head">
      <div><h1 class="hi">Halo, ${esc(p.nama.split(' ')[0])}</h1><div class="sm">Selamat datang di The Hanna Kost</div></div>
      <button class="btn s" data-act="goTab" data-t="lapor">${ic('plus', 16)} Lapor Kerusakan</button>
    </div>

    ${t && hLabel(t) ? `<div class="banner" style="margin-top:0;margin-bottom:18px"><div><b>⏰ ${hLabel(t) === 'Lewat' ? 'Tagihan lewat jatuh tempo' : hLabel(t) === 'Hari ini' ? 'Tagihan jatuh tempo hari ini' : 'Pengingat ' + hLabel(t) + ': tagihan jatuh tempo ' + tgl(t.mulai)}</b><div class="sm">${rp(t.nom)} · periode ${per(t.mulai, t.bulan)}</div></div><button class="btn s" data-act="goTab" data-t="tagihan">Bayar</button></div>` : ''}

    <div class="dash-grid">
      <div>
        ${k ? `<div class="tile"><span class="sm">Kamar saya</span><span class="n">Kamar ${esc(k.no)}</span><p>${esc(k.fas)}</p><p class="or b" style="font-size:17px">${rp(k.harga)} / bulan</p></div>` : empty('Akun belum terhubung ke kamar. Hubungi pemilik.')}

        <h3 class="sec">Jadwal Perbaikan Berikutnya</h3>
        ${next ? `<div class="card kc" data-act="goTab" data-t="keluhan"><span class="dot">${ic('tool', 16)}</span><div><h4>${esc(next.kat)} · ${esc(next.des)}</h4><p class="or b">${hari(next.jadwal)} · ${jam(next.jadwal)}</p>${wb(next)}</div></div>` : empty('Tidak ada perbaikan terjadwal.')}
      </div>

      <div>
        <h3 class="sec sec-top">Tagihan</h3>
        ${t ? `<div class="card"><div class="row0"><h4>${per(t.mulai, t.bulan)}</h4><span style="display:flex;gap:6px">${hChip(t)}${chip(t.status)}</span></div><div class="row0 mt"><span class="or b" style="font-size:18px">${rp(t.nom)}</span><span class="sm">Jatuh tempo ${tgl(t.mulai)}</span></div><button class="lnk" data-act="goTab" data-t="tagihan">Lihat tagihan ›</button></div>` : empty('Semua tagihan sudah lunas.')}

        <h3 class="sec">Kontak</h3>
        ${[['Pemilik', pm], ['Penjaga', pj]].map(([r, u]) => `<div class="card row0"><div><b class="h4">${esc(u.nama)}</b><div class="sm">${r} · ${esc(u.hp)}</div></div><a class="btn s wa" href="${esc(wa(u.hp, 'Halo ' + u.nama + ', saya ' + p.nama + (k ? ' dari Kamar ' + k.no : '') + '.'))}" target="_blank" rel="noopener">${ic('chat', 14)} WhatsApp</a></div>`).join('')}
      </div>
    </div>`;
  }

  function hLapor() {
    const k = kamarOf(me().id), L = U.lap;
    if (!k) return empty('Akun belum terhubung ke kamar, jadi belum bisa melapor.');
    const prev = L.foto ? (isImgUrl(L.foto) ? `<img src="${esc(L.foto)}" alt="Pratinjau foto">` : `Video: ${esc(L.foto.slice(6))}`) : 'Klik untuk pilih foto atau video';
    return `<div class="page-head">
      <div><h1 class="t">Lapor Kerusakan</h1><div class="sm">Kamar ${esc(k.no)} · isi singkat saja, kurang dari 2 menit.</div></div>
    </div>
    <div class="card form-narrow">
      <form id="fLapor">
        <label class="f" style="margin-top:0">Kategori</label>
        <div class="kgrid">${KAT.map(c => `<button type="button" class="fc2 ${L.kat === c ? 'on' : ''}" data-act="lKat" data-k="${esc(c)}">${esc(c)}</button>`).join('')}</div>
        ${L.kat ? `<div class="wt run">${ic('clock', 14)}<span>Target selesai untuk ${esc(L.kat)}: ${dur(S.target[L.kat] * H)} sejak laporan dikirim</span></div>` : ''}
        <label class="f" for="ldes">Deskripsi</label>
        <textarea class="in" id="ldes" data-l="des" rows="4" placeholder="Contoh: keran kamar mandi bocor terus">${esc(L.des)}</textarea>
        <label class="f">Foto / video (opsional)</label>
        <label class="up">${prev}<input type="file" accept="image/*,video/*" id="lfile" hidden></label>
        <div class="err" id="lerr" role="alert"></div>
        <button class="btn blk mt">Kirim Laporan</button>
      </form>
    </div>`;
  }

  function hKeluhan() {
    const a = S.keluhan.filter(k => k.pid === me().id).sort((x, y) => y.dil - x.dil);
    const act = a.filter(k => !k.sel), done = a.filter(k => k.sel);
    const card = k => {
      const i = ['Diterima', 'Dijadwalkan', 'Selesai'].indexOf(k.status);
      const canEdit = k.status === 'Diterima';
      return `<div class="card"><div class="row0"><h4>${esc(k.kat)}</h4>${chip(k.status)}</div><p class="sm">${esc(k.des)}</p><div class="step">${['Diterima', 'Dijadwalkan', 'Selesai'].map((s, j) => `<div class="${j <= i ? 'on' : ''}"><i></i><span>${s}</span></div>`).join('')}</div><p class="sm">Dilaporkan ${tgl(k.dil)} · ${jam(k.dil)}${k.jadwal && !k.sel ? ` · <b class="or">Perbaikan ${hari(k.jadwal)} ${jam(k.jadwal)}</b>` : ''}</p>${wb(k)}${canEdit ? `<div class="row" style="justify-content:flex-end"><button class="btn s o" data-act="editKelP" data-id="${k.id}">Ubah</button><button class="btn s del" data-act="delKelAsk" data-id="${k.id}">Hapus</button></div>` : ''}</div>`;
    };
    return `<div class="page-head">
      <div><h1 class="t">Keluhan Saya</h1><div class="sm">Pantau progres perbaikan kamar Anda</div></div>
      <button class="btn s" data-act="goTab" data-t="lapor">${ic('plus', 15)} Lapor Baru</button>
    </div>
    ${act.length ? `<div class="grid-2">${act.map(card).join('')}</div>` : empty('Tidak ada keluhan aktif.')}
    <h3 class="sec">Riwayat</h3>
    ${done.length ? `<div class="grid-2">${done.map(card).join('')}</div>` : empty('Belum ada riwayat.')}`;
  }

  function hTagihan() {
    const p = me();
    autoTagihan();
    const a = S.tagihan.filter(t => t.pid === p.id).sort((x, y) => y.mulai - x.mulai);
    const now = Date.now(), lunas = a.filter(t => t.status === 'Lunas');
    const share = `Riwayat pembayaran kos ${p.nama} (The Hanna Kost):\n` + lunas.map(t => `• ${per(t.mulai, t.bulan)}: ${rp(t.nom)} – Lunas${t.bayar ? ' ' + tgl(t.bayar) : ''}`).join('\n');

    return `<div class="page-head">
      <div><h1 class="t">Tagihan Saya</h1><div class="sm">Unggah bukti transfer dan bagikan riwayat bayar ke orang tua</div></div>
    </div>
    <div class="dash-grid">
      <div>
        ${a.length ? a.map(t => {
          const late = t.status === 'Belum bayar' && t.mulai < now;
          let act = '';
          if (t.status === 'Belum bayar') act = `<label class="btn blk">${ic('plus', 18)} Unggah bukti bayar<input type="file" accept="image/*" data-up="${t.id}" hidden></label>`;
          else if (t.status === 'Menunggu konfirmasi') act = `${t.bukti ? `<img class="bukti" src="${esc(t.bukti)}" alt="Bukti transfer saya" style="max-height:180px">` : ''}<p class="sm mt">Menunggu konfirmasi dari ${esc(S.users.pemilik.nama)}.</p>`;
          else act = `<p class="sm">Dibayar ${t.bayar ? tgl(t.bayar) : ''}</p>`;
          return `<div class="card"><div class="row0"><h4>${per(t.mulai, t.bulan)}</h4><span style="display:flex;gap:6px">${hChip(t)}${chip(t.status)}</span></div><div class="row0 mt"><span class="or b" style="font-size:19px">${rp(t.nom)}</span><span class="sm ${late ? 'red b' : ''}">${late ? 'Lewat jatuh tempo' : 'Jatuh tempo ' + tgl(t.mulai)}</span></div>${t.tolak ? `<p class="sm red">Bukti ditolak: ${esc(t.tolak)}. Silakan unggah ulang.</p>` : ''}<div class="mt">${act}</div></div>`;
        }).join('') : empty('Belum ada tagihan.')}
      </div>
      <div>
        <h3 class="sec sec-top">Riwayat Bayar untuk Orang Tua</h3>
        <div class="card">
          ${lunas.length ? lunas.map(t => `<div class="li"><span>${per(t.mulai, t.bulan)}</span><span class="b">${rp(t.nom)}</span></div>`).join('') + `<a class="btn blk wa mt" href="https://wa.me/?text=${encodeURIComponent(share)}" target="_blank" rel="noopener">${ic('chat', 18)} Bagikan lewat WhatsApp</a>` : '<p class="sm">Belum ada pembayaran lunas.</p>'}
        </div>
      </div>
    </div>`;
  }

  function hLainnya() {
    const p = me(), now = Date.now(), N = [];
    S.tagihan.filter(t => t.pid === p.id && hLabel(t)).forEach(t => {
      const h = hLabel(t);
      N.push({ i: 'wallet', t: `${h === 'Lewat' ? 'Lewat jatuh tempo' : h === 'Hari ini' ? 'Jatuh tempo hari ini' : 'Pengingat ' + h}: tagihan ${per(t.mulai, t.bulan)} sebesar ${rp(t.nom)} jatuh tempo ${hari(t.mulai)}.`, ts: t.ingat || now });
    });
    S.pesan.filter(m => m.pid === p.id).forEach(m => N.push({ i: 'chat', t: 'Pesan dari ' + S.users.pemilik.nama + ': ' + m.teks, ts: m.ts }));
    S.keluhan.filter(k => k.pid === p.id && k.status === 'Dijadwalkan').forEach(k => N.push({ i: 'tool', t: `Perbaikan ${k.kat} dijadwalkan ${hari(k.jadwal)} pukul ${jam(k.jadwal)}.`, ts: k.jp }));
    N.sort((a, b) => b.ts - a.ts);
    N.unshift({ i: 'moon', t: 'Pengingat jam malam (tetap setiap hari): pintu kos dikunci pukul 22.00. Pulang lebih malam atau pulang kampung? Laporkan di form di samping.', ts: now });

    const T = U.tl, mine = S.telat.filter(l => l.pid === p.id).sort((a, b) => b.dibuat - a.dibuat);
    return `<div class="page-head">
      <div><h1 class="t">Notifikasi &amp; Izin Pulang</h1><div class="sm">Pemberitahuan kos dan laporan pulang telat / pulang kampung</div></div>
    </div>
    <div class="dash-grid">
      <div>
        <h3 class="sec sec-top">Notifikasi</h3>
        <div class="card">${N.map(n => `<div class="li" style="justify-content:flex-start;align-items:flex-start"><span class="dot" style="flex:none">${ic(n.i, 16)}</span><span style="font-size:13.5px">${esc(n.t)}</span></div>`).join('')}</div>
      </div>
      <div>
        <h3 class="sec sec-top">Lapor Pulang Telat / Pulang Kampung</h3>
        <form id="fTelat" class="card">
          <div class="roles" style="grid-template-columns:1fr 1fr">${['Pulang telat', 'Pulang kampung'].map(j => `<button type="button" class="fc2 ${T.jenis === j ? 'on' : ''}" data-act="tlJenis" data-j="${j}">${j}</button>`).join('')}</div>
          ${T.jenis === 'Pulang telat'
            ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="f" for="tt">Tanggal</label><input class="in" id="tt" type="date" name="tgl" value="${iso(now)}"></div><div><label class="f" for="tj">Perkiraan jam</label><input class="in" id="tj" type="time" name="jam" value="23:00"></div></div>`
            : `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="f" for="tb">Berangkat</label><input class="in" id="tb" type="date" name="tgl" value="${iso(now)}"></div><div><label class="f" for="tk">Kembali</label><input class="in" id="tk" type="date" name="sampai" value="${iso(now + 3 * D)}"></div></div>`}
          <label class="f" for="tc">Catatan singkat</label>
          <input class="in" id="tc" name="cat" placeholder="Contoh: kerja kelompok">
          <div class="err" id="terr" role="alert"></div>
          <button class="btn blk">Kirim Laporan</button>
        </form>
        ${mine.length ? `<h3 class="sec">Laporan Saya</h3>` + mine.map(telatCard).join('') : ''}
      </div>
    </div>`;
  }

  /* ===== PENJAGA ===== */
  function jTugas() {
    const pj = S.users.penjaga;
    const t = S.keluhan.filter(k => k.status === 'Dijadwalkan').sort((a, b) => a.jadwal - b.jadwal);
    const done = S.keluhan.filter(k => k.sel).sort((a, b) => b.sel - a.sel).slice(0, 6);
    const sg = S.rawat.filter(r => r.berikut - Date.now() < 7 * D).sort((a, b) => a.berikut - b.berikut);

    return `<div class="page-head">
      <div><h1 class="hi">Halo, ${esc(pj.nama)}</h1><div class="sm" style="font-size:14.5px">${t.length ? t.length + ' tugas perbaikan menunggu' : 'Tidak ada tugas perbaikan. Terima kasih!'}</div></div>
    </div>

    ${t.length ? `<div class="grid-2">${t.map(k => `<div class="card big"><div class="row0"><h4>Kamar ${esc(k.no)}</h4>${chip(k.status)}</div><p class="des"><b>${esc(k.kat)}</b>: ${esc(k.des)}</p><p class="or b" style="font-size:16px">${hari(k.jadwal)} · ${jam(k.jadwal)}</p>${k.foto && isImgUrl(k.foto) ? `<img class="foto" src="${esc(k.foto)}" alt="Foto kerusakan">` : ''}${wb(k)}<button class="btn blk huge" style="margin-top:auto;padding-top:12px" data-act="doneAsk" data-id="${k.id}">${ic('check', 22)} Selesai diperbaiki</button></div>`).join('')}</div>` : empty('Belum ada tugas perbaikan terjadwal.')}

    ${sg.length ? `<h3 class="sec">Perawatan Rutin Minggu Ini</h3><div class="grid-2">${sg.map(r => {
      const [l, c] = rawatSt(r);
      return `<div class="card big"><div class="row0"><h4>${esc(lokasi(r.no))}</h4><span class="chip ${c}">${l}</span></div><p class="des"><b>${esc(r.kat)}</b>: ${esc(r.nama)}</p><p class="or b" style="font-size:16px">${hari(r.berikut)}</p><button class="btn blk huge" style="margin-top:auto" data-act="rawatDone" data-id="${r.id}">${ic('check', 22)} Sudah dirawat</button></div>`;
    }).join('')}</div>` : ''}

    <h3 class="sec">Sudah Selesai</h3>
    ${done.length ? `<div class="grid-2">${done.map(k => `<div class="card"><div class="row0"><h4>Kamar ${esc(k.no)} · ${esc(k.kat)}</h4><span class="sm">${tgl(k.sel)}</span></div>${wb(k)}</div>`).join('')}</div>` : empty('Belum ada.')}`;
  }

  function jWa() {
    const m = S.keluhan.filter(k => k.wa && k.jadwal).sort((a, b) => (a.waAt || a.jp) - (b.waAt || b.jp));
    return `<div class="page-head">
      <div><h1 class="t">Pesan WhatsApp</h1><div class="sm">Tugas dari ${esc(S.users.pemilik.nama)} masuk lewat WhatsApp seperti ini.</div></div>
    </div>
    <div class="waw">
      <div class="wah"><span class="ava">${ic('user', 18)}</span><div><b>${esc(S.users.pemilik.nama)}</b><div style="font-size:11.5px;opacity:.85">Pemilik The Hanna Kost</div></div></div>
      <div class="wab">${m.length ? m.map(k => `<div class="bub">${esc(waTugas(k).split('\nLihat')[0])}\n<button class="btn s" data-act="goTab" data-t="tugas">Buka halaman tugas</button><span class="tm">${tgl(k.waAt || k.jp)} ${jam(k.waAt || k.jp)}</span></div>`).join('') : '<p class="sm">Belum ada pesan.</p>'}</div>
    </div>`;
  }

  function jTelat() {
    const today = sod(Date.now());
    const l = S.telat.filter(x => (x.sampai || x.tgl) >= today).sort((a, b) => a.tgl - b.tgl);
    return `<div class="page-head">
      <div><h1 class="t">Pulang Telat</h1><div class="sm">Penghuni yang lapor pulang telat atau pulang kampung.</div></div>
    </div>
    ${l.length ? `<div class="grid-2">${l.map(telatCard).join('')}</div>` : empty('Tidak ada laporan malam ini.')}`;
  }

  const V = {
    pemilik: { beranda: pBeranda, keluhan: pKeluhan, kamar: pKamar, tagihan: pTagihan, lainnya: pLainnya },
    penghuni: { beranda: hBeranda, lapor: hLapor, keluhan: hKeluhan, tagihan: hTagihan, lainnya: hLainnya },
    penjaga: { tugas: jTugas, wa: jWa, telat: jTelat }
  };

  /* ===== Modal, Toast & Helpers ===== */
  function openSheet(h) {
    closeSheet();
    const o = document.createElement('div');
    o.className = 'ov';
    o.id = 'ov';
    o.innerHTML = `<div class="sh" role="dialog" aria-modal="true">${h}</div>`;
    document.body.appendChild(o);
    const f = o.querySelector('input,button');
    if (f) f.focus();
  }

  function closeSheet() {
    const o = $('#ov');
    if (o) o.remove();
  }

  let tt;
  function toast(m) {
    let t = $('.toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'toast';
      t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    t.textContent = m;
    clearTimeout(tt);
    tt = setTimeout(() => t.remove(), 2600);
  }

  function go(t) {
    U.tab = t;
    U.sub = null;
    U.draft = null;
    closeSheet();
    render();
    scrollTo(0, 0);
  }

  function readImg(file, cb) {
    if (!file) return;
    if (!file.type.startsWith('image/')) { cb('video:' + file.name); return; }
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const s = Math.min(1, 900 / Math.max(im.width, im.height));
        const c = document.createElement('canvas');
        c.width = Math.round(im.width * s);
        c.height = Math.round(im.height * s);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        cb(c.toDataURL('image/jpeg', 0.72));
      };
      im.onerror = () => cb(null);
      im.src = r.result;
    };
    r.readAsDataURL(file);
  }

  function sheetKamar(no) {
    const k = S.kamar.find(x => x.no === no);
    const used = new Set(S.kamar.map(x => x.pid).filter(Boolean));
    const opts = S.penghuni.filter(p => !used.has(p.id) || (k && k.pid === p.id));
    openSheet(`<h3>${k ? 'Ubah Kamar ' + esc(k.no) : 'Tambah Kamar'}</h3><form id="fKamar" data-old="${k ? esc(k.no) : ''}">
      <label class="f" for="kn">Nomor kamar</label><input class="in" id="kn" name="no" value="${k ? esc(k.no) : ''}" placeholder="Contoh: B-06">
      <label class="f" for="kf">Fasilitas</label><input class="in" id="kf" name="fas" value="${k ? esc(k.fas) : ''}" placeholder="Contoh: AC + KM Dalam">
      <label class="f" for="kh">Harga per bulan (Rp)</label><input class="in" id="kh" name="harga" type="number" min="0" step="50000" value="${k ? k.harga : ''}">
      <label class="f" for="kp">Penghuni</label><select class="in" id="kp" name="pidSel"><option value="">— Kosong —</option>${opts.map(p => `<option value="${p.id}" ${k && k.pid === p.id ? 'selected' : ''}>${esc(p.nama)}</option>`).join('')}<option value="__new">+ Penghuni baru</option></select>
      <div id="newP" hidden><label class="f" for="kpn">Nama penghuni baru</label><input class="in" id="kpn" name="pn"><label class="f" for="kph">Nomor HP</label><input class="in" id="kph" name="ph" inputmode="tel" placeholder="08xxxxxxxxxx"><p class="sm">Kata sandi awal: kos123</p></div>
      <p class="sm mt">Status Terisi/Kosong mengikuti penghuni secara otomatis.</p><div class="err" id="kerr" role="alert"></div>
      <button class="btn blk mt">Simpan</button>${k && !k.pid ? `<button type="button" class="btn blk o mt" data-act="delKamar" data-no="${esc(k.no)}">Hapus kamar</button>` : ''}<button type="button" class="btn blk o mt" data-act="close">Batal</button></form>`);
  }

  function sheetBukti(id) {
    const t = S.tagihan.find(x => x.id === id);
    openSheet(`<h3>Bukti Transfer</h3><p class="sm">${esc(nama(t.pid))} · Kamar ${esc((kamarOf(t.pid) || {}).no || '-')} · ${rp(t.nom)}</p><img class="bukti" src="${esc(t.bukti)}" alt="Bukti transfer">
      <button class="btn blk mt2" data-act="terima" data-id="${id}">Terima · tandai Lunas</button><label class="f" for="alasan">Alasan jika ditolak</label><input class="in" id="alasan" placeholder="Contoh: nominal kurang"><div class="err" id="berr" role="alert"></div><button class="btn blk o" data-act="tolak" data-id="${id}">Tolak</button>`);
  }

  function sheetJb(pid) {
    const j = S.jb.find(x => x.pid === pid);
    openSheet(`<h3>Jadwal Pembayaran</h3><p class="sm">${esc(nama(pid))} · Kamar ${esc(kamarOf(pid).no)}</p><form id="fJb" data-pid="${pid}">
      <label class="f" for="jn">Nominal per periode (Rp)</label><input class="in" id="jn" name="nom" type="number" min="0" step="50000" value="${j.nom}">
      <label class="f" for="jbl">Periode sewa</label><select class="in" id="jbl" name="bulan">${[3, 6, 12].map(b => `<option value="${b}" ${b === j.bulan ? 'selected' : ''}>${b} bulan</option>`).join('')}</select><p class="sm">Minimal 3 bulan.</p>
      <label class="f" for="jm2">Periode berikutnya mulai</label><input class="in" id="jm2" name="mulai" type="date" value="${iso(j.berikut)}">
      <div class="err" id="jerr" role="alert"></div><button class="btn blk mt">Simpan</button><button type="button" class="btn blk o mt" data-act="close">Batal</button></form>`);
  }

  function sheetMenu() {
    const r = S.sess.role, n = r === 'penghuni' ? me().nama : S.users[r].nama;
    const dbBadge = DB.isCloud()
      ? (cloudErr ? `<span class="chip c4">Supabase error</span>` : `<span class="chip c3">Supabase Cloud aktif</span>`)
      : `<span class="chip c2">Mode Lokal (isi config.js)</span>`;
    openSheet(`<h3>${esc(n)}</h3><p class="sm">${r[0].toUpperCase() + r.slice(1)} · The Hanna Kost</p><div class="mt">${dbBadge}</div><button class="btn blk mt2" data-act="logout">Keluar</button><button class="btn blk o mt" data-act="resetAsk">Pulihkan data contoh</button><button class="btn blk o mt" data-act="close">Tutup</button>`);
  }

  function sheetEditKelP(id) {
    const k = kel(id);
    if (!k || k.status !== 'Diterima') return;
    openSheet(`<h3>Ubah Keluhan</h3><p class="sm">Kamar ${esc(k.no)} · hanya bisa diubah selama status masih Diterima.</p>
      <form id="fEditKelP" data-id="${k.id}">
        <label class="f" for="ekat">Kategori</label>
        <select class="in" id="ekat" name="kat">${KAT.map(c => `<option ${c === k.kat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
        <label class="f" for="edes">Deskripsi</label>
        <textarea class="in" id="edes" name="des" rows="3">${esc(k.des)}</textarea>
        <div class="err" id="ekerr" role="alert"></div>
        <button class="btn blk mt">Simpan Perubahan</button>
        <button type="button" class="btn blk o mt" data-act="close">Batal</button>
      </form>`);
  }

  function exportExcel(filename, sheetName, rows) {
    if (!rows.length) { toast('Tidak ada data untuk diekspor.'); return; }
    if (window.XLSX && typeof window.XLSX.utils === 'object') {
      const ws = window.XLSX.utils.json_to_sheet(rows);
      const keys = Object.keys(rows[0]);
      ws['!cols'] = keys.map(k => ({
        wch: Math.min(42, Math.max(k.length + 2, ...rows.map(r => String(r[k] ?? '').length + 2)))
      }));
      const wbBook = window.XLSX.utils.book_new();
      window.XLSX.utils.book_append_sheet(wbBook, ws, sheetName.slice(0, 31));
      window.XLSX.writeFile(wbBook, filename + '.xlsx');
      toast('File Excel (.xlsx) berhasil diunduh');
      return;
    }
    const keys = Object.keys(rows[0]);
    const csvCell = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const csv = '\uFEFF' + [keys.map(csvCell).join(','), ...rows.map(r => keys.map(k => csvCell(r[k])).join(','))].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = filename + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('File CSV (Excel) berhasil diunduh');
  }

  const runDb = async (fn, errPrefix = 'Gagal menyimpan ke Supabase') => {
    if (!DB.isCloud()) return true;
    try {
      await fn();
      return true;
    } catch (e) {
      toast(errPrefix + ': ' + (e.message || e));
      return false;
    }
  };

  const ACT = {
    cover: () => { U.started = false; render(); scrollTo(0, 0); },
    start: () => { U.started = true; render(); scrollTo(0, 0); },
    role: el => { U.lrole = el.dataset.r; U.lerr = ''; const v = $('#lid'); if (v) U.lid = v.value; render(); },
    demo: el => { U.lrole = el.dataset.r; U.lid = el.dataset.id; U.lerr = ''; render(); $('#lpw').value = 'kos123'; },
    tab: el => go(el.dataset.t),
    goTab: el => go(el.dataset.t),
    goKel: el => { U.f.kel = el.dataset.f; go('keluhan'); },
    fKel: el => { U.f.kel = el.dataset.f; render(); },
    fKm: el => { U.f.km = el.dataset.f; render(); },
    fTg: el => { U.f.tg = el.dataset.f; render(); },
    xlsTagihan: () => {
      autoTagihan();
      const f = U.f.tg || 'Semua', q = (U.q.tagihan || '').trim().toLowerCase();
      const list = S.tagihan.filter(t => penh(t.pid)).filter(t => {
        if (f !== 'Semua' && t.status !== f) return false;
        if (!q) return true;
        const k = kamarOf(t.pid) || {};
        return (nama(t.pid) + ' ' + (k.no || '') + ' ' + per(t.mulai, t.bulan)).toLowerCase().includes(q);
      }).sort((a, b) => a.mulai - b.mulai);
      const rows = list.map((t, i) => {
        const p = penh(t.pid) || {}, k = kamarOf(t.pid) || {};
        return {
          'No': i + 1,
          'Kamar': k.no || '-',
          'Penghuni': p.nama || '-',
          'No HP': p.hp || '-',
          'Periode': per(t.mulai, t.bulan),
          'Nominal (Rp)': Number(t.nom || 0),
          'Jatuh Tempo': tgl(t.mulai),
          'Status': t.status,
          'Tanggal Bayar': t.bayar ? tgl(t.bayar) : '-'
        };
      });
      const totLunas = list.filter(t => t.status === 'Lunas').reduce((s, t) => s + Number(t.nom || 0), 0);
      const totBelum = list.filter(t => t.status !== 'Lunas').reduce((s, t) => s + Number(t.nom || 0), 0);
      if (rows.length) {
        rows.push({ 'No': '', 'Kamar': '', 'Penghuni': 'TOTAL LUNAS', 'No HP': '', 'Periode': '', 'Nominal (Rp)': totLunas, 'Jatuh Tempo': '', 'Status': '', 'Tanggal Bayar': '' });
        rows.push({ 'No': '', 'Kamar': '', 'Penghuni': 'TOTAL BELUM LUNAS', 'No HP': '', 'Periode': '', 'Nominal (Rp)': totBelum, 'Jatuh Tempo': '', 'Status': '', 'Tanggal Bayar': '' });
      }
      exportExcel('Rekap-Tagihan-TheHannaKost-' + iso(Date.now()), 'Rekap Tagihan', rows);
    },
    xlsRiwayat: () => {
      const rk = U.f.rk || '', rc = U.f.rc || '';
      const riw = S.keluhan.filter(k => k.sel && (!rk || k.no === rk) && (!rc || k.kat === rc)).map(k => ({ ts: k.sel, k }))
        .concat(S.rawatLog.filter(l => (!rk || !l.no || l.no === rk) && (!rc || l.kat === rc)).map(l => ({ ts: l.ts, l })))
        .sort((a, b) => b.ts - a.ts);
      const rows = riw.map(({ k, l }, i) => k ? ({
        'No': i + 1,
        'Tanggal Selesai': tgl(k.sel),
        'Jenis': 'Perbaikan Keluhan',
        'Kamar': k.no,
        'Kategori': k.kat,
        'Keterangan': k.des,
        'Durasi': dur(k.sel - k.dil)
      }) : ({
        'No': i + 1,
        'Tanggal Selesai': tgl(l.ts),
        'Jenis': 'Pemeliharaan Rutin',
        'Kamar': lokasi(l.no),
        'Kategori': l.kat,
        'Keterangan': l.nama,
        'Durasi': '-'
      }));
      exportExcel('Riwayat-Perbaikan-TheHannaKost-' + iso(Date.now()), 'Riwayat Perbaikan', rows);
    },
    editKelP: el => sheetEditKelP(el.dataset.id),
    delKelAsk: el => {
      const k = kel(el.dataset.id);
      if (!k || k.status !== 'Diterima') return;
      openSheet(`<h3>Hapus keluhan ini?</h3><p style="font-size:15px"><b>${esc(k.kat)}</b>: ${esc(k.des)}</p><p class="sm">Laporan yang dihapus tidak bisa dikembalikan.</p><button class="btn blk mt2" data-act="delKelYes" data-id="${k.id}">Ya, hapus keluhan</button><button class="btn blk o mt" data-act="close">Batal</button>`);
    },
    delKelYes: async el => {
      const id = el.dataset.id;
      const k = kel(id);
      if (!k || k.status !== 'Diterima') { closeSheet(); return; }
      S.keluhan = S.keluhan.filter(x => x.id !== id);
      save();
      await runDb(() => DB.deleteKeluhan(id));
      closeSheet(); render(); toast('Keluhan dihapus');
    },
    openKel: el => { U.tab = 'keluhan'; U.sub = el.dataset.id; U.draft = null; render(); scrollTo(0, 0); },
    back: () => { U.sub = null; U.draft = null; render(); scrollTo(0, 0); },
    dStat: el => { U.draft.status = el.dataset.s; render(); },
    saveKel: async () => {
      const d = U.draft, k = kel(d.id), now = Date.now();
      const t = d.tg && d.jm ? new Date(d.tg + 'T' + d.jm).getTime() : null;
      if (d.status === 'Dijadwalkan' && !t) { $('#derr').textContent = 'Isi tanggal dan jam perbaikan dulu.'; return; }
      if (d.status === 'Diterima') Object.assign(k, { status: 'Diterima', jp: null, jadwal: null, sel: null, wa: false, waAt: null });
      else if (d.status === 'Dijadwalkan') Object.assign(k, { status: 'Dijadwalkan', jadwal: t, jp: k.jp || now, sel: null });
      else Object.assign(k, { status: 'Selesai', jadwal: t || k.jadwal, jp: k.jp || now, sel: k.sel || now });
      save();
      await runDb(() => DB.upsertKeluhan(k));
      U.draft = null; render();
      toast(d.status === 'Dijadwalkan' ? 'Jadwal disimpan. Kirim tugas ke WA penjaga.' : 'Status disimpan: ' + d.status);
    },
    sentWa: async el => {
      const k = kel(el.dataset.id);
      k.wa = true; k.waAt = Date.now(); save();
      await runDb(() => DB.upsertKeluhan(k));
      setTimeout(render, 400);
    },
    editKamar: el => sheetKamar(el.dataset.no),
    delKamar: async el => {
      const no = el.dataset.no;
      S.kamar = S.kamar.filter(k => k.no !== no);
      save();
      await runDb(() => DB.deleteKamar(no));
      closeSheet(); render(); toast('Kamar dihapus');
    },
    remind: async el => {
      const t = S.tagihan.find(x => x.id === el.dataset.id);
      t.ingat = Date.now();
      const msg = { pid: t.pid, teks: remText(t), ts: Date.now() };
      S.pesan.push(msg); save();
      await runDb(async () => {
        await DB.upsertTagihan(t);
        await DB.insertPesan(msg);
      });
      setTimeout(render, 400); toast('Pengingat dikirim lewat WhatsApp');
    },
    cekBukti: el => sheetBukti(el.dataset.id),
    terima: async el => {
      const t = S.tagihan.find(x => x.id === el.dataset.id);
      Object.assign(t, { status: 'Lunas', bayar: Date.now(), tolak: null });
      save();
      await runDb(() => DB.upsertTagihan(t));
      closeSheet(); render(); toast('Pembayaran dikonfirmasi lunas');
    },
    tolak: async el => {
      const a = $('#alasan').value.trim();
      if (!a) { $('#berr').textContent = 'Tulis alasan penolakan.'; return; }
      const t = S.tagihan.find(x => x.id === el.dataset.id);
      Object.assign(t, { status: 'Belum bayar', bukti: null, tolak: a });
      save();
      await runDb(() => DB.upsertTagihan(t));
      closeSheet(); render(); toast('Bukti ditolak, penghuni diminta unggah ulang');
    },
    editJb: el => sheetJb(el.dataset.pid),
    rawatDone: async el => {
      const r = S.rawat.find(x => x.id === el.dataset.id), now = Date.now();
      r.last = now;
      r.berikut = addM(Math.max(now, r.berikut), r.tiap);
      const logItem = { id: uidGen('rl'), nama: r.nama, kat: r.kat, no: r.no, ts: now };
      S.rawatLog.push(logItem);
      save();
      await runDb(async () => {
        await DB.upsertRawat(r);
        await DB.insertRawatLog(logItem);
      });
      render(); toast('Masuk riwayat. Pengingat berikutnya ' + tgl(r.berikut));
    },
    rawatDel: async el => {
      const id = el.dataset.id;
      S.rawat = S.rawat.filter(x => x.id !== id);
      save();
      await runDb(() => DB.deleteRawat(id));
      render(); toast('Pengingat dihapus (riwayat tetap tersimpan)');
    },
    resetAsk: () => openSheet(`<h3>Pulihkan data contoh?</h3><p style="font-size:15px">Semua data yang sudah dimasukkan (keluhan, tagihan, bukti bayar, laporan) akan <b>dihapus</b> dan diganti data contoh. Jangan lakukan ini saat pilot.</p><button class="btn blk mt2" data-act="reset">Ya, hapus dan pulihkan</button><button class="btn blk o mt" data-act="close">Batal</button>`),
    lKat: el => { const v = $('#ldes'); if (v) U.lap.des = v.value; U.lap.kat = el.dataset.k; render(); },
    tlJenis: el => { U.tl.jenis = el.dataset.j; render(); },
    doneAsk: el => {
      const k = kel(el.dataset.id);
      openSheet(`<h3>Sudah selesai diperbaiki?</h3><p style="font-size:16px">Kamar ${esc(k.no)} · ${esc(k.kat)}: ${esc(k.des)}</p><button class="btn blk huge" data-act="doneYes" data-id="${k.id}">${ic('check', 22)} Ya, sudah selesai</button><button class="btn blk o mt" data-act="close" style="min-height:52px;font-size:16px">Belum</button>`);
    },
    doneYes: async el => {
      const k = kel(el.dataset.id);
      k.status = 'Selesai'; k.sel = Date.now(); k.jp = k.jp || k.sel;
      save();
      await runDb(() => DB.upsertKeluhan(k));
      closeSheet(); render(); toast('Tercatat selesai dalam ' + dur(k.sel - k.dil) + '. Terima kasih!');
    },
    menu: () => sheetMenu(),
    logout: () => { S.sess = null; save(); closeSheet(); U = fresh(); U.started = true; render(); },
    reset: async () => {
      const s = S.sess;
      if (DB.isCloud()) {
        toast('Memulihkan data contoh di Supabase...');
        const ok = await runDb(() => DB.resetDemo(), 'Gagal reset data');
        if (ok) await syncFromCloud(true);
        S.sess = s; saveSess();
      } else {
        S = seed(); S.sess = s; autoTagihan(); save();
      }
      closeSheet(); U.sub = null; U.draft = null; render(); toast('Data contoh dipulihkan');
    },
    close: () => closeSheet()
  };

  const SUB = {
    fLogin: async f => {
      const id = f.ident.value.trim().toLowerCase(), pw = f.pw.value, r = U.lrole;
      U.lid = f.ident.value;
      if (!id || !pw) { U.lerr = 'Isi nomor HP/email dan kata sandi.'; render(); return; }

      if (DB.isCloud()) {
        const res = await DB.login(r, id, pw);
        if (!res || !res.ok) {
          U.lerr = (res && res.error) || 'Gagal masuk.';
          render();
          return;
        }
        S.sess = { role: r, uid: r === 'penghuni' ? res.user.id : null };
        saveSess();
        U = fresh(); U.started = true;
        await syncFromCloud(true);
        render(); scrollTo(0, 0);
        return;
      }

      let u = null, uid = null;
      if (r === 'penghuni') { u = S.penghuni.find(p => p.hp === id); uid = u && u.id; }
      else { const x = S.users[r]; if (id === x.hp || id === (x.email || '')) u = x; }
      if (!u) U.lerr = 'Akun tidak ditemukan untuk peran ' + r + '.';
      else if (u.pw !== pw) U.lerr = 'Kata sandi salah.';
      else { S.sess = { role: r, uid }; save(); U = fresh(); U.started = true; render(); scrollTo(0, 0); return; }
      render();
    },
    fLapor: async () => {
      const L = U.lap, des = $('#ldes').value.trim(), k = kamarOf(me().id);
      if (!L.kat) { $('#lerr').textContent = 'Pilih kategori dulu.'; return; }
      if (!des) { $('#lerr').textContent = 'Tulis deskripsi singkat.'; return; }
      let fotoUrl = L.foto;
      if (DB.isCloud() && fotoUrl && fotoUrl.startsWith('data:image/')) {
        toast('Mengunggah foto...');
        fotoUrl = await DB.uploadMedia('keluhan', fotoUrl);
      }
      const x = { id: uidGen('k'), no: k.no, pid: me().id, kat: L.kat, des, foto: fotoUrl, status: 'Diterima', dil: Date.now(), jp: null, jadwal: null, sel: null, wa: false, waAt: null };
      S.keluhan.push(x); save();
      await runDb(() => DB.upsertKeluhan(x));
      U.lap = { kat: '', des: '', foto: null };
      go('keluhan'); toast('Laporan terkirim. Target selesai ' + dur(S.target[x.kat] * H) + '.');
    },
    fTelat: async f => {
      const v = Object.fromEntries(new FormData(f)), j = U.tl.jenis;
      if (!v.tgl || (j === 'Pulang telat' && !v.jam) || (j === 'Pulang kampung' && (!v.sampai || v.sampai < v.tgl))) {
        $('#terr').textContent = 'Periksa tanggal dan jam.'; return;
      }
      const item = { id: uidGen('l'), pid: me().id, jenis: j, tgl: new Date(v.tgl + 'T00:00').getTime(), jam: v.jam || '', sampai: v.sampai ? new Date(v.sampai + 'T00:00').getTime() : null, cat: (v.cat || '').trim(), dibuat: Date.now() };
      S.telat.push(item); save();
      await runDb(() => DB.insertTelat(item));
      render(); toast('Laporan terkirim ke pemilik dan penjaga');
    },
    fTarget: async f => {
      for (let i = 0; i < KAT.length; i++) {
        const n = +f['k' + i].value;
        if (!(n >= 1)) { toast('Target minimal 1 jam'); return; }
      }
      KAT.forEach((c, i) => S.target[c] = Math.round(+f['k' + i].value));
      save();
      await runDb(() => DB.saveTarget(S.target));
      render(); toast('Target waktu disimpan');
    },
    fRawat: async f => {
      const v = Object.fromEntries(new FormData(f));
      if (!v.nama.trim() || !v.mulai) { $('#rerr').textContent = 'Isi nama pekerjaan dan tanggal mulai.'; return; }
      const item = { id: uidGen('r'), nama: v.nama.trim(), kat: v.kat || 'Lainnya', no: v.no || '', tiap: +v.tiap, berikut: new Date(v.mulai + 'T09:00').getTime(), last: null };
      S.rawat.push(item); save();
      await runDb(() => DB.upsertRawat(item));
      render(); toast('Pengingat ditambahkan');
    },
    fKamar: async f => {
      const v = Object.fromEntries(new FormData(f)), old = f.dataset.old, no = v.no.trim().toUpperCase(), err = $('#kerr');
      if (!no || !v.fas.trim() || !(+v.harga > 0)) { err.textContent = 'Lengkapi nomor, fasilitas, dan harga.'; return; }
      if (S.kamar.some(x => x.no === no && x.no !== old)) { err.textContent = 'Nomor kamar sudah dipakai.'; return; }
      let pid = v.pidSel;
      let newJb = null;
      if (pid === '__new') {
        const hp = (v.ph || '').replace(/\D/g, '');
        if (!(v.pn || '').trim() || !/^0\d{8,13}$/.test(hp)) { err.textContent = 'Isi nama dan nomor HP penghuni baru (diawali 0).'; return; }
        if (S.penghuni.some(p => p.hp === hp)) { err.textContent = 'Nomor HP sudah terdaftar.'; return; }
        pid = uidGen('p');
        if (DB.isCloud()) {
          const res = await DB.createPenghuni(pid, v.pn.trim(), hp, 'kos123');
          if (!res || !res.ok) { err.textContent = (res && res.error) || 'Gagal menambah penghuni.'; return; }
        }
        S.penghuni.push({ id: pid, nama: v.pn.trim(), hp, pw: 'kos123' });
        newJb = { pid, nom: +v.harga * 3, bulan: 3, berikut: sod(Date.now() + 30 * D) };
        S.jb.push(newJb);
      }
      let k = S.kamar.find(x => x.no === old);
      if (!k) { k = {}; S.kamar.push(k); }
      if (old && old !== no) S.keluhan.forEach(x => { if (x.no === old) x.no = no; });
      Object.assign(k, { no, fas: v.fas.trim(), harga: +v.harga, pid });
      save();
      await runDb(async () => {
        await DB.upsertKamar(k, old);
        if (newJb) await DB.upsertJb(newJb);
      });
      closeSheet(); render(); toast('Data kamar disimpan');
    },
    fJb: async f => {
      const v = Object.fromEntries(new FormData(f)), j = S.jb.find(x => x.pid === f.dataset.pid);
      if (!(+v.nom > 0) || !v.mulai || +v.bulan < 3) { $('#jerr').textContent = 'Isi nominal, periode (minimal 3 bulan), dan tanggal mulai.'; return; }
      Object.assign(j, { nom: +v.nom, bulan: +v.bulan, berikut: new Date(v.mulai + 'T00:00').getTime() });
      await runDb(() => DB.upsertJb(j));
      autoTagihan(); save(); closeSheet(); render(); toast('Jadwal pembayaran disimpan');
    },
    fEditKelP: async f => {
      const k = kel(f.dataset.id);
      if (!k || k.status !== 'Diterima') { closeSheet(); return; }
      const des = (f.des.value || '').trim();
      if (!des) { $('#ekerr').textContent = 'Tulis deskripsi singkat.'; return; }
      k.kat = f.kat.value || k.kat;
      k.des = des;
      save();
      await runDb(() => DB.upsertKeluhan(k));
      closeSheet(); render(); toast('Keluhan diperbarui');
    }
  };

  document.addEventListener('click', e => {
    if (e.target.id === 'ov') { closeSheet(); return; }
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const fn = ACT[el.dataset.act];
    if (fn) {
      if (el.tagName === 'BUTTON' && el.type !== 'submit') e.preventDefault();
      fn(el, e);
    }
  });

  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.q) { U.q[t.dataset.q] = t.value; render(t.dataset.q); return; }
    if (t.dataset.d && U.draft) U.draft[t.dataset.d] = t.value;
    if (t.dataset.l) U.lap[t.dataset.l] = t.value;
    if (t.id === 'lid') U.lid = t.value;
  });

  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.ch) { U.f[t.dataset.ch] = t.value; render(); return; }
    if (t.id === 'lfile') {
      const v = $('#ldes');
      if (v) U.lap.des = v.value;
      readImg(t.files[0], d => { U.lap.foto = d; render(); });
      return;
    }
    if (t.dataset.up) {
      const id = t.dataset.up;
      readImg(t.files[0], async d => {
        if (!d || !d.startsWith('data:')) { toast('Pilih file gambar'); return; }
        let buktiUrl = d;
        if (DB.isCloud()) {
          toast('Mengunggah bukti transfer...');
          buktiUrl = await DB.uploadMedia('bukti', d);
        }
        const x = S.tagihan.find(y => y.id === id);
        Object.assign(x, { bukti: buktiUrl, status: 'Menunggu konfirmasi', tolak: null });
        save();
        await runDb(() => DB.upsertTagihan(x));
        render(); toast('Bukti terkirim. Menunggu konfirmasi pemilik.');
      });
      return;
    }
    if (t.name === 'pidSel') {
      const n = $('#newP');
      if (n) n.hidden = t.value !== '__new';
    }
  });

  document.addEventListener('submit', e => {
    e.preventDefault();
    const fn = SUB[e.target.id];
    if (fn) fn(e.target);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeSheet();
  });

  // Inisialisasi: jika Supabase dikonfigurasi, muat dari cloud + aktifkan Realtime
  const savedSess = loadSess();
  if (savedSess && !S.sess) S.sess = savedSess;

  if (DB.isCloud()) {
    render();
    syncFromCloud(false).then(() => {
      DB.subscribeRealtime(() => syncFromCloud(true));
    });
  } else {
    autoTagihan();
    render();
  }
})();
