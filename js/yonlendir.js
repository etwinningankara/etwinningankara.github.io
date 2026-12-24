// /vitrin ya da /basvuru yazanı /#vitrin, /#basvuru adresine götürür
const sayfa = location.pathname.replace(/^\/+|\/+$/g, "").toLowerCase();
if (["anasayfa", "vitrin", "basvuru", "basvuru-kurucu", "araclar", "destek", "dogrulama", "durum", "kvkk", "giris"].includes(sayfa)) location.replace("/#" + sayfa);
