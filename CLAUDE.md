# Destek Köprüsü · eTwinning Ankara

Proje kuran öğretmenlerle projeye katılmak isteyen öğretmenleri buluşturan site (etwinningankara.github.io). Ankara, Kırşehir ve Artvin'i kapsar. Arayüz dili Türkçedir.

> Bu depo herkese açıktır. Bu dosya dahil hiçbir dosyaya gizli anahtar, kişisel veri veya güvenlik açığı ayrıntısı yazma.

## Yapı

- Derleme adımı yoktur: düz HTML, CSS ve JavaScript modülleri GitHub Pages'ten yayımlanır.
- `js/config.js`: köprüler, ilçeler, temalar, aşamalar. `js/store.js`: veri ve görev alanı. `js/main.js`: olaylar ve yönlendirme. `js/views-*.js`: ekranlar.
- Stiller `styles.css` ve `styles-app.css` içindedir.
- Veritabanı ve kimlik doğrulama Supabase'dedir. SQL dosyaları depoya eklenmez.
- `index.html` içindeki güvenlik kuralı (CSP) dış kaynakları ve satır içi betikleri engeller. Kütüphane ve yazı tipleri depoda tutulur; CSP onaysız gevşetilmez.
- Yerelde açmak için: `python3 -m http.server`. Yerel sürüm de canlı veritabanına bağlanır.

## Çalışma düzeni

1. **İncele:** Görevle ilgili kodu oku. Belgeyle kod çelişirse kodu esas al ve bildir. Eskimiş veya çelişen kuralları listele, onaysız silme.
2. **Planla:** Kısa bir plan sun ve onay bekle. Yazım hatası gibi küçük işlerde doğrudan başla. "Yalnızca incele" denirse dosya değiştirme.
3. **Uygula:** Çalışan özellikleri ve tasarım bütünlüğünü koru, görev dışı kodu değiştirme. Eklenen görselleri referans al.
4. **Test et:** Değişen dosyalarda `node --check` çalıştır. Etkilenen her rolü, mobil (360–390 px) ve masaüstünde dene; düğme ve bağlantılara gerçekten tıkla.
5. **Raporla:** Değişiklikler, test sonuçları, doğrulanamayanlar, öneriler. Yalnızca gerçekten doğrulananı "çalışıyor" diye bildir.

**Önce onay gerekir:** veritabanı ve RLS değişikliği, erişim yetkileri, ücretli servisler, e-posta gönderimi, KVKK metni, merge ve `main`'e push (`main` canlı siteyi günceller).

## Korunacak davranışlar

- **Eşleştirme:** önerildi → arandı → kabul etti / kabul etmedi → ESEP'te eklendi.
- **Görev alanı:** Temsilci kendi köprüsünü, il koordinatörü kendi ilini, yönetici tümünü görür. Hesap onaylama ve silme yalnızca yöneticidedir.
- Yetki yalnızca arayüzde gizlenerek sağlanmaz; asıl sınır veritabanındaki RLS kurallarıdır. Yetkisiz erişimin engellendiği de test edilir.
- Başvuru kotaları, aylık raporlar, proje vitrini ve KVKK onayları bozulmaz.
- Logolar ve yıldız halkası animasyonu korunur; hareket azaltma tercihi desteklenir.
- Saatler her zaman Türkiye saatidir (`Europe/Istanbul`).

## Veri güvenliği

- Gerçek öğretmen verisi testte, ekran görüntüsünde veya depoda kullanılmaz; uydurma veri kullanılır.
- Test sırasında gerçek kişilere e-posta gönderilmez.
- Kullanıcıdan gelen metin ekrana basılırken `esc()` ile temizlenir.
