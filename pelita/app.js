/* Pelita · ruang belajar keperawatan paliatif (KEP 503), STIKes RS Husada Jakarta.
   Kode sumber utuh tanpa langkah build: ubah berkas ini langsung lalu unggah.
   Backend: Google Apps Script "Web Edukasi Paliatif Backend" (aksi sama dengan web lama).
   Data konten: data.js (window.PD). Isi kasus kelompok hanya dari Apps Script setelah login. */
(() => {
"use strict";

/* ===================== KONFIGURASI ===================== */
const CFG = {
  API: "https://script.google.com/macros/s/AKfycbyfOtkNgourHd17rtbTJ6slvY02_SqPxTLlhgLr-N0HXPbI1_jOMbxcOJFu_bbQejRVtg/exec",
  CLIENT_ID: "1041787466673-gj4f4i92v0keuenmo5a3fi2v04l9mb1a.apps.googleusercontent.com",
  ATLAS: "https://ahmadfadhlurr.github.io/atlas3d-paliatif/",
  ATLAS_V: "3268277",            // ganti dengan kode commit Atlas terbaru agar peramban selalu memuat versi terbaru
  DUKUNGAN: "Dosen Pembimbing Akademik masing-masing (lihat SIAKAD)",
  AKAR_SLIDE: (document.querySelector('meta[name="akar-slide"]') || {}).content || "",
};
const PD = window.PD;
const A = (document.querySelector('meta[name="akar-aset"]') || {}).content || ""; // "" di folder pelita/, "pelita/" di akar repo
const MODEL = { organ: A + "model/organ/organ.gltf", otot: A + "model/otot/otot.gltf", perempuan: A + "model/perempuan/perempuan.gltf" };
const BERKAS_MODEL = m => [`${m}.gltf`, `${m}.bin`, "baseColor_1.webp", "metallicRoughness_1.webp", "normal_1.webp"].map(f => `${A}model/${m}/${f}`);

/* ===================== UTILITAS ===================== */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const h = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const ss = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch {} }, del(k) { try { sessionStorage.removeItem(k); } catch {} } };
const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const kelasLabel = k => k === "D" ? "D.503" : k;
const pad2 = n => String(n).padStart(2, "0");
const ROMAWI = Object.fromEntries(PD.JADWAL.map(p => [p.no, p.romawi]));
const lencanaModul = no => `<b class="tgl">Modul<br><span style="font-size:17px">${no}</span></b>`;
const reduksi = matchMedia("(prefers-reduced-motion: reduce)").matches;
const IKON = {
  beranda: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  modul: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/>',
  bst: '<path d="M3 18v-6h18v6M3 14h18M6 12V8h5v4M3 18v2M21 18v2"/>',
  atlas: '<circle cx="12" cy="5" r="2.5"/><path d="M12 8v7M8 10l4 2 4-2M10 21l2-6 2 6"/>',
  kasus: '<path d="M6 3v6a6 6 0 0 0 12 0V3M12 15v3a3 3 0 0 0 6 0v-1"/><circle cx="18" cy="15" r="2"/>',
  latihan: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',
  rapor: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  dosen: '<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2M17 11l2 2 4-4"/>',
  kunci: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  panah: '<path d="M5 12h14M13 6l6 6-6 6"/>', kiri: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  main: '<path d="m8 5 11 7-11 7z"/>', keluar: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l-5-5 5-5M5 12h11"/>',
  layar: '<path d="M15 3h6v6M21 3l-7 7M3 21l7-7M9 21H3v-6"/>', ulang: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>',
  kubus: '<path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>', jam: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  luar: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', hati: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z"/>',
};
const ik = (n, st = "") => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"${st ? ` style="${st}"` : ""}>${IKON[n] || ""}</svg>`;
const ikonOrgan = n => `<img src="${A}img/ikon-organ-${n}.webp" alt="" width="80" height="80" loading="lazy">`;
const sampul = no => `${A}img/modul-${pad2(no === 16 ? 8 : no)}.webp`; // UAS memakai sampul modul 8
const judulP = no => (PD.MODUL[no] || [])[0] || (PD.JADWAL.find(p => p.no === no) || {}).judul || "Modul " + no;
const toast = (t, ms = 3200) => { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => el.hidden = true, ms); };
function konfirmasi(judul, isi, ya = "Ya, lanjutkan") {
  const d = $("#dlg"); $("#dlgJudul").textContent = judul; $("#dlgIsi").textContent = isi; $("#dlgYa").textContent = ya;
  return new Promise(ok => { d.returnValue = ""; d.addEventListener("close", () => ok(d.returnValue === "ya"), { once: true }); d.showModal(); });
}
const pesanGalat = e => String((e && e.message) || e || "Terjadi kesalahan.");

/* ===================== API (Apps Script) ===================== */
async function api(action, data = {}) {
  const sesi = ss.get("kep503:sesi");
  let r;
  try {
    r = await fetch(CFG.API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action, sesi, data }) });
  } catch { throw new Error("Tidak dapat terhubung ke server. Periksa koneksi internet."); }
  let j; try { j = await r.json(); } catch { throw new Error("Server tidak memberi jawaban yang valid. Coba lagi."); }
  if (j.error) {
    if (/Sesi berakhir/i.test(j.error) && action !== "sesi") { keluar("Sesi Anda berakhir. Silakan masuk kembali."); }
    throw new Error(j.error);
  }
  return j.hasil;
}
/* Baca cepat: tampilkan data terakhir (sesi ini) segera, lalu segarkan di latar.
   gambar(data) dipanggil sekali dari simpanan dan sekali lagi hanya bila data server berbeda. */
const kunciC = (action, data) => "kep503:c:" + action + ":" + JSON.stringify(data || {});
const ambilC = (action, data) => { try { return JSON.parse(ss.get(kunciC(action, data)) || "null"); } catch { return null; } };
const simpanC = (action, data, v) => ss.set(kunciC(action, data), JSON.stringify(v));
const lariC = {};
function apiSegar(action, data = {}) {
  const k = kunciC(action, data);
  if (!lariC[k]) lariC[k] = api(action, data).then(v => { simpanC(action, data, v); return v; }).finally(() => setTimeout(() => delete lariC[k], 0));
  return lariC[k];
}
async function apiCepat(action, data, gambar) {
  const lama = ambilC(action, data);
  if (lama !== null) { try { gambar(lama, true); } catch (e) { console.error(e); } }
  try { const baru = await apiSegar(action, data); if (lama === null || JSON.stringify(lama) !== JSON.stringify(baru)) gambar(baru, false); return baru; }
  catch (e) { if (lama === null) throw e; return lama; }
}
function pramuatData() {
  const jalan = () => (isDosen() ? [["kuisDosen"], ["dasbor"], ["daftarKasusInteraktif"]] : [["statusKuis"], ["kasusBst"]])
    .forEach(([a, d]) => { if (ambilC(a, d) === null) apiSegar(a, d).catch(() => {}); });
  (window.requestIdleCallback || (f => setTimeout(f, 1200)))(jalan, { timeout: 2500 });
}

/* ===================== STATE ===================== */
const S = { profil: null, perluDaftar: false, bukaSemua: false, rapor: { progres: {}, nilai: [], terakhir: null } };
const isDosen = () => S.profil && S.profil.peran === "dosen";
/* Modul dibuka/ditutup dosen per kelas (lembar Akses_Modul); tidak memakai tanggal. */
const aksesSiap = () => Array.isArray(S.rapor.akses);
const terbuka = p => isDosen() || S.bukaSemua || !S.profil || (aksesSiap() && S.rapor.akses.includes(p.no));
const labelKunci = () => aksesSiap() ? "Belum dibuka dosen" : "Memeriksa akses…";
const progresP = no => S.rapor.progres[String(no)] || [];
const nilaiP = (no, jenis) => { const n = S.rapor.nilai.find(x => x.pertemuan === no && x.jenis === jenis); return n ? n.skor : null; };
const BELAJAR = PD.JADWAL.filter(p => p.jenis !== "Ujian");
const selesai = no => progresP(no).includes("post");
function tandai(no, bagian) {
  const k = String(no), a = S.rapor.progres[k] || [];
  if (!a.includes(bagian)) { S.rapor.progres[k] = [...a, bagian]; S.rapor.terakhir = no; }
  if (!isDosen()) api("progres", { pertemuan: no, bagian }).catch(() => {});
}
async function segarkanRapor() { try { S.rapor = await api("rapor"); ss.set("kep503:rapor", JSON.stringify(S.rapor)); } catch {} }
const simpanProfil = () => ss.set("kep503:profil", JSON.stringify({ profil: S.profil, bukaSemua: S.bukaSemua }));

/* ===================== MASUK & SESI ===================== */
function tampil(id) {
  $("#muat").hidden = true;
  ["masuk", "daftar"].forEach(x => $("#" + x).hidden = x !== id);
  $("#shell").hidden = id !== "shell";
}
function masuk(hasil) {
  ss.set("kep503:sesi", hasil.sesi); ss.set("kep503:email", hasil.email);
  S.profil = hasil.profil; S.perluDaftar = !!hasil.perluDaftar; S.bukaSemua = !!hasil.bukaSemua;
  if (S.perluDaftar) { tampilDaftar(); return; }
  simpanProfil(); bukaAplikasi();
}
/* Tampilkan aplikasi segera (rapor dari salinan tab bila ada), lalu segarkan rapor dari server di latar. */
async function bukaAplikasi() {
  tampil("shell");
  if (!/^#\//.test(location.hash) || location.hash === "#/masuk") history.replaceState(null, "", "#/");
  try { const c = JSON.parse(ss.get("kep503:rapor") || "null"); if (c) S.rapor = c; } catch {}
  bangunKerangka(); rute(); pramuatLatar(); pramuatData();
  await segarkanAkses();
}
/* Ambil rapor + akses modul terbaru; render ulang hanya halaman yang aman (tidak saat kuis/slide berjalan). */
let sedangCekAkses = false;
async function segarkanAkses() {
  if (sedangCekAkses || !S.profil) return; sedangCekAkses = true;
  try {
    const lamaA = JSON.stringify(S.rapor.akses), lamaR = JSON.stringify(S.rapor);
    await segarkanRapor();
    const p = (location.hash.slice(1) || "/").split("?")[0], aksesBeda = JSON.stringify(S.rapor.akses) !== lamaA;
    const aman = p === "/" || p === "/modul" || p === "/rapor";
    if (aksesBeda && (aman || $("#utama [data-terkunci]") || (p === "/latihan" && !$("#utama [data-arena] *")))) rute();
    else if (JSON.stringify(S.rapor) !== lamaR && aman) rute();
  } finally { sedangCekAkses = false; }
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && S.profil && !isDosen()) segarkanAkses(); });
setInterval(() => { if (!document.hidden && S.profil && !isDosen() && $("#utama [data-terkunci]")) segarkanAkses(); }, 45000);
function keluar(pesan) {
  // Akhiri sesi di server juga (tanpa menunggu jawaban), lalu hapus salinan lokal.
  const sesiLama = ss.get("kep503:sesi");
  if (sesiLama) fetch(CFG.API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "keluar", sesi: sesiLama }), keepalive: true }).catch(() => {});
  ss.del("kep503:sesi"); ss.del("kep503:email"); ss.del("kep503:profil"); ss.del("kep503:rapor"); try { Object.keys(sessionStorage).filter(k => k.startsWith("kep503:c:")).forEach(k => sessionStorage.removeItem(k)); } catch {}
  S.profil = null; S.perluDaftar = false; S.rapor = { progres: {}, nilai: [], terakhir: null };
  try { window.google && google.accounts.id.disableAutoSelect(); } catch {}
  history.replaceState(null, "", "#/masuk");
  tampilMasuk(pesan);
}
let gisSiap = null;
function muatGIS() {
  if (gisSiap) return gisSiap;
  gisSiap = new Promise((ok, bad) => {
    const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true;
    s.onload = ok; s.onerror = () => { gisSiap = null; bad(new Error("Layanan masuk Google tidak dapat dimuat. Periksa koneksi internet lalu muat ulang halaman.")); };
    document.head.appendChild(s);
  });
  return gisSiap;
}
async function tampilMasuk(pesan) {
  tampil("masuk");
  const g = $("#masukGalat"); g.hidden = !pesan; g.textContent = pesan || "";
  try {
    await muatGIS();
    google.accounts.id.initialize({ client_id: CFG.CLIENT_ID, callback: async r => {
      $("#masukStatus").innerHTML = '<span class="memproses">Memeriksa akun…</span>'; g.hidden = true;
      try { masuk(await api("login", { idToken: r.credential })); }
      catch (e) { g.textContent = pesanGalat(e); g.hidden = false; }
      finally { $("#masukStatus").textContent = ""; }
    } });
    const w = Math.min(360, $("#gbtn").clientWidth || 320);
    google.accounts.id.renderButton($("#gbtn"), { theme: "outline", size: "large", shape: "pill", text: "continue_with", locale: "id", width: w, logo_alignment: "center" });
  } catch (e) { g.textContent = pesanGalat(e); g.hidden = false; }
}
function tampilDaftar() {
  tampil("daftar");
  const f = { kelas: "", kelompok: 0 };
  const cek = () => { $("#dKirim").disabled = !($("#dNama").value.trim().length >= 3 && /^\d{6,15}$/.test($("#dNim").value.trim()) && f.kelas && $("#dKode").value.trim()); };
  $("#dKelas").innerHTML = ["A", "B", "C", "D"].map(k => `<button type="button" class="chip" data-k="${k}" aria-pressed="false">Kelas ${kelasLabel(k)}</button>`).join("");
  $("#dKelas").onclick = e => { const b = e.target.closest("[data-k]"); if (!b) return; f.kelas = b.dataset.k; $$("#dKelas .chip").forEach(x => x.setAttribute("aria-pressed", x === b));
    $("#dKelWrap").hidden = false; $("#dKel").innerHTML = `<option value="0">Belum tahu</option>` + Array.from({ length: PD.KELOMPOK[f.kelas] }, (_, i) => `<option value="${i + 1}">Kelompok ${i + 1}</option>`).join(""); cek(); };
  $("#dKel").onchange = e => f.kelompok = Number(e.target.value);
  ["dNama", "dNim", "dKode"].forEach(id => $("#" + id).oninput = cek);
  $("#dBatal").onclick = () => keluar();
  $("#formDaftar").onsubmit = async e => {
    e.preventDefault(); const g = $("#dGalat"); g.hidden = true; $("#dKirim").disabled = true; $("#dKirim").innerHTML = '<span class="memproses">Menyimpan…</span>';
    try { S.profil = await api("daftar", { nama: $("#dNama").value.trim(), nim: $("#dNim").value.trim(), kelas: f.kelas, kodeKelas: $("#dKode").value.trim(), kelompok: f.kelompok }); S.perluDaftar = false; simpanProfil(); bukaAplikasi(); }
    catch (er) { g.textContent = pesanGalat(er); g.hidden = false; }
    finally { $("#dKirim").textContent = "Simpan dan mulai belajar"; cek(); }
  };
  cek();
}

/* ===================== KERANGKA (sidebar, bilah atas, pencarian) ===================== */
const MENU = [["/", "Beranda", "beranda"], ["/modul", "Jalur belajar", "modul"], ["/bst", "Panggung bedside", "bst"], ["/atlas", "Atlas tubuh 3D", "atlas"], ["/kasus", "Jejak kasus", "kasus"], ["/latihan", "Kuis & game", "latihan"], ["/rapor", "Perjalananku", "rapor"]];
function bangunKerangka() {
  const p = S.profil || {};
  const menu = [...MENU, ...(isDosen() ? [["/dosen", "Ruang dosen", "dosen"]] : [])];
  $("#nav").innerHTML = menu.map(([r, t, i]) => `<a href="#${r}" data-r="${r}">${ik(i)}${t}</a>`).join("");
  $("#promo").innerHTML = isDosen()
    ? `<a class="promo" href="#/dosen"><img src="${A}img/il-ruang-dosen.webp" alt="" width="160" height="120"><b style="font-size:14px">Ruang dosen</b><span class="mute small">Kunci pembahasan, jejak pilihan, dan nilai per kelas.</span></a><div class="foot"><a href="#/privasi">Data dan privasi</a><a href="#/kredit">Kredit</a></div>`
    : `<a class="promo" href="#/rapor"><img src="${A}img/il-ruang-dosen.webp" alt="" width="160" height="120"><b style="font-size:14px">Perjalananku</b><span class="mute small">Lihat nilai pre-test, post-test, dan progres belajarmu.</span></a><div class="foot"><a href="#/privasi">Data dan privasi</a><a href="#/kredit">Kredit</a></div>`;
  const ini = (p.nama || "?").replace(/[^\p{L}\s]/gu, " ").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase();
  const ket = isDosen() ? "Dosen pengampu" : `Kelas ${kelasLabel(p.kelas)}${p.kelompok ? " · Kelompok " + p.kelompok : ""}`;
  $("#me").innerHTML = `<span class="ava" aria-hidden="true">${esc(ini)}</span><span class="who">${esc(p.nama || "")}<br><span class="mute small" style="font-weight:500">${esc(ket)}</span></span><button class="chip" type="button" id="btnKeluar" aria-label="Keluar">${ik("keluar", "width:18px;height:18px")}<span class="kt">Keluar</span></button>`;
  $("#btnKeluar").onclick = () => keluar();
  tandaiMenu();
}
function tandaiMenu() {
  const r = (location.hash.slice(1) || "/").split("?")[0];
  const akar = r.startsWith("/p/") ? "/modul" : /^\/(kuis|game|escape)\//.test(r) ? "/latihan" : "/" + (r.split("/")[1] || "");
  $$("#nav a").forEach(a => a.dataset.r === akar ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
}
function tutupMenu() { $("#side").classList.remove("open"); $("#tirai").hidden = true; $("#menuBtn").setAttribute("aria-expanded", "false"); }
$("#menuBtn").onclick = () => { const o = !$("#side").classList.contains("open"); $("#side").classList.toggle("open", o); $("#tirai").hidden = !o; $("#menuBtn").setAttribute("aria-expanded", o); };
$("#tirai").onclick = tutupMenu;
document.addEventListener("keydown", e => { if (e.key === "Escape") { tutupMenu(); $("#cariHasil").hidden = true; } });

const INDEKS = (() => {
  const a = [];
  PD.JADWAL.forEach(p => a.push({ t: `${judulP(p.no)}`, k: `Modul ${p.no} · Pertemuan ${p.romawi}`, u: `#/p/${p.no}`, s: [judulP(p.no), p.judul, (p.bahanKajian || []).join(" "), p.kasus || "", p.game || "", (PD.MODUL[p.no] || [])[1] || ""].join(" ") }));
  (PD.P1.glosarium || []).forEach(g => a.push({ t: g.istilah, k: "Glosarium · Modul 1", u: "#/p/1?bag=rujukan", s: g.istilah + " " + g.arti }));
  PD.ATLAS.forEach(x => a.push({ t: x.nama, k: "Atlas tubuh 3D", u: `#/atlas?paket=${x.hash}`, s: x.nama + " " + x.misi }));
  [["Panggung bedside", "#/bst", "bst role play simulasi kartu kasus peran pemicu debriefing rubrik observer"], ["Jejak kasus", "#/kasus", "kasus interaktif kelompok askep pilihan"], ["Kuis & game", "#/latihan", "kuis kelompok game escape room latihan soal seret cocokkan"], ["Perjalananku", "#/rapor", "rapor nilai pre-test post-test progres grafik"]]
    .forEach(([t, u, s]) => a.push({ t, k: "Halaman", u, s: t + " " + s }));
  return a;
})();
const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
$("#cari").addEventListener("input", e => {
  const q = norm(e.target.value.trim()), box = $("#cariHasil");
  if (q.length < 2) { box.hidden = true; $("#cari").setAttribute("aria-expanded", "false"); return; }
  const kata = q.split(/\s+/);
  const hasil = INDEKS.filter(x => { const s = norm(x.s + " " + x.t); return kata.every(w => s.includes(w)); }).slice(0, 8);
  box.innerHTML = hasil.length ? hasil.map(x => `<a href="${x.u}" role="option"><b>${esc(x.t)}</b><small>${esc(x.k)}</small></a>`).join("") : `<p class="mute small" style="padding:10px 12px">Tidak ada hasil untuk “${esc(e.target.value)}”.</p>`;
  box.hidden = false; $("#cari").setAttribute("aria-expanded", "true");
});
$("#cariHasil").addEventListener("click", e => { if (e.target.closest("a")) { $("#cariHasil").hidden = true; $("#cari").value = ""; } });
document.addEventListener("click", e => { if (!e.target.closest(".search")) $("#cariHasil").hidden = true; });

/* ===================== PRAMUAT ATLAS (agar dibuka tanpa jeda) ===================== */
const sudahPramuat = new Set();
function pramuat(url) {
  if (sudahPramuat.has(url)) return; sudahPramuat.add(url);
  const l = document.createElement("link"); l.rel = "prefetch"; l.href = url; l.fetchPriority = "low"; document.head.appendChild(l);
}
const koneksiCepat = () => { const c = navigator.connection; return !(c && (c.saveData || /2g|3g/.test(c.effectiveType || ""))); };
const atlasURL = (hash, embed) => `${CFG.ATLAS}?v=${CFG.ATLAS_V}${embed ? "&embed=1" : ""}#${hash}`;
function pramuatModel(m) { BERKAS_MODEL(m).forEach(pramuat); }
const desktopCepat = () => koneksiCepat() && matchMedia("(pointer:fine)").matches;
/* Setelah masuk: di komputer dengan koneksi cepat, siapkan model tubuh & seluruh paket Atlas di latar agar terbuka tanpa jeda. */
function pramuatLatar() {
  if (pramuatLatar.sudah) return; pramuatLatar.sudah = true;
  const jalan = () => { pramuatModel("otot"); pramuatModel("organ"); if (!desktopCepat()) return; setTimeout(() => pramuatModel("perempuan"), 4000); PD.ATLAS.forEach((a, i) => setTimeout(() => pramuatAtlas(a.hash), 8000 + 2500 * i)); };
  ("requestIdleCallback" in window) ? requestIdleCallback(jalan, { timeout: 4000 }) : setTimeout(jalan, 2500);
}
function pramuatAtlas(hash) {
  const go = () => {
    pramuat(`${CFG.ATLAS}?v=${CFG.ATLAS_V}&embed=1`);
    ["three-0.147.0.min.js", "GLTFLoader-0.147.0.js", "OrbitControls-0.147.0.js", "RoomEnvironment-0.147.0.js"].forEach(f => pramuat(CFG.ATLAS + "vendor/" + f));
    (PD.ATLAS_BERKAS[hash] || []).forEach(f => pramuat(CFG.ATLAS + f));
  };
  ("requestIdleCallback" in window) ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 800);
}
/* Penampil Atlas yang disematkan: satu iframe, ganti paket lewat hash (paket yang sudah dimuat tersimpan di memori Atlas → pindah instan). */
function penampilAtlas(paket, opsi = {}) {
  const id = "atlas" + Math.random().toString(36).slice(2, 7);
  const el = h(`<div class="atlasbox">
    ${paket.length > 1 ? `<div class="chips" role="group" aria-label="Pilih model">${paket.map((x, i) => `<button type="button" class="chip" data-h="${x}" aria-pressed="${i === 0}">${esc((PD.ATLAS.find(a => a.hash === x) || {}).nama || x)}</button>`).join("")}</div>` : ""}
    <p class="small" data-misi></p>
    <div class="atlas-frame" id="${id}"><div class="st">${ik("kubus", "width:28px;height:28px")}<span>Model 3D dimuat otomatis…</span></div></div>
    <div class="row"><a class="btn line sm" data-penuh target="_blank" rel="noopener">${ik("luar", "width:16px;height:16px")}Buka Atlas layar penuh</a></div>
  </div>`);
  let kini = paket[0], fr = null;
  const misi = () => { const a = PD.ATLAS.find(x => x.hash === kini) || {}; $("[data-misi]", el).innerHTML = a.misi ? `<b>Misi 3D:</b> ${esc(a.misi)}` : ""; $("[data-penuh]", el).href = atlasURL(kini); };
  const pasang = () => {
    if (fr) return; const box = $("#" + id, el); pramuatSemua();
    fr = h(`<iframe title="Atlas 3D" allow="fullscreen" referrerpolicy="no-referrer-when-downgrade"></iframe>`);
    fr.src = atlasURL(kini, true); fr.onload = () => { const st = $(".st", box); if (st) st.remove(); };
    box.appendChild(fr);
  };
  el.addEventListener("click", e => { const b = e.target.closest("[data-h]"); if (!b) return; kini = b.dataset.h; $$("[data-h]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); misi(); pramuatAtlas(kini); if (fr) fr.src = atlasURL(kini, true); else pasang(); });
  misi(); pramuatAtlas(kini);
  const pramuatSemua = () => { if (koneksiCepat()) paket.forEach((x, i) => setTimeout(() => pramuatAtlas(x), 1500 * (i + 1))); };
  el.addEventListener("pointerover", e => { const b = e.target.closest("[data-h]"); if (b) pramuatAtlas(b.dataset.h); });
  el.addEventListener("touchstart", e => { const b = e.target.closest("[data-h]"); if (b) pramuatAtlas(b.dataset.h); }, { passive: true });
  if (opsi.langsung) setTimeout(pasang, 50);
  else { const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { pasang(); io.disconnect(); } }, { rootMargin: "700px 0px" }); requestAnimationFrame(() => io.observe($("#" + id, el))); }
  return el;
}

/* ===================== KOMPONEN SOAL ===================== */
function urutAcak(key, n) { const hs = x => { let v = 2166136261; for (const c of key + "|" + x) v = Math.imul(v ^ c.charCodeAt(0), 16777619); return v >>> 0; }; return Array.from({ length: n }, (_, i) => i).sort((a, b) => hs(a) - hs(b)); }
/* Satu soal dengan umpan balik langsung. onJawab(benar). */
function soalTunggal(soal, { onJawab, bisaUlang = true } = {}) {
  const el = h(`<fieldset class="soal" style="border:0;padding:0;margin:0"><legend>${esc(soal.tanya)}</legend><div class="stack" data-opsi></div><div data-ub></div></fieldset>`);
  const gambar = () => {
    $("[data-opsi]", el).innerHTML = soal.opsi.map((o, i) => `<button type="button" class="opt" data-i="${i}" aria-pressed="false"><b>${"ABCDE"[i]}</b><span>${esc(o.teks)}</span></button>`).join("");
    $("[data-ub]", el).innerHTML = "";
  };
  gambar();
  el.addEventListener("click", e => {
    const b = e.target.closest(".opt"); if (b && !b.disabled) {
      const i = +b.dataset.i, o = soal.opsi[i];
      $$(".opt", el).forEach((x, j) => { x.disabled = true; x.setAttribute("aria-pressed", j === i); if (j === i) x.classList.add(o.benar ? "ok" : "no"); else if (!o.benar && soal.opsi[j].benar) x.classList.add("kunci"); });
      $("[data-ub]", el).innerHTML = `<div class="umpan" role="status"><span style="font-size:20px">${o.benar ? "✓" : "✗"}</span><span><b>${o.benar ? "Tepat." : "Belum tepat."}</b> ${esc(o.alasan || "")}${o.benar ? "" : " <em>Jawaban yang tepat ditandai garis putus-putus.</em>"}</span></div>${bisaUlang ? `<button type="button" class="btn ghost sm" data-ulang style="margin-top:10px">${ik("ulang", "width:16px;height:16px")}Ulangi</button>` : ""}`;
      onJawab && onJawab(!!o.benar);
    }
    if (e.target.closest("[data-ulang]")) gambar();
  });
  return el;
}
/* Kuis beruntun (pre/post/latihan). onSelesai(skor, detail) */
function kuis(judul, soalList, onSelesai) {
  const el = h(`<div class="stack"></div>`); let i = 0; const jaw = {};
  const gambar = () => {
    const s = soalList[i];
    el.innerHTML = `<div class="kemajuan"><span>${esc(judul)}</span><span aria-live="polite">Soal ${i + 1} dari ${soalList.length}</span></div><div class="bar" aria-hidden="true"><i style="width:${i / soalList.length * 100}%"></i></div>`;
    el.appendChild(soalTunggal(s, { bisaUlang: false, onJawab: b => {
      jaw[s.id] = b;
      const akhir = i === soalList.length - 1;
      const t = h(`<button type="button" class="btn" style="width:max-content">${akhir ? "Selesai dan simpan nilai" : "Soal berikutnya " + ik("panah", "width:18px;height:18px")}</button>`);
      t.onclick = () => { if (akhir) { const skor = Math.round(Object.values(jaw).filter(Boolean).length / soalList.length * 100); onSelesai(skor, soalList.map(x => ({ id: x.id, benar: !!jaw[x.id] }))); } else { i++; gambar(); } };
      el.appendChild(t); t.focus();
    } }));
  };
  gambar(); return el;
}
function grafikPrePost(data) {
  const ada = data.filter(d => d.pre != null || d.post != null);
  if (!ada.length) return h(`<p class="mute">Grafik akan terisi setelah Anda mengerjakan pre-test dan post-test.</p>`);
  const lengkap = ada.filter(d => d.pre != null && d.post != null), rata = k => Math.round(lengkap.reduce((s, d) => s + d[k], 0) / lengkap.length);
  return h(`<figure class="grafik" style="margin:0">
    <div class="legend"><span style="--c:var(--acc)">Pre-test</span><span style="--c:var(--pri)">Post-test</span></div>
    ${ada.map(d => `<div class="baris"><b>${esc(d.label)}</b><div class="dua"><div class="b pre" title="Pre-test ${d.pre ?? "–"}"><i style="width:${d.pre ?? 0}%"></i></div><div class="b post" title="Post-test ${d.post ?? "–"}"><i style="width:${d.post ?? 0}%"></i></div></div></div>`).join("")}
    <figcaption class="mute small">${lengkap.length ? `Pada ${lengkap.length} modul dengan pre- dan post-test lengkap, rerata ${rata("pre")} → ${rata("post")}.` : "Kerjakan post-test untuk melihat perbandingan."}</figcaption></figure>`);
}

/* ===================== RUTE ===================== */
const VIEW_TETAP = {}; // tampilan berat (bst, atlas) disimpan agar tidak dimuat ulang
let bersihkan = null;
function rute() {
  if (!S.profil) return;
  const raw = location.hash.slice(1) || "/", [path, qs] = raw.split("?"), q = new URLSearchParams(qs || "");
  tutupMenu(); tandaiMenu();
  if (bersihkan) { try { bersihkan(); } catch {} bersihkan = null; }
  const main = $("#utama");
  Object.values(VIEW_TETAP).forEach(v => v.hidden = true);
  [...main.children].forEach(c => { if (!c.dataset.tetap) c.remove(); });
  let m;
  const tampilTetap = (k, buat) => { if (!VIEW_TETAP[k]) { VIEW_TETAP[k] = buat(); VIEW_TETAP[k].dataset.tetap = "1"; main.appendChild(VIEW_TETAP[k]); } VIEW_TETAP[k].hidden = false; return VIEW_TETAP[k]; };
  if (path === "/" || path === "") main.appendChild(vBeranda());
  else if (path === "/modul") main.appendChild(vJalur());
  else if ((m = path.match(/^\/p\/(\d+)$/))) main.appendChild(vPertemuan(Number(m[1]), q.get("bag")));
  else if (path === "/bst") { const v = tampilTetap("bst", vBST); v._segar && v._segar(); }
  else if ((m = path.match(/^\/bst\/kit(?:\/([A-D])\/(\d+))?$/))) main.appendChild(vKit(m[1], m[2] && Number(m[2])));
  else if (path === "/atlas") { const v = tampilTetap("atlas", vAtlas); v._buka && v._buka(q.get("paket")); }
  else if (path === "/kasus") main.appendChild(vKasus());
  else if (path === "/latihan") main.appendChild(vLatihan(q.get("p")));
  else if ((m = path.match(/^\/kuis\/([1-5])$/))) main.appendChild(vKuisKelompok(Number(m[1]), q));
  else if ((m = path.match(/^\/game\/(\d+)$/))) main.appendChild(vGame(Number(m[1])));
  else if ((m = path.match(/^\/escape\/([a-z]+)$/))) main.appendChild(vEscape(m[1]));
  else if (path === "/rapor") main.appendChild(vRapor());
  else if (path === "/dosen" && isDosen()) main.appendChild(vDosen());
  else if (path === "/privasi") main.appendChild(vPrivasi());
  else if (path === "/kredit") main.appendChild(vKredit());
  else main.appendChild(vBeranda());
  window.scrollTo({ top: 0 });
  if (document.activeElement && document.activeElement.closest(".nav, .cari-hasil")) main.focus({ preventScroll: true });
}
addEventListener("hashchange", () => {
  if (!S.profil) { if (location.hash === "#/privasi" && $("#shell").hidden) { tampil("shell"); $("#utama").replaceChildren(vPrivasi()); } return; }
  rute();
});

/* ===================== BERANDA ===================== */
function modulKini() {
  const t = S.rapor.terakhir || Number(ls.get("kep503:terakhir")) || null;
  const a = t && PD.JADWAL.find(p => p.no === t && p.jenis !== "Ujian");
  return a || BELAJAR.find(p => terbuka(p) && !selesai(p.no)) || BELAJAR.find(p => terbuka(p)) || BELAJAR[0];
}
const BAGIAN = ["pre", "materi", "kasus", "post", "refleksi"];
const persenModul = no => Math.round(BAGIAN.filter(b => progresP(no).includes(b)).length / BAGIAN.length * 100);
function vBeranda() {
  const p = S.profil, jam = new Date().getHours(), salam = jam < 11 ? "pagi" : jam < 15 ? "siang" : jam < 18 ? "sore" : "malam";
  const nama = (p.nama || "").split(/\s+/)[0] || "";
  const kini = modulKini(), pk = persenModul(kini.no), jmlSelesai = BELAJAR.filter(x => selesai(x.no)).length;
  const sapa = isDosen() ? "Ruang belajar dosen" : `Kelas ${kelasLabel(p.kelas)}${p.kelompok ? " · Kelompok " + p.kelompok : ""}`;
  const terbukaList = BELAJAR.filter(x => terbuka(x)), modulBuka = [...terbukaList.filter(x => !selesai(x.no)), ...terbukaList.filter(x => selesai(x.no))].slice(0, 3);
  const preKini = isDosen() ? null : nilaiP(kini.no, "pre"), postKini = isDosen() ? null : nilaiP(kini.no, "post");
  const kasusSaya = !isDosen() && p.kelompok ? PD.KASUS.find(k => k[0] === p.kelas && k[1] === p.kelompok) : null;
  const el = h(`<section class="home">
   <div class="stack-l">
    <div class="hero">
     <div class="txt">
      <p style="font-weight:700">${esc(sapa)}</p>
      <h1>Selamat ${salam}, <span>${esc(nama)}.</span></h1>
      <p class="lead">${jmlSelesai ? `${jmlSelesai} dari ${BELAJAR.length} modul sudah selesai. Satu langkah lagi untuk lebih siap hadir di samping pasien dan keluarganya.` : "Mulai dari modul pertama untuk lebih siap hadir di samping pasien dan keluarganya."}</p>
      <div><a class="btn" href="#/p/${kini.no}">${pk ? "Lanjutkan belajar" : "Mulai belajar"} ${ik("panah", "width:18px;height:18px")}</a></div>
     </div>
     <img src="${A}img/il-beranda.webp" width="1168" height="1200" alt="Ilustrasi: mahasiswa keperawatan belajar dengan tablet di meja yang diterangi pelita.">
    </div>
    <div>
     <div class="row" style="justify-content:space-between;margin-bottom:12px"><h2>Lanjutkan perjalanan</h2><a href="#/modul" style="font-weight:600;font-size:14px">Lihat semua</a></div>
     <div class="card cont">
      <img src="${sampul(kini.no)}" alt="" width="150" height="100">
      <div class="stack" style="gap:8px"><span class="row" style="gap:6px"><span class="tag">Modul ${kini.no} · Pertemuan ${kini.romawi}</span>${preKini != null ? `<span class="tag hijau">Pre-test ${preKini}</span>` : ""}${postKini != null ? `<span class="tag hijau">Post-test ${postKini}</span>` : ""}</span><h3 style="font-size:18px">${esc(judulP(kini.no))}</h3><div class="row" style="gap:12px"><div class="bar grow" role="progressbar" aria-valuenow="${pk}" aria-valuemin="0" aria-valuemax="100" aria-label="Progres modul"><i style="width:${pk}%"></i></div><b style="font-size:14px">${pk}%</b></div></div>
      <a class="btn" href="#/p/${kini.no}">${ik("main", "width:18px;height:18px")}${pk ? "Lanjut" : "Mulai"}</a>
     </div>
    </div>
    <div><h2 style="margin-bottom:12px">Asah kepekaan klinis</h2>
     <div class="skills">${PD.SKILL.map(s => { const n = s[3].reduce((a, no) => a + bankSoal(no).length, 0); return `<a class="skill" href="#/latihan?p=${s[3].join(",")}"><span class="ic" style="background:${s[2]}"><img src="${A}img/skill-${s[1]}.webp" alt="" width="40" height="40"></span><b>${esc(s[0])}</b><span class="mute small">${n} soal latihan ›</span></a>`; }).join("")}</div>
    </div>
    <div>
     <div class="row" style="justify-content:space-between;margin-bottom:12px"><h2>Jalur belajar</h2><span class="mute small">${jmlSelesai} / ${BELAJAR.length} selesai</span></div>
     <div class="mods">${PD.JADWAL.filter(x => x.no <= 15).map(x => kartuModul(x, kini)).join("")}</div>
    </div>
   </div>
   <div class="stack-l" style="gap:20px">
    <div class="card"><h2>Progres semester</h2>
     <div class="ring" style="--p:${jmlSelesai / BELAJAR.length}"><div><span><b style="font-size:28px">${jmlSelesai}</b><span class="mute"> / ${BELAJAR.length}</span><br><span class="mute small">modul selesai</span></span></div></div>
     <h3 style="margin-top:6px">${isDosen() ? "Akses modul" : "Modul yang dibuka dosen"}</h3>
     <div class="jadwal-list">${isDosen() ? `<a href="#/dosen"><b class="tgl">Kelas<br><span style="font-size:14px">A–D</span></b><span><b style="font-size:14px">Buka atau tutup modul per kelas</b><br><span class="mute small">Diatur di Ruang dosen, tanpa patokan tanggal</span></span></a>`
      : !aksesSiap() ? `<div class="mute small"><span class="memproses">Memeriksa akses modul…</span></div>`
      : modulBuka.length ? modulBuka.map(x => `<a href="#/p/${x.no}">${lencanaModul(x.no)}<span><b style="font-size:14px">${esc(judulP(x.no))}</b><br><span class="mute small">${selesai(x.no) ? "Selesai · boleh diulang" : persenModul(x.no) ? "Sedang dikerjakan · " + persenModul(x.no) + "%" : "Siap dipelajari"}</span></span></a>`).join("")
      : `<div class="mute small">Belum ada modul yang dibuka. Modul akan terbuka saat dosen membukanya di kelas.</div>`}</div>
    </div>
    ${isDosen() ? `<a class="card stack" href="#/dosen" style="text-decoration:none;color:inherit"><div class="row" style="justify-content:space-between"><h2>Ruang dosen</h2><span class="tag hijau">4 kelas</span></div><p class="mute small">Pantau progres mahasiswa, soal yang paling sering salah, pertanyaan anonim, dan buka kunci pembahasan kasus.</p><span class="btn ghost">Buka ruang dosen</span></a>`
      : `<div class="card stack kelompok-card">${kasusSaya ? `<div class="row" style="justify-content:space-between"><h2>Kelompok ${p.kelompok}</h2><span class="tag">${esc(PD.REG[kasusSaya[3]].nama)}</span></div>
        <div class="row" style="gap:12px;flex-wrap:nowrap"><span class="org">${ikonOrgan(PD.REG[kasusSaya[3]].ic)}</span><p class="mute small">Kasus ${esc(kasusSaya[2])}. Kasus ini dipakai untuk simulasi bedside, telusur kasus, dan askep kelompok.</p></div>
        <div class="row"><a class="btn sm" href="#/bst">Panggung bedside</a><a class="btn ghost sm" href="#/kasus">Jejak kasus</a></div>`
        : `<h2>Kelompok kasus</h2><p class="mute small">Anda belum memilih kelompok kasus. Pilih sesuai daftar dari dosen agar kasus kelompok terbuka.</p><a class="btn ghost" href="#/bst">Pilih kelompok</a>`}</div>`}
    <a class="atlas-teaser card" href="#/atlas" aria-label="Buka Atlas tubuh 3D">
     <div class="tz-stage"><model-viewer id="mvTeaser" auto-rotate auto-rotate-delay="0" rotation-per-second="24deg" interaction-prompt="none" disable-zoom disable-pan environment-image="neutral" exposure="1.05" shadow-intensity="0.6" camera-orbit="0deg 84deg auto" alt="Model 3D otot tubuh manusia yang berputar pelan."></model-viewer>
      <span class="badge3d">${ik("kubus", "width:16px;height:16px")}3D</span><span class="tz-load">Memuat model…</span></div>
     <div class="row" style="padding:14px 18px 18px;justify-content:space-between"><div><b style="font-size:18px">Atlas tubuh 3D</b><p class="mute small">Putar, perbesar, dan sentuh organ.</p></div><span class="btn sm">Buka</span></div>
    </a>
   </div>
  </section>`);
  const mv = $("#mvTeaser", el); mv.addEventListener("load", () => { const l = $(".tz-load", el); if (l) l.remove(); }); mv.src = MODEL.otot;
  pramuatAtlas(PD.ATLAS[0].hash);
  return el;
}
function kartuModul(x, kini) {
  const buka = terbuka(x), pk = x.jenis === "Ujian" ? null : persenModul(x.no);
  return `<a class="mod${buka ? "" : " kunci"}" href="#/p/${x.no}" aria-current="${!!(kini && kini.no === x.no)}"${buka ? "" : ` aria-label="${esc(judulP(x.no))}, belum dibuka"`}>
   <span class="th"><img src="${sampul(x.no)}" alt="" width="76" height="52" loading="lazy"><span class="n">${x.no}</span></span>
   <span class="meta"><b>${esc(judulP(x.no))}</b>${buka ? (pk == null ? `<span class="mute small">Ujian di kelas</span>` : `<span class="bar"><i style="width:${pk}%"></i></span>`) : `<span class="mute small">${ik("kunci", "width:14px;height:14px;vertical-align:-2px")} ${labelKunci()}</span>`}</span></a>`;
}

/* ===================== JALUR BELAJAR ===================== */
function vJalur() {
  const kini = modulKini();
  const el = h(`<section class="stack-l">
   <div class="judul-hal"><div><h1>Jalur belajar</h1><p class="mute">Setiap modul memakai urutan yang sama: capaian, pre-test, materi bertahap dengan cek pemahaman, kasus, post-test dan refleksi, lalu rujukan. ${isDosen() ? "Modul dibuka dan ditutup per kelas di Ruang dosen." : "Modul dibuka oleh dosen sesuai jalannya perkuliahan."}</p></div></div>
   <div class="mods">${PD.JADWAL.map(x => kartuModul(x, kini)).join("")}</div>
   <div><h2 style="margin-bottom:10px">Komponen penilaian</h2><div class="tbwrap"><table class="tb"><thead><tr><th>Komponen</th><th>Bobot</th><th>Keterangan</th></tr></thead><tbody>${PD.BOBOT.map(b => `<tr><td><b>${esc(b.komponen)}</b></td><td class="num">${b.bobot}%</td><td class="mute">${esc(b.ket)}</td></tr>`).join("")}</tbody></table></div>
   <p class="mute small" style="margin-top:8px">Nilai latihan di Pelita (pre-test, post-test, kasus) adalah bukti keaktifan. UTS dan UAS tetap dilaksanakan di kelas.</p></div>
  </section>`);
  return el;
}

/* ===================== HALAMAN MODUL / PERTEMUAN ===================== */
const cacheSlide = new Map();
function ambilSlide(berkas) {
  if (!cacheSlide.has(berkas)) cacheSlide.set(berkas, fetch(`${CFG.AKAR_SLIDE}${berkas}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { cacheSlide.delete(berkas); throw e; }));
  return cacheSlide.get(berkas);
}
function bankSoal(no) { const d = PD.DECK[no], c = no === 1 ? PD.P1 : null; const pre = d && d.preTest.length ? d.preTest : c ? c.preTest : [], post = d && d.postTest.length ? d.postTest : c ? c.postTest : []; return [...pre, ...post, ...(d ? d.bagian.filter(b => b.cek).map(b => b.cek) : [])]; }
const LANGKAH = [["capaian", "Capaian"], ["pre", "Pre-test"], ["materi", "Materi"], ["kasus", "Kasus"], ["post", "Post-test & refleksi"], ["rujukan", "Rujukan"]];
function vPertemuan(no, bagAwal) {
  const p = PD.JADWAL.find(x => x.no === no);
  if (!p) return h(`<div class="kosong"><p>Modul tidak ditemukan.</p><a class="btn" href="#/">Kembali ke beranda</a></div>`);
  ls.set("kep503:terakhir", String(no));
  const d = PD.DECK[no], c = no === 1 ? PD.P1 : null;
  const pre = d && d.preTest.length ? d.preTest : c ? c.preTest : [], post = d && d.postTest.length ? d.postTest : c ? c.postTest : [], refl = d && d.refleksi.length ? d.refleksi : c ? c.refleksi : [];
  const sebelum = PD.JADWAL.find(x => x.no === no - 1), sesudah = PD.JADWAL.find(x => x.no === no + 1);
  const infoWaktu = [durasiTeks(d, c), d ? `${d.jumlah} slide` : ""].filter(Boolean).join(" · ");
  const skorPre = isDosen() ? null : nilaiP(no, "pre"), skorPost = isDosen() ? null : nilaiP(no, "post");
  const navp = `<nav class="navp" aria-label="Modul sebelum dan sesudah">${sebelum ? `<a href="#/p/${sebelum.no}">${ik("kiri", "width:16px;height:16px;vertical-align:-3px")} Modul ${sebelum.no}</a>` : "<span></span>"}${sesudah ? `<a href="#/p/${sesudah.no}">Modul ${sesudah.no} ${ik("panah", "width:16px;height:16px;vertical-align:-3px")}</a>` : "<span></span>"}</nav>`;
  const head = `${navp}<div class="mhead"><div class="stack" style="gap:8px"><div class="row" style="gap:6px"><span class="tag">Modul ${no} · Pertemuan ${p.romawi}</span><span class="tag hijau">${esc(p.jenis)}</span>${(p.penilaian || []).map(x => `<span class="tag hijau">${esc(x)}</span>`).join("")}${skorPre != null ? `<span class="tag skor">Pre-test Anda: <b>${skorPre}</b></span>` : ""}${skorPost != null ? `<span class="tag skor">Post-test Anda: <b>${skorPost}</b></span>` : ""}</div>
    <h1>${esc(judulP(no))}</h1><p class="mute" style="max-width:62ch">${esc(PD.DESK[no] || "")}</p>${infoWaktu ? `<p class="small mute">${ik("jam", "width:15px;height:15px;vertical-align:-3px")} ${esc(infoWaktu)}</p>` : ""}</div>
    <img class="sampul" src="${sampul(no)}" alt="" width="280" height="190"></div>`;
  if (!terbuka(p)) {
    const k = h(`<section data-terkunci>${head}<div class="note stack" style="gap:10px"><p><b>${ik("kunci", "width:18px;height:18px;vertical-align:-3px")} ${aksesSiap() ? "Modul ini belum dibuka." : "Memeriksa akses modul…"}</b> Dosen membuka modul ini untuk Kelas ${esc(kelasLabel(S.profil.kelas))} saat pertemuan berlangsung. Halaman ini memeriksa ulang secara otomatis.</p><button class="btn ghost sm" type="button" style="width:max-content" data-cek>${ik("ulang", "width:16px;height:16px")}Periksa sekarang</button></div></section>`);
    $("[data-cek]", k).onclick = async e => { e.currentTarget.disabled = true; await segarkanAkses(); if (k.isConnected) { e.currentTarget.disabled = false; toast(terbuka(p) ? "Modul sudah dibuka." : "Modul belum dibuka dosen."); if (terbuka(p)) rute(); } };
    return k;
  }
  if (p.jenis === "Ujian") {
    const dari = no === 8 ? BELAJAR.filter(x => x.no < 8) : BELAJAR.filter(x => x.no > 8);
    return h(`<section class="stack-l">${head}<div class="card stack"><p>${esc(p.kemampuan)}. Ujian dilaksanakan di kelas. Gunakan Kuis & game untuk mengulang soal dari modul berikut.</p>
      <div class="mods">${dari.map(x => kartuModul(x)).join("")}</div><a class="btn" style="width:max-content" href="#/latihan?p=${dari.map(x => x.no).join(",")}">Latihan soal modul ${dari[0].no}–${dari[dari.length - 1].no}</a></div></section>`);
  }
  if (d) ambilSlide(d.berkas).catch(() => {}); // mulai unduh slide sejak halaman dibuka
  if (p.atlas) pramuatAtlas(p.atlas[0]);
  const el = h(`<section>${head}<div class="steps" role="tablist" aria-label="Bagian modul"></div><div data-isi></div><div class="row" style="justify-content:space-between;margin-top:22px" data-bawah></div>${navp}</section>`);
  const isi = $("[data-isi]", el), steps = $(".steps", el);
  let aktif = LANGKAH.some(l => l[0] === bagAwal) ? bagAwal : "capaian";
  const gambarLangkah = () => {
    const m = progresP(no);
    steps.innerHTML = LANGKAH.map(([id, t]) => `<button type="button" role="tab" class="chip${m.includes(id) || (id === "post" && m.includes("post")) ? " done" : ""}" data-l="${id}" aria-selected="${id === aktif}" aria-pressed="${id === aktif}">${t}</button>`).join("");
  };
  const sec = (no2, judul, isiEl) => { const s = h(`<div class="sec card" role="tabpanel"><div class="sec-h"><span class="no">${no2}</span><h2>${esc(judul)}</h2></div></div>`); isiEl.forEach(x => s.appendChild(typeof x === "string" ? h(x) : x)); return s; };
  let deckApi = null;
  const render = () => {
    gambarLangkah(); isi.replaceChildren();
    const idx = LANGKAH.findIndex(l => l[0] === aktif);
    if (aktif === "capaian") isi.appendChild(sec(1, "Capaian pembelajaran", [`<dl class="capai"><dt>Sub-CPMK ${p.subCpmk}</dt><dd>Mahasiswa mampu ${esc(p.kemampuan.charAt(0).toLowerCase() + p.kemampuan.slice(1))} (${esc(p.ranah)}).</dd><dt>CPMK</dt><dd>${esc(p.cpmk)}${p.bobot ? ` · bobot ${p.bobot}%` : ""}</dd><dt>Bahan kajian</dt><dd>${esc(p.bahanKajian.join(" · "))}</dd>${p.kuisRps ? `<dt>Kuis</dt><dd>${esc(p.kuisRps)}</dd>` : ""}${G.MODUL[p.no] ? `<dt>Game</dt><dd><a href="#/game/${p.no}">${esc(G.MODUL[p.no].judul)}</a> · ${JENIS_GAME[G.MODUL[p.no].jenis]}</dd>` : ""}${p.tugas ? `<dt>Tugas</dt><dd>${esc(p.tugas)}</dd>` : ""}</dl>`,
      c ? `<div><b>Indikator</b><ol style="margin-top:6px">${c.indikator.map(x => `<li>${esc(x)}</li>`).join("")}</ol></div>` : `<p class="mute small">Indikator rinci ada di slide capaian pembelajaran pada bagian Materi.</p>`]));
    if (aktif === "pre") isi.appendChild(sec(2, "Pre-test", [`<p class="mute small">${pre.length} soal untuk mengaktifkan pengetahuan awal. Boleh diulang; nilai pertama menjadi bukti keaktifan.</p>`, pre.length ? blokNilai(no, pre, "pre", () => { gambarLangkah(); }) : `<p class="mute">Modul ini tidak memiliki pre-test.</p>`]));
    if (aktif === "materi") {
      const s = sec(3, "Materi bertahap", []);
      if (d) { const v = penampilSlide(d, () => { tandai(no, "materi"); gambarLangkah(); }); deckApi = v.api; s.appendChild(v.el); }
      else if (c) s.appendChild(h(`<p class="mute">Materi modul ini disampaikan di kelas.</p>`));
      if (p.atlas) { s.appendChild(h(`<div class="sec-h" style="margin-top:8px"><span class="no">${ik("kubus", "width:18px;height:18px")}</span><h3>Anatomi 3D</h3></div>`)); s.appendChild(penampilAtlas(p.atlas)); }
      isi.appendChild(s);
    }
    if (aktif === "kasus") isi.appendChild(sec(4, "Kasus" + (p.kasus ? ": " + (c && c.kasus ? c.kasus.judul : p.kasus) : ""), [blokKasus(p, c, () => gambarLangkah())]));
    if (aktif === "post") {
      const parts = [];
      if (post.length) {
        parts.push(blokNilai(no, post, "post", () => { gambarLangkah(); render(); }));
        if (nilaiP(no, "pre") != null || nilaiP(no, "post") != null) parts.push(grafikPrePost([{ label: "Modul " + no, pre: nilaiP(no, "pre"), post: nilaiP(no, "post") }]));
      } else parts.push(`<p class="mute">Modul ini tidak memiliki post-test.</p>`);
      if (refl.length) parts.push(blokRefleksi(no, refl, () => gambarLangkah()));
      isi.appendChild(sec(5, "Post-test dan refleksi", parts));
    }
    if (aktif === "rujukan") {
      const parts = [];
      if (c) {
        parts.push(`<details class="lipat"><summary>Glosarium (${c.glosarium.length} istilah)</summary><dl class="data">${c.glosarium.map(g => `<dt>${esc(g.istilah)}</dt><dd>${esc(g.arti)}</dd>`).join("")}</dl></details>`);
        parts.push(`<div><h3 style="margin-bottom:8px">Rujukan terbuka</h3><ol class="stack" style="gap:8px">${c.rujukan.map(r => `<li class="small"><span class="tag hijau">${esc(r.jenis)}</span> ${esc(r.teks)} <a href="${esc(r.url)}" target="_blank" rel="noopener">Buka</a></li>`).join("")}</ol></div>`);
      } else if (d && d.slideRujukan) {
        const b = h(`<div class="row"><p>Daftar pustaka modul ini ada di slide ${d.slideRujukan}.</p><button class="btn ghost" type="button">Buka slide daftar pustaka</button></div>`);
        $("button", b).onclick = () => { aktif = "materi"; render(); setTimeout(() => deckApi && deckApi.ke(d.slideRujukan - 1), 30); };
        parts.push(b);
      }
      parts.push(blokAnonimUB(no));
      isi.appendChild(sec(6, "Rujukan, pertanyaan, dan umpan balik", parts));
    }
    const bawah = $("[data-bawah]", el); bawah.innerHTML = "";
    if (idx > 0) { const b = h(`<button class="btn line" type="button">${ik("kiri", "width:18px;height:18px")}${LANGKAH[idx - 1][1]}</button>`); b.onclick = () => pindah(LANGKAH[idx - 1][0]); bawah.appendChild(b); } else bawah.appendChild(h("<span></span>"));
    if (idx < LANGKAH.length - 1) { const b = h(`<button class="btn" type="button">${LANGKAH[idx + 1][1]} ${ik("panah", "width:18px;height:18px")}</button>`); b.onclick = () => pindah(LANGKAH[idx + 1][0]); bawah.appendChild(b); }
  };
  const pindah = id => { aktif = id; render(); steps.scrollIntoView({ block: "start", behavior: reduksi ? "auto" : "smooth" }); };
  steps.addEventListener("click", e => { const b = e.target.closest("[data-l]"); if (b) pindah(b.dataset.l); });
  render();
  return el;
}
function blokNilai(no, soal, jenis, sesudah) {
  const wrap = h(`<div></div>`);
  const tampilSkor = () => {
    const s = nilaiP(no, jenis);
    if (s == null) return mulai();
    const benar = Math.round(s * soal.length / 100);
    wrap.innerHTML = `<div class="note hijau row" style="justify-content:space-between"><span>Skor ${jenis === "pre" ? "pre-test" : "post-test"} Anda: <b class="num" style="font-size:22px">${s}</b> <span class="mute small">(${benar} dari ${soal.length} soal benar · formatif, tidak dinilai)</span></span></div>`;
    const b = h(`<button class="btn ghost sm" type="button">${ik("ulang", "width:16px;height:16px")}Kerjakan ulang (latihan)</button>`); b.onclick = mulai; $(".note", wrap).appendChild(b);
  };
  const mulai = () => {
    wrap.replaceChildren(kuis(jenis === "pre" ? "Pre-test" : "Post-test", soal, async (skor, detail) => {
      const pertama = nilaiP(no, jenis) == null;
      const benar = Math.round(skor * soal.length / 100);
      wrap.innerHTML = `<div class="note hijau"><b>Skor ${jenis === "pre" ? "pre-test" : "post-test"} Anda: ${skor}</b> (${benar} dari ${soal.length} benar)${pertama ? " · tersimpan sebagai catatan belajar (formatif, tidak dinilai)." : " · latihan ulang (catatan pertama tetap dipakai)."} <span class="memproses" data-simpan>Menyimpan…</span></div>`;
      if (pertama) S.rapor.nilai.push({ pertemuan: no, jenis, skor, maks: 100 });
      tandai(no, jenis);
      if (!isDosen()) { try { await api("nilai", { pertemuan: no, jenis, skor, maks: 100, detail }); } catch (e) { toast("Nilai belum terkirim: " + pesanGalat(e)); } }
      const sp = $("[data-simpan]", wrap); if (sp) sp.textContent = "Tersimpan."; 
      setTimeout(() => { if (!wrap.isConnected) return; tampilSkor(); sesudah && sesudah(); }, 1400);
    }));
  };
  tampilSkor(); return wrap;
}
function blokRefleksi(no, daftar, sesudah) {
  const sudah = progresP(no).includes("refleksi");
  const f = h(`<form class="stack" style="border-top:1px solid var(--line);padding-top:16px"><h3>Refleksi singkat</h3>${daftar.map((t, i) => `<div class="field"><label for="ref${no}-${i}">${esc(t)}</label><textarea id="ref${no}-${i}" rows="3"></textarea></div>`).join("")}
    <p class="mute small">Jangan menulis nama atau identitas pasien. Refleksi tidak dinilai otomatis; dosen membacanya sebagai bukti keaktifan.</p>
    <div class="row"><button class="btn" type="submit" disabled>Simpan refleksi</button><span class="small" aria-live="polite" data-st>${sudah ? "Refleksi sudah pernah tersimpan." : ""}</span></div></form>`);
  const ta = $$("textarea", f), btn = $("button", f);
  ta.forEach(t => t.oninput = () => btn.disabled = ta.every(x => !x.value.trim()));
  f.onsubmit = async e => { e.preventDefault(); btn.disabled = true; $("[data-st]", f).innerHTML = '<span class="memproses">Menyimpan…</span>';
    try { if (!isDosen()) await api("refleksi", { pertemuan: no, jawaban: ta.map(x => x.value.trim()) }); tandai(no, "refleksi"); $("[data-st]", f).textContent = "Refleksi tersimpan. Terima kasih."; sesudah && sesudah(); }
    catch (er) { $("[data-st]", f).textContent = pesanGalat(er); btn.disabled = false; } };
  return f;
}
function blokAnonimUB(no) {
  const el = h(`<div class="mgrid dua" style="border-top:1px solid var(--line);padding-top:16px">
    <div class="stack"><label for="anon${no}"><b>Kotak pertanyaan anonim</b></label><p class="mute small">Nama dan NIM tidak ikut tersimpan. Pertanyaan dibahas dosen di kelas.</p><textarea class="ta" id="anon${no}" maxlength="1000" placeholder="Misalnya: bagaimana bila keluarga tidak ingin pasien tahu diagnosisnya?"></textarea><div class="row"><button class="btn sm" type="button" data-kirim disabled>Kirim anonim</button><span class="small" aria-live="polite" data-st></span></div></div>
    <div class="stack"><b id="ub${no}">Seberapa membantu modul ini?</b><div class="chips" role="group" aria-labelledby="ub${no}">${[[1, "Belum membantu"], [2, "Cukup membantu"], [3, "Sangat membantu"]].map(([n, t]) => `<button type="button" class="chip" data-n="${n}" aria-pressed="false">${t}</button>`).join("")}</div><p class="mute small" aria-live="polite" data-ubst></p></div></div>`);
  const ta = $("textarea", el), kb = $("[data-kirim]", el);
  ta.oninput = () => kb.disabled = !ta.value.trim();
  kb.onclick = async () => { kb.disabled = true; try { await api("anonim", { pertemuan: no, teks: ta.value.trim() }); ta.value = ""; $("[data-st]", el).textContent = "Terkirim tanpa identitas. Terima kasih."; } catch (e) { $("[data-st]", el).textContent = pesanGalat(e); kb.disabled = false; } };
  el.addEventListener("click", e => { const b = e.target.closest("[data-n]"); if (!b) return; $$("[data-n]", el).forEach(x => x.setAttribute("aria-pressed", x === b)); api("umpanBalik", { pertemuan: no, nilai: Number(b.dataset.n) }).catch(() => {}); $("[data-ubst]", el).textContent = "Terima kasih, umpan balik tersimpan untuk perbaikan semester berikutnya."; });
  return el;
}
function blokKasus(p, c, sesudah) {
  const wrap = h(`<div class="stack"></div>`);
  const sensitif = p.topikSensitif || (c && c.kasus && c.kasus.peringatan);
  const isiKasus = () => {
    wrap.replaceChildren();
    if (c && c.kasus) {
      if (c.kasus.catatan) wrap.appendChild(h(`<p class="mute small">${esc(c.kasus.catatan)}</p>`));
      wrap.appendChild(kasusSederhana(c.kasus.simpul, skor => { tandai(p.no, "kasus"); sesudah && sesudah(); if (!isDosen()) api("nilai", { pertemuan: p.no, jenis: "kasus", skor, maks: 100 }).catch(() => {}); }));
    } else {
      wrap.appendChild(h(`<div class="stack"><p>${esc(p.kasus || "Kasus kelompok")}. Kasus kelompok Anda (sama dengan kasus simulasi bedside) ditelusuri utuh di <b>Jejak kasus</b>.</p>
        <div class="row" style="gap:8px">${p.game ? `<span class="tag hijau">Latihan: ${esc(p.game)}</span>` : ""}${p.bst ? `<span class="tag">Aktivitas: ${esc(p.bst)}</span>` : ""}</div>
        <div class="row"><a class="btn" href="#/kasus">Buka Jejak kasus</a><a class="btn ghost" href="#/bst">Panggung bedside</a><a class="btn line" href="#/latihan?p=${p.no}">Latihan soal modul ini</a></div></div>`));
      const t = h(`<button class="btn line sm" type="button" style="width:max-content">Tandai bagian kasus selesai</button>`);
      if (progresP(p.no).includes("kasus")) { t.disabled = true; t.textContent = "Bagian kasus sudah ditandai selesai"; }
      t.onclick = () => { tandai(p.no, "kasus"); t.disabled = true; t.textContent = "Bagian kasus sudah ditandai selesai"; sesudah && sesudah(); };
      wrap.appendChild(t);
    }
    if (sensitif) wrap.appendChild(h(`<p class="mute small">${ik("hati", "width:15px;height:15px;vertical-align:-3px")} Dukungan emosi: ${esc(CFG.DUKUNGAN)}. Debriefing dan keluar dari peran tetap dilakukan setelah sesi.</p>`));
  };
  if (sensitif) {
    wrap.appendChild(h(`<div class="note"><b>Peringatan konten</b><p style="margin-top:6px">Bagian ini membahas pasien menjelang ajal, kematian, dan duka. Wajar bila muncul rasa sedih atau teringat pengalaman pribadi. Anda boleh berhenti sejenak kapan saja dan kembali nanti.</p><p style="margin-top:6px">Butuh teman bicara? Hubungi <b>${esc(CFG.DUKUNGAN)}</b>.</p></div>`));
    const b = h(`<button class="btn" type="button" style="width:max-content">Saya siap melanjutkan</button>`); b.onclick = isiKasus; wrap.appendChild(b);
  } else isiKasus();
  return wrap;
}
function kasusSederhana(simpul, onSelesai) {
  const el = h(`<div class="stack"></div>`); let cur = "mulai", jejak = [];
  const gambar = () => {
    const n = simpul[cur], akhir = jejak[jejak.length - 1];
    el.innerHTML = `${n.kondisi ? `<span class="kondisi">${esc(n.kondisi)}</span>` : ""}
      ${akhir ? `<div class="umpan" role="status"><span style="font-size:20px">${akhir.tepat ? "✓" : "!"}</span><span><b>${akhir.tepat ? "Tepat." : "Pertimbangkan lagi."}</b> ${esc(akhir.umpan)}${akhir.rujukan ? ` <span class="mute">(Rujukan: ${esc(akhir.rujukan)})</span>` : ""}</span></div>` : ""}
      <p class="narasi">${esc(n.narasi)}</p>
      ${n.pilihan ? `<div class="stack" role="group" aria-label="Pilihan tindakan perawat">${n.pilihan.map((x, i) => `<button type="button" class="opt" data-i="${i}"><b>${"ABCD"[i]}</b><span>${esc(x.teks)}</span></button>`).join("")}</div>` : ""}
      ${n.akhir ? `<div class="card stack" style="background:var(--bg)"><div class="row"><h3>Ringkasan keputusan Anda</h3><span class="tag hijau">${jejak.filter(x => x.tepat).length} dari ${jejak.length} keputusan tepat</span></div><ol class="stack small" style="gap:6px">${jejak.map(x => `<li><b>${esc(x.teks)}</b> — <span style="color:${x.tepat ? "var(--ok)" : "var(--acc-ink)"}">${x.tepat ? "tepat" : "perlu ditinjau"}</span>. ${esc(x.umpan)}</li>`).join("")}</ol><button type="button" class="btn ghost" data-ulang style="width:max-content">Ulangi kasus</button></div>` : ""}`;
  };
  el.addEventListener("click", e => {
    const b = e.target.closest(".opt[data-i]");
    if (b) { const x = simpul[cur].pilihan[+b.dataset.i]; jejak.push(x); cur = x.ke; if (simpul[cur] && simpul[cur].akhir) onSelesai(Math.round(jejak.filter(y => y.tepat).length / jejak.length * 100)); gambar(); el.scrollIntoView({ block: "nearest" }); }
    if (e.target.closest("[data-ulang]")) { cur = "mulai"; jejak = []; gambar(); }
  });
  gambar(); return el;
}
/* Penampil slide PPT dosen (gambar + tautan yang bisa diklik + cek pemahaman tiap akhir bagian). */
function penampilSlide(deck, onSelesai) {
  const el = h(`<div class="mgrid">
    <div class="stack">
      <div class="bagian" role="group" aria-label="Lompat ke bagian"></div>
      <div class="slidebox" tabindex="0" aria-roledescription="penampil slide"><div class="ratio"><div class="st"><span class="memproses">Memuat ${deck.jumlah} slide…</span></div></div></div>
      <div class="ctl"><button class="btn line sm" type="button" data-prev aria-label="Slide sebelumnya">${ik("kiri", "width:18px;height:18px")}</button><span class="num small" style="min-width:96px;text-align:center" aria-live="polite" data-pos></span><button class="btn sm" type="button" data-next>Berikutnya ${ik("panah", "width:18px;height:18px")}</button><input type="range" min="1" max="${deck.jumlah}" value="1" aria-label="Geser ke nomor slide"><button class="btn ghost sm" type="button" data-fs>${ik("layar", "width:16px;height:16px")}Layar penuh</button></div>
      <p class="mute small">Tombol dan kartu di dalam slide bisa diklik, seperti saat presentasi. Gunakan panah kiri dan kanan pada papan ketik.</p>
    </div>
    <div class="stack">
      <details class="lipat" open><summary>Catatan dosen</summary><div class="teks-slide" data-cat style="margin-top:8px"></div></details>
      <details class="lipat"><summary>Teks slide</summary><div class="teks-slide" data-teks style="margin-top:8px"></div></details>
    </div></div>`);
  const box = $(".slidebox", el), ratio = $(".ratio", box), rng = $("input[type=range]", el);
  let data = null, i = 0, cek = null, selesaiSekali = false;
  const g = () => data ? data.slides.length : deck.jumlah;
  const bagianDari = s => { let n = 0; deck.bagian.forEach((b, k) => { if (s + 1 >= b.mulai) n = k; }); return n; };
  const ke = n => { cek = null; i = Math.max(0, Math.min(g() - 1, n)); gambar(); };
  const maju = () => {
    if (cek !== null) { cek = null; i = Math.min(g() - 1, i + 1); return gambar(); }
    const y = bagianDari(i), t = deck.bagian[y], n = deck.bagian[y + 1], akhir = n ? n.mulai - 2 : g() - 1;
    if (t && t.cek && i === akhir) { cek = y; return gambar(); }
    if (i < g() - 1) { i++; gambar(); }
  };
  const mundur = () => { if (cek !== null) { cek = null; return gambar(); } if (i > 0) { i--; gambar(); } };
  function gambar() {
    const y = bagianDari(i);
    $(".bagian", el).innerHTML = deck.bagian.map((b, k) => `<button type="button" data-m="${b.mulai}" aria-current="${k === y}">${esc(b.judul)}</button>`).join("");
    $("[data-pos]", el).textContent = cek !== null ? "Cek pemahaman" : `Slide ${i + 1} / ${g()}`;
    rng.max = g(); rng.value = i + 1;
    $("[data-prev]", el).disabled = i === 0 && cek === null; $("[data-next]", el).disabled = i === g() - 1 && cek === null;
    if (cek !== null) {
      const b = deck.bagian[cek];
      ratio.replaceChildren(h(`<div class="cekbox"><div class="in"><p class="tag hijau">Cek pemahaman · ${esc(b.judul)}</p></div></div>`));
      const inn = $(".in", ratio); inn.appendChild(soalTunggal(b.cek));
      const l = h(`<button class="btn ghost sm" type="button" style="width:max-content">Lanjut ke bagian berikutnya ${ik("panah", "width:16px;height:16px")}</button>`); l.onclick = maju; inn.appendChild(l);
      ratio.style.aspectRatio = "auto";
      return;
    }
    ratio.style.aspectRatio = "";
    if (!data) return;
    const w = data.slides[i];
    const judul = (w.teks.find(t => t.length > 3 && !/^(KEP 503|≡|☰|\d+$)/.test(t)) || `Slide ${i + 1}`).slice(0, 120);
    ratio.innerHTML = `<img class="sl" src="${w.img}" alt="Slide ${i + 1}: ${esc(judul)}" draggable="false">` + (w.tautan || []).map((t, k) => {
      const st = `left:${t.b[0]}%;top:${t.b[1]}%;width:${t.b[2]}%;height:${t.b[3]}%`, lbl = t.l || (t.ke != null ? `Lompat ke slide ${t.ke + 1}` : "Buka tautan");
      return t.url ? `<a class="hot" href="${esc(t.url)}" target="_blank" rel="noopener" style="${st}" aria-label="${esc(lbl)} (tab baru)"></a>` : `<button class="hot" type="button" data-ke="${t.ke}" style="${st}" aria-label="${esc(lbl)}"></button>`;
    }).join("");
    const cat = (w.catatan || "").trim(); $("[data-cat]", el).innerHTML = cat && !/^\d+$/.test(cat) ? esc(cat) : '<span class="mute">Tidak ada catatan untuk slide ini.</span>';
    $("[data-teks]", el).innerHTML = w.teks.filter(t => !/^(≡ Menu|☰ Menu|Menu)$/.test(t)).map(t => `<p>${esc(t)}</p>`).join("");
    const nx = data.slides[i + 1]; if (nx) { const im = new Image(); im.src = nx.img; }
    if (i === g() - 1 && !selesaiSekali) { selesaiSekali = true; onSelesai && onSelesai(); }
  }
  el.addEventListener("click", e => {
    if (e.target.closest("[data-next]")) maju(); else if (e.target.closest("[data-prev]")) mundur();
    else if (e.target.closest("[data-fs]")) { (document.fullscreenElement ? document.exitFullscreen() : box.requestFullscreen()).catch(() => {}); }
    const m = e.target.closest("[data-m]"); if (m) ke(Number(m.dataset.m) - 1);
    const k = e.target.closest("[data-ke]"); if (k) ke(Number(k.dataset.ke));
  });
  rng.oninput = () => ke(Number(rng.value) - 1);
  box.addEventListener("keydown", e => { if (["INPUT", "TEXTAREA"].includes(e.target.tagName)) return; if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); maju(); } if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); mundur(); } });
  ambilSlide(deck.berkas).then(j => { data = j; gambar(); }).catch(() => { ratio.innerHTML = `<div class="st">Slide gagal dimuat. Periksa koneksi lalu muat ulang halaman.</div>`; });
  gambar();
  return { el, api: { ke } };
}

/* ===================== PANGGUNG BEDSIDE (BST) ===================== */
function vBST() {
  const el = h(`<section class="stack-l">
   <div class="judul-hal" style="margin-bottom:0"><div><h1>Panggung bedside</h1><p class="mute">Sentuh titik pada tubuh untuk melihat kasus simulasi di organ itu. Kasus kelompokmu ditandai; kartu peran dan pemicu dibuka di kelas.</p></div><div class="tabs" data-kelas role="group" aria-label="Pilih kelas"></div></div>
   <div data-kel></div>
   <div class="bst">
    <div class="body3d">
     <div class="tools" role="group" aria-label="Pilih model tubuh"><button class="chip" type="button" data-model="organ" aria-pressed="true">Tubuh laki-laki</button><button class="chip" type="button" data-model="perempuan" aria-pressed="false">Tubuh perempuan</button></div>
     <model-viewer camera-controls touch-action="pan-y" interaction-prompt="none" shadow-intensity="0.6" exposure="1.05" environment-image="neutral" camera-orbit="0deg 85deg auto" min-camera-orbit="auto auto 0.6m" max-camera-orbit="auto auto 4m" interpolation-decay="120" alt="Model tubuh manusia dengan organ terbuka. Titik bernomor menandai organ kasus simulasi."></model-viewer>
     <div class="load" data-load><span>Memuat tubuh 3D… <span data-pct></span></span></div>
     <div class="zoom"><button type="button" data-z="in" aria-label="Perbesar">+</button><button type="button" data-z="out" aria-label="Perkecil">−</button><button type="button" data-z="reset" aria-label="Kembali ke tampilan awal">${ik("ulang")}</button></div>
    </div>
    <div class="stack-l" style="gap:18px">
     <div class="card stack"><div class="row" style="justify-content:space-between"><h2 data-rt>Pilih organ pada tubuh</h2><span class="tag" data-rc></span></div><p class="mute small" data-rd></p><div class="stack" data-cases></div></div>
     <div class="card stack"><h2>Aktivitas bedside per modul</h2><div class="jadwal-list" data-jadwal></div></div>
    </div>
   </div>
   <div><h2 style="margin-bottom:12px">Alur simulasi bedside</h2><div class="flow">${PD.ALUR_BST.map((x, i) => `<div><img src="${A}img/bst-${["1-prebriefing", "2-kartu-kasus", "3-peran", "4-simulasi", "5-keluar-peran", "6-debriefing"][i]}.webp" alt="" width="64" height="64" loading="lazy"><b>${i + 1}</b><span style="font-weight:700">${esc(x.t)}</span><span class="mute">${esc(x.d)}</span></div>`).join("")}</div></div>
   <div class="note small"><b>Pengaman emosi di setiap sesi.</b> Kasus berisi situasi menjelang ajal, konflik keluarga, dan rahasia pasien. Anda boleh berhenti sejenak dari peran kapan saja. Dukungan emosi: ${esc(CFG.DUKUNGAN)}.</div>
  </section>`);
  const mv = $("model-viewer", el);
  let kelas = isDosen() ? "A" : S.profil.kelas, model = "organ", reg = null, siap = false;
  const milik = x => !isDosen() && x[0] === S.profil.kelas && x[1] === S.profil.kelompok;
  mv.innerHTML = Object.entries(PD.REG).map(([k, r]) => `<button class="hs" type="button" slot="hotspot-${k}" data-reg="${k}" data-position="${r.pos[model] || r.pos.perempuan}" data-normal="0 0 1" aria-pressed="false"><span class="dot">0</span><span class="lbl">${esc(r.nama)}</span></button>`).join("");
  const counts = () => { const c = {}; PD.KASUS.filter(x => x[0] === kelas).forEach(x => c[x[3]] = (c[x[3]] || 0) + 1);
    $$(".hs", mv).forEach(hh => { const k = hh.dataset.reg, n = c[k] || 0, r = PD.REG[k]; $(".dot", hh).textContent = n; hh.hidden = !n || (r.hanya && r.hanya !== model); hh.classList.toggle("milik", PD.KASUS.some(x => x[3] === k && milik(x))); hh.setAttribute("aria-label", `${r.nama}: ${n} kelompok`); }); };
  const kartu = x => { const r = PD.REG[x[3]], m = milik(x), bisa = isDosen() || m;
    return `<div class="case${m ? " milik" : ""}"><span class="org">${ikonOrgan(r.ic)}</span><span class="stack" style="gap:2px"><b>Kelompok ${x[1]} · ${esc(x[2])}</b><span class="mute small">${esc(r.nama)}${m ? ' · <b style="color:var(--acc-ink)">kelompokmu</b>' : ""}</span></span>${bisa ? `<a class="btn sm ${m || isDosen() ? "" : "ghost"}" href="#/bst/kit${isDosen() ? `/${x[0]}/${x[1]}` : ""}">Kartu kasus</a>` : `<span class="mute small">Khusus kelompok ${x[1]}</span>`}</div>`; };
  const daftarSemua = () => PD.KASUS.filter(x => x[0] === kelas).map(kartu).join("");
  const resetCam = () => { if (!siap) return; mv.cameraTarget = "auto auto auto"; mv.cameraOrbit = "0deg 85deg auto"; };
  function showReg(k) {
    reg = k; $$(".hs", mv).forEach(x => x.setAttribute("aria-pressed", x.dataset.reg === k));
    if (!k) { $("[data-rt]", el).textContent = "Pilih organ pada tubuh"; $("[data-rc]", el).textContent = `Kelas ${kelasLabel(kelas)}`; $("[data-rd]", el).textContent = "Angka pada titik adalah jumlah kelompok yang kasusnya berpusat di organ itu."; $("[data-cases]", el).innerHTML = daftarSemua(); return; }
    const r = PD.REG[k], list = PD.KASUS.filter(x => x[0] === kelas && x[3] === k);
    $("[data-rt]", el).textContent = r.nama; $("[data-rc]", el).textContent = list.length + " kelompok"; $("[data-rd]", el).textContent = r.d;
    $("[data-cases]", el).innerHTML = list.map(kartu).join("") || '<p class="mute">Tidak ada kasus kelas ini di organ tersebut.</p>';
    if (siap) { const p = (r.pos[model] || r.pos.perempuan).split(" "); mv.cameraTarget = p.map(v => v + "m").join(" "); mv.cameraOrbit = "0deg 82deg 1.15m"; }
  }
  function setModel(m, lalu) {
    model = m; $$("[data-model]", el).forEach(b => b.setAttribute("aria-pressed", b.dataset.model === m)); siap = false; $("[data-load]", el).hidden = false;
    Object.entries(PD.REG).forEach(([k, r]) => { const pos = r.pos[m] || r.pos.perempuan; try { mv.updateHotspot({ name: "hotspot-" + k, position: pos }); } catch { $(`.hs[data-reg="${k}"]`, mv).dataset.position = pos; } });
    counts(); if (lalu) mv.addEventListener("load", () => showReg(lalu), { once: true }); mv.src = MODEL[m];
  }
  mv.addEventListener("load", () => { siap = true; $("[data-load]", el).hidden = true; if (reg) showReg(reg); });
  mv.addEventListener("error", () => { $("[data-load]", el).hidden = false; $("[data-load]", el).innerHTML = "<span>Model gagal dimuat. Periksa koneksi lalu muat ulang halaman.</span>"; });
  mv.addEventListener("progress", e => { $("[data-pct]", el).textContent = Math.round(e.detail.totalProgress * 100) + "%"; });
  mv.addEventListener("click", e => { const b = e.target.closest(".hs"); if (!b) return; const k = b.dataset.reg; if (PD.REG[k].hanya && PD.REG[k].hanya !== model) return setModel(PD.REG[k].hanya, k); showReg(reg === k ? null : k); if (reg === null) resetCam(); });
  el.addEventListener("click", e => {
    const m = e.target.closest("[data-model]"); if (m) setModel(m.dataset.model);
    const z = e.target.closest("[data-z]"); if (z && siap) { const o = mv.getCameraOrbit(); if (z.dataset.z === "in") mv.cameraOrbit = `${o.theta}rad ${o.phi}rad ${Math.max(0.6, o.radius * 0.75)}m`; if (z.dataset.z === "out") mv.cameraOrbit = `${o.theta}rad ${o.phi}rad ${Math.min(4, o.radius * 1.3)}m`; if (z.dataset.z === "reset") { showReg(null); resetCam(); } }
    const k = e.target.closest("[data-k]"); if (k) { kelas = k.dataset.k; $$("[data-k]", el).forEach(x => x.setAttribute("aria-pressed", x === k)); counts(); showReg(null); resetCam(); jadwal(); }
  });
  const jadwal = () => { const kk = kelas === "D" ? "D" : kelas; const a = PD.JADWAL.filter(x => x.bst);
    $("[data-jadwal]", el).innerHTML = a.map(x => { return `<a href="#/p/${x.no}">${lencanaModul(x.no)}<span><b style="font-size:14px">${esc(x.bst)}</b><br><span class="mute small">Modul ${x.no} · ${esc(judulP(x.no))}</span></span></a>`; }).join(""); };
  el._segar = () => {
    $("[data-kelas]", el).innerHTML = isDosen() ? ["A", "B", "C", "D"].map(k => `<button class="chip" type="button" data-k="${k}" aria-pressed="${k === kelas}">Kelas ${kelasLabel(k)}</button>`).join("") : "";
    const kel = $("[data-kel]", el); kel.replaceChildren();
    if (!isDosen() && !S.profil.kelompok) kel.appendChild(formKelompok(() => { el._segar(); bangunKerangka(); }));
    counts(); if (!reg) showReg(null); jadwal();
    if (!mv.src) { setModel(model); setTimeout(() => pramuatModel(model === "organ" ? "perempuan" : "organ"), 1500); }
  };
  return el;
}
function formKelompok(sesudah) {
  const k = S.profil.kelas;
  const f = h(`<form class="card stack" style="max-width:520px"><h2>Pilih kelompok Anda</h2><p class="mute small">Sesuai daftar kelompok Kelas ${esc(kelasLabel(k))} dari dosen. Anda hanya akan melihat kasus kelompok Anda sendiri. <b>Kelompok tidak dapat diubah sendiri setelah disimpan</b>; hubungi dosen bila keliru.</p>
    <div class="field"><label for="pilKel">Kelompok</label><select id="pilKel"><option value="0">Pilih…</option>${Array.from({ length: PD.KELOMPOK[k] }, (_, i) => `<option value="${i + 1}">Kelompok ${i + 1}</option>`).join("")}</select></div>
    <div class="row"><button class="btn" type="submit" disabled>Simpan</button><span class="small" aria-live="polite" data-st></span></div></form>`);
  const sel = $("select", f), b = $("button", f); sel.onchange = () => b.disabled = !Number(sel.value);
  f.onsubmit = async e => { e.preventDefault(); if (!(await konfirmasi(`Simpan Kelompok ${Number(sel.value)}?`, "Pastikan nomor kelompok sesuai daftar dari dosen. Setelah disimpan, kelompok hanya dapat diubah oleh dosen.", "Simpan kelompok"))) return; b.disabled = true; $("[data-st]", f).innerHTML = '<span class="memproses">Menyimpan…</span>';
    try { S.profil = await api("kelompok", { kelompok: Number(sel.value) }); simpanProfil(); toast("Kelompok tersimpan."); sesudah && sesudah(); } catch (er) { $("[data-st]", f).textContent = pesanGalat(er); b.disabled = false; } };
  return f;
}
/* Kit BST: kartu kasus, peran, pemicu (dosen), observer & debriefing, rubrik (dosen) */
/* EMR simulasi: halaman terpisah (emr.html); data kasus terenkripsi, kunci dari server hanya untuk kelompok sendiri. */
function kartuEmr(k) {
  const url = `${A}emr.html${isDosen() ? `?k=${encodeURIComponent(k.kelas)}&n=${encodeURIComponent(k.kelompok)}` : ""}`;
  return h(`<section class="card stack"><div class="row" style="justify-content:space-between;gap:12px;flex-wrap:wrap"><div class="stack" style="gap:4px"><h2>EMR simulasi kelompok</h2><p class="small mute" style="margin:0">${isDosen() ? "Pratinjau EMR kelompok ini dan kirim kartu pemicu saat simulasi berlangsung." : "Rekam medis elektronik pasien kasus kelompok: pengkajian askep paliatif, instrumen, diagnosis, CPPT SOAP. Sudah terisi data simulasi dan bisa diedit; tersimpan otomatis untuk seluruh anggota kelompok. Dipakai sebagai bahan debriefing, tidak dinilai."}</p></div><a class="btn" href="${esc(url)}">Buka EMR ${esc(k.kode || "")}</a></div></section>`);
}
function vKit(kelas, kelompok) {
  const el = h(`<section class="stack-l"><nav class="navp"><a href="#/bst">${ik("kiri", "width:16px;height:16px;vertical-align:-3px")} Panggung bedside</a><span></span></nav><div data-isi></div></section>`);
  const isi = $("[data-isi]", el);
  if (!isDosen()) {
    if (!S.profil.kelompok) { isi.appendChild(formKelompok(() => rute())); return el; }
    if (ss.get("kep503:bst-siap") !== "1") {
      const c = h(`<div class="card stack" style="max-width:640px"><h2>Sebelum membuka kasus Kelompok ${S.profil.kelompok}</h2><p>Kasus ini adaptasi dari situasi klinik nyata yang sudah dianonimkan. Jangan menyalin, memotret, atau membagikannya di luar kelompok dan kelas. Jika kasus menyentuh pengalaman pribadi Anda, Anda boleh meminta peran lain kepada dosen.</p><button class="btn" type="button" style="width:max-content">Saya mengerti, buka kasus</button></div>`);
      $("button", c).onclick = () => { ss.set("kep503:bst-siap", "1"); rute(); }; isi.appendChild(c); return el;
    }
  }
  isi.innerHTML = `<p class="mute"><span class="memproses">Memuat kasus kelompok…</span></p>`;
  apiCepat("kasusBst", isDosen() ? { kelas, kelompok } : {}, k => {
    isi.replaceChildren(kitKasus(k));
    try { isi.appendChild(kartuEmr(k)); } catch (e) { console.error(e); }
    if (!isDosen()) isi.appendChild(formObserver(S.profil.kelas, S.profil.kelompok));
    isi.appendChild(h(`<section class="card stack small"><h2>Rujukan</h2><ul class="stack" style="gap:6px">${PD.RUJUKAN_BST.map(r => `<li>${esc(r.teks)} <a href="${esc(r.url)}" target="_blank" rel="noopener">DOI</a> · <a href="${esc(r.pdf)}" target="_blank" rel="noopener">teks lengkap</a></li>`).join("")}</ul></section>`));
  }).catch(e => { isi.innerHTML = `<div class="note"><b>Kasus belum bisa dimuat.</b> ${esc(pesanGalat(e))}</div>`; });
  return el;
}
function kitKasus(k) {
  const n = k.paket || {}, D = isDosen();
  const tab = [["kasus", "Kartu kasus"], ["peran", "Kartu peran"], ...(D ? [["pemicu", "Kartu pemicu"]] : []), ["debrief", "Observer & debriefing"], ...(D ? [["rubrik", "Rubrik"]] : [])];
  const r = PD.REG[(PD.KASUS.find(x => x[0] === k.kelas && x[1] === k.kelompok) || [])[3]];
  const el = h(`<div class="stack-l"><div class="row" style="flex-wrap:nowrap;gap:16px">${r ? `<span class="org" style="width:72px;height:72px;border-radius:18px;overflow:hidden;flex:none">${ikonOrgan(r.ic)}</span>` : ""}<div class="stack" style="gap:6px"><span class="tag">Kelas ${esc(kelasLabel(k.kelas))} · Kelompok ${k.kelompok}${k.kode ? " · Kasus " + esc(k.kode) : ""}</span><h1 style="font-size:clamp(22px,2.6vw,32px)">${esc(k.judul)}</h1><div class="chips">${(n.fokus || []).map(x => `<span class="tag hijau">${esc(x)}</span>`).join("")}</div></div></div>
    ${D ? `<div class="row">${PD.KASUS.filter(x => x[0] === k.kelas).map(x => `<a class="chip" href="#/bst/kit/${x[0]}/${x[1]}" aria-current="${x[1] === k.kelompok}">Kel. ${x[1]}</a>`).join("")}</div>` : ""}
    <div class="tabs" role="tablist">${tab.map(([id, t], i) => `<button class="chip" role="tab" type="button" data-t="${id}" aria-selected="${i === 0}" aria-pressed="${i === 0}">${t}</button>`).join("")}</div><div data-panel></div></div>`);
  const panel = $("[data-panel]", el);
  const isiTab = id => {
    if (bersihkan) { try { bersihkan(); } catch {} bersihkan = null; }
    panel.replaceChildren();
    if (id === "kasus") panel.appendChild(h(`<div class="stack"><p class="note hijau"><b>Adegan bedside.</b> ${esc(n.adegan || "")}</p>${(k.bagian || []).map(b => `<article class="card stack"><h3>${esc(b.judul)}</h3>${(b.paragraf || []).map(x => `<p style="max-width:75ch">${esc(x)}</p>`).join("")}</article>`).join("")}
      ${(k.tabel || []).length ? `<div class="tbwrap"><table class="tb"><caption class="mute small" style="text-align:left;padding:10px 12px">Data penunjang</caption><thead><tr><th>Parameter</th><th>Hasil</th></tr></thead><tbody>${k.tabel.map(([a, b]) => `<tr><td><b>${esc(a)}</b></td><td>${esc(b)}</td></tr>`).join("")}</tbody></table></div>` : ""}</div>`));
    if (id === "peran") panel.appendChild(h(`<div class="stack"><p class="mute small">Untuk pemeran pasien dan keluarga. Perawat penanggung jawab sebaiknya tidak membaca bagian “yang disimpan” agar simulasi tetap alami.</p><div class="peran">${(n.peran || []).map(x => `<article><h3>${esc(x.siapa)}</h3><p class="small"><b>Keadaan:</b> ${esc(x.latar)}</p><blockquote>${esc(x.pembuka)}</blockquote><p class="small"><b>Cara bersikap:</b> ${esc(x.sikap)}</p><p class="small"><b>Yang membuat Anda terbuka:</b> ${esc(x.luluh)}</p>${x.rahasia ? `<details class="small"><summary>Yang disimpan (khusus pemeran)</summary><p style="margin-top:4px">${esc(x.rahasia)}</p></details>` : ""}</article>`).join("")}</div></div>`));
    if (id === "pemicu") { panel.appendChild(pengaturWaktu()); panel.appendChild(h(`<div class="peran" style="margin-top:12px">${(k.pemicu || []).map((x, i) => `<article><span class="tag">Pemicu ${i + 1}</span><h3>${esc(x.judul)}</h3><p>${esc(x.isi)}</p><details class="small"><summary>Respons yang diharapkan</summary><p style="margin-top:4px" class="mute">${esc(x.harapan)}</p></details></article>`).join("")}</div>`)); }
    if (id === "debrief") panel.appendChild(h(`<div class="stack"><div class="mgrid dua"><section class="card"><h3 style="margin-bottom:8px">Fokus observasi kasus ini</h3><ul>${(n.observer || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul></section><section class="card"><h3 style="margin-bottom:8px">Pertanyaan debriefing kasus</h3><ul>${(n.debrief || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul></section></div>
      <section class="card stack"><h3>Alur debriefing (semua kasus)</h3><div class="mgrid dua">${PD.DEBRIEF.map(x => `<div style="background:var(--bg);border-radius:14px;padding:12px"><b>${esc(x.fase)}</b><ul class="small" style="margin-top:4px">${x.tanya.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>`).join("")}</div><p class="small">Refleksi individu diisi di <a href="#/p/14?bag=post">Modul 14</a>.</p></section></div>`));
    if (id === "rubrik") panel.appendChild(formRubrik(k.kelas, k.kelompok));
  };
  el.addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (!b) return; $$("[data-t]", el).forEach(x => { x.setAttribute("aria-selected", x === b); x.setAttribute("aria-pressed", x === b); }); isiTab(b.dataset.t); });
  isiTab("kasus"); return el;
}
function pengaturWaktu() {
  const el = h(`<div class="card timer"><span>${ik("jam")}</span><span class="w" aria-live="off">15:00</span><button class="btn sm" type="button" data-go>Mulai</button>${[10, 15, 20].map(m => `<button class="chip" type="button" data-m="${m}">${m} menit</button>`).join("")}<span class="small" role="status" data-st></span></div>`);
  let sisa = 900, jalan = null;
  const tulis = () => { $(".w", el).textContent = `${pad2(Math.floor(sisa / 60))}:${pad2(sisa % 60)}`; };
  const henti = () => { clearInterval(jalan); jalan = null; $("[data-go]", el).textContent = "Mulai"; };
  el.addEventListener("click", e => {
    if (e.target.closest("[data-go]")) { if (jalan) return henti(); $("[data-go]", el).textContent = "Jeda"; $("[data-st]", el).textContent = ""; jalan = setInterval(() => { sisa = Math.max(0, sisa - 1); tulis(); if (!sisa) { henti(); $("[data-st]", el).textContent = "Waktu habis. Lanjut ke keluar dari peran dan debriefing."; } }, 1000); }
    const m = e.target.closest("[data-m]"); if (m) { henti(); sisa = 60 * Number(m.dataset.m); tulis(); }
  });
  bersihkan = henti; return el;
}
function formRubrik(kelas, kelompok) {
  const skor = PD.RUBRIK.map(() => 0);
  const el = h(`<form class="stack">${PD.RUBRIK.map((r, i) => `<fieldset class="card" style="border:0"><legend style="font-weight:700;margin-bottom:8px">${esc(r.ranah)}</legend><div class="rub">${r.level.map((t, j) => `<label><span><input type="radio" name="r${i}" value="${j + 1}"> <b>Level ${j + 1}</b></span><span class="mute">${esc(t)}</span></label>`).join("")}</div></fieldset>`).join("")}
    <p aria-live="polite" data-total style="font-size:18px;font-weight:700">Pilih level pada keempat ranah.</p>
    <div class="field"><label for="rubCat">Catatan untuk kelompok</label><textarea id="rubCat" rows="3"></textarea></div>
    <div class="row"><button class="btn" type="submit" disabled>Simpan nilai kelompok</button><span class="small" aria-live="polite" data-st></span></div></form>`);
  el.addEventListener("change", e => { const m = e.target.name && e.target.name.match(/^r(\d)$/); if (!m) return; skor[+m[1]] = Number(e.target.value);
    const ok = skor.every(Boolean), t = ok ? Math.round(skor.reduce((a, b) => a + b, 0) / (4 * skor.length) * 100) : null;
    $("[data-total]", el).textContent = t == null ? "Pilih level pada keempat ranah." : `Skor ${t} · ${t >= 75 ? "kompeten" : "belum mencapai batas kompeten 75"}`; $("button[type=submit]", el).disabled = !ok; });
  el.onsubmit = async e => { e.preventDefault(); const b = $("button[type=submit]", el); b.disabled = true; $("[data-st]", el).innerHTML = '<span class="memproses">Menyimpan…</span>';
    try { const t = await api("rubrik", { kelas, kelompok, skor, catatan: $("#rubCat", el).value.trim() }); $("[data-st]", el).textContent = `Tersimpan di lembar Nilai_BST (skor ${t}).`; } catch (er) { $("[data-st]", el).textContent = pesanGalat(er); b.disabled = false; } };
  return el;
}
function formObserver(kelas, kelSaya) {
  const el = h(`<form class="card stack"><h2>Checklist observer</h2><p class="mute small">Isi saat Anda mengamati simulasi kelompok lain. Hasilnya dikirim ke dosen untuk bahan debriefing, bukan untuk nilai kelompok yang diamati.</p>
    <div class="field" style="max-width:320px"><label for="obsKel">Kelompok yang diamati</label><select id="obsKel"><option value="0">Pilih…</option>${Array.from({ length: PD.KELOMPOK[kelas] }, (_, i) => i + 1).filter(x => x !== kelSaya).map(x => `<option value="${x}">Kelompok ${x}</option>`).join("")}</select></div>
    <fieldset class="stack cek-obs" style="border:0;padding:0;margin:0;gap:8px"><legend style="font-weight:600;font-size:14px;margin-bottom:6px">Tandai yang Anda lihat dilakukan</legend>${PD.OBSERVER.map((x, i) => `<label><input type="checkbox" value="${i}"><span>${esc(x)}</span></label>`).join("")}</fieldset>
    <div class="field"><label for="obsCat">Satu hal yang baik dan satu hal yang perlu diperbaiki</label><textarea id="obsCat" rows="3" maxlength="2000"></textarea></div>
    <div class="row"><button class="btn" type="submit" disabled>Kirim ke dosen</button><span class="small" aria-live="polite" data-st></span></div></form>`);
  const sel = $("#obsKel", el), b = $("button[type=submit]", el); sel.onchange = () => b.disabled = !Number(sel.value);
  el.onsubmit = async e => { e.preventDefault(); b.disabled = true; const centang = $$("input[type=checkbox]:checked", el).map(x => PD.OBSERVER[+x.value]); $("[data-st]", el).innerHTML = '<span class="memproses">Mengirim…</span>';
    try { await api("observasi", { kelas, kelompok: Number(sel.value), centang, catatan: $("#obsCat", el).value.trim() }); $("[data-st]", el).textContent = `Terkirim: ${centang.length} dari ${PD.OBSERVER.length} perilaku teramati.`; $$("input[type=checkbox]", el).forEach(x => x.checked = false); $("#obsCat", el).value = ""; } catch (er) { $("[data-st]", el).textContent = pesanGalat(er); } finally { b.disabled = !Number(sel.value); } };
  return el;
}

/* ===================== JEJAK KASUS (kasus interaktif bercabang) ===================== */
function vKasus() {
  const el = h(`<section class="stack-l"><div class="judul-hal" style="margin-bottom:0"><div><h1>Jejak kasus</h1><p class="mute">Satu kasus utuh per kelompok, sama dengan kasus simulasi bedside dan tugas askep. Telusuri dari pengkajian sampai fase menjelang ajal mengikuti format askep paliatif. Setiap pilihan mengubah kondisi pasien dan memunculkan pertanyaan pemantik.</p></div></div>
    <div class="note small"><b>Cara belajar dengan kasus ini.</b> Tulis alasan Anda sebelum memilih. Sebelum simulasi bedside, Anda hanya melihat akibat pilihan dan pertanyaan pemantik. Ketepatan, rasional, dan rujukan dibuka dosen setelah simulasi kelompok Anda. Dukungan emosi: ${esc(CFG.DUKUNGAN)}.</div><div data-isi></div></section>`);
  const isi = $("[data-isi]", el);
  if (isDosen()) { isi.appendChild(kasusDosen()); return el; }
  if (!S.profil.kelompok) { isi.appendChild(formKelompok(() => rute())); return el; }
  if (ss.get("kep503:bst-siap") !== "1") {
    const c = h(`<div class="card stack" style="max-width:640px"><h2>Sebelum membuka kasus Kelompok ${S.profil.kelompok}</h2><p>Kasus ini adaptasi dari situasi klinik nyata yang sudah dianonimkan dan sama dengan kasus simulasi bedside serta tugas askep kelompok Anda. Jangan menyalin, memotret, atau membagikannya di luar kelompok dan kelas.</p><button class="btn" type="button" style="width:max-content">Saya mengerti, buka kasus</button></div>`);
    $("button", c).onclick = () => { ss.set("kep503:bst-siap", "1"); rute(); }; isi.appendChild(c); return el;
  }
  isi.innerHTML = '<p class="mute"><span class="memproses">Memuat kasus kelompok…</span></p>';
  api("kasusInteraktif", {}).then(k => { isi.replaceChildren(kepalaKasus(k), pemutarKasus(k, false)); }).catch(e => isi.innerHTML = `<div class="note"><b>Kasus belum bisa dimuat.</b> ${esc(pesanGalat(e))}</div>`);
  return el;
}
function kepalaKasus(k) {
  return h(`<div class="stack"><span class="tag">Kelas ${esc(kelasLabel(k.kelas))} · Kelompok ${k.kelompok} · Kasus ${esc(k.kode)}</span><h2 style="font-size:clamp(22px,2.6vw,30px)">${esc(k.judul)}</h2><p class="mute" style="max-width:75ch">${esc(k.ringkas || "")}</p>
    <details class="lipat" open><summary>Data awal pasien</summary><dl class="data">${(k.data || []).map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl></details></div>`);
}
function pemutarKasus(k, D) {
  const el = h(`<section class="stack" style="margin-top:16px"></section>`);
  let cur = "mulai", pilih = null, alasan = "", riw = [], per = Date.now().toString(36);
  const kunci = !!k.kunci, tah = k.tahapan || [];
  const gambar = () => {
    const n = k.simpul[cur] || k.simpul.mulai, ti = tah.indexOf(n.tahap), tepatN = riw.filter(r => r.tepat).length;
    el.innerHTML = `<ol class="tahap" aria-label="Tahapan format askep">${tah.map((t, i) => `<li class="${i === ti ? "kini" : (i < ti || n.akhir) ? "lalu" : ""}"${i === ti ? ' aria-current="step"' : ""}>${i + 1}. ${esc(t)}</li>`).join("")}</ol>
    <article class="card stack"><div class="row"><span class="tag hijau">${esc(n.bagian || n.tahap || "")}</span>${n.kondisi ? `<span class="kondisi">Kondisi: ${esc(n.kondisi)}</span>` : ""}</div><p class="narasi" tabindex="-1" data-fokus>${esc(n.narasi)}</p><div data-bawah></div></article>`;
    const bw = $("[data-bawah]", el);
    if (n.akhir) {
      bw.innerHTML = `<div class="stack"><div class="note hijau"><b>Bawa ke simulasi bedside: pertanyaan diskusi kelompok</b><ol style="margin-top:6px">${(n.bst || []).map(q => `<li>${esc(q)}</li>`).join("")}</ol></div>
        <div class="stack"><b>Jejak keputusan Anda${kunci ? ` · ${tepatN} dari ${riw.length} tepat` : ""}</b><ol class="stack" style="gap:8px">${riw.map(r => `<li class="small" style="background:var(--bg);border-radius:12px;padding:10px 12px"><span class="mute">${esc(r.tahap)}: ${esc(r.tanya)}</span><br><b>${esc(r.teks)}</b>${kunci ? `<br><span style="color:${r.tepat ? "var(--ok)" : "var(--no)"};font-weight:700">${r.tepat ? "Tepat" : "Kurang tepat"}</span>` : ""}${r.alasan ? `<br><i>Alasan: ${esc(r.alasan)}</i>` : ""}</li>`).join("")}</ol></div>
        ${kunci ? "" : '<p class="mute small">Ketepatan, rasional, dan rujukan setiap pilihan dibuka dosen setelah simulasi bedside kelompok Anda.</p>'}<button class="btn ghost" type="button" data-ulang style="width:max-content">Ulangi kasus dari awal</button></div>`;
    } else {
      const urut = urutAcak(k.kode + n.id, n.pilihan.length);
      bw.innerHTML = `<div class="stack"><b style="font-size:17px">${esc(n.tanya)}</b>
        ${pilih === null ? `<div class="field"><label for="alasan">Alasan saya sebelum memilih <span class="mute" style="font-weight:400">(opsional, ikut tercatat untuk diskusi)</span></label><textarea id="alasan" rows="2" maxlength="1000">${esc(alasan)}</textarea></div>` : ""}
        <div class="stack" role="group" aria-label="Pilihan tindakan">${urut.map((i, pos) => { const p = n.pilihan[i], dip = pilih === i; let cls = ""; if (pilih !== null) cls = dip ? (kunci ? (p.tepat ? " ok" : " no") : " ok") : ""; return `<button type="button" class="opt${cls}" data-i="${i}" ${pilih !== null ? "disabled" : ""} aria-pressed="${dip}" style="${pilih !== null && !dip ? "opacity:.55" : ""}"><b>${"ABCDE"[pos]}</b><span>${esc(p.teks)}</span></button>`; }).join("")}</div>
        ${pilih !== null ? (() => { const p = n.pilihan[pilih]; return `<div class="umpan stack" role="status" style="display:grid"><p><b>Akibat:</b> ${esc(p.akibat)}</p><p><b>Pertanyaan pemantik:</b> ${esc(p.pemantik)}</p>${kunci && p.rasional ? `<div style="border-top:1px solid var(--line);padding-top:8px"><p style="font-weight:700;color:${p.tepat ? "var(--ok)" : "var(--no)"}">${p.tepat ? "Tepat" : "Kurang tepat"}</p><p><b>Rasional:</b> ${esc(p.rasional)}</p>${p.rujukan ? `<p class="mute small">Rujukan: ${esc(p.rujukan)}</p>` : ""}</div>` : '<p class="mute small">Diskusikan pemantik ini di kelompok. Rasional dan rujukan dibuka dosen setelah simulasi bedside.</p>'}<button class="btn" type="button" data-lanjut style="width:max-content">Lanjut ${ik("panah", "width:18px;height:18px")}</button></div>`; })() : ""}</div>`;
      const ta = $("#alasan", el); if (ta) ta.oninput = () => alasan = ta.value;
    }
  };
  el.addEventListener("click", e => {
    const b = e.target.closest(".opt[data-i]");
    if (b && pilih === null) { const n = k.simpul[cur], i = +b.dataset.i, p = n.pilihan[i]; pilih = i; riw.push({ simpul: n.id, tanya: n.tanya, tahap: n.tahap, teks: p.teks, tepat: p.tepat, alasan });
      if (!D) api("jejakKasus", { kode: k.kode, simpul: n.id, pilihan: i, percobaan: per, alasan }).catch(() => {}); gambar(); $(".umpan", el) && $(".umpan", el).scrollIntoView({ block: "nearest", behavior: reduksi ? "auto" : "smooth" }); }
    if (e.target.closest("[data-lanjut]")) { cur = k.simpul[cur].pilihan[pilih].ke; pilih = null; alasan = ""; gambar(); const f = $("[data-fokus]", el); f && f.focus({ preventScroll: true }); el.scrollIntoView({ block: "start", behavior: reduksi ? "auto" : "smooth" }); }
    if (e.target.closest("[data-ulang]")) { cur = "mulai"; pilih = null; riw = []; alasan = ""; per = Date.now().toString(36); gambar(); }
  });
  gambar(); return el;
}
function kasusDosen() {
  const el = h(`<div class="stack-l"><section class="card stack"><div class="mgrid tiga" style="align-items:end">
    <div class="field"><label for="kdKelas">Kelas</label><select id="kdKelas">${["A", "B", "C", "D"].map(k => `<option value="${k}">Kelas ${kelasLabel(k)}</option>`).join("")}</select></div>
    <div class="field"><label for="kdKel">Kelompok</label><select id="kdKel"></select></div><div data-info class="small mute"></div></div>
    <div class="row"><button class="btn" type="button" data-kunci disabled>Buka kunci pembahasan</button><button class="btn ghost" type="button" data-jejak>Lihat jejak pilihan</button><span class="small" aria-live="polite" data-st></span></div></section>
    <div data-tabel></div><div data-kasus></div></div>`);
  let daf = [], sel = { kelas: "A", kelompok: 1 }, minta = 0;
  const kel = $("#kdKel", el);
  const isiKel = () => { const u = daf.filter(x => x.kelas === sel.kelas); kel.innerHTML = (u.length ? u : Array.from({ length: PD.KELOMPOK[sel.kelas] }, (_, i) => ({ kelompok: i + 1 }))).map(x => `<option value="${x.kelompok}"${x.kelompok === sel.kelompok ? " selected" : ""}>Kelompok ${x.kelompok}${x.kode ? " · " + esc(x.kode) : ""}${x.tersedia === false ? " (disusun)" : ""}</option>`).join(""); };
  const info = () => { const c = daf.find(x => x.kelas === sel.kelas && x.kelompok === sel.kelompok), b = $("[data-kunci]", el);
    $("[data-info]", el).innerHTML = c ? `${c.mahasiswa || 0} mahasiswa sudah menelusuri · kunci <b>${c.terbuka ? "terbuka" : "tertutup"}</b>` : "Memuat status…";
    b.disabled = !c || c.tersedia === false; b.textContent = c && c.terbuka ? "Tutup kunci pembahasan" : "Buka kunci pembahasan (setelah simulasi)"; b.className = "btn" + (c && c.terbuka ? " line" : ""); };
  const muatDaf = () => apiCepat("daftarKasusInteraktif", {}, d => { daf = d; isiKel(); info(); }).catch(e => $("[data-st]", el).textContent = pesanGalat(e));
  const muatKasus = () => { const t = ++minta, box = $("[data-kasus]", el); $("[data-tabel]", el).replaceChildren(); box.innerHTML = '<p class="mute"><span class="memproses">Memuat kasus…</span></p>';
    apiCepat("kasusInteraktif", { ...sel }, k => { if (t !== minta) return; box.replaceChildren(kepalaKasus(k), pemutarKasus(k, true)); }).catch(e => { if (t === minta) box.innerHTML = `<div class="note">${esc(pesanGalat(e))}</div>`; }); };
  $("#kdKelas", el).onchange = e => { sel = { kelas: e.target.value, kelompok: 1 }; isiKel(); info(); muatKasus(); };
  kel.onchange = e => { sel = { ...sel, kelompok: Number(e.target.value) }; info(); muatKasus(); };
  $("[data-kunci]", el).onclick = async () => {
    const c = daf.find(x => x.kelas === sel.kelas && x.kelompok === sel.kelompok); if (!c) return;
    const buka = !c.terbuka, target = { ...sel };
    const ok = await konfirmasi(buka ? "Buka kunci pembahasan?" : "Tutup kunci pembahasan?", buka ? `Mahasiswa Kelas ${kelasLabel(target.kelas)} Kelompok ${target.kelompok}${c.kode ? " (kasus " + c.kode + ")" : ""} akan melihat ketepatan, rasional, dan rujukan setiap pilihan. Lakukan setelah simulasi bedside kelompok ini.` : `Rasional dan rujukan untuk Kelas ${kelasLabel(target.kelas)} Kelompok ${target.kelompok} akan disembunyikan kembali dari mahasiswa.`, buka ? "Ya, buka kunci" : "Ya, tutup kunci");
    if (!ok) return;
    const b = $("[data-kunci]", el); b.disabled = true; b.innerHTML = '<span class="memproses">Memproses… (± 5–8 detik)</span>'; $("#kdKelas", el).disabled = kel.disabled = true;
    try { await api("kunciKasus", { ...target, terbuka: buka }); $("[data-st]", el).textContent = buka ? `Kunci pembahasan Kelas ${kelasLabel(target.kelas)} Kelompok ${target.kelompok} dibuka.` : `Kunci Kelas ${kelasLabel(target.kelas)} Kelompok ${target.kelompok} ditutup kembali.`; }
    catch (e) { $("[data-st]", el).textContent = pesanGalat(e); }
    finally { $("#kdKelas", el).disabled = kel.disabled = false; sel = target; await muatDaf(); muatKasus(); }
  };
  $("[data-jejak]", el).onclick = async () => { const box = $("[data-tabel]", el); box.innerHTML = '<p class="mute"><span class="memproses">Memuat jejak…</span></p>';
    try { const j = await api("lihatJejak", { ...sel }); box.innerHTML = j.length ? `<div class="tbwrap"><table class="tb"><thead><tr><th>Waktu</th><th>Mahasiswa</th><th>Tahap</th><th>Pilihan</th><th>Ketepatan</th><th>Alasan</th></tr></thead><tbody>${j.map(r => `<tr><td class="num" style="white-space:nowrap">${esc(new Date(r.waktu).toLocaleString("id-ID"))}</td><td>${esc(r.nama || r.email)}</td><td>${esc(r.tahap)}</td><td>${esc(r.teks)}</td><td style="color:${r.tepat ? "var(--ok)" : "var(--no)"}">${r.tepat ? "Tepat" : "Kurang tepat"}</td><td>${esc(r.alasan || "–")}</td></tr>`).join("")}</tbody></table></div>` : '<p class="mute">Belum ada jejak pilihan dari kelompok ini.</p>'; }
    catch (e) { box.innerHTML = `<div class="note">${esc(pesanGalat(e))}</div>`; } };
  isiKel(); muatDaf(); muatKasus();
  return el;
}

/* ===================== ARENA LATIHAN ===================== */
/* ===================== ARENA: KUIS KELOMPOK, GAME, ESCAPE ROOM ===================== */
const G = window.GAME || { MODUL: {}, ESCAPE: [] };
const KUIS_MODUL = { 1: 3, 2: 5, 3: 7, 4: 11, 5: 14 };
const KUIS_JUDUL = { 1: "Konsep dan etik paliatif", 2: "Kebijakan, budaya, dan patofisiologi", 3: "Komunikasi, berduka, dan berita buruk", 4: "Nyeri, gejala, dan kegawatan", 5: "Pengkajian paliatif holistik" };
const JENIS_GAME = { kelompok: "Seret-lepas", urut: "Urutkan", cocok: "Mencocokkan" };
const acakArr = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmtWaktu = d => `${Math.floor(d / 60)}:${String(Math.max(0, d) % 60).padStart(2, "0")}`;
const escapeTerbuka = r => isDosen() || r.syarat.every(n => selesai(n));
const rekorEscape = () => { try { return JSON.parse(ls.get("kep503:escape") || "{}"); } catch { return {}; } };
const kembaliArena = `<a class="small" href="#/latihan" style="width:max-content">‹ Kuis &amp; game</a>`;

function vLatihan(pilihAwal) {
  const bisa = BELAJAR.filter(p => terbuka(p) && bankSoal(p.no).length);
  let pilih = new Set((pilihAwal || "").split(",").map(Number).filter(n => bisa.some(p => p.no === n)));
  if (!pilih.size) pilih = new Set(bisa.map(p => p.no));
  const kartuGame = Object.keys(G.MODUL).map(Number).map(no => {
    const g = G.MODUL[no], p = PD.JADWAL.find(x => x.no === no), buka = terbuka(p);
    return `<a class="gcard${buka ? "" : " kunci"}" href="${buka ? `#/game/${no}` : "#/latihan"}" ${buka ? "" : 'aria-disabled="true" data-kunci'} style="--c:${no % 3 === 0 ? "var(--acc)" : no % 3 === 1 ? "var(--pri)" : "#5B7FA6"}"><span class="mute small">Modul ${no} · ${JENIS_GAME[g.jenis]}</span><b>${esc(g.judul)}</b><span class="small ${buka ? "" : "mute"}">${buka ? "Main ›" : "Terbuka bersama Modul " + no}</span></a>`;
  }).join("");
  const rek = rekorEscape();
  const kartuEscape = G.ESCAPE.map(r => { const b = escapeTerbuka(r), rk = rek[r.id];
    return `<a class="gcard${b ? "" : " kunci"}" href="${b ? `#/escape/${r.id}` : "#/latihan"}" ${b ? "" : 'aria-disabled="true" data-kunci'} style="--c:${r.warna}"><span class="mute small">Escape room · Modul ${r.syarat.join(" & ")}</span><b>${esc(r.judul)}</b><span class="small ${b ? "" : "mute"}">${b ? (rk ? `Rekor ${fmtWaktu(rk.detik)} · ${rk.salah} salah ›` : "Masuk ›") : "Selesaikan post-test modul " + r.syarat.join(" dan ")}</span></a>`; }).join("");
  const el = h(`<section class="stack-l"><div class="judul-hal" style="margin-bottom:0"><div><h1>Kuis &amp; game</h1><p class="mute">Kuis kelompok dinilai dan dikerjakan sekali per kelompok saat dibuka dosen. Game, escape room, dan latihan acak boleh diulang sesering mungkin dan tidak masuk rapor.</p></div></div>
    <section class="card stack"><div class="row" style="justify-content:space-between"><h2>Kuis kelompok</h2>${isDosen() ? '<a class="btn ghost sm" href="#/dosen">Buka/tutup di Ruang dosen</a>' : ""}</div><div data-kuis><p class="mute small"><span class="memproses">Memuat status kuis…</span></p></div></section>
    <section class="stack"><h2>Game per modul</h2><div class="game-grid">${kartuGame}</div></section>
    <section class="stack"><h2>Escape room</h2><p class="mute small" style="margin-top:-6px">Pecahkan teka-teki berurutan untuk membuka kode. Terbuka setelah post-test modul terkait selesai.</p><div class="game-grid">${kartuEscape}</div></section>
    <div class="card stack"><h2>Latihan acak</h2><div class="chips" data-pil>${bisa.map(p => `<button type="button" class="chip" data-no="${p.no}" aria-pressed="${pilih.has(p.no)}">${p.no}. ${esc(judulP(p.no))}</button>`).join("")}</div>
     <div class="row"><button class="btn" type="button" data-mulai>Mulai 10 soal acak</button><button class="btn line sm" type="button" data-semua>Pilih semua</button><span class="mute small" data-jml></span></div></div>
    <div data-arena></div>
    <div class="card stack"><h2>Kuis di kelas menurut RPS</h2><div class="jadwal-list">${PD.JADWAL.filter(x => x.kuisRps).map(x => `<a href="#/p/${x.no}">${lencanaModul(x.no)}<span><b style="font-size:14px">${esc(x.kuisRps)}</b><br><span class="mute small">Modul ${x.no} · ${esc(judulP(x.no))}</span></span></a>`).join("")}</div></div></section>`);
  const jml = () => { const n = [...pilih].reduce((a, no) => a + bankSoal(no).length, 0); $("[data-jml]", el).textContent = `${n} soal tersedia dari ${pilih.size} modul`; $("[data-mulai]", el).disabled = !n; };
  el.addEventListener("click", e => {
    if (e.target.closest("[data-kunci]")) { e.preventDefault(); toast("Belum terbuka. Game terbuka bersama modulnya; escape room terbuka setelah post-test modul terkait."); return; }
    const c = e.target.closest("[data-no]"); if (c) { const n = Number(c.dataset.no); pilih.has(n) ? pilih.delete(n) : pilih.add(n); c.setAttribute("aria-pressed", pilih.has(n)); jml(); }
    if (e.target.closest("[data-semua]")) { pilih = new Set(bisa.map(p => p.no)); $$("[data-no]", el).forEach(x => x.setAttribute("aria-pressed", "true")); jml(); }
    if (e.target.closest("[data-mulai]")) {
      const bank = [...pilih].flatMap(no => bankSoal(no).map(s => ({ ...s, no })));
      const set = acakArr(bank).slice(0, 10), ar = $("[data-arena]", el);
      ar.replaceChildren(h(`<div class="card stack"></div>`));
      $(".card", ar).appendChild(kuis("Latihan acak", set, skor => {
        $(".card", ar).innerHTML = `<h2>Skor latihan: ${skor}</h2><p class="mute">${skor >= 80 ? "Bagus sekali. Pertahankan!" : skor >= 60 ? "Sudah baik. Ulangi soal yang belum tepat lewat modulnya." : "Tidak apa-apa. Buka lagi materi modulnya, lalu coba latihan ini lagi."}</p><div class="row"><button class="btn" type="button" data-mulai>Latihan lagi</button></div>`;
      }));
      ar.scrollIntoView({ block: "start", behavior: reduksi ? "auto" : "smooth" });
    }
  });
  if (!bisa.length) $("[data-pil]", el).innerHTML = '<p class="mute">Belum ada modul yang dibuka.</p>';
  jml();
  const kotak = $("[data-kuis]", el);
  const baris = (no, kanan) => `<div class="kuis-baris"><span class="nomor">${no}</span><span class="grow"><b>Kuis ${no} · ${esc(KUIS_JUDUL[no])}</b><br><span class="mute small">Modul ${KUIS_MODUL[no]} · 10 soal · dikerjakan bersama kelompok</span></span>${kanan}</div>`;
  const muatStatus = () => {
    if (isDosen()) { kotak.innerHTML = [1, 2, 3, 4, 5].map(no => baris(no, `<span class="row" style="gap:6px">${["A", "B", "C"].map(pk => `<a class="btn line sm" href="#/kuis/${no}?paket=${pk}">Paket ${pk}</a>`).join("")}</span>`)).join("") + '<p class="mute small">Pratinjau memuat kunci dan rasional. Mahasiswa hanya melihat soal tanpa kunci.</p>'; return; }
    apiCepat("statusKuis", {}, r => {
      kotak.innerHTML = `<p class="mute small">Kelompok ${r.kelompok} · Kelas ${esc(kelasLabel(r.kelas))}. Satu anggota (ketua) mengerjakan untuk seluruh kelompok.</p>` + r.kuis.map(k => baris(k.no,
        k.status === "buka" ? `<a class="btn sm" href="#/kuis/${k.no}">Mulai</a>`
        : k.status === "berjalan" ? `<a class="btn sm" href="#/kuis/${k.no}">Lanjutkan · ${fmtWaktu(k.sisa)}</a>`
        : k.status === "selesai" ? `<span class="row" style="gap:8px"><span class="tag hijau">Skor ${k.skor}</span>${k.pembahasan ? `<a class="btn line sm" href="#/kuis/${k.no}?bahas=1">Pembahasan</a>` : '<span class="mute small">Pembahasan setelah kuis ditutup</span>'}</span>`
        : '<span class="tag">Belum dibuka</span>')).join("");
    }).catch(e => {
      if (/kelompok/i.test(pesanGalat(e))) { kotak.replaceChildren(h(`<p class="mute small">Pilih kelompok Anda dulu agar kuis tercatat untuk kelompok.</p>`), formKelompok(muatStatus)); }
      else kotak.innerHTML = `<div class="note">${esc(pesanGalat(e))}</div>`;
    });
  };
  muatStatus();
  return el;
}

/* ---------- Kuis kelompok (dinilai server) ---------- */
function vKuisKelompok(no, q) {
  const el = h(`<section class="stack-l" style="max-width:860px">${kembaliArena}<div data-isi><p class="mute"><span class="memproses">Memuat kuis…</span></p></div></section>`);
  const isi = $("[data-isi]", el), judul = `Kuis ${no} · ${KUIS_JUDUL[no]}`; let sedang = false;
  const galat = e => isi.innerHTML = `<div class="card stack"><h1 style="font-size:26px">${esc(judul)}</h1><div class="note">${esc(pesanGalat(e))}</div><a class="btn line" href="#/latihan" style="width:max-content">Kembali</a></div>`;
  const daftarSoal = (soal, tandai) => `<ol class="kuis-list">${soal.map((s, i) => `<li class="card stack"><p><b>Soal ${i + 1}.</b> ${esc(s.tanya)}</p><div class="stack">${s.opsi.map((o, j) => `<div class="opt ${tandai(s, j)}"><b>${"ABCD"[j]}</b><span>${esc(o)}</span></div>`).join("")}</div>${s.rasional ? `<div class="umpan"><span>${ik("modul", "width:18px;height:18px")}</span><span>${esc(s.rasional)}${s.rujukan ? `<br><span class="mute small">Rujukan: ${esc(s.rujukan)}</span>` : ""}</span></div>` : ""}</li>`).join("")}</ol>`;

  if (isDosen()) {
    const pk = String(q.get("paket") || "A").toUpperCase(), paket = ["A", "B", "C"].includes(pk) ? pk : "A";
    isi.innerHTML = `<div class="judul-hal" style="margin-bottom:0"><div><span class="tag hijau">Pratinjau dosen · berisi kunci</span><h1>${esc(judul)}</h1><div class="chips" style="margin-top:10px">${["A", "B", "C"].map(p => `<a class="chip" href="#/kuis/${no}?paket=${p}" aria-pressed="${p === paket}">Paket ${p}</a>`).join("")}</div></div></div><div data-soal><p class="mute"><span class="memproses">Memuat soal paket ${esc(paket)}…</span></p></div>`;
    apiCepat("pratinjauKuis", { no, paket }, r => {
      $("[data-soal]", isi).innerHTML = r.soal.length ? `<p class="mute small">${r.soal.length} soal aktif di lembar Bank_Kuis. Ubah teks atau kunci langsung di Google Sheets; perubahan berlaku untuk percobaan berikutnya.</p>` + daftarSoal(r.soal.map(s => ({ ...s, rujukan: s.rujukan })), (s, j) => j === s.kunci ? "ok" : "") : '<div class="note">Paket ini belum memiliki soal aktif.</div>';
    }).catch(e => $("[data-soal]", isi).innerHTML = `<div class="note">${esc(pesanGalat(e))}</div>`);
    return el;
  }
  if (q.get("bahas")) {
    apiCepat("pembahasanKuis", { no }, r => {
      isi.innerHTML = `<div class="judul-hal" style="margin-bottom:0"><div><span class="tag hijau">Pembahasan kelompok</span><h1>${esc(judul)}</h1><p class="mute">Skor kelompok ${r.skor} (${r.benar} dari ${r.soal.length} benar). Jawaban tepat bergaris hijau; jawaban kelompok yang belum tepat bergaris merah.</p></div></div>` +
        daftarSoal(r.soal, (s, j) => j === s.kunci ? (s.jawab === j ? "ok" : "kunci") : s.jawab === j ? "no" : "");
    }).catch(galat);
    return el;
  }
  const intro = st => {
    isi.innerHTML = `<div class="card stack"><span class="tag hijau" style="width:max-content">Modul ${KUIS_MODUL[no]} · Kelompok ${st.kelompok}</span><h1 style="font-size:clamp(24px,3vw,34px)">${esc(judul)}</h1>
      <ul class="stack small" style="gap:6px"><li>10 soal vignet, waktu <b>${st.durasi || 10} menit</b> sejak tombol Mulai ditekan.</li><li>Dikerjakan <b>sekali</b> untuk seluruh kelompok; diskusikan jawaban bersama, ketua yang menekan.</li><li>Jawaban tersimpan otomatis di perangkat ini. Bila halaman tertutup, buka lagi dan tekan Lanjutkan.</li><li>Saat waktu habis, jawaban terkirim otomatis. Pembahasan dibuka setelah dosen menutup kuis.</li></ul>
      <div class="row"><button class="btn" type="button" data-mulai>Mulai sekarang</button><span class="small" data-st aria-live="polite"></span></div></div>`;
    $("[data-mulai]", isi).onclick = async () => {
      if (!await konfirmasi("Mulai kuis sekarang?", `Waktu ${st.durasi || 10} menit langsung berjalan dan kuis hanya bisa dikerjakan sekali per kelompok.`, "Mulai")) return;
      sedang = true; $("[data-st]", isi).innerHTML = '<span class="memproses">Menyiapkan soal…</span>';
      api("mulaiKuis", { no }).then(kerjakan).catch(galat);
    };
  };
  const kerjakan = d => {
    sedang = true; ss.del(kunciC("statusKuis", {}));
    const kunci = "kep503:kuis:" + d.id;
    let jaw = {}; try { jaw = Object.assign({}, d.jawaban || {}, JSON.parse(ss.get(kunci) || "{}")); } catch {}
    const akhir = Date.now() + d.sisa * 1000; let jalan = null, terkirim = false;
    isi.innerHTML = `<div class="kuis-top card"><b class="grow">${esc(judul)}</b><span class="tag hijau">Paket ${esc(d.paket)}</span><span class="jam" data-jam role="timer" aria-label="Sisa waktu">--:--</span></div>
      <ol class="kuis-list">${d.soal.map((s, i) => `<li class="card stack" data-id="${esc(s.id)}"><p><b>Soal ${i + 1}.</b> ${esc(s.tanya)}</p><div class="stack" role="group" aria-label="Pilihan soal ${i + 1}">${s.opsi.map((o, j) => `<button type="button" class="opt" data-j="${j}" aria-pressed="${jaw[s.id] === j}"><b>${"ABCD"[j]}</b><span>${esc(o)}</span></button>`).join("")}</div></li>`).join("")}</ol>
      <div class="kuis-kaki card"><span class="small" data-terisi aria-live="polite"></span><span class="grow"></span><span class="small galat" data-st></span><button class="btn" type="button" data-kirim>Kirim jawaban kelompok</button></div>`;
    const terisi = () => $("[data-terisi]", isi).textContent = `${Object.keys(jaw).length} dari ${d.soal.length} soal terjawab`;
    terisi();
    isi.addEventListener("click", e => {
      const b = e.target.closest(".opt[data-j]"); if (!b || terkirim) return;
      const li = b.closest("[data-id]"); jaw[li.dataset.id] = Number(b.dataset.j);
      $$(".opt", li).forEach(x => x.setAttribute("aria-pressed", x === b)); ss.set(kunci, JSON.stringify(jaw)); terisi();
    });
    const tik = () => { const s = Math.round((akhir - Date.now()) / 1000), j = $("[data-jam]", isi); if (!j) return; j.textContent = fmtWaktu(Math.max(0, s)); j.classList.toggle("awas", s <= 60); if (s <= 0) kirim(true); };
    const kirim = async otomatis => {
      if (terkirim) return;
      if (!otomatis) { const kosong = d.soal.length - Object.keys(jaw).length; if (!await konfirmasi("Kirim jawaban kelompok?", (kosong ? `${kosong} soal belum dijawab. ` : "") + "Jawaban tidak dapat diubah setelah dikirim.", "Kirim")) return; }
      terkirim = true; clearInterval(jalan);
      const tb = $("[data-kirim]", isi); tb.disabled = true; $("[data-st]", isi).innerHTML = `<span class="memproses">${otomatis ? "Waktu habis, mengirim…" : "Mengirim…"}</span>`;
      try {
        const r = await api("kirimKuis", { no, jawaban: jaw }); ss.del(kunci); ss.del(kunciC("statusKuis", {}));
        isi.innerHTML = `<div class="card stack" style="text-align:center;align-items:center"><span class="tag hijau">Terkirim</span><p class="skor-besar">${r.skor}</p><p><b>${r.benar} dari ${r.jumlah} soal benar</b></p>${r.terlambat ? '<p class="note">Jawaban diterima setelah batas waktu dan ditandai terlambat untuk dosen.</p>' : ""}<p class="mute">Pembahasan per soal dibuka setelah dosen menutup kuis untuk kelasmu.</p><a class="btn" href="#/latihan">Kembali ke Kuis &amp; game</a></div>`;
      } catch (er) { terkirim = false; tb.disabled = false; $("[data-st]", isi).textContent = pesanGalat(er) + " Tekan kirim lagi."; }
    };
    $("[data-kirim]", isi).onclick = () => kirim(false);
    tik(); jalan = setInterval(tik, 1000);
    bersihkan = () => clearInterval(jalan);
  };
  apiCepat("statusKuis", {}, (r, dariSimpanan) => {
    if (sedang) return;
    const k = r.kuis.find(x => x.no === no);
    if (k.status === "berjalan") { if (dariSimpanan) { isi.innerHTML = '<p class="mute"><span class="memproses">Melanjutkan kuis…</span></p>'; return; } sedang = true; api("mulaiKuis", { no }).then(kerjakan).catch(galat); }
    else if (k.status === "buka") intro({ ...k, kelompok: r.kelompok });
    else if (k.status === "selesai") isi.innerHTML = `<div class="card stack"><h1 style="font-size:26px">${esc(judul)}</h1><p>Kelompok ${r.kelompok} sudah mengerjakan kuis ini dengan skor <b>${k.skor}</b>.</p>${k.pembahasan ? `<a class="btn" href="#/kuis/${no}?bahas=1" style="width:max-content">Lihat pembahasan</a>` : '<p class="mute">Pembahasan dibuka setelah dosen menutup kuis.</p>'}</div>`;
    else isi.innerHTML = `<div class="card stack"><h1 style="font-size:26px">${esc(judul)}</h1><p class="mute">Kuis ini belum dibuka dosen untuk kelasmu. Sambil menunggu, coba latihan acak dan game Modul ${KUIS_MODUL[no]}.</p><a class="btn line" href="#/latihan" style="width:max-content">Kembali</a></div>`;
  }).catch(e => { if (/kelompok/i.test(pesanGalat(e))) isi.replaceChildren(formKelompok(() => rute())); else galat(e); });
  return el;
}

/* ---------- Game modul (latihan, tidak dinilai) ---------- */
function vGame(no) {
  const g = G.MODUL[no], p = PD.JADWAL.find(x => x.no === no);
  if (!g || !p) return h(`<section class="stack-l">${kembaliArena}<div class="note">Game tidak ditemukan.</div></section>`);
  if (!terbuka(p)) return h(`<section class="stack-l">${kembaliArena}<div class="card stack"><h1 style="font-size:26px">${esc(g.judul)}</h1><p class="mute">Game ini terbuka bersama Modul ${no}, setelah dosen membuka modul tersebut untuk kelas Anda.</p></div></section>`);
  const el = h(`<section class="stack-l" style="max-width:920px">${kembaliArena}<div class="judul-hal" style="margin-bottom:0"><div><span class="tag hijau">Modul ${no} · ${JENIS_GAME[g.jenis]}</span><h1>${esc(g.judul)}</h1><p class="mute">${esc(g.petunjuk)}</p></div><a class="btn ghost sm" href="#/p/${no}">Buka materi modul</a></div><div data-main></div></section>`);
  const main = $("[data-main]", el);
  const mulai = () => main.replaceChildren((g.jenis === "kelompok" ? gameKelompok : g.jenis === "urut" ? gameUrut : gameCocok)(g, mulai));
  mulai(); return el;
}
function hasilGame(benar, n, umpan, ulang) {
  const el = h(`<div class="card stack" role="status"><h2>${benar === n ? "Sempurna!" : benar >= n * .7 ? "Hampir tepat." : "Ayo coba lagi."} ${benar} dari ${n} tepat</h2><p class="mute">${esc(umpan)}</p><div class="row"><button class="btn" type="button">${ik("ulang", "width:16px;height:16px")}Main lagi</button><a class="btn line" href="#/latihan">Game lain</a></div></div>`);
  $("button", el).onclick = ulang; return el;
}
/* Ketuk-lalu-ketuk untuk layar sentuh, seret-lepas untuk tetikus. */
function gameKelompok(g, ulang) {
  const kartu = acakArr(g.kartu.map((k, i) => ({ i, t: k[0], w: k[1] }))), pos = {};
  let pilih = null, beres = false;
  const el = h(`<div class="stack"><div class="card stack"><p class="small mute">Ketuk kartu lalu ketuk wadah tujuan, atau seret dengan tetikus. Ketuk kartu yang sudah ditempatkan untuk memindahkannya.</p><div class="pool" data-pool></div></div>
    <div class="wadah-grid">${g.wadah.map((w, j) => `<div class="wadah" data-w="${j}" tabindex="0" role="button" aria-label="Tempatkan ke ${esc(w)}"><b>${esc(w)}</b><div class="isi" data-isi></div></div>`).join("")}</div>
    <div class="row"><button class="btn" type="button" data-periksa disabled>Periksa jawaban</button><span class="small mute" data-st aria-live="polite"></span></div><div data-ub></div></div>`);
  const kartuHTML = k => `<button type="button" class="gk${beres ? (k.w === pos[k.i] ? " ok" : " no") : ""}" ${beres ? "disabled" : 'draggable="true"'} data-k="${k.i}" aria-pressed="${pilih === k.i}">${esc(k.t)}${beres && k.w !== pos[k.i] ? `<span class="seharusnya">Seharusnya: ${esc(g.wadah[k.w])}</span>` : ""}</button>`;
  const gambar = () => {
    $("[data-pool]", el).innerHTML = kartu.filter(k => pos[k.i] === undefined).map(kartuHTML).join("") || '<p class="mute small">Semua kartu sudah ditempatkan.</p>';
    $$(".wadah", el).forEach(w => { w.classList.toggle("aktif", pilih !== null); $("[data-isi]", w).innerHTML = kartu.filter(k => pos[k.i] === +w.dataset.w).map(kartuHTML).join(""); });
    const n = Object.keys(pos).length; $("[data-periksa]", el).disabled = beres || n < kartu.length; $("[data-st]", el).textContent = beres ? "" : `${n} dari ${kartu.length} kartu ditempatkan`;
  };
  const taruh = (ki, j) => { if (j === null) delete pos[ki]; else pos[ki] = j; pilih = null; gambar(); };
  el.addEventListener("click", e => {
    if (beres) return;
    const k = e.target.closest(".gk"), w = e.target.closest(".wadah");
    if (k) { const ki = +k.dataset.k; pilih = pilih === ki ? null : ki; gambar(); const b = $(`.gk[data-k="${ki}"]`, el); b && b.focus(); return; }
    if (w && pilih !== null) { taruh(pilih, +w.dataset.w); return; }
    if (e.target.closest("[data-pool]") && pilih !== null) taruh(pilih, null);
    if (e.target.closest("[data-periksa]")) { beres = true; pilih = null; gambar(); const benar = kartu.filter(k => pos[k.i] === k.w).length; $("[data-ub]", el).replaceChildren(hasilGame(benar, kartu.length, g.umpan, ulang)); $("[data-ub]", el).scrollIntoView({ block: "nearest", behavior: reduksi ? "auto" : "smooth" }); }
  });
  el.addEventListener("keydown", e => { const w = e.target.closest(".wadah"); if (w && e.target === w && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); w.click(); } });
  el.addEventListener("dragstart", e => { const k = e.target.closest(".gk"); if (k) { e.dataTransfer.setData("text/plain", k.dataset.k); e.dataTransfer.effectAllowed = "move"; } });
  el.addEventListener("dragover", e => { if (e.target.closest(".wadah, [data-pool]")) e.preventDefault(); });
  el.addEventListener("drop", e => { const t = e.target.closest(".wadah, [data-pool]"); if (!t) return; e.preventDefault(); const ki = Number(e.dataTransfer.getData("text/plain")); if (Number.isNaN(ki)) return; taruh(ki, t.classList.contains("wadah") ? +t.dataset.w : null); });
  gambar(); return el;
}
function gameUrut(g, ulang) {
  let urut = g.langkah.map((t, i) => ({ i, t }));
  do { urut = acakArr(urut); } while (urut.every((x, j) => x.i === j));
  let beres = false, seret = null;
  const el = h(`<div class="stack"><div class="card stack"><p class="small mute">Gunakan tombol panah atau seret baris untuk mengubah urutan.</p><ol class="urut" data-list></ol></div><div class="row"><button class="btn" type="button" data-periksa>Periksa urutan</button></div><div data-ub></div></div>`);
  const gambar = fokus => {
    $("[data-list]", el).innerHTML = urut.map((x, j) => `<li data-j="${j}" ${beres ? `class="${x.i === j ? "ok" : "no"}"` : 'draggable="true"'}><span class="t">${esc(x.t)}${beres && x.i !== j ? `<span class="seharusnya">Seharusnya langkah ${x.i + 1}</span>` : ""}</span>${beres ? "" : `<span class="gerak"><button type="button" data-naik aria-label="Naikkan" ${j === 0 ? "disabled" : ""}>↑</button><button type="button" data-turun aria-label="Turunkan" ${j === urut.length - 1 ? "disabled" : ""}>↓</button></span>`}</li>`).join("");
    if (fokus) { const b = $(`li[data-j="${fokus[0]}"] [${fokus[1]}]`, el) || $(`li[data-j="${fokus[0]}"] button`, el); b && b.focus(); }
  };
  const pindah = (a, b) => { const [x] = urut.splice(a, 1); urut.splice(b, 0, x); };
  el.addEventListener("click", e => {
    if (beres) return;
    const li = e.target.closest("li[data-j]"); const j = li ? +li.dataset.j : -1;
    if (e.target.closest("[data-naik]") && j > 0) { pindah(j, j - 1); gambar([j - 1, "data-naik"]); }
    if (e.target.closest("[data-turun]") && j < urut.length - 1) { pindah(j, j + 1); gambar([j + 1, "data-turun"]); }
    if (e.target.closest("[data-periksa]")) { beres = true; gambar(); $("[data-periksa]", el).hidden = true; const benar = urut.filter((x, k) => x.i === k).length; $("[data-ub]", el).replaceChildren(hasilGame(benar, urut.length, g.umpan, ulang)); }
  });
  el.addEventListener("dragstart", e => { const li = e.target.closest("li[data-j]"); if (li) { seret = +li.dataset.j; li.classList.add("seret"); e.dataTransfer.setData("text/plain", String(seret)); } });
  el.addEventListener("dragover", e => { if (e.target.closest("li[data-j]")) e.preventDefault(); });
  el.addEventListener("drop", e => { const li = e.target.closest("li[data-j]"); if (!li || seret === null) return; e.preventDefault(); pindah(seret, +li.dataset.j); seret = null; gambar(); });
  el.addEventListener("dragend", () => { seret = null; $$("li.seret", el).forEach(x => x.classList.remove("seret")); });
  gambar(); return el;
}
function gameCocok(g, ulang) {
  const kiri = g.pasangan.map((p, i) => ({ i, t: p[0] })), kanan = acakArr(g.pasangan.map((p, i) => ({ i, t: p[1] })));
  const pas = {}; // indeks kiri -> indeks kanan
  let pk = null, pn = null, beres = false;
  const el = h(`<div class="stack"><p class="small mute">Ketuk satu item di kiri, lalu pasangannya di kanan. Ketuk pasangan yang sudah terbentuk untuk melepasnya.</p><div class="cocok"><div class="kol" data-kiri></div><div class="kol" data-kanan></div></div><div class="row"><button class="btn" type="button" data-periksa disabled>Periksa pasangan</button><span class="small mute" data-st aria-live="polite"></span></div><div data-ub></div></div>`);
  const urutan = () => Object.keys(pas).map(Number);
  const nomor = ki => urutan().indexOf(ki) + 1;
  const gambar = () => {
    $("[data-kiri]", el).innerHTML = kiri.map(x => { const ada = pas[x.i] !== undefined;
      return `<button type="button" class="gk${beres ? (pas[x.i] === x.i ? " ok" : " no") : ""}" data-ki="${x.i}" aria-pressed="${pk === x.i}" ${beres ? "disabled" : ""}>${ada ? `<span class="nb">${nomor(x.i)}</span>` : ""}${esc(x.t)}${beres && pas[x.i] !== x.i ? `<span class="seharusnya">Pasangan tepat: ${esc(g.pasangan[x.i][1])}</span>` : ""}</button>`; }).join("");
    $("[data-kanan]", el).innerHTML = kanan.map(x => { const ki = urutan().find(k => pas[k] === x.i);
      return `<button type="button" class="gk" data-kn="${x.i}" aria-pressed="${pn === x.i}" ${beres ? "disabled" : ""}>${ki !== undefined ? `<span class="nb">${nomor(ki)}</span>` : ""}${esc(x.t)}</button>`; }).join("");
    const n = urutan().length; $("[data-periksa]", el).disabled = beres || n < kiri.length; $("[data-st]", el).textContent = beres ? "" : `${n} dari ${kiri.length} pasangan`;
  };
  const coba = () => { if (pk !== null && pn !== null) { Object.keys(pas).forEach(k => { if (pas[k] === pn) delete pas[k]; }); pas[pk] = pn; pk = pn = null; } gambar(); };
  el.addEventListener("click", e => {
    if (beres) return;
    const a = e.target.closest("[data-ki]"), b = e.target.closest("[data-kn]");
    if (a) { const i = +a.dataset.ki; if (pas[i] !== undefined && pk === null && pn === null) { delete pas[i]; gambar(); return; } pk = pk === i ? null : i; coba(); return; }
    if (b) { const i = +b.dataset.kn, ki = urutan().find(k => pas[k] === i); if (ki !== undefined && pk === null && pn === null) { delete pas[ki]; gambar(); return; } pn = pn === i ? null : i; coba(); return; }
    if (e.target.closest("[data-periksa]")) { beres = true; gambar(); const benar = kiri.filter(x => pas[x.i] === x.i).length; $("[data-ub]", el).replaceChildren(hasilGame(benar, kiri.length, g.umpan, ulang)); }
  });
  gambar(); return el;
}

/* ---------- Escape room ---------- */
function vEscape(id) {
  const r = G.ESCAPE.find(x => x.id === id);
  if (!r) return h(`<section class="stack-l">${kembaliArena}<div class="note">Escape room tidak ditemukan.</div></section>`);
  if (!escapeTerbuka(r)) return h(`<section class="stack-l">${kembaliArena}<div class="card stack"><h1 style="font-size:26px">${esc(r.judul)}</h1><p class="mute">Ruang ini terbuka setelah post-test ${r.syarat.map(n => `<a href="#/p/${n}">Modul ${n}</a>`).join(" dan ")} selesai.</p></div></section>`);
  const el = h(`<section class="stack-l" style="max-width:820px">${kembaliArena}<div class="card stack escape-kepala" style="--c:${r.warna}"><span class="tag hijau" style="width:max-content">Escape room · Modul ${r.syarat.join(" & ")}</span><h1 style="font-size:clamp(24px,3vw,34px)">${esc(r.judul)}</h1><p>${esc(r.cerita)}</p><div class="gembok" data-gembok aria-label="Kode gembok"></div></div><div data-main></div></section>`);
  let i = 0, salah = 0; const t0 = Date.now(), terbukaH = [];
  const gembok = () => $("[data-gembok]", el).innerHTML = r.teka.map((t, j) => `<span class="${terbukaH[j] ? "buka" : ""}">${terbukaH[j] ? esc(t.huruf) : "?"}</span>`).join("");
  const teka = () => {
    const t = r.teka[i], urut = acakArr(t.opsi.map((o, j) => j));
    const m = h(`<div class="card stack"><span class="mute small">Teka-teki ${i + 1} dari ${r.teka.length}</span><p><em>${esc(t.cerita)}</em></p><h2>${esc(t.tanya)}</h2><div class="stack" data-opsi>${urut.map((j, k) => `<button type="button" class="opt" data-j="${j}"><b>${"ABCD"[k]}</b><span>${esc(t.opsi[j])}</span></button>`).join("")}</div><div data-ub aria-live="polite"></div></div>`);
    m.addEventListener("click", e => {
      const b = e.target.closest(".opt"); if (!b || b.disabled) return;
      if (+b.dataset.j === t.kunci) {
        b.classList.add("ok"); $$(".opt", m).forEach(x => x.disabled = true); terbukaH[i] = true; gembok();
        const akhir = i === r.teka.length - 1;
        $("[data-ub]", m).innerHTML = `<div class="umpan"><span>✓</span><span><b>Terbuka: ${esc(t.huruf)}</b></span></div><button class="btn" type="button" data-lanjut style="margin-top:10px">${akhir ? "Buka gembok" : "Teka-teki berikutnya"}</button>`;
        $("[data-lanjut]", m).onclick = () => { if (akhir) selesaiR(); else { i++; teka(); } }; $("[data-lanjut]", m).focus();
      } else {
        salah++; b.classList.add("no"); b.disabled = true; if (!reduksi) { m.classList.remove("goyang"); void m.offsetWidth; m.classList.add("goyang"); }
        $("[data-ub]", m).innerHTML = `<div class="umpan"><span>✗</span><span><b>Belum terbuka.</b> Petunjuk: ${esc(t.petunjuk)}</span></div>`;
      }
    });
    $("[data-main]", el).replaceChildren(m);
  };
  const selesaiR = () => {
    const detik = Math.round((Date.now() - t0) / 1000), rek = rekorEscape(), lama = rek[r.id];
    const baru = !lama || salah < lama.salah || (salah === lama.salah && detik < lama.detik);
    if (baru) { rek[r.id] = { detik, salah }; ls.set("kep503:escape", JSON.stringify(rek)); }
    const m = h(`<div class="card stack" style="text-align:center;align-items:center"><span class="tag hijau">Berhasil keluar</span><h2>${esc(r.penutup)}</h2><p class="mute">Waktu ${fmtWaktu(detik)} · ${salah} jawaban salah${baru ? " · rekor baru di perangkat ini" : ""}</p><div class="row"><button class="btn" type="button">${ik("ulang", "width:16px;height:16px")}Main lagi</button><a class="btn line" href="#/latihan">Ruang lain</a></div></div>`);
    $("button", m).onclick = () => { $("#utama").replaceChildren(vEscape(id)); window.scrollTo({ top: 0 }); };
    $("[data-main]", el).replaceChildren(m);
  };
  gembok(); teka(); return el;
}

/* ---------- Panel kuis di Ruang dosen ---------- */
const durasiTeks = (d, c) => d ? `± ${5 * Math.round(1.5 * d.jumlah / 5)} menit` : c ? c.waktuBelajar : "";
/* Akses modul per kelas: tanpa tanggal, sepenuhnya dikendalikan dosen. */
function panelAksesDosen() {
  const el = h(`<section class="card stack"><div class="row" style="justify-content:space-between"><h2>Akses modul</h2><button class="btn line sm" type="button" data-segar>${ik("ulang", "width:16px;height:16px")}Segarkan</button></div><p class="mute small">Semua modul tertutup bagi mahasiswa sampai dibuka di sini. Ketuk sel untuk membuka atau menutup satu modul pada satu kelas. Mahasiswa yang sedang membuka halaman akan melihat perubahan dalam ±1 menit atau saat memuat ulang.</p><div data-akses><p class="mute small"><span class="memproses">Memuat akses modul…</span></p></div></section>`);
  const isi = $("[data-akses]", el), K = ["A", "B", "C", "D"]; let d = null, sibuk = false;
  const gambar = () => {
    const n = k => (d[k] || []).length;
    isi.innerHTML = `<div class="tbwrap"><table class="tb kuis-tb akses-tb"><thead><tr><th>Modul</th>${K.map(k => `<th>Kelas ${kelasLabel(k)}<br><span class="mute small" style="font-weight:500">${n(k)} terbuka</span><br><span class="row" style="gap:4px;margin-top:4px;flex-wrap:nowrap"><button class="btn ghost sm" type="button" data-semua="${k}" data-arah="buka">Buka semua</button><button class="btn ghost sm" type="button" data-semua="${k}" data-arah="tutup">Tutup</button></span></th>`).join("")}</tr></thead><tbody>${PD.JADWAL.map(x => `<tr><th scope="row"><b>${x.no}.</b> ${esc(judulP(x.no))}${x.jenis === "Ujian" ? ' <span class="tag">Ujian</span>' : ""}</th>${K.map(k => { const b = (d[k] || []).includes(x.no); return `<td><button type="button" class="selk" data-p="${x.no}" data-k="${k}" aria-pressed="${b}" aria-label="Modul ${x.no} Kelas ${kelasLabel(k)}: ${b ? "dibuka" : "tertutup"}"><span class="tag${b ? " hijau" : ""}">${b ? "Dibuka" : "Tertutup"}</span></button></td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`;
  };
  const muat = paksa => (paksa ? apiSegar("aksesModul").then(x => { d = x; gambar(); }) : apiCepat("aksesModul", {}, x => { d = x; gambar(); })).catch(e => isi.innerHTML = `<div class="note">${esc(pesanGalat(e))}</div>`);
  const atur = async (data, pesan) => { if (sibuk) return; sibuk = true; isi.style.opacity = ".6"; try { d = await api("aturAkses", data); simpanC("aksesModul", {}, d); toast(pesan); gambar(); } catch (e) { toast(pesanGalat(e), 5000); } finally { sibuk = false; isi.style.opacity = ""; } };
  el.addEventListener("click", async e => {
    if (e.target.closest("[data-segar]")) { muat(true); return; }
    if (!d) return;
    const s = e.target.closest("[data-semua]");
    if (s) { const k = s.dataset.semua, buka = s.dataset.arah === "buka";
      if (await konfirmasi(`${buka ? "Buka" : "Tutup"} semua modul Kelas ${kelasLabel(k)}?`, buka ? "Seluruh modul, game, dan latihan modul akan terbuka bagi mahasiswa kelas ini." : "Mahasiswa kelas ini tidak dapat membuka modul sampai Anda membukanya kembali. Nilai yang sudah tersimpan tidak terhapus.", buka ? "Buka semua" : "Tutup semua"))
        atur({ kelas: k, pertemuan: "semua", buka }, `Semua modul Kelas ${kelasLabel(k)} ${buka ? "dibuka" : "ditutup"}.`);
      return; }
    const c = e.target.closest(".selk[data-p]"); if (c) { const no = +c.dataset.p, k = c.dataset.k, buka = c.getAttribute("aria-pressed") !== "true"; atur({ kelas: k, pertemuan: no, buka }, `Modul ${no} Kelas ${kelasLabel(k)} ${buka ? "dibuka" : "ditutup"}.`); }
  });
  muat(); return el;
}
/* Rekap nilai per kelas: pre/post (nilai pertama) per modul + kuis kelompok 1–5. */
function panelRekapDosen() {
  const el = h(`<section class="card stack"><div class="row" style="justify-content:space-between"><h2>Rekap nilai per kelas</h2><span class="row" style="gap:6px"><button class="btn ghost sm" type="button" data-csv disabled>${ik("luar", "width:16px;height:16px")}Unduh CSV</button><button class="btn line sm" type="button" data-susun>Susun ulang di spreadsheet</button></span></div>
    <p class="mute small">Dihitung otomatis dari pre-test dan post-test (nilai pertama tiap mahasiswa; bersifat formatif, tidak untuk penilaian) serta kuis kelompok (hanya kiriman tepat waktu). Lembar "Kelas A" sampai "Kelas D" di spreadsheet nilai ikut diperbarui setiap ada nilai atau kuis yang masuk.</p>
    <div class="chips" role="group" aria-label="Pilih kelas">${["A", "B", "C", "D"].map(k => `<button class="chip" type="button" data-rk="${k}" aria-pressed="${k === "A"}">Kelas ${kelasLabel(k)}</button>`).join("")}</div><div data-rekap><p class="mute small"><span class="memproses">Memuat rekap…</span></p></div></section>`);
  const isi = $("[data-rekap]", el); let kelas = "A", d = null;
  const sel = v => v === undefined || v === "" || v === null ? "–" : v;
  const kolom = () => d ? [...d.pertemuan.flatMap(n => [`P${n} pre`, `P${n} post`]), ...d.kuis.map(n => `Kuis ${n}`)] : [];
  const nilaiKolom = (b, c) => { const m = /^P(\d+) (pre|post)$/.exec(c); if (m) return b[m[2]][m[1]]; return b.kuis[c.split(" ")[1]]; };
  const gambar = () => {
    $("[data-csv]", el).disabled = !d || !d.baris.length;
    if (!d.baris.length) { isi.innerHTML = `<p class="mute small">Belum ada mahasiswa terdaftar di Kelas ${esc(kelasLabel(kelas))}.</p>`; return; }
    const kk = kolom();
    isi.innerHTML = `<div class="tbwrap"><table class="tb rekap-tb"><thead><tr><th>Nama</th><th>NIM</th><th>Kel.</th><th>Rerata pre</th><th>Rerata post</th><th>Rerata kuis</th>${kk.map(c => `<th class="num">${esc(c)}</th>`).join("")}</tr></thead><tbody>${d.baris.map(b => `<tr><td><b>${esc(b.nama)}</b></td><td class="num">${esc(b.nim)}</td><td class="num">${sel(b.kelompok)}</td><td class="num"><b>${sel(b.rataPre)}</b></td><td class="num"><b>${sel(b.rataPost)}</b></td><td class="num"><b>${sel(b.rataKuis)}</b></td>${kk.map(c => `<td class="num">${sel(nilaiKolom(b, c))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  };
  const muat = () => { isi.innerHTML = `<p class="mute small"><span class="memproses">Memuat rekap Kelas ${esc(kelasLabel(kelas))}…</span></p>`; d = null; $("[data-csv]", el).disabled = true; const kini = kelas;
    apiCepat("rekapNilai", { kelas }, x => { if (kini !== kelas) return; d = x; gambar(); }).catch(e => isi.innerHTML = `<div class="note">${esc(pesanGalat(e))}</div>`); };
  const csv = () => {
    const kk = kolom(), q = v => { let t = String(v ?? ""); if (/^[=+\-@\t\r\uFF1D\uFF0B\uFF0D\uFF20]/.test(t)) t = "'" + t; return /[",\n;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
    const rows = [["Nama", "NIM", "Kelompok", "Rerata pre", "Rerata post", "Rerata kuis", ...kk], ...d.baris.map(b => [b.nama, b.nim, b.kelompok ?? "", b.rataPre, b.rataPost, b.rataKuis, ...kk.map(c => nilaiKolom(b, c) ?? "")])];
    const blob = new Blob(["\ufeff" + rows.map(r => r.map(q).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `Rekap nilai KEP 503 Kelas ${kelasLabel(kelas)}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  el.addEventListener("click", async e => {
    const k = e.target.closest("[data-rk]"); if (k) { kelas = k.dataset.rk; $$("[data-rk]", el).forEach(x => x.setAttribute("aria-pressed", x === k)); muat(); return; }
    if (e.target.closest("[data-csv]") && d) csv();
    const s = e.target.closest("[data-susun]"); if (s) { s.disabled = true; try { const r = await api("susunRekap"); toast(`Lembar rekap disusun ulang untuk ${r.mahasiswa} mahasiswa.`); } catch (er) { toast(pesanGalat(er), 5000); } finally { s.disabled = false; } }
  });
  muat(); return el;
}
function panelKuisDosen() {
  const el = h(`<section class="card stack"><div class="row" style="justify-content:space-between"><h2>Kuis kelompok</h2><button class="btn line sm" type="button" data-segar>${ik("ulang", "width:16px;height:16px")}Segarkan</button></div><p class="mute small">Semua kuis tertutup sampai dibuka di sini. Pilih sel kuis–kelas untuk membuka atau menutup, memilih paket, dan mengatur kelompok. Pembahasan bagi mahasiswa terbuka otomatis setelah kuis ditutup. Bank soal dapat diedit di lembar Bank_Kuis.</p><div data-kisi><p class="mute small"><span class="memproses">Memuat status kuis…</span></p></div></section>`);
  let d = null, sel = null, otomatis = null;
  const isi = $("[data-kisi]", el);
  const st = (no, k) => d.status.find(x => x.no === no && x.kelas === k);
  const muat = (paksa) => (paksa ? apiSegar("kuisDosen").then(x => { d = x; gambar(); }) : apiCepat("kuisDosen", {}, x => { d = x; gambar(); })).catch(e => isi.innerHTML = `<div class="note">${esc(pesanGalat(e))}</div>`);
  const aksi = async (nama, data, pesan) => { try { d = await api(nama, data); simpanC("kuisDosen", {}, d); toast(pesan); gambar(); } catch (e) { toast(pesanGalat(e), 5000); } };
  const gambar = () => {
    const sel1 = sel && st(sel.no, sel.k);
    isi.innerHTML = `<div class="tbwrap"><table class="tb kuis-tb"><thead><tr><th>Kuis</th>${["A", "B", "C", "D"].map(k => `<th>Kelas ${kelasLabel(k)}</th>`).join("")}</tr></thead><tbody>${[1, 2, 3, 4, 5].map(no => `<tr><th scope="row"><b>Kuis ${no}</b><br><span class="mute small">Modul ${KUIS_MODUL[no]}</span></th>${["A", "B", "C", "D"].map(k => { const s = st(no, k), sls = s.hasil.filter(x => x.status !== "berjalan"), rata = sls.length ? Math.round(sls.reduce((a, x) => a + x.skor, 0) / sls.length) : null;
        return `<td><button type="button" class="selk" data-no="${no}" data-k="${k}" aria-pressed="${!!sel && sel.no === no && sel.k === k}"><span class="tag${s.buka ? " hijau" : ""}">${s.buka ? "Dibuka" : "Tertutup"}</span> <span class="small">Paket ${s.paket}</span><br><span class="small mute">${sls.length}/${PD.KELOMPOK[k]} kelompok${rata !== null ? ` · rerata ${rata}` : ""}</span></button></td>`; }).join("")}</tr>`).join("")}</tbody></table></div>
      ${sel1 ? `<div class="detail-kuis stack"><div class="row" style="justify-content:space-between"><h3>Kuis ${sel1.no} · Kelas ${kelasLabel(sel1.kelas)}</h3><button class="btn ${sel1.buka ? "line" : ""}" type="button" data-buka>${sel1.buka ? "Tutup kuis" : "Buka kuis"}</button></div>
        <div class="row"><label class="small">Paket <select data-paket ${sel1.hasil.length ? "disabled" : ""}>${["A", "B", "C"].map(p => `<option ${p === sel1.paket ? "selected" : ""}>${p}</option>`).join("")}</select></label><label class="small">Durasi <input type="number" min="3" max="60" value="${sel1.durasi}" data-durasi style="width:72px"> menit</label><button class="btn ghost sm" type="button" data-simpan>Simpan pengaturan</button><a class="btn ghost sm" href="#/kuis/${sel1.no}?paket=${sel1.paket}">Pratinjau paket ${sel1.paket}</a></div>
        ${(d.bank[sel1.no + sel1.paket] || 0) < 10 ? `<div class="note">Paket ${sel1.paket} baru memiliki ${d.bank[sel1.no + sel1.paket] || 0} soal aktif; butuh 10.</div>` : ""}
        <div class="tbwrap"><table class="tb"><thead><tr><th>Kelompok</th><th>Status</th><th>Skor</th><th>Waktu</th><th>Aksi</th></tr></thead><tbody>${Array.from({ length: PD.KELOMPOK[sel1.kelas] }, (_, j) => { const n = j + 1, x = sel1.hasil.find(y => y.kelompok === n);
          return `<tr><td>Kelompok ${n}</td><td>${!x ? '<span class="mute">Belum mulai</span>' : x.status === "berjalan" ? `<span class="tag">Mengerjakan · sisa ${fmtWaktu(x.sisa)}</span>` : x.status === "terlambat" ? '<span class="tag">Terlambat</span>' : '<span class="tag hijau">Selesai</span>'}</td><td class="num">${x && x.skor !== null ? x.skor : "–"}</td><td class="num">${x && x.detik ? fmtWaktu(x.detik) : "–"}</td><td>${x ? `<span class="row" style="gap:6px">${x.status === "berjalan" ? `<button class="btn ghost sm" type="button" data-tambah="${n}">+2 menit</button>` : ""}<button class="btn ghost sm" type="button" data-reset="${n}">Reset</button></span>` : ""}</td></tr>`; }).join("")}</tbody></table></div></div>` : ""}`;
  };
  el.addEventListener("click", async e => {
    if (e.target.closest("[data-segar]")) { muat(true); return; }
    if (!d) return;
    const c = e.target.closest(".selk"); if (c) { const no = +c.dataset.no, k = c.dataset.k; sel = sel && sel.no === no && sel.k === k ? null : { no, k }; gambar(); return; }
    if (!sel) return; const s = st(sel.no, sel.k), nama = `Kuis ${sel.no} Kelas ${kelasLabel(sel.k)}`;
    if (e.target.closest("[data-buka]")) {
      const ok = s.buka ? await konfirmasi(`Tutup ${nama}?`, "Kelompok yang belum mulai tidak dapat mengerjakan lagi, dan pembahasan per soal langsung terbuka bagi kelompok yang sudah mengirim.", "Tutup kuis")
        : await konfirmasi(`Buka ${nama}?`, `Ketua kelompok Kelas ${kelasLabel(sel.k)} dapat mulai sekarang dengan paket ${s.paket}, waktu ${s.durasi} menit per kelompok.`, "Buka kuis");
      if (ok) aksi("aturKuis", { no: sel.no, kelas: sel.k, buka: !s.buka }, s.buka ? "Kuis ditutup." : "Kuis dibuka.");
    }
    if (e.target.closest("[data-simpan]")) aksi("aturKuis", { no: sel.no, kelas: sel.k, paket: $("[data-paket]", el).value, durasi: Number($("[data-durasi]", el).value) }, "Pengaturan tersimpan.");
    const r = e.target.closest("[data-reset]"); if (r && await konfirmasi(`Reset Kelompok ${r.dataset.reset}?`, "Percobaan kelompok ini dibatalkan (tetap tercatat di lembar Nilai_Kuis) dan kelompok dapat mengerjakan ulang.", "Reset")) aksi("resetKuis", { no: sel.no, kelas: sel.k, kelompok: +r.dataset.reset }, "Kelompok direset.");
    const t = e.target.closest("[data-tambah]"); if (t) aksi("tambahWaktuKuis", { no: sel.no, kelas: sel.k, kelompok: +t.dataset.tambah, menit: 2 }, "Waktu ditambah 2 menit.");
  });
  muat(); otomatis = setInterval(() => { if (sel && d && st(sel.no, sel.k).buka && !document.hidden) muat(true); }, 20000);
  el._henti = () => clearInterval(otomatis);
  return el;
}

/* ===================== PERJALANANKU (rapor) ===================== */
function vRapor() {
  const el = h(`<section class="stack-l"><div class="judul-hal" style="margin-bottom:0"><div><h1>Perjalananku</h1><p class="mute">Progres dan nilai latihan ${esc(S.profil.nama || "")}. Hanya Anda dan dosen yang melihatnya; tidak ada peringkat antarmahasiswa.</p></div></div><div data-isi><p class="mute"><span class="memproses">Memuat rapor…</span></p></div></section>`);
  const gambar = () => {
    const sel = BELAJAR.filter(p => selesai(p.no)).length, preA = S.rapor.nilai.filter(n => n.jenis === "pre"), postA = S.rapor.nilai.filter(n => n.jenis === "post"), rt = a => a.length ? Math.round(a.reduce((s, n) => s + n.skor, 0) / a.length) : "–";
    const isi = $("[data-isi]", el); isi.replaceChildren();
    isi.appendChild(h(`<div class="skills"><div class="card"><span class="mute small">Modul selesai</span><p style="font-size:30px;font-weight:800">${sel}<span class="mute" style="font-size:16px"> / ${BELAJAR.length}</span></p></div><div class="card"><span class="mute small">Rerata pre-test</span><p style="font-size:30px;font-weight:800">${rt(preA)}</p></div><div class="card"><span class="mute small">Rerata post-test</span><p style="font-size:30px;font-weight:800">${rt(postA)}</p></div><div class="card"><span class="mute small">Refleksi tersimpan</span><p style="font-size:30px;font-weight:800">${BELAJAR.filter(p => progresP(p.no).includes("refleksi")).length}</p></div></div>`));
    const g = h(`<div class="card stack"><h2>Pre-test dan post-test</h2></div>`); g.appendChild(grafikPrePost(BELAJAR.map(p => ({ label: "M" + p.no, pre: nilaiP(p.no, "pre"), post: nilaiP(p.no, "post") })))); isi.appendChild(g);
    isi.appendChild(h(`<div class="tbwrap"><table class="tb"><thead><tr><th>Modul</th><th>Bagian selesai</th><th>Pre</th><th>Post</th><th>Kasus</th></tr></thead><tbody>${BELAJAR.map(p => { const m = progresP(p.no); return `<tr><td><a href="#/p/${p.no}">${p.no}. ${esc(judulP(p.no))}</a></td><td>${m.length ? m.map(x => ({ pre: "pre-test", materi: "materi", kasus: "kasus", post: "post-test", refleksi: "refleksi" }[x] || x)).join(", ") : "–"}</td><td class="num">${nilaiP(p.no, "pre") ?? "–"}</td><td class="num">${nilaiP(p.no, "post") ?? "–"}</td><td class="num">${nilaiP(p.no, "kasus") ?? "–"}</td></tr>`; }).join("")}</tbody></table></div>`));
  };
  gambar(); segarkanRapor().then(gambar);
  return el;
}

/* ===================== ATLAS TUBUH 3D ===================== */
function vAtlas() {
  const el = h(`<section class="stack-l">
   <div class="opener"><div class="txt"><span class="tag">Atlas tubuh 3D</span><h1>Lihat dari dekat apa yang terjadi di balik keluhan pasien.</h1><p class="mute" style="font-size:17px">Otot, organ, dan tumor nyata yang bisa diputar. Gunakan untuk menghubungkan gejala dengan asuhan keperawatan.</p>
    <div class="row"><button class="btn" type="button" data-ke>Pilih topik</button><a class="btn ghost" href="${CFG.ATLAS}?v=${CFG.ATLAS_V}" target="_blank" rel="noopener">Buka atlas penuh</a></div></div>
    <div class="duo"><model-viewer data-mv="otot" auto-rotate rotation-per-second="14deg" camera-controls disable-zoom interaction-prompt="none" touch-action="pan-y" environment-image="neutral" exposure="1.05" shadow-intensity="0.5" camera-orbit="20deg 82deg auto" alt="Model 3D otot seluruh tubuh, berputar perlahan."></model-viewer><model-viewer data-mv="perempuan" auto-rotate rotation-per-second="-14deg" camera-controls disable-zoom interaction-prompt="none" touch-action="pan-y" environment-image="neutral" exposure="1.05" shadow-intensity="0.5" camera-orbit="-20deg 82deg auto" alt="Model 3D tubuh perempuan dengan organ terbuka, berputar perlahan."></model-viewer><span class="cap" style="left:18%">Otot</span><span class="cap" style="right:16%">Organ dalam</span></div></div>
   <div id="atlas-paket" class="row" style="justify-content:space-between"><h2>Sembilan topik atlas</h2><span class="mute small">Ketuk topik: model langsung tampil di penampil di bawah.</span></div>
   <div class="pkgs">${PD.ATLAS.map(a => `<button type="button" class="pkg" data-h="${a.hash}" aria-pressed="false"><span class="org">${ikonOrgan(PD.IKON_ATLAS[a.hash] || "paru")}</span><span class="stack" style="gap:2px"><b style="font-size:15px;line-height:1.3">${esc(a.nama)}</b><span class="mute small">Modul ${a.pertemuan.join(", ")} · Buka model ›</span></span></button>`).join("")}</div>
   <div class="card stack" id="penampil"><div class="row" style="justify-content:space-between"><h2 data-nm></h2><a class="btn line sm" data-penuh target="_blank" rel="noopener">${ik("luar", "width:16px;height:16px")}Layar penuh</a></div><p class="small" data-misi></p><div class="atlas-frame"><div class="st"><span class="memproses">Menyiapkan Atlas…</span></div></div></div>
  </section>`);
  $$("model-viewer", el).forEach(m => m.src = MODEL[m.dataset.mv]);
  let fr = null, kini = null;
  const buka = (hash, gulir) => {
    const a = PD.ATLAS.find(x => x.hash === hash) || PD.ATLAS[0]; kini = a.hash;
    $$(".pkg", el).forEach(b => b.setAttribute("aria-pressed", b.dataset.h === kini));
    $("[data-nm]", el).textContent = a.nama; $("[data-misi]", el).innerHTML = `<b>Misi 3D:</b> ${esc(a.misi)} <span class="mute">· Dipakai di Modul ${a.pertemuan.join(", ")}</span>`; $("[data-penuh]", el).href = atlasURL(kini);
    if (!fr) { fr = h(`<iframe title="Atlas 3D onkologi paliatif" allow="fullscreen"></iframe>`); fr.onload = () => { const s = $(".atlas-frame .st", el); if (s) s.remove(); if (koneksiCepat() && matchMedia("(pointer:fine)").matches) PD.ATLAS.forEach((a, i) => setTimeout(() => pramuatAtlas(a.hash), 2000 * (i + 1))); }; fr.src = atlasURL(kini, true); $(".atlas-frame", el).appendChild(fr); }
    else { try { fr.contentWindow.location.hash = kini; } catch { fr.src = atlasURL(kini, true); } }
    if (gulir) $("#penampil", el).scrollIntoView({ block: "start", behavior: reduksi ? "auto" : "smooth" });
  };
  el.addEventListener("click", e => { const b = e.target.closest(".pkg"); if (b) buka(b.dataset.h, true); if (e.target.closest("[data-ke]")) $("#atlas-paket", el).scrollIntoView({ behavior: reduksi ? "auto" : "smooth" }); });
  el.addEventListener("pointerover", e => { const b = e.target.closest(".pkg"); if (b) pramuatAtlas(b.dataset.h); });
  el.addEventListener("focusin", e => { const b = e.target.closest(".pkg"); if (b) pramuatAtlas(b.dataset.h); });
  el.addEventListener("touchstart", e => { const b = e.target.closest(".pkg"); if (b) pramuatAtlas(b.dataset.h); }, { passive: true });
  el._buka = paket => { if (paket) buka(paket, true); else if (!kini) buka(PD.ATLAS[0].hash, false); };
  PD.ATLAS.forEach((a, i) => i < 3 && pramuatAtlas(a.hash));
  return el;
}

/* ===================== RUANG DOSEN ===================== */
function vDosen() {
  const el = h(`<section class="stack-l"><div class="judul-hal" style="margin-bottom:0"><div><h1>Ruang dosen</h1><p class="mute">Buka atau tutup modul per kelas, kelola kuis kelompok, lihat rekap nilai per kelas, serta pantau progres, soal tersulit, pertanyaan anonim, dan umpan balik.</p></div><div class="row"><a class="btn ghost sm" href="#/kasus">Kunci pembahasan kasus</a><a class="btn ghost sm" href="#/bst">Rubrik bedside</a></div></div><div data-isi><p class="mute"><span class="memproses">Memuat data kelas…</span></p></div></section>`);
  const pa = panelAksesDosen(), pk = panelKuisDosen(), pr = panelRekapDosen();
  el.insertBefore(pa, $("[data-isi]", el)); el.insertBefore(pk, $("[data-isi]", el)); el.insertBefore(pr, $("[data-isi]", el)); bersihkan = () => pk._henti();
  const soalTeks = (no, id) => { const s = bankSoal(no).find(x => x.id === id); return s ? s.tanya : id; };
  let f = "Semua";
  apiCepat("dasbor", {}, d => {
    const isi = $("[data-isi]", el);
    const gambar = () => {
      const mhs = d.mahasiswa.filter(m => f === "Semua" || m.kelas === f);
      isi.innerHTML = `<div class="row"><div class="chips" role="group" aria-label="Saring kelas">${["Semua", "A", "B", "C", "D"].map(k => `<button class="chip" type="button" data-f="${k}" aria-pressed="${f === k}">${k === "Semua" ? "Semua kelas" : "Kelas " + kelasLabel(k)}</button>`).join("")}</div><span class="grow"></span>${d.urlSheet ? `<a class="btn sm" href="${esc(d.urlSheet)}" target="_blank" rel="noopener">${ik("luar", "width:16px;height:16px")}Buka spreadsheet nilai</a>` : ""}</div>
      <div class="skills" style="margin:16px 0"><div class="card"><span class="mute small">Mahasiswa terdaftar</span><p style="font-size:28px;font-weight:800">${mhs.length}</p></div><div class="card"><span class="mute small">Perlu diingatkan (&lt; 7 modul)</span><p style="font-size:28px;font-weight:800">${mhs.filter(m => m.selesai < 7).length}</p></div><div class="card"><span class="mute small">Pertanyaan anonim</span><p style="font-size:28px;font-weight:800">${d.pertanyaan.length}</p></div><div class="card"><span class="mute small">Umpan balik</span><p style="font-size:28px;font-weight:800">${d.umpanBalik.reduce((a, x) => a + x.n, 0)}</p></div></div>
      <div class="tbwrap"><table class="tb"><thead><tr><th>Nama</th><th>NIM</th><th>Kelas</th><th>Modul selesai</th><th>Rerata pre</th><th>Rerata post</th><th>Aktif terakhir</th></tr></thead><tbody>${mhs.length ? mhs.map(m => `<tr><td><b>${esc(m.nama)}</b></td><td class="num">${esc(m.nim)}</td><td>${esc(kelasLabel(m.kelas))}</td><td class="num">${m.selesai} / ${BELAJAR.length} ${m.selesai < 7 ? '<span class="tag">perlu diingatkan</span>' : ""}</td><td class="num">${m.rataPre ?? "–"}</td><td class="num">${m.rataPost ?? "–"}</td><td class="num">${esc(m.terakhir)}</td></tr>`).join("") : `<tr><td colspan="7" class="mute">Belum ada mahasiswa terdaftar${f === "Semua" ? "" : " di kelas ini"}.</td></tr>`}</tbody></table></div>
      <div class="mgrid dua" style="margin-top:20px">
       <section class="card stack"><h2>Soal paling banyak salah</h2>${d.soalSulit.length ? `<ol class="stack small" style="gap:8px">${d.soalSulit.map(s => `<li><b class="num">${s.persenSalah}%</b> · ${esc(soalTeks(s.pertemuan, s.id))} <span class="tag hijau">M${s.pertemuan}</span></li>`).join("")}</ol>` : '<p class="mute small">Muncul setelah minimal 3 mahasiswa menjawab soal yang sama.</p>'}</section>
       <section class="card stack"><h2>Pertanyaan anonim</h2>${d.pertanyaan.length ? `<ul class="stack small" style="gap:8px;list-style:none;padding:0">${d.pertanyaan.map(q => `<li style="background:var(--bg);border-radius:12px;padding:10px 12px"><span class="tag hijau">M${q.pertemuan}</span> ${esc(q.teks)} <span class="mute">· ${esc(q.waktu)}</span></li>`).join("")}</ul>` : '<p class="mute small">Belum ada pertanyaan.</p>'}</section></div>
      <section class="card stack" style="margin-top:20px"><h2>Umpan balik per modul</h2>${d.umpanBalik.length ? `<div class="grafik">${d.umpanBalik.sort((a, b) => a.pertemuan - b.pertemuan).map(u => `<div class="baris"><b>M${u.pertemuan}</b><div class="row" style="gap:8px;flex-wrap:nowrap"><div class="b post grow"><i style="width:${(u.rata / 3) * 100}%"></i></div><span class="small num" style="white-space:nowrap">${u.rata} / 3 · ${u.n} respons</span></div></div>`).join("")}</div>` : '<p class="mute small">Belum ada umpan balik.</p>'}</section>`;
    };
    isi.onclick = e => { const b = e.target.closest("[data-f]"); if (b) { f = b.dataset.f; gambar(); } };
    gambar();
  }).catch(e => $("[data-isi]", el).innerHTML = `<div class="note">${esc(pesanGalat(e))}</div>`);
  return el;
}

/* ===================== PRIVASI & KREDIT ===================== */
function vPrivasi() {
  return h(`<section class="stack-l" style="max-width:820px"><div class="judul-hal"><div><h1>Data dan privasi</h1><p class="mute">Disusun mengikuti prinsip data minimal UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.</p></div></div>
    <div class="card stack"><h2>Yang disimpan</h2><ul><li>Email akun Google (untuk masuk), nama, NIM, kelas, dan kelompok.</li><li>Nilai pre-test, post-test, kasus, dan progres belajar.</li><li>Refleksi, jejak pilihan kasus, dan checklist observer.</li><li>Pertanyaan anonim dan umpan balik disimpan <b>tanpa</b> identitas.</li></ul>
    <h2>Siapa yang bisa melihat</h2><p>Anda sendiri dan dosen pengampu. Data tersimpan di Google Sheets milik koordinator mata kuliah, tidak dibagikan ke pihak lain, dan dicadangkan berkala.</p>
    <h2>Yang tidak boleh ditulis</h2><p>Nama, nomor rekam medis, atau identitas pasien nyata. Isi kasus kelompok adalah adaptasi kasus klinik yang dianonimkan; jangan disalin atau dibagikan di luar kelas.</p></div>
    ${S.profil ? "" : `<a class="btn" href="./" style="width:max-content">Kembali ke halaman masuk</a>`}</section>`);
}
function vKredit() {
  return h(`<section class="stack-l" style="max-width:820px"><div class="judul-hal"><div><h1>Kredit aset dan rujukan</h1><p class="mute">Aset memakai lisensi terbuka dengan atribusi.</p></div></div>
    <div class="card stack small"><p><b>Model 3D organ</b>: NIH 3D / Human Reference Atlas (CC BY 4.0). <b>Tumor nyata</b>: The Cancer Imaging Archive (NSCLC-Radiogenomics, CPTAC-PDA, CRLM, Spine-Mets-CT-SEG), data de-identifikasi CC BY 4.0. <b>Tekstur permukaan</b> model: Meshy AI, diolah oleh pengajar. Atribusi per model tercantum di dalam Atlas 3D.</p>
    <p><b>Ilustrasi</b> Pelita (kamar rawat, sampul modul, ikon organ, alur bedside): dibuat untuk mata kuliah ini oleh pengajar. <b>Penampil 3D</b>: three.js (MIT) dan model-viewer (Apache-2.0). <b>Huruf</b>: Plus Jakarta Sans (SIL OFL).</p></div>
    <div class="card stack small"><h2>Dasar pilihan desain</h2><ol class="stack" style="gap:6px"><li>Nylén-Eriksen, M., dkk. (2025). Game-thinking; utilizing serious games and gamification in nursing education. <i>BMC Medical Education, 25</i>, 140. <a href="https://doi.org/10.1186/s12909-024-06531-7" target="_blank" rel="noopener">doi</a></li><li>Almeida, C., dkk. (2023). Negative effects of gamification in education software. <a href="https://arxiv.org/abs/2305.08346" target="_blank" rel="noopener">arXiv:2305.08346</a></li><li>Liu, K., dkk. (2023). Effectiveness of virtual reality in nursing education. <i>BMC Medical Education, 23</i>, 710. <a href="https://doi.org/10.1186/s12909-023-04662-x" target="_blank" rel="noopener">doi</a></li>${PD.RUJUKAN_BST.map(r => `<li>${esc(r.teks)} <a href="${esc(r.url)}" target="_blank" rel="noopener">doi</a></li>`).join("")}</ol></div></section>`);
}

/* ===================== MULAI ===================== */
(async function mulai() {
  if (location.hash === "#/privasi" && !ss.get("kep503:sesi")) { tampil("shell"); $("#side").hidden = true; $(".top").hidden = true; $("#utama").replaceChildren(vPrivasi()); return; }
  if (ss.get("kep503:sesi")) {
    let simpan = null; try { simpan = JSON.parse(ss.get("kep503:profil") || "null"); } catch {}
    if (simpan && simpan.profil) {
      // Sesi tab ini sudah pernah diverifikasi: tampilkan langsung, periksa ulang ke server di latar.
      S.profil = simpan.profil; S.bukaSemua = !!simpan.bukaSemua; bukaAplikasi();
      api("sesi").then(r => { if (!r || !r.profil) return keluar("Sesi Anda berakhir. Silakan masuk kembali."); const beda = JSON.stringify(r.profil) !== JSON.stringify(S.profil) || !!r.bukaSemua !== S.bukaSemua; S.profil = r.profil; S.bukaSemua = !!r.bukaSemua; simpanProfil(); if (beda) { bangunKerangka(); rute(); } })
        .catch(e => { if (!/Sesi berakhir/i.test(pesanGalat(e))) return; keluar("Sesi Anda berakhir. Silakan masuk kembali."); });
      return;
    }
    try { const r = await api("sesi"); r.sesi = ss.get("kep503:sesi"); masuk(r); return; } catch { ss.del("kep503:sesi"); }
  }
  tampilMasuk();
})();
})();
