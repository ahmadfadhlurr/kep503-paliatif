(async () => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ================= KONEKSI PELITA (sesi, kunci kasus, simpanan kelompok) ================= */
const API = "https://script.google.com/macros/s/AKfycbyfOtkNgourHd17rtbTJ6slvY02_SqPxTLlhgLr-N0HXPbI1_jOMbxcOJFu_bbQejRVtg/exec";
const sesiSS = (() => { try { return sessionStorage.getItem("kep503:sesi"); } catch { return null; } })();
const lsb = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };
async function api(action, data = {}) {
  let r;
  try { r = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action, sesi: sesiSS, data }) }); }
  catch { throw new Error("Tidak dapat terhubung ke server. Periksa koneksi internet."); }
  let j; try { j = await r.json(); } catch { throw new Error("Server tidak memberi jawaban yang valid. Coba lagi."); }
  if (j.error) throw new Error(j.error);
  return j.hasil;
}
function layarGalat(judul, isi, tombol = `<a class="btn" href="../#/bst">Kembali ke Pelita</a>`) {
  $("#main").innerHTML = `<section class="pn" style="max-width:620px;margin:24px auto"><div class="pn-h"><h2>${esc(judul)}</h2></div><div class="pn-b stack"><p>${esc(isi)}</p><div class="row">${tombol}</div></div></section>`;
  $("#menu").innerHTML = ""; const mn = $(".mnav"); if (mn) mn.hidden = true;
}
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function bukaKasus(kode, kunci) {
  const r = await fetch(`emr/${encodeURIComponent(kode)}.txt?v=1`, { cache: "no-cache" });
  if (!r.ok) throw new Error("Berkas EMR kasus ini belum tersedia.");
  const raw = b64((await r.text()).trim());
  const key = await crypto.subtle.importKey("raw", b64(kunci), "AES-GCM", false, ["decrypt"]);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw.slice(0, 12), additionalData: new TextEncoder().encode(kode) }, key, raw.slice(12));
  return JSON.parse(new TextDecoder().decode(pt));
}
if (!sesiSS) { layarGalat("Masuk ke Pelita dulu", "EMR simulasi dibuka dari Pelita › Panggung bedside › Kartu kasus. Silakan masuk dengan akun Google kampus, lalu buka kembali dari sana.", `<a class="btn" href="../">Masuk ke Pelita</a>`); return; }
if (!window.crypto || !crypto.subtle || !window.TextDecoder) { layarGalat("Peramban belum didukung", "Perbarui peramban (Chrome, Edge, Safari, atau Firefox terbaru) lalu buka kembali EMR."); return; }
const prm = new URLSearchParams(location.search);
const minta = prm.get("k") && prm.get("n") ? { kelas: prm.get("k"), kelompok: Number(prm.get("n")) } : {};
let R, D;
try {
  R = await api("emrAmbil", minta);
  if (!R || !R.kunci) throw new Error("Data EMR untuk kasus ini belum tersedia. Hubungi dosen.");
  D = await bukaKasus(R.kode, R.kunci);
} catch (e) {
  const m = String((e && e.message) || e || "");
  if (/Sesi berakhir/i.test(m)) layarGalat("Sesi berakhir", "Silakan masuk kembali ke Pelita, lalu buka EMR dari kartu kasus kelompok.", `<a class="btn" href="../">Masuk kembali</a>`);
  else if (/Aksi tidak dikenal/i.test(m)) layarGalat("EMR belum diaktifkan", "Fitur EMR sedang disiapkan dosen. Coba lagi beberapa saat lagi.");
  else if (/OperationError|decrypt/i.test(m) || (e && e.name === "OperationError")) layarGalat("Data EMR tidak dapat dibuka", "Muat ulang halaman. Bila masih gagal, beri tahu dosen.", `<button class="btn" type="button" onclick="location.reload()">Muat ulang</button>`);
  else layarGalat("EMR belum dapat dibuka", m || "Terjadi kesalahan.", `<a class="btn ghost" href="../#/bst">Kembali ke Pelita</a> <button class="btn" type="button" id="btnUlang">Coba lagi</button>`);
  const u = $("#btnUlang"); if (u) u.onclick = () => location.reload();
  return;
}
const DOSEN = R.peran === "dosen", BISA_SIMPAN = !DOSEN;
const p0 = D.pasien, id0 = D.identitas, kl0 = D.keluarga, rk = D.ringkas;

/* ================= DATA KASUS (dari berkas terenkripsi kelompok) ================= */
const PASIEN = { dx: p0.dx, keluhan: rk.keluhan, riwayat: rk.riwayat, dahulu: id0.komorbid, keluarga: rk.keluarga, spiritual: rk.spiritual, acp: rk.acp, fungsi: rk.fungsi };
const umur = `${p0.umur} tahun`;
const IDENTITAS = [["Nama (inisial)", p0.nama], ["Nomor rekam medis", p0.rm], ["Tanggal lahir/umur", `${p0.lahir} / ${umur}`], ["Jenis kelamin", p0.jk === "L" ? "Laki-laki" : "Perempuan"], ["Agama", p0.agama], ["Suku/budaya", id0.suku], ["Bahasa sehari-hari", id0.bahasa], ["Pendidikan terakhir", id0.pendidikan], ["Pekerjaan", id0.pekerjaan], ["Status perkawinan", id0.status], ["Alamat (kota/kabupaten)", id0.alamat], ["Penjamin biaya", p0.penjamin], ["Tanggal masuk", p0.masuk], ["Diagnosis medis utama dan stadium", p0.dx], ["Komorbiditas", id0.komorbid], ["Setting perawatan", id0.setting]];
const KELUARGA = [["Nama (inisial)", kl0.nama], ["Hubungan dengan pasien", kl0.hubungan], ["Umur", kl0.umur], ["Pendidikan/pekerjaan", kl0.pendidikan], ["Tinggal serumah dengan pasien", kl0.serumah], ["Lama merawat pasien", kl0.lama], ["Caregiver lain yang terlibat", kl0.cg_lain], ["Pengambil keputusan utama/wakil", kl0.pengambil]];
const TERAPI_RIW = D.riw_terapi || [];
const TTV_AWAL = D.ttv0;
const LAB = D.lab || [], RAD = D.rad || [], OBAT = D.obat || [];
const PEOL = ["Bebas dari nyeri", "Mengalami kenyamanan", "Martabat dan rasa dihormati", "Merasa damai", "Kedekatan dengan orang terdekat"];
const ESAS_ITEM = ["Nyeri", "Lelah (kurang tenaga)", "Mengantuk", "Mual", "Nafsu makan berkurang", "Sesak napas", "Depresi (sedih)", "Cemas (gelisah)", "Rasa sejahtera*"];
const urutJam = j => (Number(j) + 18) % 24; // hari simulasi dimulai pukul 06.00
const JAM_OBAT = [...new Set(OBAT.flatMap(o => o.slot).filter(j => j !== "prn"))].sort((a, b) => urutJam(a) - urutJam(b));
if (!JAM_OBAT.length) JAM_OBAT.push("08");

/* ================= STATE (satu EMR per kelompok, tersimpan di server) ================= */
const salin = x => JSON.parse(JSON.stringify(x));
const jamAwal = () => { const c = D.cppt || []; return (c.length && c[c.length - 1].jam) || (TTV_AWAL && TTV_AWAL.jam) || "08.00"; };
const baru = () => ({ f: salin(D.f || {}), cppt: salin(D.cppt || []), esas: salin(D.esas || []), dx: salin(D.dx || []), impl: salin(D.impl || []), mar: {}, pemicu: 0, notif: [], jam: jamAwal() });
const rapikan = s => { const b = baru(); if (!s || typeof s !== "object") return b; const o = { ...b, ...s }; ["cppt", "esas", "dx", "impl", "notif"].forEach(k => { if (!Array.isArray(o[k])) o[k] = b[k]; }); ["f", "mar"].forEach(k => { if (!o[k] || typeof o[k] !== "object" || Array.isArray(o[k])) o[k] = b[k]; }); if (typeof o.jam !== "string") o.jam = b.jam; return o; };
const KUNCI_DRAF = `pelita-emr:${R.kelas}${R.kelompok}:${R.kode}`;
let S, versi = Number(R.waktu) || 0, kotor = false;
try { S = rapikan(R.state ? JSON.parse(R.state) : null); } catch { S = baru(); }
const draf = BISA_SIMPAN ? lsb.get(KUNCI_DRAF) : null;
if (draf && draf.s && Number(draf.t) > versi && draf.dasar === versi) { S = rapikan(draf.s); kotor = true; }
S.notif = (R.pemicu || []).map(x => ({ jam: x.jam, judul: x.judul, isi: x.isi }));
S.pemicu = S.notif.length;
const F = () => S.f;

/* ---------- simpan otomatis (debounce) ---------- */
let tSimpan = null, sedang = false, ulang = false;
const statusSimpan = (t, k = "") => { const el = $("#simpanStatus"); if (el) { el.textContent = t; el.className = "savechip noprint " + k; } };
const jamKini = (ms = Date.now()) => new Date(ms).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
function simpan() {
  if (!BISA_SIMPAN) return;
  kotor = true; lsb.set(KUNCI_DRAF, { t: Date.now(), dasar: versi, s: { ...S, notif: [], pemicu: 0 } });
  statusSimpan("Belum tersimpan…"); clearTimeout(tSimpan); tSimpan = setTimeout(kirimSimpan, 2500);
}
async function kirimSimpan(paksa = false) {
  if (!BISA_SIMPAN || !kotor) return;
  if (sedang) { ulang = true; return; }
  sedang = true; statusSimpan("Menyimpan…");
  try {
    const h = await api("emrSimpan", { state: JSON.stringify({ ...S, notif: [], pemicu: 0 }), dasar: versi, paksa: !!paksa });
    if (h && h.konflik) { tampilKonflik(h); statusSimpan("Belum tersimpan", "no"); return; }
    versi = Number(h.waktu) || Date.now(); kotor = false; lsb.del(KUNCI_DRAF);
    statusSimpan("Tersimpan " + jamKini(versi), "ok");
  } catch (e) {
    statusSimpan("Gagal menyimpan · dicoba lagi", "no"); clearTimeout(tSimpan); tSimpan = setTimeout(kirimSimpan, 15000);
  } finally { sedang = false; if (ulang) { ulang = false; setTimeout(kirimSimpan, 300); } }
}
function tampilKonflik(h) {
  const k = $("#konflik"); k.hidden = false;
  k.innerHTML = `<b>Anggota kelompok lain menyimpan EMR pukul ${esc(jamKini(Number(h.waktu)))}${h.oleh ? ` (${esc(h.oleh)})` : ""}.</b> Agar isian tidak saling menimpa, pilih salah satu: <div class="row" style="margin-top:8px"><button class="btn sm" type="button" data-kf="muat">Muat versi terbaru kelompok</button><button class="btn ghost sm" type="button" data-kf="timpa">Simpan versi saya (menimpa)</button></div>`;
  k.onclick = e => { const b = e.target.closest("[data-kf]"); if (!b) return; if (b.dataset.kf === "muat") { lsb.del(KUNCI_DRAF); location.reload(); } else { k.hidden = true; kotor = true; kirimSimpan(true); } };
}
window.addEventListener("beforeunload", e => { if (BISA_SIMPAN && kotor) { kirimSimpan(); e.preventDefault(); e.returnValue = ""; } });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && kotor) kirimSimpan(); });

/* ---------- bingkai: banner, kepala, tautan kembali ---------- */
(() => {
  const ini = String(p0.nama || "").replace(/[^A-Za-z ]/g, " ").trim().split(/\s+/).map(x => x[0]).join("").slice(0, 2).toUpperCase();
  $("#bnAva").textContent = ini || "P";
  $("#bnJudul").innerHTML = `<span class="bn-nama">${esc(p0.nama)}</span><span class="tag biru">${p0.jk === "L" ? "Laki-laki" : "Perempuan"} · ${esc(umur)}</span><span class="tag hijau">Rawat inap hari ke-${esc(String(p0.hari || 1))}</span>`;
  $("#bnGrid").innerHTML = [["No. RM", p0.rm], ["Tgl lahir", p0.lahir], ["Ruang", p0.ruang], ["DPJP", p0.dpjp], ["Tgl masuk", p0.masuk], ["Penjamin", p0.penjamin], ["Agama", p0.agama], ["Dx", p0.dxs]].map(([a, b]) => `<div><span>${a}</span> <b>${esc(b || "–")}</b></div>`).join("");
  $("#banner").hidden = false;
  const kel = `Kelas ${R.kelas} · Kelompok ${R.kelompok}`;
  $("#crumbKel").textContent = `Panggung bedside › ${kel} · ${R.kode}`;
  $("#meNama").innerHTML = `${DOSEN ? "Dosen" : "Perawat (peran)"}<br><small class="mute">${esc(kel)}</small>`;
  $("#meAva").textContent = DOSEN ? "DS" : "K" + R.kelompok;
  const balik = DOSEN ? `../#/bst/kit/${encodeURIComponent(R.kelas)}/${R.kelompok}` : "../#/bst/kit";
  $$('a[href="../#/bst"]').forEach(a => a.href = balik);
  document.title = `EMR ${R.kode} · ${kel} · Pelita`;
  statusSimpan(BISA_SIMPAN ? (kotor ? "Ada isian belum tersimpan" : R.waktu ? "Tersimpan " + jamKini(Number(R.waktu)) : "Data awal kasus") : "Pratinjau dosen", kotor ? "no" : "");
})();

/* ================= KAMUS INSTRUMEN ================= */
const PPS_D = { 100: "ambulasi penuh, aktivitas normal, tanpa bukti penyakit, mandiri", 90: "ambulasi penuh, aktivitas normal, ada sedikit bukti penyakit", 80: "ambulasi penuh, aktivitas normal dengan usaha", 70: "ambulasi berkurang, tidak mampu bekerja normal", 60: "ambulasi berkurang, tidak mampu hobi/pekerjaan rumah, kadang dibantu", 50: "lebih banyak duduk/berbaring, perlu banyak bantuan", 40: "sebagian besar di tempat tidur, sebagian besar dibantu", 30: "total di tempat tidur, total dibantu, asupan menurun", 20: "total di tempat tidur, hanya sesapan minum", 10: "total di tempat tidur, hanya perawatan mulut, mengantuk/koma", 0: "meninggal" };
const KPS_D = { 100: "normal, tanpa keluhan", 90: "aktivitas normal, gejala ringan", 80: "aktivitas normal dengan usaha", 70: "merawat diri, tidak mampu bekerja", 60: "sesekali perlu bantuan", 50: "sering perlu bantuan dan perawatan medis", 40: "disabilitas, perlu perawatan khusus", 30: "disabilitas berat, indikasi rawat inap", 20: "sakit berat, perlu terapi suportif aktif", 10: "moribund" };
const SKOR_PHQ = [[0, "Tidak pernah"], [1, "Beberapa hari"], [2, "> separuh hari"], [3, "Hampir setiap hari"]];

/* ================= DEFINISI FORMULIR (mengikuti format askep) ================= */
const YT = ["Ya", "Tidak"], AT = ["Ada", "Tidak ada"], AD = ["Adekuat", "Terganggu"];
const FORM = {
  kaj_ab: [
    { h: "Data pengkajian" },
    { t: "txt", id: "meta_jam", l: "Tanggal/jam pengkajian", ph: "18-12-2026 / 13.45" },
    { t: "txt", id: "meta_ruang", l: "Ruang/setting", ph: "Melati 2 · Bed 4" },
    { t: "sel", id: "meta_pengkaji", l: "Pengkaji (peran)", o: ["Perawat penanggung jawab", "Perawat pelaksana"] },
    { t: "chk", id: "meta_sumber", l: "Sumber data", o: ["Pasien", "Keluarga", "Rekam medis", "Tim kesehatan lain"] },
    { h: "A. Identitas pasien" }, { ro: IDENTITAS },
    { h: "B. Identitas keluarga, caregiver utama, dan pengambil keputusan" }, { ro: KELUARGA },
  ],
  kaj_c: [
    { rm: `<b>Catatan rekam medis.</b> ${esc(PASIEN.riwayat)}` },
    { t: "ta", id: "c_keluhan", l: "1. Keluhan utama saat pengkajian", ph: "Keluhan yang paling dirasakan pasien saat ini, dengan kata-kata pasien" },
    { t: "ta", id: "c_sekarang", l: "2. Riwayat penyakit sekarang", hint: "kronologis sampai dirujuk ke tim paliatif", ph: "Uraikan dari keluhan pertama, diagnosis, terapi, perburukan, hingga alasan dirawat" },
    { t: "ta", id: "c_dahulu", l: "3. Riwayat penyakit dahulu & komorbid", ph: PASIEN.dahulu },
    { t: "rad", id: "c_alergi", l: "4. Riwayat alergi", o: ["Tidak ada", "Ada"] },
    { t: "txt", id: "c_alergi_x", l: "Sebutkan alergi", if: () => F().c_alergi === "Ada", ph: "obat/makanan/lainnya" },
    { t: "ta", id: "c_gaya", l: "5. Kebiasaan & gaya hidup", hint: "rokok, alkohol, makan, aktivitas, herbal" },
    { h: "Riwayat terapi penyakit dasar (rekam medis)" }, { tbl: [["Tanggal/periode", "Jenis terapi", "Tempat", "Respons/efek samping"], TERAPI_RIW] },
    { h: "6. Riwayat kesehatan keluarga & genogram (3 generasi)" },
    { rm: `<b>Catatan rekam medis.</b> ${esc(PASIEN.keluarga)}` },
    { t: "ta", id: "c_genogram", l: "Uraian genogram", hint: "tandai pasien, serumah, caregiver utama, penyakit serupa", ph: "Generasi I: … Generasi II: … Generasi III: …" },
  ],
  kaj_d: [
    { h: "Pasien" },
    { t: "rad", id: "d_p_dx", l: "Mengetahui diagnosis", o: ["Ya", "Sebagian", "Tidak"] },
    { t: "rad", id: "d_p_tujuan", l: "Memahami tujuan terapi (kuratif/paliatif)", o: ["Ya", "Sebagian", "Tidak"] },
    { t: "rad", id: "d_p_prog", l: "Memahami prognosis", o: ["Ya", "Sebagian", "Tidak"] },
    { t: "rad", id: "d_p_info", l: "Preferensi menerima informasi", o: ["Rinci", "Garis besar", "Diwakilkan keluarga"] },
    { t: "ta", id: "d_p_harap", l: "Harapan terhadap perawatan" }, { t: "ta", id: "d_p_khawatir", l: "Kekhawatiran terbesar" },
    { h: "Keluarga" },
    { t: "rad", id: "d_k_dx", l: "Mengetahui diagnosis", o: ["Ya", "Sebagian", "Tidak"] },
    { t: "rad", id: "d_k_tujuan", l: "Memahami tujuan terapi", o: ["Ya", "Sebagian", "Tidak"] },
    { t: "rad", id: "d_k_prog", l: "Memahami prognosis", o: ["Ya", "Sebagian", "Tidak"] },
    { t: "rad", id: "d_k_kolusi", l: "Permintaan merahasiakan informasi dari pasien (kolusi)", o: ["Ada", "Tidak ada"] },
    { t: "ta", id: "d_k_harap", l: "Harapan terhadap perawatan" }, { t: "ta", id: "d_k_khawatir", l: "Kekhawatiran terbesar" },
  ],
  kaj_e: [
    { h: "Skrining kebutuhan paliatif" },
    { t: "rad", id: "e_sq", l: "Surprise Question", hint: "“Apakah Anda akan terkejut bila pasien meninggal dalam 12 bulan ke depan?”", o: ["Ya, terkejut", "Tidak terkejut"] },
    { t: "chk", id: "e_spict_u", l: "SPICT · indikator umum", o: ["Rawat inap tak terencana", "Status performa buruk/menurun", "Bergantung pada orang lain untuk perawatan", "Caregiver butuh dukungan lebih", "Penurunan BB bermakna", "Gejala menetap meski terapi optimal", "Pasien/keluarga meminta perawatan paliatif"] },
    { t: "chk", id: "e_spict_k", l: "SPICT · indikator klinis", o: ["Kanker", "Demensia/frailty", "Penyakit neurologis", "Jantung/pembuluh darah", "Pernapasan", "Ginjal", "Hati", "Lainnya"] },
    { calc: "spict" },
    { t: "txt", id: "e_skrinrs", l: "Instrumen skrining paliatif RS (bila ada)", ph: "Skor …" },
    { h: "Status fungsional & prognostik" },
    { t: "sel", id: "e_pps", l: "Palliative Performance Scale (PPSv2)", o: [["", "Pilih…"], ...[100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 0].map(v => [String(v), `${v}% · ${PPS_D[v]}`])] },
    { t: "sel", id: "e_kps", l: "Karnofsky Performance Status (opsional)", o: [["", "Pilih…"], ...[100, 90, 80, 70, 60, 50, 40, 30, 20, 10].map(v => [String(v), `${v} · ${KPS_D[v]}`])] },
    { t: "rad", id: "e_ecog", l: "ECOG Performance Status", o: ["0", "1", "2", "3", "4"], info: "ecog" },
    { h: "Palliative Prognostic Index (PPI)" },
    { t: "rad", id: "e_ppi_asupan", l: "Asupan oral", o: ["Normal", "Menurun sedang", "Sangat menurun"] },
    { t: "rad", id: "e_ppi_edema", l: "Edema", o: AT },
    { t: "rad", id: "e_ppi_sesak", l: "Sesak napas saat istirahat", o: AT },
    { t: "rad", id: "e_ppi_delir", l: "Delirium", o: AT },
    { calc: "ppi" },
    { h: "Indeks Barthel (ADL)" },
    { t: "inst", id: "e_bar", l: "Indeks Barthel", items: [["Makan", [[0, "Tidak mampu"], [5, "Perlu bantuan"], [10, "Mandiri"]]], ["Mandi", [[0, "Bergantung"], [5, "Mandiri"]]], ["Perawatan diri (wajah, rambut, gigi)", [[0, "Perlu bantuan"], [5, "Mandiri"]]], ["Berpakaian", [[0, "Bergantung"], [5, "Sebagian dibantu"], [10, "Mandiri"]]], ["BAB", [[0, "Inkontinen"], [5, "Kadang inkontinen"], [10, "Kontinen"]]], ["BAK", [[0, "Inkontinen/kateter"], [5, "Kadang inkontinen"], [10, "Kontinen"]]], ["Penggunaan toilet", [[0, "Bergantung"], [5, "Perlu bantuan"], [10, "Mandiri"]]], ["Transfer (tempat tidur–kursi)", [[0, "Tidak mampu"], [5, "Bantuan besar"], [10, "Bantuan kecil"], [15, "Mandiri"]]], ["Mobilitas", [[0, "Tidak mampu"], [5, "Kursi roda mandiri"], [10, "Berjalan dibantu"], [15, "Mandiri"]]], ["Naik tangga", [[0, "Tidak mampu"], [5, "Perlu bantuan"], [10, "Mandiri"]]]], calc: "barthel" },
    { h: "Fase & ukuran penyakit" },
    { t: "rad", id: "e_fase", l: "Fase perawatan paliatif", o: ["Stabil", "Tidak stabil", "Memburuk", "Terminal"] },
    { t: "ta", id: "e_spesifik", l: "Ukuran spesifik penyakit dasar", hint: "kanker: TNM; gagal jantung: NYHA, EF; PPOK: mMRC, GOLD, CAT; ginjal: eGFR; HIV: CD4", ph: "TNM: …" },
    { t: "txt", id: "e_qol", l: "Kualitas hidup (EORTC QLQ-C15-PAL)", ph: "Skor … (bila tersedia)" },
  ],
  kaj_g: [
    { h: "Tanda vital & antropometri" },
    { t: "txt", id: "g_gcs", l: "Kesadaran / GCS", ph: "Compos mentis, E4V5M6" },
    { t: "num", id: "g_sis", l: "Tekanan darah sistolik", u: "mmHg" }, { t: "num", id: "g_dia", l: "Tekanan darah diastolik", u: "mmHg" },
    { t: "num", id: "g_n", l: "Frekuensi nadi", u: "×/menit" }, { t: "rad", id: "g_irama", l: "Irama nadi", o: ["Teratur", "Tidak teratur"] },
    { t: "num", id: "g_rr", l: "Frekuensi napas", u: "×/menit" }, { t: "num", id: "g_suhu", l: "Suhu", u: "°C" },
    { t: "num", id: "g_spo2", l: "SpO₂", u: "%" }, { t: "rad", id: "g_o2", l: "Pengukuran SpO₂", o: ["Udara ruangan", "Dengan O₂"] }, { t: "num", id: "g_o2l", l: "Aliran O₂", u: "L/menit", if: () => F().g_o2 === "Dengan O₂" },
    { t: "num", id: "g_tb", l: "Tinggi badan", u: "cm" }, { t: "num", id: "g_bb", l: "Berat badan", u: "kg" }, { calc: "imt" },
    { t: "num", id: "g_lila", l: "Lingkar lengan atas (LiLA)", u: "cm" },
    { t: "num", id: "g_bblalu", l: "Berat badan 3–6 bulan lalu", u: "kg" }, { calc: "bbturun" },
    { h: "Pemeriksaan fisik per area (hasil · temuan masalah)" },
    ...[["umum", "Keadaan umum & penampilan"], ["kepala", "Kepala, wajah, rambut"], ["mata", "Mata"], ["thtm", "Telinga, hidung, mulut, tenggorok", "mukositis, xerostomia, kandidiasis, menelan"], ["leher", "Leher", "KGB, JVP"], ["dada", "Dada dan paru"], ["jantung", "Jantung"], ["payudara", "Payudara & aksila", "bila relevan"], ["abdomen", "Abdomen", "asites, organomegali, bising usus"], ["genital", "Genitalia & perineum"], ["eks", "Ekstremitas", "edema, kekuatan otot, ROM"], ["kulit", "Kulit & integumen", "turgor, luka, lesi"], ["neuro", "Neurologis", "orientasi, defisit fokal, kejang"], ["alat", "Alat terpasang", "infus, NGT, kateter, drain, stoma, port, pigtail"]].map(([id, l, hint]) => ({ t: "pair", id: "g_" + id, l, hint })),
  ],
  j1: [
    { t: "rad", id: "j1_ada", l: "Keluhan nyeri", o: AT },
    { h: "Karakteristik nyeri (PQRST)" },
    { t: "txt", id: "j1_p", l: "P · pemicu/pereda" }, { t: "txt", id: "j1_q", l: "Q · kualitas" }, { t: "txt", id: "j1_r", l: "R · lokasi/penjalaran" },
    { t: "nrs", id: "j1_s_kini", l: "S · NRS saat ini" }, { t: "nrs", id: "j1_s_berat", l: "S · NRS terberat 24 jam" }, { t: "nrs", id: "j1_s_rata", l: "S · NRS rata-rata" },
    { t: "txt", id: "j1_t", l: "T · awitan, durasi, pola" },
    { t: "chk", id: "j1_jenis", l: "Jenis nyeri", o: ["Nosiseptif somatik", "Nosiseptif viseral", "Neuropatik", "Campuran"] },
    { t: "rad", id: "j1_bt", l: "Nyeri terobosan (breakthrough)", o: AT }, { t: "num", id: "j1_bt_x", l: "Frekuensi nyeri terobosan", u: "kali/hari", if: () => F().j1_bt === "Ada" },
    { t: "rad", id: "j1_tl", l: "Pasien tidak mampu melaporkan nyeri", o: YT },
    { t: "inst", id: "j1_painad", l: "PAINAD", if: () => F().j1_tl === "Ya", items: [["Pernapasan", [[0, "Normal"], [1, "Sesekali berat, hiperventilasi singkat"], [2, "Berat/bising, Cheyne-Stokes"]]], ["Vokalisasi negatif", [[0, "Tidak ada"], [1, "Sesekali merintih"], [2, "Berulang memanggil, menangis"]]], ["Ekspresi wajah", [[0, "Tersenyum/datar"], [1, "Sedih, takut, mengernyit"], [2, "Meringis"]]], ["Bahasa tubuh", [[0, "Rileks"], [1, "Tegang, gelisah"], [2, "Kaku, mengepal, menarik diri"]]], ["Dapat ditenangkan", [[0, "Tidak perlu"], [1, "Dengan suara/sentuhan"], [2, "Tidak dapat ditenangkan"]]]], calc: "painad" },
    { h: "Manajemen nyeri" },
    { rm: "<b>Analgesik saat ini (rekam medis):</b> morfin lepas cepat 5 mg oral tiap 4 jam, rescue 2,5 mg bila NRS ≥ 4; deksametason 4 mg IV pagi." },
    { t: "rad", id: "j1_who", l: "Tahap tangga analgesik WHO", o: ["1", "2", "3"] }, { t: "rad", id: "j1_adj", l: "Analgesik adjuvan", o: AT },
    { t: "chk", id: "j1_es", l: "Efek samping opioid", o: ["Konstipasi", "Mual/muntah", "Sedasi", "Pruritus", "Mioklonus", "Depresi napas", "Tidak ada"] },
    { t: "nrs", id: "j1_target", l: "Target nyeri yang dapat diterima pasien" },
    { t: "chk", id: "j1_dampak", l: "Dampak nyeri", o: ["Tidur", "Makan", "Mobilitas", "Suasana hati", "Relasi sosial", "Ibadah"] },
    { h: "Komponen total pain" },
    { t: "txt", id: "j1_tp_f", l: "Fisik" }, { t: "txt", id: "j1_tp_p", l: "Psikologis" }, { t: "txt", id: "j1_tp_s", l: "Sosial" }, { t: "txt", id: "j1_tp_sp", l: "Spiritual" },
    { t: "chk", id: "j1_hambat", l: "Hambatan manajemen nyeri", o: ["Takut ketergantungan opioid", "Takut efek samping", "Keyakinan nyeri harus ditahan", "Akses/ketersediaan obat", "Lainnya"] },
    { t: "ta", id: "j1_nonfarm", l: "Metode nonfarmakologis yang digunakan/diinginkan" },
  ],
  j2: [
    { h: "Pernapasan" },
    { t: "rad", id: "j2_sesak", l: "Sesak", o: YT }, { t: "nrs", id: "j2_sesak_nrs", l: "Skala sesak (NRS)", if: () => F().j2_sesak === "Ya" },
    { t: "rad", id: "j2_mmrc", l: "mMRC", o: ["0", "1", "2", "3", "4"], if: () => F().j2_sesak === "Ya" },
    { t: "rad", id: "j2_batuk", l: "Batuk/sekret", o: YT }, { t: "rad", id: "j2_lendir", l: "Suara napas berlendir", o: YT },
    { t: "rad", id: "j2_alat", l: "Alat bantu napas", o: ["Nasal kanul", "Masker", "NIV", "Tidak ada"] }, { t: "txt", id: "j2_posisi", l: "Posisi nyaman" },
    { h: "Nutrisi & hidrasi" },
    { t: "rad", id: "j2_nafsu", l: "Nafsu makan", o: ["Baik", "Menurun"] }, { t: "rad", id: "j2_mual", l: "Mual/muntah", o: YT }, { t: "rad", id: "j2_disfagia", l: "Disfagia", o: YT }, { t: "rad", id: "j2_mulut", l: "Mukositis/mulut kering", o: YT },
    { t: "num", id: "j2_asupan", l: "Asupan", u: "% porsi" },
    { t: "inst", id: "j2_mst", l: "Malnutrition Screening Tool (MST)", items: [["Penurunan BB tanpa disengaja", [[0, "Tidak"], [2, "Tidak yakin"], [1, "Ya, 1–5 kg"], [2, "Ya, 6–10 kg"], [3, "Ya, 11–15 kg"], [4, "Ya, > 15 kg"]]], ["Makan berkurang karena nafsu makan menurun", [[0, "Tidak"], [1, "Ya"]]]], calc: "mst" },
    { t: "rad", id: "j2_kakeksia", l: "Tanda kakeksia", o: YT }, { t: "txt", id: "j2_hidrasi", l: "Status hidrasi/balans cairan" }, { t: "rad", id: "j2_diet", l: "Diet dan rute", o: ["Oral", "NGT", "Parenteral"] },
    { t: "ta", id: "j2_makna", l: "Makna makan bagi pasien & keluarga" },
    { h: "Eliminasi" },
    { t: "rad", id: "j2_bak", l: "BAK", o: ["Normal", "Retensi", "Inkontinensia", "Kateter"] }, { t: "num", id: "j2_bak_ml", l: "Produksi urine", u: "mL/24 jam", if: () => F().j2_bak === "Kateter" },
    { t: "num", id: "j2_bab_hari", l: "BAB terakhir", u: "hari lalu" }, { t: "rad", id: "j2_bab", l: "Pola BAB", o: ["Normal", "Konstipasi", "Diare"] },
    { t: "sel", id: "j2_bristol", l: "Skala feses Bristol", o: [["", "Pilih…"], ["1", "Tipe 1 · gumpalan keras terpisah"], ["2", "Tipe 2 · bentuk sosis bergumpal"], ["3", "Tipe 3 · sosis dengan retakan"], ["4", "Tipe 4 · sosis halus dan lunak"], ["5", "Tipe 5 · potongan lunak bertepi jelas"], ["6", "Tipe 6 · lembek bertepi tidak rata"], ["7", "Tipe 7 · cair tanpa bentuk padat"]] },
    { h: "Aktivitas & istirahat" },
    { t: "nrs", id: "j2_lelah", l: "Kelelahan (NRS)" }, { t: "num", id: "j2_tidur", l: "Lama tidur", u: "jam/malam" }, { t: "rad", id: "j2_gtidur", l: "Gangguan tidur", o: YT },
    { t: "inst", id: "j2_morse", l: "Morse Fall Scale", items: [["Riwayat jatuh (3 bulan)", [[0, "Tidak"], [25, "Ya"]]], ["Diagnosis sekunder", [[0, "Tidak"], [15, "Ya"]]], ["Alat bantu jalan", [[0, "Tidak ada/tirah baring/dibantu perawat"], [15, "Kruk/tongkat/walker"], [30, "Berpegangan pada furnitur"]]], ["Terpasang infus/heparin lock", [[0, "Tidak"], [20, "Ya"]]], ["Gaya berjalan", [[0, "Normal/tirah baring/kursi roda"], [10, "Lemah"], [20, "Terganggu"]]], ["Status mental", [[0, "Sadar akan kemampuannya"], [15, "Lupa keterbatasannya"]]]], calc: "morse" },
    { h: "Integritas kulit" },
    { t: "inst", id: "j2_braden", l: "Skala Braden", items: [["Persepsi sensori", [[1, "Terbatas total"], [2, "Sangat terbatas"], [3, "Sedikit terbatas"], [4, "Tidak terganggu"]]], ["Kelembapan", [[1, "Selalu lembap"], [2, "Sangat lembap"], [3, "Kadang lembap"], [4, "Jarang lembap"]]], ["Aktivitas", [[1, "Di tempat tidur"], [2, "Di kursi"], [3, "Kadang berjalan"], [4, "Sering berjalan"]]], ["Mobilitas", [[1, "Imobil total"], [2, "Sangat terbatas"], [3, "Sedikit terbatas"], [4, "Tidak terbatas"]]], ["Nutrisi", [[1, "Sangat buruk"], [2, "Mungkin kurang"], [3, "Adekuat"], [4, "Sangat baik"]]], ["Gesekan & geseran", [[1, "Bermasalah"], [2, "Berpotensi bermasalah"], [3, "Tidak bermasalah"]]]], calc: "braden" },
    { t: "rad", id: "j2_lt", l: "Luka tekan", o: AT }, { t: "txt", id: "j2_lt_x", l: "Stadium/lokasi luka tekan", if: () => F().j2_lt === "Ada" },
    { t: "rad", id: "j2_fung", l: "Luka kanker/fungating", o: AT }, { t: "txt", id: "j2_fung_x", l: "Bau, eksudat, perdarahan, nyeri", if: () => F().j2_fung === "Ada" },
    { t: "rad", id: "j2_edema", l: "Edema/limfedema", o: AT }, { t: "rad", id: "j2_pruritus", l: "Pruritus", o: AT },
    { h: "Kognitif & neurologis" },
    { t: "rad", id: "j2_orient", l: "Orientasi", o: ["Baik", "Terganggu"] },
    { t: "inst", id: "j2_4at", l: "4AT (skrining delirium)", items: [["Kewaspadaan", [[0, "Normal"], [4, "Mengantuk/agitasi jelas"]]], ["AMT4 (umur, tgl lahir, tempat, tahun)", [[0, "Semua benar"], [1, "1 salah"], [2, "≥ 2 salah/tidak dapat dites"]]], ["Atensi (sebut bulan mundur)", [[0, "≥ 7 bulan benar"], [1, "Mulai, < 7 bulan/menolak"], [2, "Tidak dapat dites"]]], ["Perubahan akut/fluktuasi", [[0, "Tidak"], [4, "Ya"]]]], calc: "at4" },
    { t: "sel", id: "j2_rass", l: "RASS", o: [["", "Pilih…"], ["+4", "+4 · Agresif"], ["+3", "+3 · Sangat gelisah"], ["+2", "+2 · Gelisah"], ["+1", "+1 · Resah"], ["0", "0 · Sadar dan tenang"], ["-1", "−1 · Mengantuk"], ["-2", "−2 · Sedasi ringan"], ["-3", "−3 · Sedasi sedang"], ["-4", "−4 · Sedasi dalam"], ["-5", "−5 · Tidak dapat dibangunkan"]] },
    { t: "rad", id: "j2_kejang", l: "Kejang", o: AT }, { t: "chk", id: "j2_sensori", l: "Gangguan sensori", o: ["Penglihatan", "Pendengaran", "Tidak ada"] },
    { h: "Termoregulasi & lingkungan" },
    { t: "chk", id: "j2_termo", l: "Termoregulasi", o: ["Demam", "Hipotermia", "Keringat malam", "Tidak ada"] },
    { t: "rad", id: "j2_suasana", l: "Suasana", o: ["Tenang", "Bising"] }, { t: "rad", id: "j2_cahaya", l: "Pencahayaan/suhu", o: ["Nyaman", "Tidak"] }, { t: "rad", id: "j2_privasi", l: "Privasi", o: ["Terjaga", "Kurang"] },
    { t: "txt", id: "j2_barang", l: "Barang pribadi/suasana yang menenangkan" },
  ],
  j3: [
    { t: "rad", id: "j3_hormat_p", l: "Diperlakukan dengan hormat · oleh petugas", o: AD }, { t: "rad", id: "j3_hormat_k", l: "Diperlakukan dengan hormat · oleh keluarga", o: AD },
    { t: "rad", id: "j3_berharga", l: "Rasa berharga & perubahan peran", o: AD }, { t: "txt", id: "j3_berharga_x", l: "Peran yang berubah akibat sakit" },
    { t: "rad", id: "j3_citra", l: "Citra tubuh", o: AD }, { t: "txt", id: "j3_citra_x", l: "Keterangan citra tubuh", ph: "alopesia, stoma, luka, edema, penurunan BB…" },
    { t: "rad", id: "j3_beban", l: "Merasa menjadi beban/malu/rendah diri", o: AT },
    { t: "rad", id: "j3_privasi", l: "Privasi dan kesopanan", o: ["Terjaga", "Kurang terjaga"] }, { t: "txt", id: "j3_privasi_x", l: "Preferensi terkait agama/budaya", ph: "mis. perawat sesama jenis kelamin" },
    { t: "rad", id: "j3_kapasitas", l: "Kapasitas mengambil keputusan", o: ["Mampu", "Terbatas", "Tidak mampu"] },
    { t: "rad", id: "j3_libat", l: "Keterlibatan dalam keputusan perawatan", o: ["Dilibatkan", "Sebagian", "Tidak dilibatkan"] },
    { t: "ta", id: "j3_goc", l: "Tujuan perawatan (goals of care)" },
    { t: "rad", id: "j3_acp", l: "Advance Care Planning", o: ["Sudah dibahas", "Belum dibahas"] }, { t: "txt", id: "j3_acp_x", l: "Nilai & preferensi yang ingin dihormati" },
    { t: "rad", id: "j3_tempat", l: "Preferensi tempat perawatan/meninggal", o: ["Rumah", "Rumah sakit", "Hospis", "Belum ditentukan"] },
    { t: "rad", id: "j3_dnr", l: "Keputusan resusitasi (DNR) & penolakan tindakan", o: ["Sudah, terdokumentasi", "Belum dibahas"] }, { t: "txt", id: "j3_dnr_x", l: "Tindakan yang ditolak", ph: "intubasi, ICU, NGT, cairan parenteral…", if: () => F().j3_dnr === "Sudah, terdokumentasi" },
    { t: "ta", id: "j3_pribadi", l: "Hal yang paling penting bagi pasien sebagai pribadi", hint: "“Apa yang perlu kami ketahui tentang Bapak sebagai pribadi agar dapat merawat dengan sebaik-baiknya?”" },
  ],
  j4: [
    { t: "nrs", id: "j4_dt", l: "Distress Thermometer (0–10)" }, { calc: "dt" }, { t: "txt", id: "j4_dt_x", l: "Sumber distres utama" },
    { h: "Kecemasan & depresi" },
    { t: "rad", id: "j4_lapor", l: "Skrining GAD-2/PHQ-2 (laporan diri pasien)", o: ["Dapat dinilai", "Tidak dapat dinilai"] },
    { t: "inst", id: "j4_gad2", if: () => F().j4_lapor !== "Tidak dapat dinilai", l: "GAD-2 (2 minggu terakhir)", items: [["Merasa gugup, cemas, atau tegang", SKOR_PHQ], ["Tidak mampu menghentikan/mengendalikan rasa khawatir", SKOR_PHQ]], calc: "gad2" },
    { t: "inst", id: "j4_phq2", if: () => F().j4_lapor !== "Tidak dapat dinilai", l: "PHQ-2 (2 minggu terakhir)", items: [["Kurang berminat atau senang melakukan sesuatu", SKOR_PHQ], ["Merasa sedih, murung, atau putus asa", SKOR_PHQ]], calc: "phq2" },
    { h: "Emosi & koping" },
    { t: "rad", id: "j4_takut", l: "Takut", o: AT }, { t: "rad", id: "j4_marah", l: "Marah", o: AT }, { t: "rad", id: "j4_salah", l: "Rasa bersalah", o: AT },
    { t: "txt", id: "j4_takut_x", l: "Objek ketakutan", ph: "kematian, nyeri, ditinggalkan, membebani keluarga" },
    { t: "rad", id: "j4_putusasa", l: "Keputusasaan berat/ungkapan ingin mempercepat kematian", o: AT }, { calc: "putusasa" },
    { t: "rad", id: "j4_koping", l: "Mekanisme koping", o: ["Adaptif", "Maladaptif"] }, { t: "txt", id: "j4_kekuatan", l: "Sumber kekuatan pasien" },
    { h: "Pengkajian spiritual (FICA)", info: "fica" },
    { t: "txt", id: "j4_f", l: "F · keyakinan/makna" }, { t: "txt", id: "j4_i", l: "I · pentingnya dalam hidup & sakit" }, { t: "txt", id: "j4_c", l: "C · komunitas pendukung" }, { t: "txt", id: "j4_a", l: "A · cara tim membantu" },
    { t: "rad", id: "j4_dspirit", l: "Distres spiritual", o: AT }, { t: "rad", id: "j4_ibadah", l: "Kebutuhan ibadah selama dirawat", o: ["Terpenuhi", "Terhambat"] }, { t: "txt", id: "j4_ibadah_x", l: "Cara bersuci/ibadah/rohaniwan" },
    { t: "rad", id: "j4_urusan", l: "Urusan yang belum selesai", o: AT }, { t: "txt", id: "j4_urusan_x", l: "Keterangan urusan", ph: "wasiat, utang, minta/memberi maaf, ingin bertemu seseorang…" },
    { t: "ta", id: "j4_harapan", l: "Harapan saat ini" },
    { t: "rad", id: "j4_siap_p", l: "Kesiapan menghadapi kematian · pasien", o: ["Siap", "Belum siap", "Tidak terkaji"] }, { t: "rad", id: "j4_siap_k", l: "Kesiapan menghadapi kematian · keluarga", o: ["Siap", "Belum siap", "Tidak terkaji"] },
  ],
  j5: [
    { t: "rad", id: "j5_cg", l: "Caregiver selama dirawat", o: ["Formal", "Informal"] }, { t: "txt", id: "j5_cg_x", l: "Siapa caregiver" },
    { t: "rad", id: "j5_hadir", l: "Kehadiran keluarga & orang terdekat", o: ["Adekuat", "Kurang"] }, { t: "txt", id: "j5_hadir_x", l: "Frekuensi kunjungan; yang paling ingin mendampingi" },
    { t: "rad", id: "j5_relasi", l: "Kualitas hubungan dengan keluarga", o: AD },
    { t: "rad", id: "j5_konflik", l: "Hambatan komunikasi/konflik keluarga", o: AT }, { t: "rad", id: "j5_ubah", l: "Perubahan hubungan akibat penyakit", o: AT },
    { t: "rad", id: "j5_anak", l: "Anak/cucu di bawah umur yang perlu dipersiapkan", o: AT },
    { t: "num", id: "j5_zbi", l: "Beban caregiver (ZBI versi singkat)", u: "skor" }, { t: "rad", id: "j5_zbi_kat", l: "Kategori beban", o: ["Ringan", "Sedang", "Berat"] }, { t: "txt", id: "j5_zbi_x", l: "Kelelahan & kesehatan caregiver" },
    { t: "ta", id: "j5_info", l: "Kebutuhan informasi & pelatihan keluarga" },
    { t: "rad", id: "j5_duka", l: "Duka antisipatif pada keluarga", o: AT }, { t: "txt", id: "j5_duka_x", l: "Bentuk duka", ph: "menangis, menolak, tawar-menawar, menarik diri" },
    { t: "rad", id: "j5_sosial", l: "Dukungan sosial & finansial", o: ["Memadai", "Tidak memadai"] }, { t: "txt", id: "j5_sosial_x", l: "Keterangan", ph: "pembiayaan, transportasi, pekerjaan, layanan komunitas" },
    { t: "ta", id: "j5_budaya", l: "Nilai budaya keluarga terkait sakit & kematian" },
    { t: "rad", id: "j5_rohani", l: "Kebutuhan pendampingan rohaniwan", o: AT },
  ],
  kaj_k: [
    { h: "Tanda menjelang ajal" },
    ...[["kes", "Penurunan kesadaran/lebih banyak tidur"], ["oral", "Asupan oral sangat menurun/sulit menelan"], ["napas", "Perubahan pola napas (Cheyne-Stokes, apnea, napas mandibular)"], ["rattle", "Suara napas berlendir (death rattle)"], ["akral", "Akral dingin, mottling, sianosis perifer"], ["urin", "Oliguria/anuria"], ["gelisah", "Gelisah terminal/delirium"], ["td", "Tekanan darah menurun, nadi lemah"]].map(([id, l]) => ({ t: "rad", id: "k_" + id, l, o: ["Ada", "Tidak"] })),
    { calc: "ajal" },
    { h: "Kebutuhan pada fase terminal (rencana/keterangan)" },
    ...[["goc", "Kesepakatan tujuan perawatan dengan keluarga"], ["stop", "Penghentian terapi & pemeriksaan tidak esensial"], ["obat", "Ketersediaan obat antisipatif (nyeri, sesak, sekret, gelisah)"], ["dampingi", "Persiapan & pendampingan keluarga"], ["ritual", "Ritual keagamaan menjelang ajal"], ["jenazah", "Perawatan jenazah sesuai agama & budaya"], ["duka", "Rencana dukungan duka (bereavement)"]].map(([id, l]) => ({ t: "txt", id: "k_r_" + id, l })),
  ],
  pulang: [
    ...[["tujuan", "Tujuan & tempat perawatan setelah pulang"], ["gejala", "Manajemen gejala di rumah", "obat, jadwal, dosis rescue, efek samping"], ["edukasi", "Edukasi & pelatihan caregiver", "posisi, perawatan mulut, luka, kateter, makan"], ["bahaya", "Tanda bahaya & kapan menghubungi layanan"], ["alat", "Alat bantu & kebutuhan di rumah", "oksigen, kasur antidekubitus, kursi roda"], ["rujuk", "Rujukan & koordinasi layanan", "tim paliatif RS, home care, puskesmas, PRB, pekerja sosial, rohaniwan"], ["psiko", "Dukungan psikososial-spiritual & rencana dukungan duka"], ["dok", "Dokumen yang dibawa pulang", "resume, ACP/DNR, jadwal kontrol"]].map(([id, l, hint]) => ({ t: "pair2", id: "pl_" + id, l, hint })),
  ],
};
/* ================= PANDUAN (dari lampiran format askep) ================= */
const INFO = {
  ecog: `<table class="tb"><tr><th>Skor</th><th>Deskripsi</th></tr>${[["0", "Aktif penuh seperti sebelum sakit"], ["1", "Terbatas aktivitas berat, mampu kerja ringan"], ["2", "Merawat diri, tidak mampu bekerja; aktif > 50% waktu terjaga"], ["3", "Perawatan diri terbatas; di tempat tidur/kursi > 50% waktu terjaga"], ["4", "Tidak mampu merawat diri; sepenuhnya di tempat tidur/kursi"]].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join("")}</table>`,
  fica: `<table class="tb">${[["F · Faith", "Apakah Bapak/Ibu memiliki keyakinan atau hal yang memberi makna dalam hidup?"], ["I · Importance", "Seberapa penting keyakinan itu, terutama selama sakit ini?"], ["C · Community", "Apakah Bapak/Ibu menjadi bagian dari komunitas keagamaan atau kelompok pendukung?"], ["A · Address in care", "Bagaimana tim kesehatan dapat membantu kebutuhan spiritual Bapak/Ibu?"]].map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td></tr>`).join("")}</table>`,
};

/* ================= UTILITAS NILAI ================= */
const INST = {}; const DEF = {};
Object.values(FORM).flat().forEach(f => { if (f.id) DEF[f.id] = f; if (f.t === "inst") INST[f.id] = f.items; });
const v = id => F()[id];
const isi = x => Array.isArray(x) ? x.length > 0 : x !== undefined && x !== null && String(x).trim() !== "";
const nn = id => { const x = Number(String(v(id) ?? "").replace(",", ".")); return isi(v(id)) && !isNaN(x) ? x : null; };
const skor = id => { const it = INST[id]; let tot = 0, n = 0; it.forEach((r, i) => { const j = v(`${id}.${i}`); if (isi(j)) { tot += r[1][+j][0]; n++; } }); return { tot, n, max: it.length, lengkap: n === it.length }; };
const tag = (t, k) => `<span class="tag ${k || ""}">${t}</span>`;
const belum = (s, id) => s.n ? `${s.n}/${s.max} butir terisi · skor sementara <b>${s.tot}</b>` : `<span class="mute">Belum diisi</span>`;

/* ================= KALKULASI OTOMATIS ================= */
const CALC = {
  spict() { const u = (v("e_spict_u") || []).length, k = (v("e_spict_k") || []).length; if (!u && !k) return `<span class="mute">Centang indikator SPICT</span>`; const ya = u >= 2 && k >= 1; return `Indikator umum <b>${u}</b> · klinis <b>${k}</b> → ${ya ? tag("Membutuhkan perawatan paliatif", "merah") : tag("Belum memenuhi kriteria (≥ 2 umum + ≥ 1 klinis)", "abu")}`; },
  ppi() {
    const pps = nn("e_pps"), a = v("e_ppi_asupan"), e = v("e_ppi_edema"), s = v("e_ppi_sesak"), d = v("e_ppi_delir");
    if (pps === null || !a || !e || !s || !d) return `<span class="mute">Lengkapi PPS (bagian atas) dan empat komponen PPI</span>`;
    const t = (pps <= 20 ? 4 : pps <= 50 ? 2.5 : 0) + ({ "Sangat menurun": 2.5, "Menurun sedang": 1, Normal: 0 }[a]) + (e === "Ada" ? 1 : 0) + (s === "Ada" ? 3.5 : 0) + (d === "Ada" ? 4 : 0);
    return `Skor PPI <b>${String(t).replace(".", ",")}</b> → ${t > 6 ? tag("> 6 · harapan hidup < 3 minggu", "merah") : t > 4 ? tag("> 4 · harapan hidup < 6 minggu", "kuning") : tag("≤ 4 · harapan hidup > 6 minggu", "hijau")}`;
  },
  barthel() { const s = skor("e_bar"); if (!s.lengkap) return belum(s); const t = s.tot; return `Skor <b>${t}</b>/100 → ${t <= 20 ? tag("Ketergantungan total", "merah") : t <= 60 ? tag("Ketergantungan berat", "merah") : t <= 90 ? tag("Ketergantungan sedang", "kuning") : t < 100 ? tag("Ketergantungan ringan", "hijau") : tag("Mandiri", "hijau")}`; },
  imt() { const b = nn("g_bb"), t = nn("g_tb"); if (!b || !t) return `<span class="mute">IMT dihitung dari TB dan BB</span>`; const i = b / Math.pow(t / 100, 2); return `IMT <b>${i.toFixed(1).replace(".", ",")}</b> kg/m² → ${i < 18.5 ? tag("Berat badan kurang", "merah") : i < 23 ? tag("Normal", "hijau") : i < 25 ? tag("Berisiko (Asia-Pasifik)", "kuning") : tag("Obesitas (Asia-Pasifik)", "kuning")}`; },
  bbturun() { const b = nn("g_bb"), l = nn("g_bblalu"); if (!b || !l) return `<span class="mute">Isi BB sekarang dan 3–6 bulan lalu</span>`; const d = l - b, p = d / l * 100; return `Penurunan <b>${d.toFixed(1).replace(".", ",")} kg (${p.toFixed(1).replace(".", ",")}%)</b> ${p > 5 ? tag("> 5% · bermakna, waspada kakeksia", "merah") : tag("≤ 5%", "hijau")}`; },
  painad() { const s = skor("j1_painad"); if (!s.lengkap) return belum(s); const t = s.tot; return `PAINAD <b>${t}</b>/10 → ${t === 0 ? tag("Tidak nyeri", "hijau") : t <= 3 ? tag("Nyeri ringan", "hijau") : t <= 6 ? tag("Nyeri sedang", "kuning") : tag("Nyeri berat", "merah")}`; },
  mst() { const s = skor("j2_mst"); if (!s.lengkap) return belum(s); return `MST <b>${s.tot}</b> → ${s.tot >= 2 ? tag("Berisiko malnutrisi · rujuk ahli gizi", "merah") : tag("Tidak berisiko", "hijau")}`; },
  morse() { const s = skor("j2_morse"); if (!s.lengkap) return belum(s); const t = s.tot; return `Morse <b>${t}</b> → ${t >= 45 ? tag("Risiko jatuh tinggi", "merah") : t >= 25 ? tag("Risiko jatuh sedang", "kuning") : tag("Risiko jatuh rendah", "hijau")}`; },
  braden() { const s = skor("j2_braden"); if (!s.lengkap) return belum(s); const t = s.tot; return `Braden <b>${t}</b>/23 → ${t <= 9 ? tag("Risiko luka tekan sangat tinggi", "merah") : t <= 12 ? tag("Risiko tinggi", "merah") : t <= 14 ? tag("Risiko sedang", "kuning") : t <= 18 ? tag("Risiko ringan", "kuning") : tag("Tidak berisiko", "hijau")}`; },
  at4() { const s = skor("j2_4at"); if (!s.lengkap) return belum(s); const t = s.tot; return `4AT <b>${t}</b>/12 → ${t >= 4 ? tag("Kemungkinan delirium (positif)", "merah") : t >= 1 ? tag("Kemungkinan gangguan kognitif", "kuning") : tag("Delirium tidak mungkin (negatif)", "hijau")}`; },
  dt() { const t = nn("j4_dt"); if (t === null) return `<span class="mute">Geser skala distres</span>`; return `Distress Thermometer <b>${t}</b> → ${t >= 4 ? tag("≥ 4 · perlu tindak lanjut", "merah") : tag("< 4", "hijau")}`; },
  gad2() { const s = skor("j4_gad2"); if (!s.lengkap) return belum(s); return `GAD-2 <b>${s.tot}</b>/6 → ${s.tot >= 3 ? tag("Skrining positif kecemasan · lanjut GAD-7/rujuk", "merah") : tag("Negatif", "hijau")}`; },
  phq2() { const s = skor("j4_phq2"); if (!s.lengkap) return belum(s); return `PHQ-2 <b>${s.tot}</b>/6 → ${s.tot >= 3 ? tag("Skrining positif depresi · lanjut PHQ-9/rujuk", "merah") : tag("Negatif", "hijau")}`; },
  putusasa() { return v("j4_putusasa") === "Ada" ? `<b style="color:var(--no)">Segera laporkan ke perawat penanggung jawab dan dokter.</b> Catat ucapan pasien apa adanya di CPPT.` : `<span class="mute">Bila ada, sistem menandai pasien di bilah peringatan.</span>`; },
  ajal() { const k = ["kes", "oral", "napas", "rattle", "akral", "urin", "gelisah", "td"]; const a = k.filter(x => v("k_" + x) === "Ada").length, n = k.filter(x => isi(v("k_" + x))).length; if (!n) return `<span class="mute">Belum dikaji</span>`; return `<b>${a}</b> dari 8 tanda ditemukan (${n}/8 dikaji) ${a >= 3 ? tag("Pertimbangkan fase terminal · lengkapi kebutuhan di bawah", "merah") : ""}`; },
};

/* ================= RENDER FIELD ================= */
let COND = [];
const opsi = o => Array.isArray(o) ? o : [o, o];
function kontrol(f) {
  const x = v(f.id);
  switch (f.t) {
    case "txt": return `<input type="text" data-f="${f.id}" value="${esc(x)}" placeholder="${esc(f.ph || "")}">`;
    case "num": return `<div class="inl"><input type="number" step="any" data-f="${f.id}" value="${esc(x)}"><span class="u">${f.u || ""}</span></div>`;
    case "ta": return `<textarea data-f="${f.id}" placeholder="${esc(f.ph || "")}">${esc(x)}</textarea>`;
    case "sel": return `<select data-f="${f.id}">${f.o.map(o => { const [a, b] = opsi(o); return `<option value="${esc(a)}"${String(x ?? "") === String(a) ? " selected" : ""}>${esc(b)}</option>`; }).join("")}</select>`;
    case "rad": return `<div class="opts">${f.o.map(o => `<button type="button" class="opt" data-r="${f.id}" data-v="${esc(o)}" aria-pressed="${x === o}">${esc(o)}</button>`).join("")}</div>`;
    case "chk": return `<div class="opts">${f.o.map(o => `<button type="button" class="opt cb" data-c="${f.id}" data-v="${esc(o)}" aria-pressed="${(x || []).includes(o)}">${esc(o)}</button>`).join("")}</div>`;
    case "nrs": return `<div class="nrs"><span class="u">0</span><input type="range" min="0" max="10" step="1" data-f="${f.id}" value="${isi(x) ? x : 0}" aria-label="${esc(f.l)}"><span class="u">10</span><output>${isi(x) ? x : "–"}</output></div>`;
    case "pair": return `<div class="grid2" style="gap:6px"><input type="text" data-f="${f.id}.h" value="${esc(v(f.id + ".h"))}" placeholder="Hasil pemeriksaan"><input type="text" data-f="${f.id}.m" value="${esc(v(f.id + ".m"))}" placeholder="Temuan masalah"></div>`;
    case "pair2": return `<div class="grid2" style="gap:6px;grid-template-columns:2fr 1fr"><textarea data-f="${f.id}.r" placeholder="Rencana">${esc(v(f.id + ".r"))}</textarea><input type="text" data-f="${f.id}.pj" value="${esc(v(f.id + ".pj"))}" placeholder="Penanggung jawab"></div>`;
  }
  return "";
}
function baris(f) {
  if (f.h) return `<div class="fh">${esc(f.h)}</div>${f.info ? `<details class="lp" style="margin:6px 10px"><summary>Panduan</summary>${INFO[f.info]}</details>` : ""}`;
  if (f.rm) return `<div class="rm">${f.rm}</div>`;
  if (f.ro) return f.ro.map(([a, b]) => `<div class="fr"><div class="fl">${esc(a)}</div><div class="fv">${esc(b)}</div></div>`).join("");
  if (f.tbl) return `<div class="tbw" style="padding:8px 10px"><table class="tb"><tr>${f.tbl[0].map(x => `<th>${x}</th>`).join("")}</tr>${f.tbl[1].map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table></div>`;
  if (f.calc && !f.t) return `<div class="fr"><div class="fl">Hasil otomatis</div><div class="fv"><div class="calc" data-calc="${f.calc}">${CALC[f.calc]()}</div></div></div>`;
  const ci = COND.length; if (f.if) COND.push(f);
  const lab = `<div class="fl">${esc(f.l)}${f.hint ? `<small>${esc(f.hint)}</small>` : ""}</div>`;
  if (f.t === "inst") return `<div class="fr"${f.if ? ` data-ci="${ci}"` : ""}${f.if && !f.if() ? " hidden" : ""}>${lab}<div class="fv"><div class="tbw"><table class="tb inst">${f.items.map((r, i) => `<tr><td style="width:34%">${esc(r[0])}</td><td class="o"><div class="opts">${r[1].map((o, j) => `<button type="button" class="opt" data-r="${f.id}.${i}" data-v="${j}" aria-pressed="${String(v(`${f.id}.${i}`)) === String(j)}">${esc(o[1])} · ${o[0]}</button>`).join("")}</div></td></tr>`).join("")}</table></div><div class="calc" data-calc="${f.calc}">${CALC[f.calc]()}</div></div></div>`;
  return `<div class="fr"${f.if ? ` data-ci="${ci}"` : ""}${f.if && !f.if() ? " hidden" : ""}>${lab}<div class="fv">${kontrol(f)}${f.info ? `<details class="lp"><summary>Panduan</summary>${INFO[f.info]}</details>` : ""}</div></div>`;
}
const formulir = (judul, arr, kanan) => `<section class="pn"><div class="pn-h"><h2>${judul}</h2>${kanan || ""}</div>${arr.map(baris).join("")}</section>`;

/* ================= KELENGKAPAN ================= */
function idDari(arr) { const ids = []; arr.forEach(f => { if (!f.t || (f.if && !f.if())) return; if (f.t === "inst") f.items.forEach((_, i) => ids.push(`${f.id}.${i}`)); else if (f.t === "pair") ids.push(f.id + ".h"); else if (f.t === "pair2") ids.push(f.id + ".r"); else ids.push(f.id); }); return ids; }
const EXTRA = { kaj_l: () => PEOL.map((_, i) => "l_m" + i), lab: () => LAB.map((_, i) => "lab_" + i), mar: () => OBAT.map(o => "ob_" + o.id), evpeol: () => PEOL.map((_, i) => "ev_st_" + i) };
function lengkap(sec) { const ids = FORM[sec] ? idDari(FORM[sec]) : EXTRA[sec] ? EXTRA[sec]() : null; if (!ids) return null; return { n: ids.filter(i => isi(v(i))).length, t: ids.length }; }

/* ================= MENU ================= */
const MENU = [
  ["Rekam medis", [["ringkasan", "Ringkasan pasien"], ["ttv", "Observasi & grafik"], ["lab", "Hasil penunjang (H)"], ["mar", "Terapi & pemberian obat (I)"]]],
  ["Pengkajian paliatif", [["kaj_ab", "A–B. Identitas pasien & keluarga"], ["kaj_c", "C. Riwayat kesehatan"], ["kaj_d", "D. Pemahaman & prognosis"], ["kaj_e", "E. Skrining & status fungsional"], ["esas", "F. Beban gejala (ESAS-r)"], ["kaj_g", "G. Pemeriksaan fisik"], ["j1", "J.1 Bebas dari nyeri"], ["j2", "J.2 Mengalami kenyamanan"], ["j3", "J.3 Martabat & dihormati"], ["j4", "J.4 Merasa damai"], ["j5", "J.5 Kedekatan orang terdekat"], ["kaj_k", "K. Fase menjelang ajal"], ["kaj_l", "L. Ringkasan PEOL"]]],
  ["Asuhan keperawatan", [["dx", "Analisis data & diagnosis"], ["renc", "Rencana keperawatan"], ["impl", "Catatan implementasi"], ["cppt", "CPPT · evaluasi SOAP"], ["evpeol", "Evaluasi capaian PEOL"], ["pulang", "Perencanaan pulang"]]],
  ["Simulasi bedside", [["debrief", "Lembar debriefing"], ["panduan", "Panduan instrumen"]]],
];
const JUDUL = Object.fromEntries(MENU.flatMap(([g, a]) => a.map(([id, t]) => [id, [g, t]])));
function hitungMenu(id) {
  if (id === "cppt") return S.cppt.length; if (id === "dx") return S.dx.length; if (id === "impl") return S.impl.length; if (id === "esas") return S.esas.length ? S.esas.length + "×" : "0";
  const l = lengkap(id); return l ? `${l.n}/${l.t}` : "";
}
function gambarMenu() {
  $("#menu").innerHTML = MENU.map(([g, a]) => `<div class="g">${g}</div>${a.map(([id, t]) => { const c = hitungMenu(id), l = lengkap(id); return `<button role="tab" data-t="${id}" aria-selected="${id === tab}"><span>${t}</span>${c !== "" ? `<span class="ct${l && l.n === l.t && l.t ? " ok" : ""}">${c}</span>` : ""}</button>`; }).join("")}`).join("");
  $("#mnav").innerHTML = MENU.map(([g, a]) => `<optgroup label="${g}">${a.map(([id, t]) => `<option value="${id}"${id === tab ? " selected" : ""}>${t}</option>`).join("")}</optgroup>`).join("");
}

/* ================= BANNER PERINGATAN ================= */
function gambarAlert() {
  const a = [];
  a.push(v("c_alergi") === "Ada" ? tag("Alergi: " + (v("c_alergi_x") || "ada"), "merah") : v("c_alergi") === "Tidak ada" ? tag("Alergi: tidak ada", "hijau") : tag("Alergi: belum dikaji", "abu"));
  const m = skor("j2_morse"); a.push(m.lengkap ? tag(`Risiko jatuh ${m.tot >= 45 ? "tinggi" : m.tot >= 25 ? "sedang" : "rendah"} (Morse ${m.tot})`, m.tot >= 45 ? "merah" : m.tot >= 25 ? "kuning" : "hijau") : tag("Risiko jatuh: belum dikaji", "abu"));
  const b = skor("j2_braden"); if (b.lengkap) a.push(tag(`Braden ${b.tot}`, b.tot <= 12 ? "merah" : b.tot <= 18 ? "kuning" : "hijau"));
  a.push(v("j3_dnr") === "Sudah, terdokumentasi" ? tag("DNR terdokumentasi", "merah") : tag("Kode resusitasi: belum didiskusikan", ""));
  if (isi(v("e_pps"))) a.push(tag(`PPS ${v("e_pps")}%`, "biru"));
  if (v("e_fase")) a.push(tag(`Fase ${v("e_fase").toLowerCase()}`, v("e_fase") === "Terminal" || v("e_fase") === "Memburuk" ? "merah" : "biru"));
  if (v("d_k_kolusi") === "Ada") a.push(tag("Keluarga meminta informasi dirahasiakan", "kuning"));
  if (v("j4_putusasa") === "Ada") a.push(tag("⚠ Ungkapan ingin mempercepat kematian", "merah"));
  a.push(tag("Kasus " + R.kode, "hijau"));
  $("#alerts").innerHTML = a.join("");
}

/* ================= GRAFIK ================= */
const sistol = td => Number(String(td || "").split("/")[0]) || null;
const flagN = (k, x) => { x = Number(x); if (x === "" || isNaN(x)) return false; return { n: x > 100 || x < 60, rr: x > 24 || x < 12, s: x >= 38, spo2: x < 92, nyeri: x >= 4 }[k] || false; };
const vitals = () => { const a = [{ ...TTV_AWAL, label: TTV_AWAL.jam }]; if (isi(v("g_n")) || isi(v("g_rr"))) a.push({ td: isi(v("g_sis")) ? `${v("g_sis")}/${v("g_dia") || ""}` : "", n: v("g_n"), rr: v("g_rr"), s: v("g_suhu"), spo2: v("g_spo2"), nyeri: v("j1_s_kini"), label: "Kaji awal" }); return a.concat(S.cppt.filter(e => e.id !== 1 && (e.n || e.rr || e.spo2 || e.td || isi(e.nyeri))).map(e => ({ td: e.td, n: e.n, rr: e.rr, s: e.suhu, spo2: e.spo2, nyeri: e.nyeri, label: e.jam }))); };
const terakhir = () => { const d = vitals(); const r = {}; ["td", "n", "rr", "s", "spo2", "nyeri"].forEach(k => { for (let i = d.length - 1; i >= 0; i--) if (isi(d[i][k])) { r[k] = d[i][k]; break; } }); r.label = d[d.length - 1].label; return r; };
function grafik(judul, data, key, min, max, batas, warna, satuan) {
  const W = 520, H = 180, pl = 36, pr = 34, pt = 20, pb = 28;
  const pts = data.map(d => ({ v: key === "td" ? sistol(d.td) : (isi(d[key]) ? Number(d[key]) : NaN), l: d.label })).filter(p => !isNaN(p.v) && p.v !== null);
  pts.forEach((p, i) => p.x = pts.length === 1 ? (W + pl - pr) / 2 : pl + i * (W - pl - pr) / (pts.length - 1));
  const y = x => pt + (1 - (x - min) / (max - min)) * (H - pt - pb);
  const grid = [0, .25, .5, .75, 1].map(f => { const x = Math.round(min + f * (max - min)); return `<line x1="${pl}" x2="${W - pr}" y1="${y(x)}" y2="${y(x)}" stroke="#ECE6DC"/><text x="${pl - 6}" y="${y(x) + 4}" font-size="10" text-anchor="end" fill="#6B6258">${x}</text>`; }).join("");
  const zona = batas ? `<rect x="${pl}" width="${W - pl - pr}" y="${y(batas[1])}" height="${y(batas[0]) - y(batas[1])}" fill="#E6EFE2" opacity=".7"/>` : "";
  const path = pts.map((p, i) => `${i ? "L" : "M"}${p.x},${y(p.v)}`).join(" ");
  const dots = pts.map(p => { const luar = batas && (p.v < batas[0] || p.v > batas[1]); return `<circle cx="${p.x}" cy="${y(p.v)}" r="4.5" fill="${luar ? "#B4462F" : warna}" stroke="#fff" stroke-width="2"/><text x="${p.x}" y="${y(p.v) - 8}" font-size="10.5" font-weight="700" text-anchor="middle" fill="${luar ? "#B4462F" : "#22201C"}">${p.v}</text><text x="${p.x}" y="${H - 9}" font-size="10" text-anchor="middle" fill="#6B6258">${esc(p.l)}</text>`; }).join("");
  return `<section class="pn"><div class="pn-h"><h2>${judul}</h2><span class="mute small">${satuan}${batas ? ` · area hijau ${batas[0]}–${batas[1]}` : ""}</span></div><div class="pn-b">${pts.length ? `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${judul}">${zona}${grid}<path d="${path}" fill="none" stroke="${warna}" stroke-width="2.5" stroke-linejoin="round"/>${dots}</svg>` : `<p class="mute small">Belum ada data.</p>`}</div></section>`;
}

/* ================= RINGKASAN PEOL (otomatis) ================= */
const gab = a => a.filter(([, x]) => isi(x)).map(([l, x]) => `${l}: <b>${esc(Array.isArray(x) ? x.join(", ") : x)}</b>`).join(" · ") || `<span class="mute">Belum dikaji</span>`;
const sk = (id, fmt) => { const s = skor(id); return s.lengkap ? fmt(s.tot) : ""; };
const esasAkhir = () => S.esas[S.esas.length - 1];
function dataPEOL() {
  const e = esasAkhir();
  return [
    gab([["NRS saat ini", v("j1_s_kini")], ["terberat 24 jam", v("j1_s_berat")], ["Jenis", v("j1_jenis")], ["Nyeri terobosan", v("j1_bt") === "Ada" ? (v("j1_bt_x") || "ada") + "×/hari" : v("j1_bt")], ["PAINAD", sk("j1_painad", t => t)], ["Efek samping opioid", v("j1_es")], ["Hambatan", v("j1_hambat")]]),
    gab([["Sesak", v("j2_sesak") === "Ya" ? `ya (NRS ${v("j2_sesak_nrs") ?? "–"})` : v("j2_sesak")], ["ESAS total", e ? e.v.reduce((a, b) => a + b, 0) : ""], ["MST", sk("j2_mst", t => t)], ["Morse", sk("j2_morse", t => t)], ["Braden", sk("j2_braden", t => t)], ["4AT", sk("j2_4at", t => t)], ["Pola BAB", v("j2_bab")], ["Tidur", isi(v("j2_tidur")) ? v("j2_tidur") + " jam" : ""]]),
    gab([["Kapasitas keputusan", v("j3_kapasitas")], ["Keterlibatan", v("j3_libat")], ["ACP", v("j3_acp")], ["DNR", v("j3_dnr")], ["Tempat pilihan", v("j3_tempat")], ["Merasa beban", v("j3_beban")], ["Citra tubuh", v("j3_citra")]]),
    gab([["Distress Thermometer", v("j4_dt")], ["GAD-2", sk("j4_gad2", t => t)], ["PHQ-2", sk("j4_phq2", t => t)], ["Distres spiritual", v("j4_dspirit")], ["Ibadah", v("j4_ibadah")], ["Urusan belum selesai", v("j4_urusan")], ["Ingin mempercepat kematian", v("j4_putusasa")]]),
    gab([["Kolusi keluarga", v("d_k_kolusi")], ["Konflik keluarga", v("j5_konflik")], ["Beban caregiver", v("j5_zbi_kat") || v("j5_zbi")], ["Duka antisipatif", v("j5_duka")], ["Dukungan sosial", v("j5_sosial")], ["Butuh rohaniwan", v("j5_rohani")]]),
  ];
}

/* ================= HALAMAN ================= */
const kartuEntri = e => { const o = [e.td && `TD ${e.td}`, e.n && `N ${e.n}`, e.rr && `RR ${e.rr}`, e.suhu && `S ${e.suhu}`, e.spo2 && `SpO₂ ${e.spo2}%`, isi(e.nyeri) && `Nyeri ${e.nyeri}/10`].filter(Boolean).join(" · ");
  return `<article class="ent"><div class="ent-h"><b class="num" style="font-size:14px">${esc(e.jam)}</b>${e.dx ? tag("Dx " + e.dx, "biru") : ""}<span class="tag ${/pemicu/i.test(e.tahap) ? "" : "hijau"}">${esc(e.tahap)}</span><span class="mute">${esc(e.peran)}</span></div><div class="ent-b">
  <div class="s"><span class="cS">S</span><div>${esc(e.s) || '<span class="mute">–</span>'}</div></div><div class="s"><span class="cO">O</span><div>${o ? `<b class="num">${esc(o)}</b><br>` : ""}${esc(e.o)}</div></div><div class="s"><span class="cA">A</span><div>${esc(e.a) || '<span class="mute">–</span>'}</div></div><div class="s"><span class="cP">P</span><div>${esc(e.p) || '<span class="mute">–</span>'}</div></div></div></article>`; };
const pilihDx = id => `<select id="${id}"><option value="">–</option>${S.dx.map(d => `<option value="${d.no}">${d.no}. ${esc(d.masalah)}</option>`).join("")}</select>`;
const kategori = x => x === 0 ? "" : x <= 3 ? "c1" : x <= 6 ? "c2" : "c3";

const P = {
  ringkasan() {
    const t = terakhir(), e = esasAkhir(), kaj = MENU[1][1].map(([id]) => lengkap(id)).filter(Boolean), tot = kaj.reduce((a, b) => a + b.t, 0), n = kaj.reduce((a, b) => a + b.n, 0);
    const tile = (a, x, go, warn) => `<div class="vital klik${warn ? " warn" : ""}" data-go="${go}"><div class="small mute">${a}</div><div class="v">${x === "" || x == null ? "–" : x}</div></div>`;
    const s = k => { const r = skor(k); return r.lengkap ? r.tot : ""; };
    return `<section class="pn"><div class="pn-h"><h2>Tanda vital terakhir</h2><span class="mute small">Pukul ${esc(t.label)}</span></div><div class="pn-b"><div class="vgrid">${[["TD", t.td, "mmHg", false], ["Nadi", t.n, "×/menit", flagN("n", t.n)], ["RR", t.rr, "×/menit", flagN("rr", t.rr)], ["Suhu", t.s, "°C", flagN("s", t.s)], ["SpO₂", t.spo2, "%", flagN("spo2", t.spo2)], ["Nyeri", t.nyeri, "/10", flagN("nyeri", t.nyeri)]].map(([a, x, u, w]) => `<div class="vital${w ? " warn" : ""}"><div class="small mute">${a}</div><div class="v">${esc(x === "" || x == null ? "–" : x)}</div><div class="u">${u}</div></div>`).join("")}</div></div></section>
      ${S.notif.length ? `<section class="stack">${S.notif.slice().reverse().map(x => `<div class="notif"><b>Pukul ${esc(x.jam)} · ${esc(x.judul)}.</b> ${esc(x.isi)}</div>`).join("")}</section>` : ""}
      <section class="pn"><div class="pn-h"><h2>Skor instrumen terkini</h2><span class="mute small">Klik kotak untuk membuka formulirnya</span></div><div class="pn-b"><div class="vgrid">${tile("PPS", isi(v("e_pps")) ? v("e_pps") + "%" : "", "kaj_e")}${tile("ECOG", v("e_ecog"), "kaj_e")}${tile("Barthel", s("e_bar"), "kaj_e")}${tile("ESAS total", e ? e.v.reduce((a, b) => a + b, 0) : "", "esas")}${tile("NRS nyeri", v("j1_s_kini"), "j1", nn("j1_s_kini") >= 4)}${tile("Morse", s("j2_morse"), "j2", s("j2_morse") >= 45)}${tile("Braden", s("j2_braden"), "j2", s("j2_braden") !== "" && s("j2_braden") <= 12)}${tile("4AT", s("j2_4at"), "j2", s("j2_4at") >= 4)}${tile("MST", s("j2_mst"), "j2", s("j2_mst") >= 2)}${tile("Distress Th.", v("j4_dt"), "j4", nn("j4_dt") >= 4)}${tile("PHQ-2", s("j4_phq2"), "j4", s("j4_phq2") >= 3)}${tile("Fase", v("e_fase"), "kaj_e")}</div>
      <div class="row" style="margin-top:10px"><span class="small"><b>Kelengkapan pengkajian:</b> ${n}/${tot} butir</span><div class="bar grow" style="flex:1;min-width:120px"><i style="width:${tot ? n / tot * 100 : 0}%"></i></div></div></div></section>
      <div class="grid2"><section class="pn"><div class="pn-h"><h2>Diagnosis medis & keluhan</h2></div><div class="pn-b stack"><p>${esc(PASIEN.dx)}</p><p><b>Keluhan saat ini.</b> ${esc(PASIEN.keluhan)}</p><p><b>Riwayat.</b> ${esc(PASIEN.riwayat)}</p></div></section>
      <section class="pn"><div class="pn-h"><h2>Konteks paliatif</h2></div><div class="pn-b stack"><p><b>Status fungsional.</b> ${esc(PASIEN.fungsi)}</p><p><b>Keluarga.</b> ${esc(PASIEN.keluarga)}</p><p><b>Spiritual.</b> ${esc(PASIEN.spiritual)}</p><p><b>Rencana perawatan lanjutan.</b> ${esc(PASIEN.acp)}</p></div></section></div>`;
  },
  ttv() { const d = vitals(); return `<div class="note">Grafik terisi otomatis dari pemeriksaan fisik (G) dan kolom O setiap catatan SOAP. Titik merah berarti di luar rentang yang diharapkan.</div>
    <div class="grid2">${grafik("Skala nyeri", d, "nyeri", 0, 10, [0, 3], "#D9824B", "NRS 0–10")}${grafik("Saturasi oksigen", d, "spo2", 80, 100, [92, 100], "#2F628F", "%")}${grafik("Frekuensi napas", d, "rr", 10, 36, [12, 24], "#7A5BA8", "×/menit")}${grafik("Nadi", d, "n", 50, 130, [60, 100], "#3F7A4C", "×/menit")}</div>
    <section class="pn"><div class="pn-h"><h2>Tabel observasi</h2></div><div class="pn-b tbw"><table class="tb num"><tr><th>Jam</th><th>TD</th><th>Nadi</th><th>RR</th><th>Suhu</th><th>SpO₂</th><th>Nyeri</th></tr>${d.map(x => `<tr><td><b>${esc(x.label)}</b></td><td>${esc(x.td || "–")}</td>${["n", "rr", "s", "spo2", "nyeri"].map(k => `<td class="${flagN(k, x[k]) ? "H" : ""}">${esc(isi(x[k]) ? x[k] : "–")}</td>`).join("")}</tr>`).join("")}</table></div></section>`; },
  lab() { return `<section class="pn"><div class="pn-h"><h2>H. Laboratorium</h2><span class="mute small">Hasil saat masuk rawat</span></div><div class="pn-b tbw"><table class="tb num"><tr><th>Pemeriksaan</th><th>Hasil</th><th>Satuan</th><th>Nilai rujukan</th><th>Flag</th><th style="min-width:220px">Interpretasi klinis (diisi mahasiswa)</th></tr>${LAB.map(([a, b, c, d, f], i) => `<tr><td>${a}</td><td class="${f}">${b}</td><td class="mute">${c}</td><td class="mute">${d}</td><td>${f ? tag(f === "H" ? "Tinggi" : "Rendah", f === "H" ? "merah" : "biru") : ""}</td><td><div class="fv" style="padding:0"><input type="text" data-f="lab_${i}" value="${esc(v("lab_" + i))}" placeholder="Makna bagi kondisi pasien"></div></td></tr>`).join("")}</table></div></section>
    <section class="pn"><div class="pn-h"><h2>Radiologi</h2></div><div class="pn-b stack">${RAD.map(([a, b]) => `<div><h3>${a}</h3><p class="mute">${b}</p></div>`).join("")}</div></section>
    <div class="note"><b>Pertanyaan pemantik:</b> hasil mana yang paling berkaitan dengan keluhan pasien hari ini (nyeri, sesak, lemah, gelisah)? Mana yang perlu dilaporkan ke DPJP?</div>`; },
  mar() { const jam = JAM_OBAT;
    return `<section class="pn"><div class="pn-h"><h2>I. Terapi saat ini</h2></div><div class="pn-b tbw"><table class="tb"><tr><th>Nama obat</th><th>Dosis</th><th>Frekuensi & rute</th><th>Golongan/indikasi</th><th style="min-width:220px">Efek samping yang dipantau perawat</th></tr>${OBAT.map(o => `<tr><td><b>${esc(o.nama)}</b></td><td>${esc(o.dosis)}</td><td>${esc(o.frek)} · ${esc(o.rute)}</td><td>${esc(o.gol)}</td><td><div class="fv" style="padding:0"><input type="text" data-f="ob_${o.id}" value="${esc(v("ob_" + o.id))}" placeholder="mis. sedasi, RR, konstipasi"></div></td></tr>`).join("")}</table></div></section>
    <div class="note">Klik kotak jam: sekali = <b>diberikan</b>, dua kali = <b>ditunda/ditolak</b>, tiga kali = kosong. Obat “bila perlu” dicatat dengan tombol <b>+ Catat</b> (jam simulasi).</div>
    <section class="pn mar"><div class="pn-h"><h2>Catatan pemberian obat hari ke-${esc(String(D.pasien.hari || 1))}</h2></div><div class="pn-b tbw"><table class="tb"><tr><th>Obat · dosis · rute</th>${jam.map(j => `<th style="text-align:center">${j}.00</th>`).join("")}</tr>${OBAT.map(o => `<tr><td><b>${esc(o.nama)}</b><br><span class="mute small">${esc(o.dosis)} · ${esc(o.rute)}</span></td>${o.slot[0] === "prn" ? `<td colspan="${jam.length}"><div class="row" style="gap:5px">${(S.mar[o.id] || []).map(x => tag(x, "hijau")).join("")}<button class="btn ghost sm" data-prn="${o.id}" type="button">+ Catat</button></div></td>` : jam.map(j => o.slot.includes(j) ? `<td class="slot"><button class="dose ${S.mar[o.id + j] || ""}" data-dose="${o.id + j}" type="button">${S.mar[o.id + j] === "ok" ? "✓ Beri" : S.mar[o.id + j] === "no" ? "✕ Tunda" : "–"}</button></td>` : `<td></td>`).join("")}</tr>`).join("")}</table></div></section>`; },
  esas() {
    const kol = S.esas;
    return `<section class="pn"><div class="pn-h"><h2>F. Pengkajian beban gejala (ESAS-r)</h2><span class="mute small">0 = tidak ada · 10 = terberat · 1–3 ringan · 4–6 sedang · 7–10 berat</span></div><form class="pn-b stack" id="fEsas">
      <div class="grid3"><div class="f"><label for="esJam">Hari/jam pengukuran</label><input id="esJam" value="${esc(S.jam)}"></div><div class="f"><label for="esPengisi">Pengisi</label><select id="esPengisi"><option>Pasien sendiri</option><option>Pasien dibantu perawat</option><option>Keluarga (proxy)</option></select></div></div>
      <div class="esas">${ESAS_ITEM.map((x, i) => `<div><label for="es${i}">${x} <output id="eo${i}">0</output></label><input type="range" min="0" max="10" value="0" id="es${i}" data-es="${i}"></div>`).join("")}
      ${[0, 1].map(i => `<div><div class="row" style="gap:4px"><input id="esLn${i}" placeholder="Gejala lain…" style="flex:1;min-height:28px;border:1px solid var(--line);border-radius:5px;padding:2px 6px;font-size:12px"><output id="elo${i}" class="small" style="font-weight:700">0</output></div><input type="range" min="0" max="10" value="0" id="esL${i}" data-esl="${i}"></div>`).join("")}</div>
      <p class="small mute">*Rasa sejahtera: 0 = sangat sejahtera, 10 = sangat tidak sejahtera.</p>
      <div class="row"><button class="btn" type="submit">Simpan pengukuran</button><span class="small mute" id="esMsg"></span></div></form></section>
      <section class="pn"><div class="pn-h"><h2>Pemantauan ESAS-r</h2><span class="mute small">${kol.length} pengukuran</span></div><div class="pn-b tbw">${kol.length ? `<table class="tb num"><tr><th>Gejala</th>${kol.map((k, i) => `<th>Ke-${i + 1}<br><span class="mute small">${esc(k.jam)}</span></th>`).join("")}</tr>${ESAS_ITEM.map((x, i) => `<tr><td>${x}</td>${kol.map(k => `<td class="${kategori(k.v[i])}">${k.v[i]}</td>`).join("")}</tr>`).join("")}<tr><td>Gejala lain</td>${kol.map(k => `<td class="small">${k.lain.filter(l => l[0]).map(l => `${esc(l[0])}: ${l[1]}`).join("<br>") || "–"}</td>`).join("")}</tr><tr><th>Total skor</th>${kol.map(k => `<th>${k.v.reduce((a, b) => a + b, 0) + k.lain.reduce((a, l) => a + (l[0] ? l[1] : 0), 0)}</th>`).join("")}</tr><tr><td class="small">Pengisi</td>${kol.map(k => `<td class="small">${esc(k.pengisi)}</td>`).join("")}</tr></table>` : `<p class="mute small">Belum ada pengukuran. Simpan pengukuran pertama di atas.</p>`}</div></section>
      ${kol.length ? `<div class="grid2">${grafik("ESAS total", kol.map(k => ({ t: k.v.reduce((a, b) => a + b, 0), label: k.jam })), "t", 0, 90, null, "#7A5BA8", "skor 0–90")}${grafik("ESAS nyeri & sesak (nyeri)", kol.map(k => ({ t: k.v[0], label: k.jam })), "t", 0, 10, [0, 3], "#D9824B", "0–10")}</div>` : ""}`;
  },
  kaj_l() { const d = dataPEOL(); return `<div class="note">Kolom data fokus terisi otomatis dari J.1–J.5, D, dan ESAS-r. Tulis masalah keperawatan dengan nama diagnosis saja.</div>
    <section class="pn"><div class="pn-h"><h2>L. Ringkasan pengkajian berdasarkan teori PEOL</h2></div><div class="pn-b tbw"><table class="tb"><tr><th>Indikator PEOL</th><th>Temuan kunci (data fokus)</th><th style="min-width:240px">Masalah keperawatan</th></tr>${PEOL.map((p, i) => `<tr><td><b>${p}</b></td><td class="small">${d[i]}</td><td><div class="fv" style="padding:0"><textarea data-f="l_m${i}" placeholder="Nama diagnosis keperawatan">${esc(v("l_m" + i))}</textarea></div></td></tr>`).join("")}</table></div></section>`; },
  dx() { return `<section class="pn"><div class="pn-h"><h2>Bagian III · Tambah analisis data</h2></div><form class="pn-b stack" id="fDx">
      <div class="grid2"><div class="f"><label for="dxDs">Data subjektif (DS)</label><textarea id="dxDs"></textarea></div><div class="f"><label for="dxDo">Data objektif (DO)</label><textarea id="dxDo"></textarea></div></div>
      <div class="grid3"><div class="f"><label for="dxEt">Etiologi</label><input id="dxEt"></div><div class="f"><label for="dxMs">Masalah/diagnosis keperawatan</label><input id="dxMs" placeholder="Nama diagnosis, tanpa kode"></div><div class="f"><label for="dxPeol">Indikator PEOL</label><select id="dxPeol">${PEOL.map(p => `<option>${p}</option>`).join("")}</select></div></div>
      <div class="row"><button class="btn" type="submit">Tambahkan</button><span class="small mute" id="dxMsg"></span></div></form></section>
      <section class="pn"><div class="pn-h"><h2>Analisis data</h2></div><div class="pn-b tbw">${S.dx.length ? `<table class="tb"><tr><th>No.</th><th>Data (DS dan DO)</th><th>Etiologi</th><th>Masalah keperawatan</th></tr>${S.dx.map(d => `<tr><td>${d.no}</td><td class="small"><b>DS:</b> ${esc(d.ds)}<br><b>DO:</b> ${esc(d.do)}</td><td>${esc(d.et)}</td><td>${esc(d.masalah)}</td></tr>`).join("")}</table>` : `<p class="mute small">Belum ada analisis data.</p>`}</div></section>
      <section class="pn"><div class="pn-h"><h2>Bagian IV · Diagnosis keperawatan</h2></div><div class="pn-b tbw">${S.dx.length ? `<table class="tb"><tr><th>No.</th><th>Diagnosis keperawatan</th><th>Indikator PEOL</th><th>Tgl. muncul</th><th>Tgl. teratasi</th><th></th></tr>${S.dx.map(d => `<tr><td>${d.no}</td><td><b>${esc(d.masalah)}</b></td><td>${esc(d.peol)}</td><td class="num">${esc(d.muncul)}</td><td class="num">${d.teratasi ? esc(d.teratasi) : `<button class="btn ghost sm" type="button" data-dxok="${d.no}">Tandai teratasi</button>`}</td><td><button class="btn ghost sm" type="button" data-dxdel="${d.no}">Hapus</button></td></tr>`).join("")}</table>` : `<p class="mute small">Diagnosis muncul otomatis dari analisis data.</p>`}</div></section>
      ${formulir("Pathway / web of causation", [{ t: "ta", id: "dx_pathway", l: "Alur penyakit dasar → masalah keperawatan", ph: "Karsinoma paru → metastasis tulang → … → nyeri kronis" }])}`; },
  renc() { if (!S.dx.length) return `<div class="note">Tambahkan diagnosis di menu <b>Analisis data & diagnosis</b> terlebih dahulu.</div>`;
    return S.dx.map(d => formulir(`Dx ${d.no}. ${esc(d.masalah)}`, [{ t: "ta", id: `r${d.no}_tujuan`, l: "Tujuan & kriteria hasil", ph: "Setelah dilakukan asuhan keperawatan selama … × … jam, maka … dengan kriteria hasil: 1. … (skor awal … → target …)" }, { t: "ta", id: `r${d.no}_o`, l: "Intervensi · Observasi" }, { t: "ta", id: `r${d.no}_t`, l: "Intervensi · Terapeutik" }, { t: "ta", id: `r${d.no}_e`, l: "Intervensi · Edukasi" }, { t: "ta", id: `r${d.no}_k`, l: "Intervensi · Kolaborasi" }, { t: "ta", id: `r${d.no}_r`, l: "Rasional & rujukan bukti", ph: "Rasional singkat tiap intervensi utama (Penulis, tahun)" }], tag(d.peol, "hijau"))).join(""); },
  impl() { return `<section class="pn"><div class="pn-h"><h2>Bagian VI.A · Tambah catatan implementasi</h2></div><form class="pn-b stack" id="fImpl"><div class="grid3"><div class="f"><label for="imJam">Tanggal/jam</label><input id="imJam" value="${esc(S.jam)}"></div><div class="f"><label for="imDx">No. Dx</label>${pilihDx("imDx")}</div><div class="f"><label for="imPar">Paraf (peran)</label><select id="imPar"><option>Perawat penanggung jawab</option><option>Perawat pelaksana</option></select></div></div>
      <div class="grid2"><div class="f"><label for="imTin">Implementasi</label><textarea id="imTin"></textarea></div><div class="f"><label for="imRes">Respons pasien/keluarga</label><textarea id="imRes"></textarea></div></div><div class="row"><button class="btn" type="submit">Simpan</button><span class="small mute" id="imMsg"></span></div></form></section>
      <section class="pn"><div class="pn-h"><h2>Catatan implementasi</h2></div><div class="pn-b tbw">${S.impl.length ? `<table class="tb"><tr><th>Jam</th><th>No. Dx</th><th>Implementasi</th><th>Respons</th><th>Paraf</th></tr>${S.impl.map(x => `<tr><td class="num"><b>${esc(x.jam)}</b></td><td>${esc(x.dx || "–")}</td><td>${esc(x.tin)}</td><td>${esc(x.res)}</td><td class="small">${esc(x.par)}</td></tr>`).join("")}</table>` : `<p class="mute small">Belum ada catatan.</p>`}</div></section>`; },
  cppt() { return `<form class="pn" id="fSoap"><div class="pn-h"><h2>Bagian VI.B · Catatan perkembangan terintegrasi (SOAP)</h2>${tag("Bahan debriefing")}</div><div class="pn-b stack">
      <div class="grid3" style="grid-template-columns:repeat(4,1fr)"><div class="f"><label for="fJam">Jam</label><input id="fJam" value="${esc(S.jam)}"></div><div class="f"><label for="fDx">No. Dx</label>${pilihDx("fDx")}</div><div class="f"><label for="fTahap">Tahap simulasi</label><select id="fTahap"><option>Pengkajian awal</option><option>Setelah pemicu 1</option><option>Setelah pemicu 2</option><option>Setelah pemicu 3</option><option>Akhir simulasi</option></select></div><div class="f"><label for="fPeran">Ditulis oleh (peran)</label><select id="fPeran"><option>Perawat penanggung jawab</option><option>Perawat pelaksana</option><option>Perawat shift berikutnya</option></select></div></div>
      <div class="soap"><span class="L1 Ls">S</span><div class="f"><label for="fS">Subjektif</label><textarea id="fS" placeholder="Kutip ucapan pasien/keluarga, keluhan, skala nyeri menurut pasien…"></textarea></div></div>
      <div class="soap"><span class="L1 Lo">O</span><div class="stack" style="gap:6px"><div class="vgrid">${[["td", "TD (mmHg)", "120/80"], ["n", "Nadi", "88"], ["rr", "RR", "20"], ["suhu", "Suhu °C", "36,8"], ["spo2", "SpO₂ %", "95"], ["nyeri", "Nyeri 0–10", "4"]].map(([id, l, p]) => `<div class="f"><label for="v_${id}">${l}</label><input id="v_${id}" placeholder="${p}" inputmode="decimal"></div>`).join("")}</div>
        <div class="f"><label for="fO">Temuan objektif lain</label><textarea id="fO" placeholder="Ekspresi, pola napas, skor instrumen, obat yang sudah diberikan…"></textarea></div></div></div>
      <div class="soap"><span class="L1 La">A</span><div class="f"><label for="fA">Asesmen</label><textarea id="fA" placeholder="Masalah teratasi/sebagian/belum, dasar penilaian…"></textarea></div></div>
      <div class="soap"><span class="L1 Lp">P</span><div class="f"><label for="fP">Plan</label><textarea id="fP" placeholder="Lanjutkan/modifikasi intervensi, kolaborasi, evaluasi ulang…"></textarea></div></div>
      <div class="row"><button class="btn" type="submit">Simpan catatan</button><span class="small mute" id="msg"></span></div></div></form>
      <section class="stack"><h2>Riwayat CPPT <span class="mute small" style="font-weight:500">(${S.cppt.length} catatan, terbaru di atas)</span></h2>${S.cppt.slice().reverse().map(kartuEntri).join("")}</section>`; },
  evpeol() { const d = dataPEOL(); return `<section class="pn"><div class="pn-h"><h2>Bagian VI.C · Evaluasi capaian indikator PEOL (akhir asuhan)</h2></div><div class="pn-b tbw"><table class="tb"><tr><th>Indikator PEOL</th><th>Kondisi awal (dari pengkajian)</th><th style="min-width:200px">Kondisi akhir (data/skor)</th><th>Status capaian</th></tr>${PEOL.map((p, i) => `<tr><td><b>${p}</b></td><td class="small">${d[i]}</td><td><div class="fv" style="padding:0"><textarea data-f="ev_ak_${i}">${esc(v("ev_ak_" + i))}</textarea></div></td><td>${kontrol({ t: "rad", id: "ev_st_" + i, o: ["Tercapai", "Sebagian", "Belum"] })}</td></tr>`).join("")}</table></div></section>`; },
  debrief() {
    const e = S.cppt, kaj = MENU[1][1].map(([id, t]) => [t, lengkap(id)]).filter(x => x[1]);
    const lini = [...e.map(x => ({ jam: x.jam, j: "SOAP", t: [x.s && "S: " + x.s, x.a && "A: " + x.a, x.p && "P: " + x.p].filter(Boolean).join(" · ") })), ...S.impl.map(x => ({ jam: x.jam, j: "Implementasi", t: x.tin + (x.res ? " → " + x.res : "") })), ...S.notif.map(x => ({ jam: x.jam, j: "Pemicu", t: x.judul + ": " + x.isi }))].sort((a, b) => a.jam.localeCompare(b.jam));
    return `<section class="pn"><div class="pn-h"><h2>Lembar debriefing dokumentasi</h2><div class="row noprint"><button class="btn ghost sm" type="button" id="btnPrint">Cetak / simpan PDF</button><button class="btn ghost sm" type="button" id="btnReset" ${BISA_SIMPAN ? "" : "hidden"}>Kembalikan data awal</button></div></div><div class="pn-b stack"><p class="mute">Ringkasan dokumentasi kelompok untuk ditampilkan saat debriefing. Tidak dinilai.</p>
      <div class="vgrid">${[["Catatan SOAP", e.length], ["Implementasi", S.impl.length], ["Diagnosis", S.dx.length], ["ESAS-r", S.esas.length + "×"], ["Pemicu", S.notif.length], ["Obat bila perlu", OBAT.filter(o => o.slot[0] === "prn").reduce((a, o) => a + (S.mar[o.id] || []).length, 0) + "×"]].map(([a, b]) => `<div class="vital"><div class="small mute">${a}</div><div class="v">${b}</div></div>`).join("")}</div></div></section>
      <section class="pn"><div class="pn-h"><h2>Kelengkapan pengkajian per bagian</h2></div><div class="pn-b stack" style="gap:6px">${kaj.map(([t, l]) => `<div class="row" style="flex-wrap:nowrap"><span class="small" style="width:230px;flex:none">${t}</span><div class="bar" style="flex:1"><i style="width:${l.t ? l.n / l.t * 100 : 0}%"></i></div><span class="small num" style="width:56px;text-align:right">${l.n}/${l.t}</span></div>`).join("")}</div></section>
      <section class="pn"><div class="pn-h"><h2>Linimasa simulasi</h2></div><div class="pn-b tbw"><table class="tb"><tr><th>Jam</th><th>Jenis</th><th>Isi</th></tr>${lini.map(x => `<tr><td class="num"><b>${esc(x.jam)}</b></td><td>${tag(x.j, x.j === "Pemicu" ? "merah" : x.j === "SOAP" ? "hijau" : "biru")}</td><td class="small">${esc(x.t)}</td></tr>`).join("")}</table></div></section>
      <div class="grid2"><section class="pn"><div class="pn-h"><h2>Pertanyaan debriefing</h2></div><div class="pn-b"><ol class="q"><li>Apakah <b>A</b> sejalan dengan data <b>S</b>, <b>O</b>, dan skor instrumen? Data mana yang belum dipakai?</li><li>Setelah pemicu muncul, berapa lama sampai pengkajian ulang dan rencana diperbarui?</li><li>Apakah <b>P</b> menjawab gejala yang paling mengganggu menurut pasien sendiri (ESAS-r)?</li><li>Bagaimana kelompok menanggapi permintaan kolusi keluarga? Apa yang tercatat?</li><li>Apakah evaluasi rescue morfin (nyeri sebelum–sesudah) terdokumentasi?</li><li>Indikator PEOL mana yang paling sedikit datanya? Mengapa?</li><li>Bila perawat shift berikutnya hanya membaca EMR ini, apa yang akan ia pahami?</li></ol></div></section>
      ${grafik("Nyeri sepanjang simulasi", vitals(), "nyeri", 0, 10, [0, 3], "#D9824B", "NRS")}</div>
      ${formulir("Komunikasi yang teramati (observer)", [{ t: "chk", id: "db_spikes", l: "SPIKES", o: ["Setting", "Perception", "Invitation", "Knowledge", "Emotions", "Strategy & summary"] }, { t: "chk", id: "db_nurse", l: "NURSE", o: ["Naming", "Understanding", "Respecting", "Supporting", "Exploring"] }, { t: "ta", id: "db_klinis", l: "Pertanyaan klinis kelompok", ph: "1. …\n2. …\n3. …" }])}
      ${formulir("Bagian IX · Refleksi kelompok", [["desk", "1. Deskripsi pengalaman"], ["rasa", "2. Perasaan selama menyusun & menyimulasikan"], ["eval", "3. Evaluasi: yang berjalan baik dan kurang"], ["analisis", "4. Analisis, termasuk tantangan etik", "kolusi informasi, DNR, futilitas terapi"], ["simpul", "5. Kesimpulan"], ["tl", "6. Rencana tindak lanjut & self-care perawat"]].map(([id, l, hint]) => ({ t: "ta", id: "rf_" + id, l, hint })))}`;
  },
  panduan() { const t = (h, rows) => `<section class="pn"><div class="pn-h"><h2>${h}</h2></div><div class="pn-b tbw"><table class="tb">${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<td style="width:30%"><b>${c}</b></td>`).join("")}</tr>`).join("")}</table></div></section>`;
    return `<div class="note">Ringkasan dari lampiran format askep. Gunakan formulir instrumen resmi (versi bahasa Indonesia bila tersedia) saat pengkajian sesungguhnya.</div>
    <section class="pn"><div class="pn-h"><h2>Lampiran 1 · ECOG Performance Status</h2></div><div class="pn-b">${INFO.ecog}</div></section>
    <section class="pn"><div class="pn-h"><h2>Lampiran 2 · Palliative Performance Scale (PPSv2)</h2></div><div class="pn-b"><p>Dinilai kelipatan 10% (0–100%) dari lima domain yang dibaca kiri ke kanan: ambulasi, aktivitas dan bukti penyakit, perawatan diri, asupan, tingkat kesadaran. Nilai PPS dipakai untuk menghitung PPI.</p></div></section>
    ${t("Lampiran 3 · Palliative Prognostic Index (PPI)", [["PPS", "10–20% = 4 · 30–50% = 2,5 · ≥ 60% = 0"], ["Asupan oral", "Sangat menurun = 2,5 · menurun sedang = 1 · normal = 0"], ["Edema", "Ada = 1"], ["Sesak napas saat istirahat", "Ada = 3,5"], ["Delirium", "Ada = 4"], ["Interpretasi", "> 6: harapan hidup < 3 minggu · > 4: < 6 minggu · ≤ 4: > 6 minggu (Morita dkk., 1999)"]])}
    ${t("Lampiran 4 · PAINAD", [["Penggunaan", "Pasien tidak mampu melaporkan nyeri secara verbal; ICU dengan ventilator memakai CPOT"], ["Butir (0–2)", "Pernapasan, vokalisasi negatif, ekspresi wajah, bahasa tubuh, kemampuan ditenangkan"], ["Interpretasi", "1–3 ringan · 4–6 sedang · 7–10 berat"]])}
    <section class="pn"><div class="pn-h"><h2>Lampiran 5 · Pengkajian spiritual FICA</h2></div><div class="pn-b">${INFO.fica}</div></section>
    ${t("Lampiran 6 · SPIKES (menyampaikan kabar buruk)", [["S · Setting", "Tempat privat, duduk, libatkan orang yang diinginkan pasien"], ["P · Perception", "Gali pemahaman pasien tentang kondisinya"], ["I · Invitation", "Tanyakan seberapa banyak informasi yang ingin diketahui"], ["K · Knowledge", "Sampaikan bertahap dengan bahasa sederhana"], ["E · Emotions", "Kenali dan tanggapi emosi dengan empati"], ["S · Strategy & summary", "Simpulkan dan sepakati rencana selanjutnya"]])}
    ${t("Lampiran 6 · NURSE (respons empatik)", [["N · Naming", "Menamai emosi yang tampak"], ["U · Understanding", "Menunjukkan pemahaman"], ["R · Respecting", "Menghargai upaya dan kekuatan"], ["S · Supporting", "Menyatakan komitmen mendampingi"], ["E · Exploring", "Menggali kekhawatiran lebih dalam"]])}
    ${t("Batas skor instrumen lain yang dipakai EMR", [["Indeks Barthel", "0–20 total · 21–60 berat · 61–90 sedang · 91–99 ringan · 100 mandiri"], ["Morse Fall Scale", "0–24 rendah · 25–44 sedang · ≥ 45 tinggi"], ["Braden", "≤ 9 sangat tinggi · 10–12 tinggi · 13–14 sedang · 15–18 ringan"], ["4AT", "≥ 4 kemungkinan delirium · 1–3 kemungkinan gangguan kognitif"], ["MST", "≥ 2 berisiko malnutrisi"], ["GAD-2 / PHQ-2", "≥ 3 skrining positif, lanjutkan instrumen lengkap"], ["Distress Thermometer", "≥ 4 perlu tindak lanjut"], ["SPICT", "≥ 2 indikator umum dan ≥ 1 indikator klinis"], ["IMT (Asia-Pasifik)", "< 18,5 kurang · 18,5–22,9 normal · 23–24,9 berisiko · ≥ 25 obesitas"]])}`; },
};
const FORMJUDUL = { kaj_ab: "Bagian II · Pengkajian keperawatan paliatif", kaj_c: "C. Riwayat kesehatan", kaj_d: "D. Pemahaman terhadap penyakit dan prognosis", kaj_e: "E. Skrining kebutuhan paliatif, status fungsional, dan prognostik", kaj_g: "G. Pemeriksaan fisik", j1: "J.1 Bebas dari nyeri (not being in pain)", j2: "J.2 Mengalami kenyamanan (experience of comfort)", j3: "J.3 Martabat dan rasa dihormati (dignity and respect)", j4: "J.4 Merasa damai (being at peace)", j5: "J.5 Kedekatan dengan orang terdekat", kaj_k: "K. Pengkajian fase menjelang ajal", pulang: "Bagian VII · Perencanaan pulang dan transisi perawatan" };

/* ================= RENDER & EVENT ================= */
let tab = "ringkasan";
function render() {
  COND = [];
  const [g, t] = JUDUL[tab], l = lengkap(tab);
  const isiHal = FORM[tab] ? formulir(FORMJUDUL[tab], FORM[tab], l ? `<span class="small mute">${l.n}/${l.t} terisi</span>` : "") : P[tab]();
  $("#main").innerHTML = `<div class="crumb"><div><div class="bc">${g} ›</div><h1>${t}</h1></div><span class="small mute noprint">${BISA_SIMPAN ? "Tersimpan otomatis untuk kelompok" : "Pratinjau dosen · tidak disimpan"}</span></div>${isiHal}`;
  $("#jam").textContent = S.jam; gambarMenu(); gambarAlert();
}
function segarkan() {
  $$("[data-calc]").forEach(el => { el.innerHTML = CALC[el.dataset.calc](); });
  $$("[data-ci]").forEach(el => { el.hidden = !COND[+el.dataset.ci].if(); });
  gambarMenu(); gambarAlert();
  const l = lengkap(tab), h = $(".pn-h .small.mute", $("#main")); if (l && FORM[tab] && h) h.textContent = `${l.n}/${l.t} terisi`;
}
const pindah = id => { tab = id; render(); window.scrollTo({ top: 0, behavior: "smooth" }); };
$("#menu").addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (b) pindah(b.dataset.t); });
$("#mnav").addEventListener("change", e => pindah(e.target.value));
const main = $("#main");
main.addEventListener("input", e => {
  const x = e.target;
  if (x.dataset.f) { F()[x.dataset.f] = x.value; if (x.type === "range") x.parentNode.querySelector("output").textContent = x.value; simpan(); segarkan(); return; }
  if (x.dataset.es) $("#eo" + x.dataset.es).textContent = x.value;
  if (x.dataset.esl) $("#elo" + x.dataset.esl).textContent = x.value;
});
main.addEventListener("click", e => {
  const go = e.target.closest("[data-go]"); if (go) return pindah(go.dataset.go);
  const r = e.target.closest("[data-r]"); if (r) { const id = r.dataset.r, nv = F()[id] === r.dataset.v ? undefined : r.dataset.v; if (nv === undefined) delete F()[id]; else F()[id] = nv; $$(`[data-r="${id}"]`, main).forEach(b => b.setAttribute("aria-pressed", b.dataset.v === nv)); simpan(); segarkan(); return; }
  const c = e.target.closest("[data-c]"); if (c) { const id = c.dataset.c, a = F()[id] = F()[id] || [], i = a.indexOf(c.dataset.v); i < 0 ? a.push(c.dataset.v) : a.splice(i, 1); c.setAttribute("aria-pressed", i < 0); simpan(); segarkan(); return; }
  const d = e.target.closest("[data-dose]"); if (d) { const k = d.dataset.dose, s = S.mar[k]; S.mar[k] = !s ? "ok" : s === "ok" ? "no" : ""; simpan(); render(); return; }
  const p = e.target.closest("[data-prn]"); if (p) { (S.mar[p.dataset.prn] = S.mar[p.dataset.prn] || []).push(S.jam); simpan(); render(); return; }
  const ok = e.target.closest("[data-dxok]"); if (ok) { const d2 = S.dx.find(x => String(x.no) === ok.dataset.dxok); d2.teratasi = S.jam; simpan(); render(); return; }
  const del = e.target.closest("[data-dxdel]"); if (del && confirm("Hapus diagnosis ini?")) { S.dx = S.dx.filter(x => String(x.no) !== del.dataset.dxdel); simpan(); render(); return; }
  if (e.target.id === "btnPrint") window.print();
  if (e.target.id === "btnReset" && confirm("Kembalikan seluruh EMR kelompok ke data awal kasus? Semua isian kelompok yang sudah disimpan akan tertimpa.")) { const n = S.notif; S = baru(); S.notif = n; S.pemicu = n.length; simpan(); tab = "ringkasan"; render(); }
});
main.addEventListener("submit", e => {
  e.preventDefault(); const val = id => ($("#" + id) || {}).value?.trim() || "";
  if (e.target.id === "fSoap") { if (!val("fS") && !val("fO") && !val("fA") && !val("fP")) { $("#msg").textContent = "Isi minimal satu bagian SOAP."; return; }
    S.cppt.push({ id: Date.now(), jam: val("fJam") || S.jam, dx: val("fDx"), tahap: val("fTahap"), peran: val("fPeran"), s: val("fS"), o: val("fO"), a: val("fA"), p: val("fP"), td: val("v_td"), n: val("v_n"), rr: val("v_rr"), suhu: val("v_suhu").replace(",", "."), spo2: val("v_spo2"), nyeri: val("v_nyeri") }); simpan(); render(); $("#msg").textContent = "Catatan tersimpan."; }
  if (e.target.id === "fEsas") { S.esas.push({ jam: val("esJam") || S.jam, pengisi: val("esPengisi"), v: ESAS_ITEM.map((_, i) => Number($("#es" + i).value)), lain: [0, 1].map(i => [val("esLn" + i), Number($("#esL" + i).value)]) }); simpan(); render(); $("#esMsg").textContent = "Pengukuran tersimpan."; }
  if (e.target.id === "fDx") { if (!val("dxMs")) { $("#dxMsg").textContent = "Isi nama masalah keperawatan."; return; } const no = S.dx.reduce((a, b) => Math.max(a, b.no), 0) + 1; S.dx.push({ no, ds: val("dxDs"), do: val("dxDo"), et: val("dxEt"), masalah: val("dxMs"), peol: val("dxPeol"), muncul: S.jam, teratasi: "" }); simpan(); render(); }
  if (e.target.id === "fImpl") { if (!val("imTin")) { $("#imMsg").textContent = "Isi implementasi."; return; } S.impl.push({ jam: val("imJam") || S.jam, dx: val("imDx"), tin: val("imTin"), res: val("imRes"), par: val("imPar") }); simpan(); render(); }
});
/* ================= PEMICU (dikirim dosen dari server) ================= */
function toastPemicu(p, no) {
  const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "alert");
  t.innerHTML = `<div class="row" style="justify-content:space-between"><b style="color:var(--no)">Pemicu ${no} · pukul ${esc(p.jam)}</b><button type="button" class="btn ghost sm">Tutup</button></div><h3 style="margin:6px 0 4px">${esc(p.judul)}</h3><p class="small" style="margin:0">${esc(p.isi)}</p>`;
  document.body.appendChild(t); $("button", t).onclick = () => t.remove(); setTimeout(() => t.remove(), 20000);
}
const btnP = $("#btnPemicu");
function labelPemicu() { btnP.hidden = false; btnP.textContent = DOSEN ? "⚡ Kirim pemicu" : `🔔 Pemicu (${S.notif.length})`; }
labelPemicu();
btnP.addEventListener("click", () => {
  const ada = $(".toast.pmc"); if (ada) { ada.remove(); return; }
  const t = document.createElement("div"); t.className = "toast pmc"; t.setAttribute("role", "dialog"); t.setAttribute("aria-label", "Pemicu");
  const kartu = DOSEN ? (R.kartu || []) : [];
  t.innerHTML = DOSEN
    ? `<div class="row" style="justify-content:space-between"><b>Kirim pemicu ke Kelompok ${R.kelompok}</b><button type="button" class="btn ghost sm" data-x>Tutup</button></div><p class="small mute" style="margin:6px 0 0">Kartu dikirim tanpa kunci jawaban; mahasiswa melihatnya di EMR dalam ±1 menit.</p>
       <div class="pmc-list">${kartu.length ? kartu.map((k, i) => `<button type="button" class="btn ${S.notif.some(n => n.judul === k.judul) ? "ghost " : ""}sm" data-kirim="${i}">${i + 1}. ${esc(k.judul)}${S.notif.some(n => n.judul === k.judul) ? " · terkirim" : ""}</button>`).join("") : `<span class="small mute">Kasus ini belum memiliki kartu pemicu.</span>`}</div><p class="small" id="pmcMsg" style="margin:6px 0 0"></p>`
    : `<div class="row" style="justify-content:space-between"><b>Pemicu dari dosen</b><button type="button" class="btn ghost sm" data-x>Tutup</button></div>${S.notif.length ? S.notif.slice().reverse().map(x => `<div class="notif" style="margin-top:8px"><b>Pukul ${esc(x.jam)} · ${esc(x.judul)}.</b> ${esc(x.isi)}</div>`).join("") : `<p class="small mute">Belum ada pemicu. Pemicu muncul di sini saat dosen mengirimkannya selama simulasi.</p>`}`;
  document.body.appendChild(t);
  t.addEventListener("click", async e => {
    if (e.target.closest("[data-x]")) return t.remove();
    const b = e.target.closest("[data-kirim]"); if (!b) return;
    b.disabled = true; $("#pmcMsg").textContent = "Mengirim…";
    try { const h = await api("emrPemicu", { kelas: R.kelas, kelompok: R.kelompok, i: Number(b.dataset.kirim) }); terimaPemicu(h.pemicu || [], false); $("#pmcMsg").textContent = "Terkirim."; b.classList.add("ghost"); }
    catch (er) { $("#pmcMsg").textContent = String(er.message || er); b.disabled = false; }
  });
});
function terimaPemicu(daftar, beriTahu) {
  const lama = S.notif.length;
  S.notif = daftar.map(x => ({ jam: x.jam, judul: x.judul, isi: x.isi })); S.pemicu = S.notif.length;
  if (S.notif.length > lama) { const p = S.notif[S.notif.length - 1]; if (p.jam) S.jam = p.jam; if (beriTahu) toastPemicu(p, S.notif.length); render(); }
  labelPemicu();
}
/* Cek ringan: pemicu baru dan simpanan anggota lain */
async function cek() {
  if (document.visibilityState !== "visible") return;
  try {
    const h = await api("emrCek", DOSEN ? { kelas: R.kelas, kelompok: R.kelompok } : {});
    if (!h) return;
    terimaPemicu(h.pemicu || [], true);
    if (BISA_SIMPAN && Number(h.waktu) > versi && !sedang) {
      const k = $("#konflik");
      if (!kotor) { k.hidden = false; k.innerHTML = `<b>EMR kelompok diperbarui anggota lain pukul ${esc(jamKini(Number(h.waktu)))}.</b> <button class="btn sm" type="button" id="btnMuatBaru">Muat versi terbaru</button>`; $("#btnMuatBaru").onclick = () => location.reload(); }
    }
  } catch {}
}
setInterval(cek, 45000);
if (kotor) setTimeout(kirimSimpan, 1500);

render();

})();
