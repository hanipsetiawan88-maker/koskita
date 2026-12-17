(() => {
  const cfg = window.KOSKITA_CONFIG || {};
  const hasUrl = typeof cfg.SUPABASE_URL === 'string' && cfg.SUPABASE_URL.startsWith('https://') && !cfg.SUPABASE_URL.includes('YOUR_SUPABASE_URL');
  const hasKey = typeof cfg.SUPABASE_ANON_KEY === 'string' && cfg.SUPABASE_ANON_KEY.length > 20 && !cfg.SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY');
  const sb = (hasUrl && hasKey && window.supabase && typeof window.supabase.createClient === 'function')
    ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY)
    : null;
  const BUCKET = cfg.STORAGE_BUCKET || 'koskita-media';

  const toNum = v => (v == null ? null : Number(v));

  async function loadAll(sampleBukti) {
    if (!sb) return null;
    const [
      uRes, kRes, kelRes, tgRes, jbRes,
      tgtRes, tlRes, rwRes, rwlRes, psRes
    ] = await Promise.all([
      sb.from('app_users_public').select('*'),
      sb.from('kamar').select('*'),
      sb.from('keluhan').select('*'),
      sb.from('tagihan').select('*'),
      sb.from('jadwal_bayar').select('*'),
      sb.from('target_waktu').select('*'),
      sb.from('telat').select('*'),
      sb.from('rawat').select('*'),
      sb.from('rawat_log').select('*'),
      sb.from('pesan').select('*').order('ts', { ascending: true })
    ]);

    for (const r of [uRes, kRes, kelRes, tgRes, jbRes, tgtRes, tlRes, rwRes, rwlRes, psRes]) {
      if (r.error) throw new Error(r.error.message);
    }

    const allUsers = uRes.data || [];
    const pemilik = allUsers.find(u => u.role === 'pemilik') || { nama: 'Ibu Tantri', hp: '087751414853', email: 'tantri@hannakost.id' };
    const penjaga = allUsers.find(u => u.role === 'penjaga') || { nama: 'Pak Endra', hp: '088215027946' };
    const penghuni = allUsers
      .filter(u => u.role === 'penghuni')
      .map(u => ({ id: u.id, nama: u.nama, hp: u.hp }));

    const target = { 'AC': 72, 'Toilet': 24, 'Listrik': 24, 'Air': 24, 'Kunci/smart lock': 12, 'Lainnya': 72 };
    (tgtRes.data || []).forEach(r => { target[r.kat] = Number(r.jam); });

    return {
      v: 1,
      seq: Date.now() % 1000000,
      users: { pemilik, penjaga },
      penghuni,
      kamar: (kRes.data || []).map(k => ({ no: k.no, fas: k.fas, harga: Number(k.harga), pid: k.pid || '' })),
      keluhan: (kelRes.data || []).map(k => ({
        id: k.id, no: k.no, pid: k.pid, kat: k.kat, des: k.des, foto: k.foto || null,
        status: k.status, dil: toNum(k.dil), jp: toNum(k.jp), jadwal: toNum(k.jadwal),
        sel: toNum(k.sel), wa: !!k.wa, waAt: toNum(k.wa_at)
      })),
      tagihan: (tgRes.data || []).map(t => ({
        id: t.id, pid: t.pid, mulai: toNum(t.mulai), bulan: Number(t.bulan), nom: Number(t.nom),
        status: t.status, bukti: t.bukti === 'SAMPLE_BUKTI' ? sampleBukti : (t.bukti || null),
        bayar: toNum(t.bayar), auto: !!t.auto, tolak: t.tolak || null, ingat: toNum(t.ingat)
      })),
      jb: (jbRes.data || []).map(j => ({
        pid: j.pid, nom: Number(j.nom), bulan: Number(j.bulan), berikut: toNum(j.berikut)
      })),
      target,
      telat: (tlRes.data || []).map(l => ({
        id: l.id, pid: l.pid, jenis: l.jenis, tgl: toNum(l.tgl), jam: l.jam || '',
        sampai: toNum(l.sampai), cat: l.cat || '', dibuat: toNum(l.dibuat)
      })),
      rawat: (rwRes.data || []).map(r => ({
        id: r.id, nama: r.nama, kat: r.kat || 'Lainnya', no: r.no || '',
        tiap: Number(r.tiap), berikut: toNum(r.berikut), last: toNum(r.last_done)
      })),
      rawatLog: (rwlRes.data || []).map(l => ({
        id: l.id, nama: l.nama, kat: l.kat || 'Lainnya', no: l.no || '', ts: toNum(l.ts)
      })),
      pesan: (psRes.data || []).map(m => ({ pid: m.pid, teks: m.teks, ts: toNum(m.ts) }))
    };
  }

  async function login(role, ident, pw) {
    if (!sb) return null;
    const { data, error } = await sb.rpc('login_user', { p_role: role, p_ident: ident, p_pw: pw });
    if (error) return { ok: false, error: 'Gagal menghubungi server: ' + error.message };
    return data;
  }

  async function createPenghuni(id, nama, hp, pw = 'kos123') {
    if (!sb) return { ok: true, id };
    const { data, error } = await sb.rpc('create_penghuni', { p_id: id, p_nama: nama, p_hp: hp, p_pw: pw });
    if (error) return { ok: false, error: error.message };
    return data;
  }

  async function upsertKamar(k, oldNo) {
    if (!sb) return;
    if (oldNo && oldNo !== k.no) {
      const { error: insErr } = await sb.from('kamar').insert({ no: k.no, fas: k.fas, harga: k.harga, pid: k.pid || null });
      if (insErr) throw insErr;
      await sb.from('keluhan').update({ no: k.no }).eq('no', oldNo);
      await sb.from('kamar').delete().eq('no', oldNo);
      return;
    }
    const { error } = await sb.from('kamar').upsert({ no: k.no, fas: k.fas, harga: k.harga, pid: k.pid || null });
    if (error) throw error;
  }

  async function deleteKamar(no) {
    if (!sb) return;
    const { error } = await sb.from('kamar').delete().eq('no', no);
    if (error) throw error;
  }

  async function upsertKeluhan(k) {
    if (!sb) return;
    const { error } = await sb.from('keluhan').upsert({
      id: k.id, no: k.no, pid: k.pid, kat: k.kat, des: k.des, foto: k.foto || null,
      status: k.status, dil: k.dil, jp: k.jp, jadwal: k.jadwal, sel: k.sel,
      wa: !!k.wa, wa_at: k.waAt || null
    });
    if (error) throw error;
  }

  async function deleteKeluhan(id) {
    if (!sb) return;
    const { error } = await sb.from('keluhan').delete().eq('id', id);
    if (error) throw error;
  }

  async function upsertTagihan(t) {
    if (!sb) return;
    const { error } = await sb.from('tagihan').upsert({
      id: t.id, pid: t.pid, mulai: t.mulai, bulan: t.bulan, nom: t.nom,
      status: t.status, bukti: t.bukti || null, bayar: t.bayar || null,
      auto: !!t.auto, tolak: t.tolak || null, ingat: t.ingat || null
    });
    if (error) throw error;
  }

  async function upsertJb(j) {
    if (!sb) return;
    const { error } = await sb.from('jadwal_bayar').upsert({
      pid: j.pid, nom: j.nom, bulan: j.bulan, berikut: j.berikut
    });
    if (error) throw error;
  }

  async function saveTarget(targetMap) {
    if (!sb) return;
    const rows = Object.entries(targetMap).map(([kat, jam]) => ({ kat, jam }));
    const { error } = await sb.from('target_waktu').upsert(rows);
    if (error) throw error;
  }

  async function insertTelat(l) {
    if (!sb) return;
    const { error } = await sb.from('telat').insert({
      id: l.id, pid: l.pid, jenis: l.jenis, tgl: l.tgl, jam: l.jam || '',
      sampai: l.sampai || null, cat: l.cat || '', dibuat: l.dibuat
    });
    if (error) throw error;
  }

  async function upsertRawat(r) {
    if (!sb) return;
    const { error } = await sb.from('rawat').upsert({
      id: r.id, nama: r.nama, kat: r.kat || 'Lainnya', no: r.no || '',
      tiap: r.tiap, berikut: r.berikut, last_done: r.last || null
    });
    if (error) throw error;
  }

  async function deleteRawat(id) {
    if (!sb) return;
    const { error } = await sb.from('rawat').delete().eq('id', id);
    if (error) throw error;
  }

  async function insertRawatLog(l) {
    if (!sb) return;
    const { error } = await sb.from('rawat_log').insert({
      id: l.id, nama: l.nama, kat: l.kat || 'Lainnya', no: l.no || '', ts: l.ts
    });
    if (error) throw error;
  }

  async function insertPesan(m) {
    if (!sb) return;
    const { error } = await sb.from('pesan').insert({
      pid: m.pid, teks: m.teks, ts: m.ts
    });
    if (error) throw error;
  }

  async function uploadMedia(folder, dataUrl) {
    if (!sb || !dataUrl || !dataUrl.startsWith('data:image/')) return dataUrl;
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const { error } = await sb.storage.from(BUCKET).upload(filePath, blob, {
        contentType: 'image/jpeg',
        upsert: false
      });
      if (error) throw error;
      const { data } = sb.storage.from(BUCKET).getPublicUrl(filePath);
      return data.publicUrl || dataUrl;
    } catch (e) {
      console.warn('Upload ke Supabase Storage gagal, memakai data lokal:', e.message);
      return dataUrl;
    }
  }

  async function resetDemo() {
    if (!sb) return;
    const { error } = await sb.rpc('seed_koskita_demo');
    if (error) throw error;
  }

  function subscribeRealtime(onChange) {
    if (!sb) return null;
    let timer = null;
    const trigger = () => {
      clearTimeout(timer);
      timer = setTimeout(() => onChange(), 350);
    };
    const channel = sb.channel('koskita-realtime');
    const tables = ['kamar', 'keluhan', 'tagihan', 'jadwal_bayar', 'target_waktu', 'telat', 'rawat', 'rawat_log', 'pesan'];
    tables.forEach(table => {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, trigger);
    });
    channel.subscribe();
    return channel;
  }

  window.KosKitaDB = {
    isCloud: () => !!sb,
    loadAll,
    login,
    createPenghuni,
    upsertKamar,
    deleteKamar,
    upsertKeluhan,
    deleteKeluhan,
    upsertTagihan,
    upsertJb,
    saveTarget,
    insertTelat,
    upsertRawat,
    deleteRawat,
    insertRawatLog,
    insertPesan,
    uploadMedia,
    resetDemo,
    subscribeRealtime
  };
})();
