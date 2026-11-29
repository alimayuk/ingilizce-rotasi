# Kişisel Oxford çalışma listesi

Bu klasördeki JSON, sağlanan Oxford 3000 metnindeki 3.004 girdiye ve Oxford 5000 eki metnindeki 1.997 girdiye Türkçe test karşılığı ekler. Kaynak metnin tür, seviye ve eş yazım bilgileri kişisel kullanım için korunur. Türkçe çalışma içeriği Oxford sözlük tanımlarından ve örnek cümlelerinden alınmadı.

Türkçe karşılıklar ve seçenekleri elemek için kullanılan anlam eşleri, aşağıdaki açık kaynak sözlüklerle eşleştirildi. Eksik ve sorunlu eşleşmeler için özgün karşılıklar yazıldı. JSON’daki `study.origin` alanı esas karşılığın kaynağını gösterir. `excluded` alanı, aynı kelimenin bir başka anlamını yanlış seçenek olarak göstermemek için kullanılan eleme verisidir. Cümle çiftleri özgün örneklerden ve Tatoeba verisinden oluşur.

- **Tatoeba katkıcıları**, İngilizce ve Türkçe örnek çiftleri. Her alıntının iki cümle kimliği ve yazar adları JSON’da ve kartta bulunur. [Tatoeba](https://tatoeba.org/en/) · [ManyThings derlemesi](https://www.manythings.org/anki/) · [CC BY 2.0 FR](https://creativecommons.org/licenses/by/2.0/fr/)
- **LemmInflect**, fiil çekimlerini belirlemek için kullanılan sözlük. Aynı yazılışa sahip fiiller ve kimi düzensiz biçimler ayrıca ele alındı. [LemmInflect](https://lemminflect.readthedocs.io/en/latest/inflections/)

- **English–Turkish FreeDict Dictionary, sürüm 0.3.** © 1999–2017 FreeDict katkıcıları, Michael Bunk, Sebastian Humenda, Karl Bartel ve Piotr Bański. Kullanım için seçilmiş ve önceliklendirilmiş karşılık ve eleme kayıtları GPL-2.0-or-later lisanslıdır. [Kaynak TEI arşivi](https://download.freedict.org/dictionaries/eng-tur/0.3/freedict-eng-tur-0.3.src.tar.xz) · [GPL lisansı](COPYING-FreeDict.txt)
- **Türkçe Vikisözlük katkıcıları.** İngilizce madde başlıklarının Türkçe açıklamaları, 2026-10-02 veri dökümünün Kaikki.org/Wiktextract işlemesi üzerinden seçildi ve sadeleştirildi. İlgili veri CC BY-SA 4.0 lisanslıdır. [Kaynak veri](https://kaikki.org/trwiktionary/%C4%B0ngilizce/index.html) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- **İngilizce Wiktionary katkıcıları.** Matthias Buchmeier’in 2015-01-02 tarihli İngilizce–Türkçe çıktısından tür ve karşılık eşleştirmeleri seçildi. İlgili veri CC BY-SA 3.0 lisanslıdır. [Kaynak sözlük ve atıf](https://github.com/open-dsl-dict/wiktionary-dict/blob/master/src/en-tr-enwiktionary.txt) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- **wordfreq 3.1.1, Robyn Speer.** İngilizce sıklık değerleri seviye içindeki çalışma sırasını belirler. Kaynak ve lisans bilgileri projenin içerik kaynaklarında listelenir. [İçerik kaynakları](../public/icerik-kaynaklari.txt)

Kişisel JSON, üretim paketine gömülmez. Tarayıcıda dosyayı içe aktardığında sözlük cihazda saklanır. Supabase eşitlemesi çalışma ilerlemesini taşır. Diğer cihazda aynı JSON’u içe aktarmak kartları ve tekrar listesini açar.
