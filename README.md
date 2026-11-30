# İngilizce Rotası

Türkçe arayüzlü kişisel İngilizce çalışma uygulaması. React, TypeScript, Tailwind CSS ve Vite ile geliştirildi. Supabase e-posta ve parola ile giriş ve cihazlar arası ilerleme eşitlemesi sağlar. Vercel’de statik PWA olarak çalışır. Ücretli yapay zekâ hizmeti, mikrofon ve sesli telaffuz kullanılmaz.

## İçerik durumu

| İçerik | Hazır olan |
| --- | --- |
| Kelime kütüphanesi | Kişisel listelerle 5.005 İngilizce ve Türkçe örnekli kart, A1–C1 |
| Kelime rotası | İki kişisel Oxford listesiyle A1’den C1’e 5.005 test kartı |
| Oxford 3000 | Sağlanan 3.004 girdinin tamamı Türkçe anlam testine bağlı |
| Oxford 5000 eki | 1.997 girdinin tamamı beş seçenekli Türkçe anlam testine hazır |
| Fiiller | 70 düzenli ve düzensiz fiil, 7 bölüm |
| Gramer | 167 başlık, 18 bağımsız alıştırma seti ve 2 okuma çalışması dâhil |
| Zaman ve görünüş | 12 yapı ve be going to, her derste iki soru türü |
| Cümle pratiği | 4 alıştırma türü, 24 soru |
| Günlük konuşma | 18 kategori, 54 ifade ve kullanım testleri |

150 özgün ders kartı uygulamayla gelir. İki kişisel Oxford listesi içe alındığında 5.005 test kartı, İngilizce örnekleri ve Türkçe çevirileriyle kullanıma açılır. Kelime ayrıntılarında fiil biçimleri ve kullanım notları bulunur. Örnekler özgün cümlelerden ve kaynak bilgisi kartta gösterilen Tatoeba cümle çiftlerinden oluşur.

Oxford 3000, sık kullanılan ve öğrenci için işe yarayan kelimeleri öne alma yaklaşımına eğitimsel referans oldu. Oxford’un yeniden kullanım koşulları incelendi. Uygulamanın paylaşılan ders kartlarındaki Türkçe anlamlar ve örnek cümleler bu proje için yazıldı. Kişisel olarak sağlanan Oxford listesi, tür ve seviye bilgisiyle ayrı bir kütüphane görünümünde açılır. CEFR etiketleri bu uygulamaya ait yaklaşık öğretim düzeyleridir. Her yeni ders grubu, seviyeye ve İngilizce kullanım sıklığına göre sıralanır. Kayıtlı ilerlemeyi korumak için yeni gruplar mevcut bölümlerin sonuna eklenir. [Oxford’un kelime seçimi yaklaşımı](https://teachingenglishwithoxford.oup.com/2022/09/13/oxford-advanced-learners-dictionary-now-and-then/) · [Oxford yasal bildirimi](https://www.oxfordlearnersdictionaries.com/us/legal-notice) · [İçerik kaynakları ve sıklık verisi lisansı](public/icerik-kaynaklari.txt)

## Oxford listelerini kullan

**Kelime Kütüphanesi → Oxford listeleri** ekranında kaynak liste, kelime türü ve seviyeye göre filtrele. Kişisel dosyada Oxford 3000 metninden 3.004 ve Oxford 5000 ekinden 1.997 girdi vardır. Aynı yazılışa sahip ayrı anlamlar ve bir girdinin farklı tür veya seviyeleri saklanır.

Paketle gelen `personal/word-list.local.json` dosyası `npm run dev` ile ve bu bilgisayardaki `npm run preview` önizlemesinde otomatik açılır. Vercel gibi yayımlanmış adreslerde **Kelime listesi içe aktar** düğmesiyle güncel JSON dosyasını seç. Liste tarayıcıda yerel olarak saklanır. Cihaz değiştirirsen aynı dosyayı o cihazdan içe aktar. `personal/*.local.json` Git dışında tutulur ve kişisel girdi dosyası üretim derlemesine eklenmez.

**Kelime Öğren** ekranında tüm çalışma kartları A1, A2, B1, B2 ve C1 sırasıyla ilerler. Her bölüm tek bir seviyeye aittir. Sonraki bölüm hatasız bir denemeyle açılır. Önceden tamamladığın kelimeler yeni rotada da ilerlemene sayılır. [Kişisel veri kaynakları ve lisansları](personal/KAYNAKLAR.md)

Vercel ve PWA’da eksiksiz test içeriği için paketle gelen güncel JSON’u kullan. Önceki JSON veya ham metin tek başına Türkçe karşılıkları taşımaz. Yerel JSON’u orijinal metinden yeniden oluştururken mevcut dosyada eşleşen girdilerin Türkçe karşılıkları korunur.

```sh
node scripts/prepare-personal-list.mjs "dosyanın-yolu.txt"
```

## Yerelde çalıştır

Node.js **22.12 veya üstü** ve npm gerekir. Komutları bu dosyanın bulunduğu proje klasöründe çalıştır.

```sh
npm ci
npm run dev
```

Tarayıcıda [http://localhost:5173](http://localhost:5173) adresini aç. Ortam değişkenleri boşken yerel mod etkinleşir ve ilerleme bu tarayıcının IndexedDB deposuna yazılır. Cihazlar arasında ilerlemek için aşağıdaki Supabase bağlantısını yap.

PWA’yı geliştirme sunucusu yerine üretim derlemesiyle dene.

```sh
npm run build
npm run preview
```

Vite’ın gösterdiği localhost adresini aç. İlk başarılı açılış ve service worker kurulumu tamamlanınca internet bağlantısını kesip sayfayı yenileyebilirsin.

## Supabase bağlantısı

1. Supabase’te ücretsiz bir proje oluştur ve SQL Editor’ü aç.
2. [Migration dosyasını](supabase/migrations/202611270001_initialize.sql) SQL Editor’de bir kez çalıştır.
3. [Seed dosyasını](supabase/seed.sql) çalıştır. Seed yeniden çalıştırıldığında içerik güncellenir ve ilerleme kayıtları korunur. JSON içeriği değiştiğinde `npm run seed` ile dosyayı yeniden oluştur.
4. Authentication bölümünde e-posta ve parola sağlayıcısı açık kalsın. Bir kişisel kullanıcı ekle ve hesabın e-postasını onaylı olarak oluştur. Herkese açık yeni kullanıcı kaydını kapat.
5. `.env.example` içeriğini `.env.local` dosyasına kopyala. Proje URL’sini ve **Publishable key** değerini gir.
6. Geliştirme sunucusunu yeniden başlat. Oluşturduğun hesapla giriş yap.

```dotenv
VITE_SUPABASE_URL=https://proje-kimligi.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
```

`VITE_` değerleri istemciye gönderilir. `service_role` veya secret key yalnızca sunucu yönetimine aittir ve bu uygulama için gerekli değildir. Bir cihazdaki yerel mod ilerlemesini bulut hesabına taşımak için önce Ayarlar’dan JSON dışa aktar, Supabase bağlantısından sonra giriş yap ve aynı dosyayı içe aktar. [Supabase parola girişi](https://supabase.com/docs/guides/auth/passwords) · [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)

### Veritabanı ve eşitleme

- `catalog_items` JSON içeriklerinin Supabase kopyasını tutar. Uygulama aynı içerikleri paket içinden yükleyerek çevrimdışıyken kelime, ders ve testleri açar.
- `study_events` cevap, oturum, favori, ayar, çalışma süresi ve sıfırlama olaylarını tutar. Bölüm kilitleri, kelime durumu, tekrar takvimi, yanlışlar ve günlük istatistikler bu kayıtlardan hesaplanır.
- RLS okumayı ilgili kullanıcıyla sınırlar. Eşitleme fonksiyonu oturumdaki kullanıcı kimliğini denetler. Hesap bazlı işlem kilidi, sıralı imleç ve benzersiz olay kimlikleri bağlantı kopması ve tekrar gönderimde çift kaydı önler.
- Cihazda bir cevap ile sorunun yeni konumu aynı olayda saklanır. Ağ geldikten sonra uygulama açıkken bekleyen olaylar gönderilir. İlk oturum açma internet bağlantısı gerektirir.
- İlerlemeyi sıfırlama onay ister. Eski olaylar sıfırlama işaretinden önce kalır ve istatistiklere veya yeni yedeklere girmez. İşaret diğer cihaza da taşınır. Önceden dışa aktarılan bir JSON yedeği elle geri yüklenebilir.
- Tarihler ve çalışma serileri İstanbul saatine göre hesaplanır. Çalışma süresi, çalışma ekranı görünürken ölçülür ve iki dakikalık hareketsizlikten sonra durur.

## Vercel’e yayımla

1. Proje klasörünü bir Git deposuna gönder ve Vercel’de **New Project** ile içe aktar. Kişisel kullanım için Hobby planını seç.
2. Framework Preset olarak **Vite**, Build Command olarak `npm run build`, Output Directory olarak `dist` seç. Uygulama bir alt klasördeyse Vercel’de Root Directory alanını o klasöre ayarla.
3. Vercel Environment Variables bölümünde iki `VITE_SUPABASE_` değerini yapılandır. Eşitleme kullanan üretim dağıtımında iki değer de bulunmalı.
4. Deploy düğmesiyle dağıt. Üretim HTTPS adresinde giriş yap, bir soru cevapla ve aynı hesapla ikinci bir tarayıcıda ilerlemeyi kontrol et.
5. Supabase Auth URL Configuration bölümünde üretim HTTPS adresini Site URL olarak ayarla.

`vercel.json` Vite dağıtımı ve service worker önbellek başlıklarını tanımlar. Uygulama yönlendirme için URL parçasını kullandığından ayrıca SPA rewrite gerekmez. [Vercel Vite rehberi](https://vercel.com/docs/frameworks/frontend/vite)

## İsteğe bağlı Gemini ders asistanı

Asistan yalnızca Gramer ve Zamanlar ders ayrıntılarında çıkar. Kullanıcı istediğinde konu açıklaması ve ek örnekler gösterir. İstek yalnızca uygulamadaki dersin kimliğini taşır. Sunucu, Gemini’ye dersin başlığı ve öğretim notlarını gönderir. Ücretsiz katmandaki içerik Google ürünlerini iyileştirmek için kullanılabilir. [Gemini koşulları](https://ai.google.dev/gemini-api/terms)

1. [Google AI Studio](https://aistudio.google.com/api-keys) üzerinden ücretsiz katmandaki proje için bir API anahtarı oluştur.
2. Yerelde `.env.local` dosyasına `GEMINI_API_KEY` adını ekle ve Vite sunucusunu yeniden başlat. Vercel’de aynı adı sunucu ortam değişkeni olarak ekle ve yeniden dağıt. Bu değişkenin başına `VITE_` koyma.
3. Yayımlanmış Vercel sürümünde Supabase bağlantısını ve giriş hesabını da kur. Ders API’si Supabase oturumunu doğrular. Bilgisayarındaki loopback önizlemesi yerel mod ile çalışabilir.
4. Bir Gramer veya Zamanlar dersinde **Ek açıklama ve örnek al** düğmesini kullan.

Kullanılan metin modeli Gemini 3.1 Flash-Lite’tır. Ücretsiz kullanımda kalmak için Google projesini ücretsiz katmanda tut. Anahtar eksik veya kota dolu olduğunda ders metinleri ve testler yerel içerikle kullanılabilir. [Gemini fiyatlandırması](https://ai.google.dev/gemini-api/docs/pricing) · [API anahtarı rehberi](https://ai.google.dev/gemini-api/docs/api-key)

## iPhone’a ekle

Üretim HTTPS bağlantısını Safari’de aç. Paylaş menüsünden **Ana Ekrana Ekle** seçeneğini kullan. Safari gösteriyorsa **Web Uygulaması Olarak Aç** seçeneğini açık bırak. İlk açılışı ve girişi bağlantı varken yap. Çevrimdışı ilerleme, uygulama açıkken internet geri geldiğinde gönderilir. [Apple’ın Safari yönergesi](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios)

## Öğrenme kuralları

- Kelime ve fiil bölümündeki sorular art arda doğru cevaplandığında sonraki bölüm açılır. Hata yapınca geri bildirim ekranda kalır. **İlk soruya dön** düğmesiyle yeni denemeye başlarsın. Başarıyla tamamlanmış bölümler tekrar çözülebilir.
- Soru ekranındaki yıldız, kelimeyi kütüphanedeki Favoriler listesine ekler veya oradan çıkarır.
- Bölümün tamamlanması yeni kelimeyi tekrar listesine alır. Aralıklar 1, 3, 7, 15, 30, 60 ve 90 gündür. Tekrar hatası aralığı bir güne indirir. Bir kelime, yedi aralıklı tekrarda ilerledikten sonra öğrenildi sayılır.
- Cümle, zaman ve gramer alıştırmaları doğru yanıtın gerekçesini gösterir. Konu testlerinde %70 ve üzeri başarı ders ilerlemesine işlenir.
- Kütüphane, yanlışlar ve favoriler ayrı çalışma alanlarıdır. Bu özel testlerin sonucu bölüm kilitlerini veya tekrar takvimini değiştirmez.

## Kod ve doğrulama

- `src/data/` içerik kayıtlarını, `src/learning.ts` test kuralları ve ilerleme hesaplarını içerir.
- `src/persistence.ts` IndexedDB ile yedek formatını, `src/cloud.ts` Supabase erişimini ve eşitlemeyi içerir.
- `supabase/` migration ve seed, `scripts/` seed ve üretim service worker oluşturma betikleridir.
- Kelime kayıtlarının kimliklerini koru. Kelime bölümleri seviyelerine ve sıklıklarına göre oluşturulur. Kelime kimlikleri mevcut ilerlemeyi yeni bölümlerle eşler.

```sh
npm test
npm run build
```

Otomatik testler 10. soruda başa dönüşü, bölümün ancak 10 doğruyla tamamlanmasını, seçeneklerin benzersizliğini, aralıklı tekrar takvimini, hesap bazlı cihaz kayıtlarını ve JSON yedeğini denetler.
