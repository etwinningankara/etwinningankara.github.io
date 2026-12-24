// Form doğrulama: her alan için anlaşılır Türkçe uyarı, alanın hemen altında
const digits = v => String(v || "").replace(/\D/g, "");
export const normTel = v => {
  let d = digits(v);
  if (d.length === 12 && d.startsWith("90")) d = d.slice(2);
  if (d.length === 10) d = "0" + d;
  return d;
};
// 05xx xxx xx xx biçiminde yazar
export function formatTel(el) {
  let d = digits(el.value);
  if (d.startsWith("90") && d.length > 11) d = d.slice(2);
  if (d.startsWith("5")) d = "0" + d;
  d = d.slice(0, 11);
  const parts = [d.slice(0, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)].filter(Boolean);
  const next = parts.join(" ");
  if (next !== el.value) el.value = next;
}

const isFounder = form => form.querySelector('[name="tur"]:checked')?.value === "kurucu";
// Herkese açık görünebilecek metinlerde telefon ya da e-posta olmamalı
const CONTACT = /@|(^|\D)(\+?90|0)?[ .-]?5\d{2}[ .-]?\d{3}[ .-]?\d{2}[ .-]?\d{2}(\D|$)/;
const PUBLIC_MSG = "Bu metin herkese açık vitrinde görünebilir. Telefon ve e-postayı çıkarın.";

function message(el) {
  const form = el.form, v = el.type === "checkbox" ? el.checked : el.value.trim();
  if (["konu", "vitrin_baslik", "vitrin_metin"].includes(el.name) && CONTACT.test(v)) return PUBLIC_MSG;
  if (form.id === "projectForm") return el.name === "konu" && v && v.length < 10 ? "Projenin konusunu biraz daha açık yazın." : "";
  if (el.hasAttribute("data-founder-required") && form.id === "applyForm" && !isFounder(form)) return "";
  switch (el.name) {
    case "ad":
      if (v.length < 3) return "Adınızı ve soyadınızı yazın.";
      if (!/\S+\s+\S+/.test(v)) return "Soyadınızı da yazın.";
      if (v.length > 80) return "Ad soyad en fazla 80 karakter olabilir.";
      return "";
    case "tel": {
      const d = normTel(v);
      if (!v) return "Telefon numaranızı yazın.";
      return /^05\d{9}$/.test(d) ? "" : "Cep telefonunu 05xx xxx xx xx biçiminde yazın.";
    }
    case "il": return v.length >= 2 ? "" : "İl adını yazın.";
    case "ilce": return v ? "" : "İlçenizi listeden seçin.";
    case "okul": return v.length >= 3 ? "" : "Okulunuzun adını yazın.";
    case "brans": return v.length >= 2 ? "" : "Branşınızı yazın.";
    case "esep": return v ? "" : "ESEP üyelik durumunuzu seçin.";
    case "tema": return v ? "" : "Projenizin temasını seçin.";
    case "konu":
      if (!v) return "Projenizin konusunu yazın.";
      return v.length >= 20 ? "" : `Projenizi biraz daha anlatın (en az 20 karakter, şu an ${v.length}).`;
    case "aydinlatma": return v ? "" : "Aydınlatma metnini okuduğunuzu işaretleyin.";
    case "riza": return v ? "" : "Başvurunuzu temsilcilere iletebilmemiz için bu onay gerekli.";
    case "kod": { const n = v.replace(/[^A-Za-z0-9]/g, "").length;
      if (!v) return form.id === "durumForm" ? "Başvuru kodunuzu yazın." : "";
      return n === 8 ? "" : "Başvuru kodu 8 harf ve rakamdan oluşur (örnek: ABCD-2345)."; }
    case "son4": return /^\d{4}$/.test(v) ? "" : "Telefonunuzun son dört rakamını yazın.";
    case "eposta": case "email":
      if (!v) return "E-posta adresinizi yazın.";
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Geçerli bir e-posta adresi yazın (örnek: ad@okul.k12.tr).";
    case "password":
      if (!v) return "Şifrenizi yazın.";
      return v.length >= 8 ? "" : `Şifre en az 8 karakter olmalı (şu an ${v.length}).`;
    case "birim": return v ? "" : "Temsilciliğinizi seçin.";
    case "okulid": return !v || /^[A-Za-z0-9-]{3,20}$/.test(v) ? "" : "Okul ID yalnızca rakam ve harften oluşur. Bilmiyorsanız boş bırakın.";
    case "dogrulanacak": return v.length >= 3 ? "" : "Doğrulanacak okulun adını yazın.";
    default: return "";
  }
}

// Bir alanı denetler ve uyarıyı gösterir; geçerliyse true döner
export function checkField(el) {
  if (!el?.name || !el.form) return true;
  const msg = message(el);
  const id = `err-${el.form.id}-${el.name}`;
  let box = document.getElementById(id);
  if (msg) {
    if (!box) {
      box = document.createElement("small");
      box.id = id; box.className = "err";
      (el.type === "checkbox" ? el.closest("label") : el).insertAdjacentElement("afterend", box);
    }
    box.textContent = msg;
    el.setAttribute("aria-invalid", "true");
    el.setAttribute("aria-describedby", id);
  } else {
    box?.remove();
    el.removeAttribute("aria-invalid");
    el.removeAttribute("aria-describedby");
  }
  el.classList.toggle("valid", !msg && el.type !== "checkbox" && !!el.value.trim());
  return !msg;
}

// Tüm formu denetler, ilk hatalı alana odaklanır
export function checkForm(form) {
  const fields = [...form.elements].filter(el => el.name && el.type !== "radio" && el.type !== "submit");
  const bad = fields.filter(el => !checkField(el));
  let sum = form.querySelector(".form-err");
  if (bad.length) {
    if (!sum) { sum = document.createElement("p"); sum.className = "form-err"; sum.setAttribute("role", "alert"); form.prepend(sum); }
    sum.textContent = bad.length === 1 ? "Bir alanı düzeltmeniz gerekiyor." : `${bad.length} alanı düzeltmeniz gerekiyor.`;
    bad[0].focus();
    return false;
  }
  sum?.remove();
  return true;
}

// Yazarken: hatalı alan düzelince uyarı hemen kalkar
export function onFieldInput(el) {
  if (el.name === "tel") formatTel(el);
  if (el.name === "konu") {
    const c = el.form.querySelector('[data-count="konu"]');
    if (c) c.textContent = `${el.value.length} / 1500`;
  }
  if (el.getAttribute("aria-invalid") === "true" || el.classList.contains("valid")) checkField(el);
}

export const validated = form => form && ["applyForm", "authForm", "verifyForm", "kvkkForm", "projectForm", "durumForm"].includes(form.id);
