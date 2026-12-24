import { sb, S, D, savePref, myUnit, myTeam, approved, byId, loadAll, loadProfile, expTxt, bridgeUnits, scopes } from "./store.js";
import { viewAuth, viewApply, viewPending, viewHome, ilceOptions } from "./views-public.js";
import { viewApp, vCandidates, vProjectForm, F } from "./views-app.js";
import { viewSupport, viewKvkk, PLAN, E } from "./views-destek.js";
import { reportText, inviteText, reportRows, scriptText, mailKey } from "./views-il.js";
import { viewTools, viewStatus, updateTools, loadResources, A } from "./views-arac.js";
import { loadPublicEvents, loadShowcase } from "./store.js";
import { viewShowcase, V } from "./views-vitrin.js";
import { procClick, procChange, submitProject, submitEvent, submitRequest, submitSource, submitSettings, saveKey } from "./proc-actions.js";
import { M, newDraft, longTxt } from "./views-meet.js";
import { meetClick, meetDraftInput, submitMeeting } from "./meet-actions.js";
import { nextBridgeMeeting, finalSlot } from "./store.js";
import { viewVerify, mailText, mailHref } from "./views-verify.js";
import { checkField, checkForm, onFieldInput, validated, normTel } from "./validate.js";

const root = document.getElementById("app"), startHash = location.hash;
let authMode = "login", authMsg = "", applied = false, verifyMail = null, sheet = null, edit = null, kvkkSent = false, applyCode = "", status = null, recovering = false, firstPaint = true;

function toast(msg, bad = false) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.className = "toast on" + (bad ? " bad" : "");
  clearTimeout(t._t); t._t = setTimeout(() => t.className = "toast", 2600);
}
// Kendi uyarılarımız olduğu gibi, teknik hatalar anlaşılır Türkçeyle gösterilir
const fail = e => {
  console.error(e); const m = String(e?.message || "");
  const ours = e?.code === "P0001" || (e instanceof Error && !e.code && !(e instanceof TypeError) && !/fetch|network/i.test(m));
  toast(/fetch|network|load failed/i.test(m) ? "Bağlantı kurulamadı. İnternetinizi kontrol edin." : ours && m ? m
    : e?.code === "42501" ? "Bu işlem için yetkiniz yok ya da kayıt görev alanınızın dışında." : "İşlem şu an tamamlanamadı. Sayfayı yenileyip tekrar deneyin.", true);
};

const PAGES = { "#vitrin": "Projeler", "#araclar": "Proje araçları", "#destek": "Destek", "#dogrulama": "ESEP rehberi", "#durum": "Başvuru durumu", "#kvkk": "Kişisel veriler", "#giris": "Temsilci girişi" };
const pageTitle = () => { const h = location.hash, app = document.querySelector(".app .page-head :is(h1, h2)")?.textContent;
  const t = app || (h.startsWith("#basvuru") ? "Başvuru" : PAGES[h]); return `${t ? t + " · " : ""}Destek Köprüsü · eTwinning Ankara`; };
function render() {
  const keepFocus = document.activeElement?.id;
  const pos = document.activeElement?.selectionStart;
  if (recovering) root.innerHTML = viewAuth("newpass");
  else if (location.hash === "#dogrulama") root.innerHTML = viewVerify(verifyMail);
  else if (location.hash.startsWith("#basvuru")) root.innerHTML = viewApply(applied, location.hash === "#basvuru-kurucu", applyCode);
  else if (location.hash === "#anasayfa") root.innerHTML = viewHome(); // giriş yapmış temsilci de görebilsin
  else if (location.hash === "#destek") root.innerHTML = viewSupport();
  else if (location.hash === "#vitrin") root.innerHTML = viewShowcase();
  else if (location.hash === "#araclar") { root.innerHTML = viewTools(); updateTools(); }
  else if (location.hash === "#durum") root.innerHTML = viewStatus(status);
  else if (location.hash === "#kvkk") root.innerHTML = viewKvkk(kvkkSent);
  else if (!D.session && location.hash !== "#giris" && !authMsg) root.innerHTML = viewHome();
  else if (!D.session) root.innerHTML = viewAuth(authMode, authMsg);
  else if (!approved()) root.innerHTML = viewPending();
  else if (!D.loaded) root.innerHTML = `<div class="loading" role="status">Köprü açılıyor…</div>`;
  else {
    root.innerHTML = viewApp() + (sheet ? `<div class="scrim" data-close>${vCandidates(sheet)}</div>` : "") + (edit ? `<div class="scrim" data-close>${vProjectForm(edit)}</div>` : "");
  }
  document.title = pageTitle();
  document.body.classList.toggle("animate", firstPaint && D.loaded);
  if (D.loaded) firstPaint = false;
  if (keepFocus && document.getElementById(keepFocus)) {
    const el = document.getElementById(keepFocus); el.focus();
    if (pos != null && el.setSelectionRange) try { el.setSelectionRange(pos, pos); } catch { /* bazı alanlar desteklemez */ }
  }
  savePref();
}

async function refresh() {
  await loadProfile();
  if (approved()) { try { await loadAll(); } catch (e) { fail(e); } }
  if (!S.unit && D.profile?.birim) { S.unit = D.profile.birim; if (D.profile.rol === "koordinator") S.tab = "il"; }
  render();
}

sb.auth.onAuthStateChange((event, session) => {
  if (event === "PASSWORD_RECOVERY") { recovering = true; D.session = session; setTimeout(refresh, 0); return; }
  if (event === "INITIAL_SESSION") return;
  const changed = (session?.user.id || null) !== (D.session?.user.id || null);
  D.session = session;
  if (changed) { D.loaded = false; setTimeout(refresh, 0); }
});
// Telefonda başvuru ya da doğrulama seçilince doğrudan forma in
const toForm = () => window.scrollTo({ top: 0 });
// Eksik ya da yanlış yazılmış adres: ana sayfa açılır, ziyaretçiye söylenir
const checkHash = () => { const h = location.hash; if (h.length > 1 && !/[=&]/.test(h) && !PAGES[h] && h !== "#anasayfa" && !h.startsWith("#basvuru")) toast("Bu adreste bir sayfa bulamadık, ana sayfayı açtık.", true); };
window.addEventListener("hashchange", () => { applied = false; verifyMail = null; kvkkSent = false; status = null; authMsg = ""; sheet = edit = null; render(); toForm(); pageEvents(); checkHash(); });
async function pageEvents() {
  if (V.list === null || location.hash === "#vitrin") {
    try { V.list = await loadShowcase(); } catch { V.list = V.list || []; }
    if (location.hash === "#vitrin" || location.hash.startsWith("#basvuru-proje-") || location.hash === "#anasayfa" || (!D.session && !location.hash)) render();
  }
  if (location.hash === "#araclar" && A.kaynak === null) {
    try { await loadResources(); } catch { A.kaynak = []; }
    render();
  }
  if (location.hash !== "#destek") return;
  try { E.list = await loadPublicEvents(); } catch { E.list = []; }
  render();
}

// ---------- olaylar ----------
document.addEventListener("click", async e => {
  if (e.target.classList?.contains("scrim")) { sheet = edit = null; M.open = false; render(); return; }
  const t = e.target.closest("button,a,[data-unit]");
  if (!t) return;
  const d = t.dataset;
  try {
    if (approved() && await meetClick(d, toast)) { render(); return; }
    if (d.founderWa || t.closest("[data-founder-wa]")) {
      const id = t.closest("[data-founder-wa]").dataset.founderWa; // WhatsApp yeni sekmede açılır; davet işaretlenir
      await procClick({ founder: id, v: "davet" }, toast); render(); return;
    }
    if (approved() && await procClick(d, toast)) { render(); return; }
    if (d.close !== undefined) { sheet = edit = null; render(); }
    else if (d.edit) { edit = d.edit; render(); }
    else if (d.auth) { authMode = d.auth; authMsg = ""; render(); }
    else if (d.nav === "logout") { await sb.auth.signOut(); authMode = "login"; location.hash = ""; }
    else if (d.nav === "reload") refresh();
    else if (d.nav === "apply-again") { applied = false; render(); }
    else if (d.nav === "home") { e.preventDefault(); location.hash = "anasayfa"; render(); window.scrollTo({ top: 0 }); }
    else if (d.skip !== undefined) { e.preventDefault(); document.getElementById("icerik")?.focus(); }
    else if (d.tab) {
      const fromTodo = !!t.closest(".todo, .side-nav, .bottom-nav"); S.tab = d.tab; render();
      if (fromTodo) { const c = document.getElementById("icerik"); (document.querySelector(".page-head") || c)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); c?.focus({ preventScroll: true }); }
    }
    else if (d.seg) { S[d.seg] = d.v; render(); }
    else if (d.jump) {
      const el = document.getElementById(d.jump), h = el?.matches("h2,h3") ? el : el?.querySelector("h2,h3");
      el?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    }
    else if (d.unit && approved()) { S.unit = d.unit; render(); }
    else if (d.goto === "toplanti") { e.preventDefault(); S.tab = "toplanti"; render(); }
    else if (d.goto === "toplanti-yeni") { e.preventDefault(); S.tab = "toplanti"; M.draft = M.draft || newDraft(); M.open = true; render(); }
    else if (d.goto === "adaylar") { F.pot = true; S.kapsam = scopes().at(-1)[0]; S.tab = "projeler"; render(); document.getElementById("katilimcilar")?.scrollIntoView(); }
    else if (d.goto === "potansiyel") { e.preventDefault(); F.pot = true; S.tab = "projeler"; render(); document.getElementById("katilimcilar")?.scrollIntoView(); }
    else if (d.cand) { sheet = d.cand; render(); }
    else if (d.match) await toggleMatch(d.project, d.match);
    else if (d.team) await toggleTeam(d.team);
    else if (d.approve) {
      const { error } = await sb.from("people").update({ onayli: true, basvuru_durum: "yeni", ilk_temas_at: byId(d.approve).ilk_temas_at || new Date().toISOString() }).eq("id", d.approve); if (error) throw error;
      Object.assign(byId(d.approve), { onayli: true, basvuru_durum: "yeni", ilk_temas_at: byId(d.approve).ilk_temas_at || new Date().toISOString() }); const a = byId(d.approve), pr = a.istenen_proje && (byId(a.istenen_proje) || (V.list || []).find(x => x.id === a.istenen_proje));
      if (pr && a.tur === "katilimci" && !D.matches.some(m => m.project_id === pr.id && m.person_id === a.id)) {
        await toggleMatch(pr.id, a.id); toast("Onaylandı ve seçtiği projeye önerildi");
      } else { toast("Başvuru onaylandı, listelere eklendi"); render(); }
    } else if (d.delete) {
      if (d.teyit === "0" && !confirm("Bu talep başvuru koduyla doğrulanmadı. Öğretmeni kayıtlı numarasından arayıp talebin ona ait olduğunu teyit ettiniz mi?")) return;
      if (!confirm("Bu kayıt kalıcı olarak silinecek. Emin misiniz?")) return;
      const { error } = await sb.from("people").delete().eq("id", d.delete); if (error) throw error;
      D.people = D.people.filter(p => p.id !== d.delete); D.matches = D.matches.filter(m => m.person_id !== d.delete && m.project_id !== d.delete); D.team = D.team.filter(x => x.person_id !== d.delete); toast("Kayıt silindi"); render();
    } else if (d.act === "copy") copyTeam();
    else if (d.act === "csv") downloadCsv();
    else if (d.act === "report") { await navigator.clipboard.writeText(reportText()); toast("Rapor kopyalandı"); }
    else if (d.act === "invite") { await navigator.clipboard.writeText(inviteText()); toast("Davet metni kopyalandı"); }
    else if (d.act === "reportcsv") saveCsv(reportRows(), "kopru-durumu.csv");
    else if (d.act === "print") printOnly(d.what);
    else if (d.act === "copyad") { await navigator.clipboard.writeText(document.getElementById("ilanOut").value); toast("İlan kopyalandı"); }
    else if (d.act === "copycode") { await navigator.clipboard.writeText(applyCode); toast("Kod kopyalandı"); }
    else if (d.act === "copyscript") { await saveKey(mailKey()); await navigator.clipboard.writeText(scriptText()); toast("Kod kopyalandı"); }
    else if (d.act === "copyplan") { await navigator.clipboard.writeText(PLAN); toast("Şablon kopyalandı"); }
    else if (d.act === "saveplan") save("\ufeff" + PLAN, "etwinning-proje-plani.txt", "text/plain");
    else if (d.act === "copymail") { await navigator.clipboard.writeText(verifyMail?.body || ""); toast("E-posta metni kopyalandı"); }
    else if (d.nav === "verify-again") { verifyMail = null; render(); }
    else if (d.act === "copylink") { e.preventDefault(); await navigator.clipboard.writeText(t.textContent); toast("Başvuru bağlantısı kopyalandı"); }
  } catch (err) { fail(err); }
});

document.addEventListener("keydown", e => {
  if ((e.key === "Enter" || e.key === " ") && e.target.dataset?.unit) { e.preventDefault(); e.target.click(); }
  if (e.key === "Escape" && (sheet || edit || M.open)) { sheet = edit = null; M.open = false; render(); }
});

document.addEventListener("change", async e => {
  const t = e.target;
  try {
    if (t.dataset.draft) { if (meetDraftInput(t)) render(); return; }
    if (approved() && await procChange(t, toast)) { render(); return; }
    if (t.name === "il" && t.tagName === "SELECT" && t.form.elements.ilce) { const c = t.form.elements.ilce; c.innerHTML = ilceOptions(t.value); c.classList.remove("valid"); return; }
    if (t.form?.id === "ilanForm" || t.form?.id === "qlForm") updateTools(t.form.id);
    else if (t.id === "izinDil") updateTools("izin");
    else if (t.id === "vKademe") { V.kademe = t.value; render(); }
    else if (t.id === "vTema") { V.tema = t.value; render(); }
    else if (t.id === "vBos") { V.bos = t.checked; render(); }
    else if (t.id === "unit") { S.unit = t.value; render(); }
    else if (t.id === "brans") { F.brans = t.value; render(); }
    else if (t.id === "pot") { F.pot = t.checked; render(); }
    else if (t.id === "showTel") { S.showTel = t.checked; render(); }
    else if (t.name === "tur" && t.form?.id === "applyForm") {
      t.form.classList.toggle("is-founder", t.value === "kurucu");
      t.form.querySelectorAll("[data-founder-required]").forEach(el => { if (t.value !== "kurucu") checkField(el); });
    } else if (validated(t.form) && t.tagName === "SELECT") { checkField(t); }
    else if (t.id === "meeting") {
      const v = t.value ? new Date(t.value).toISOString() : null;
      const { error } = await sb.from("profiles").update({ toplanti: v }).eq("user_id", D.session.user.id); if (error) throw error;
      D.profile.toplanti = v; toast("Toplantı zamanı kaydedildi");
    } else if (t.dataset.role) {
      const { error } = await sb.from("profiles").update({ rol: t.value }).eq("user_id", t.dataset.role); if (error) throw error;
      D.profiles.find(p => p.user_id === t.dataset.role).rol = t.value; toast("Durum güncellendi"); render();
    }
  } catch (err) { fail(err); }
});

document.addEventListener("focusout", e => {
  const t = e.target;
  if (validated(t.form) && t.name && t.type !== "radio" && (t.value || t.getAttribute("aria-invalid"))) checkField(t);
});

let qTimer;
document.addEventListener("input", e => {
  if (validated(e.target.form)) { onFieldInput(e.target); return; }
  if (e.target.dataset.draft) { meetDraftInput(e.target); return; }
  if (e.target.form?.id === "ilanForm") { updateTools("ilanForm"); return; }
  if (/^izin/.test(e.target.id)) { updateTools("izin"); return; }
  if (e.target.id === "q") { F.q = e.target.value; clearTimeout(qTimer); qTimer = setTimeout(render, 180); }
});

document.addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.target, btn = form.querySelector("[type=submit]");
  if (validated(form) && !checkForm(form)) return;
  const f = Object.fromEntries(new FormData(form).entries());
  btn.disabled = true;
  try {
    if (form.id === "authForm") await submitAuth(form.dataset.mode, f);
    else if (form.id === "applyForm") await submitApply(f);
    else if (form.id === "projectForm") { await submitProject(form.dataset.id, f); edit = null; toast("Proje kaydedildi"); render(); }
    else if (form.id === "eventForm") { await submitEvent(f); toast("Etkinlik takvime eklendi"); render(); }
    else if (form.id === "sourceForm") { await submitSource(f); A.kaynak = null; toast("Kaynak eklendi"); render(); }
    else if (form.id === "settingsForm") { await submitSettings(f); toast("Bildirim ayarı kaydedildi"); render(); }
    else if (form.id === "durumForm") {
      const { data, error } = await sb.rpc("basvuru_durumu", { kod: f.kod.replace(/[^A-Za-z0-9]/g, "").toUpperCase(), son4: f.son4.trim() }); if (error) throw error;
      status = data?.[0] || {}; render();
    }
    else if (form.id === "kvkkForm") { await submitRequest(f); kvkkSent = true; render(); document.getElementById("talT")?.scrollIntoView(); }
    else if (form.id === "verifyForm") { verifyMail = mailText(f); location.href = mailHref(verifyMail); render(); toForm(); }
    else if (form.id === "meetForm") { await submitMeeting(); toast("Oylama başlatıldı. Temsilciler artık saat seçebilir"); render(); }
  } catch (err) { fail(err); }
  finally { if (btn.isConnected) btn.disabled = false; }
});

// ---------- işlemler ----------
async function submitAuth(mode, f) {
  if (mode === "newpass") {
    const { error } = await sb.auth.updateUser({ password: f.password }); if (error) throw new Error(authError(error));
    recovering = false; toast("Şifreniz değişti"); location.hash = ""; await refresh(); return;
  }
  const email = f.email.trim().toLowerCase();
  if (mode === "forgot") {
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }); if (error) throw new Error(authError(error));
    authMode = "login"; authMsg = "Bu adresle bir hesap varsa şifre yenileme bağlantısı gönderildi. Gelen kutunuzu ve gereksiz klasörünü kontrol edin."; render(); return;
  }
  if (mode === "signup") {
    const { data, error } = await sb.auth.signUp({ email, password: f.password, options: { data: { ad: f.ad.trim(), birim: f.birim }, emailRedirectTo: location.origin + location.pathname } });
    if (error) throw new Error(authError(error));
    if (!data.session) { authMode = "login"; authMsg = "Hesabınız oluşturuldu. E-postanıza gelen bağlantıyla adresinizi doğrulayıp giriş yapın."; render(); }
  } else {
    const { error } = await sb.auth.signInWithPassword({ email, password: f.password });
    if (error) throw new Error(authError(error));
  }
}
function authError(err) {
  const m = err.message || "";
  if (/invalid login/i.test(m)) return "E-posta ya da şifre hatalı.";
  if (/already registered/i.test(m)) return "Bu e-postayla zaten bir hesap var. Giriş yapın.";
  if (/not confirmed/i.test(m)) return "E-posta adresiniz henüz doğrulanmamış. Gelen kutunuzu kontrol edin.";
  if (/not authorized/i.test(m)) return "Bu adrese şu an e-posta gönderilemiyor. Lütfen site yöneticisine haber verin.";
  if (/different from the old/i.test(m)) return "Yeni şifre eskisinden farklı olmalı.";
  if (/rate limit/i.test(m)) return "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar deneyin.";
  return /fetch|network/i.test(m) ? m : "İşlem şu an tamamlanamadı. Biraz sonra tekrar deneyin.";
}

async function submitApply(f) {
  const founder = f.tur === "kurucu";
  const row = {
    tur: f.tur, kademe: f.kademe, il: f.il, ilce: f.ilce, ad: f.ad.trim(), tel: normTel(f.tel), eposta: f.eposta.trim().toLowerCase(), esep: f.esep,
    aydinlatma: !!f.aydinlatma, riza: !!f.riza, ek_alan: f.ek_alan || "", okul: f.okul.trim(), brans: f.brans.trim(), deneyim: +f.deneyim,
    ...(founder ? { tema: f.tema || null, konu: f.konu.trim() || null, kurucu_once: !!f.kurucu_once, ortak: f.ortak.trim() || null, ortak_durum: f.ortak_durum,
      yas_grubu: f.yas_grubu, proje_dili: f.proje_dili, baslangic: f.baslangic || null, kontenjan: +f.kontenjan, vitrin: !!f.vitrin } : { istenen_proje: f.istenen || null }),
  };
  if (founder && !row.konu) throw new Error("Proje konusunu yazın.");
  const { data: kod, error } = await sb.rpc("basvuru_gonder", { v: row });
  if (error) throw error;
  applyCode = kod; applied = true; render(); window.scrollTo({ top: 0 });
}

async function toggleTeam(id) {
  const uid = D.session.user.id;
  const has = D.team.some(t => t.owner === uid && t.person_id === id);
  if (has) {
    const { error } = await sb.from("team").delete().match({ owner: uid, person_id: id }); if (error) throw error;
    D.team = D.team.filter(t => !(t.owner === uid && t.person_id === id)); toast("Ekipten çıkarıldı");
  } else {
    const { error } = await sb.from("team").insert({ owner: uid, person_id: id }); if (error) throw error;
    D.team.push({ owner: uid, person_id: id }); toast("Mentör ekibinize eklendi");
  }
  render();
}

async function toggleMatch(pid, id) {
  const has = D.matches.some(m => m.project_id === pid && m.person_id === id);
  if (has) {
    const { error } = await sb.from("matches").delete().match({ project_id: pid, person_id: id }); if (error) throw error;
    D.matches = D.matches.filter(m => !(m.project_id === pid && m.person_id === id));
  } else {
    const row = { project_id: pid, person_id: id, by_user: D.session.user.id, durum: "onerildi" };
    const { error } = await sb.from("matches").insert(row); if (error) throw error;
    D.matches.push(row);
  }
  render();
}

function teamText() {
  const u = myUnit(), team = myTeam();
  const part = k => team.filter(p => p.kademe === k).map((p, i) => `${i + 1}. ${p.ad} – ${p.okul} (${p.ilce})${p.tur === "kurucu" ? " [kurucu]" : ""}`).join("\n") || "-";
  const nm = u.bridge !== null ? nextBridgeMeeting(u.bridge) : null;
  const when = nm ? longTxt(finalSlot(nm).starts_at) : "belirlenecek";
  return `*${u.key} Mentör Ekibi*\nKöprü: ${bridgeUnits(u).map(b => b.key).join(" + ")}\nToplantı: ${when}\n\n*Ortaokul*\n${part("Ortaokul")}\n\n*Lise*\n${part("Lise")}`;
}
async function copyTeam() {
  try { await navigator.clipboard.writeText(teamText()); toast("Ekip listesi kopyalandı"); }
  catch { prompt("Listeyi kopyalayın:", teamText()); }
}
function downloadCsv() {
  const head = ["Ad Soyad", "Rol", "Kademe", "İl", "İlçe", "Okul", "Branş / Proje", "Deneyim", "Telefon"];
  const rows = myTeam().map(p => [p.ad, p.tur === "kurucu" ? "Kurucu" : "Öğretmen", p.kademe, p.il, p.ilce, p.okul, p.konu || p.brans, expTxt(p.deneyim), p.tel]);
  saveCsv([head, ...rows], `mentor-ekibi-${myUnit().key.replace(/\s+/g, "")}.csv`);
}
function saveCsv(all, name) {
  const txt = "\ufeff" + all.map(r => r.map(x => { let v = String(x ?? ""); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; }).join(";")).join("\n");
  save(txt, name, "text/csv");
}
// Yalnızca seçilen afişi A4 olarak yazdırır
function printOnly(what) {
  const el = document.querySelector(`[data-print="${what}"]`), sec = el.closest("section");
  document.body.classList.add("print-one"); el.classList.add("print-me"); sec.classList.add("print-sec");
  window.print();
  document.body.classList.remove("print-one"); el.classList.remove("print-me"); sec.classList.remove("print-sec");
}
function save(txt, name, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([txt], { type: `${type};charset=utf-8` }));
  a.download = name; a.click();
}

// Bağlantı çok yavaşsa sayfa beklemede kalmaz; oturum gelince panel kendiliğinden açılır
const { data } = await Promise.race([sb.auth.getSession().catch(() => ({ data: {} })), new Promise(r => setTimeout(r, 6000, { data: {} }))]);
D.session = data?.session || null;
if (/error_code=|error_description=/.test(startHash)) { authMsg = "Bağlantının süresi dolmuş ya da daha önce kullanılmış. Yeni bir bağlantı isteyin."; authMode = "forgot"; }
await refresh();
pageEvents();
checkHash();
