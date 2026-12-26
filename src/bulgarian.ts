import type { Word } from './types'

// Each pair of cards shares a sentence that demonstrates both words.
const beginner = `здравей:merhaba|приятел:arkadaş|Здравей, приятел!|Merhaba arkadaşım!
благодаря:teşekkür ederim|много:çok|Благодаря много!|Çok teşekkür ederim!
добро:iyi (nötr)|утро:sabah|Добро утро!|Günaydın!
лека:hafif (dişil)|нощ:gece|Лека нощ!|İyi geceler!
да:evet|разбира се:elbette|Да, разбира се.|Evet, elbette.
аз:ben|уча:öğreniyorum|Аз уча български.|Ben Bulgarca öğreniyorum.
ти:sen|говориш:konuşuyorsun|Ти говориш турски.|Sen Türkçe konuşuyorsun.
той:o (erkek)|лекар:doktor|Той е лекар.|O doktor.
тя:o (kadın)|учителка:kadın öğretmen|Тя е учителка.|O öğretmen.
ние:biz|тук:burada|Ние сме тук.|Biz buradayız.
майка:anne|работи:çalışıyor|Майка ми работи.|Annem çalışıyor.
баща:baba|чете:okuyor|Баща ми чете.|Babam okuyor.
сестра:kız kardeş|пее:şarkı söylüyor|Сестра ми пее.|Kız kardeşim şarkı söylüyor.
брат:erkek kardeş|спи:uyuyor|Брат ми спи.|Erkek kardeşim uyuyor.
баба:büyükanne|готви:yemek pişiriyor|Баба готви.|Büyükannem yemek pişiriyor.
искам:istiyorum|вода:su|Искам вода.|Su istiyorum.
ям:yiyorum|хляб:ekmek|Ям хляб.|Ekmek yiyorum.
пия:içiyorum|мляко:süt|Пия мляко.|Süt içiyorum.
обичам:seviyorum|сирене:beyaz peynir|Обичам сирене.|Beyaz peynir seviyorum.
купувам:satın alıyorum|ябълка:elma|Купувам ябълка.|Elma alıyorum.
имам:var (sahibim)|книга:kitap|Имам книга.|Kitabım var.
нямам:yok (sahip değilim)|време:zaman|Нямам време.|Vaktim yok.
това:bu|къща:ev|Това е къща.|Bu bir ev.
къде:nerede|гара:tren istasyonu|Къде е гарата?|Tren istasyonu nerede?
колко:ne kadar|струва:fiyatı olmak|Колко струва?|Ne kadar tutuyor?
един:bir (eril)|билет:bilet|Един билет, моля.|Bir bilet lütfen.
две:iki (dişil veya nötr)|чаши:bardaklar|Искам две чаши.|İki bardak istiyorum.
три:üç|яйца:yumurtalar|Имам три яйца.|Üç yumurtam var.
четири:dört|стола:sandalye (sayıyla)|Тук има четири стола.|Burada dört sandalye var.
пет:beş|минути:dakikalar|Чакам пет минути.|Beş dakika bekliyorum.
днес:bugün|студено:soğuk|Днес е студено.|Bugün hava soğuk.
утре:yarın|топло:sıcak|Утре ще бъде топло.|Yarın hava sıcak olacak.
вчера:dün|валя:yağmur yağdı|Вчера валя.|Dün yağmur yağdı.
сега:şimdi|тръгвам:yola çıkıyorum|Сега тръгвам.|Şimdi yola çıkıyorum.
вечер:akşam|почивам:dinleniyorum|Вечер почивам.|Akşamları dinleniyorum.
малко:küçük (nötr)|дете:çocuk|Виждам малко дете.|Küçük bir çocuk görüyorum.
голям:büyük|град:şehir|София е голям град.|Sofya büyük bir şehir.
нова:yeni (dişil)|кола:araba|Имам нова кола.|Yeni bir arabam var.
черна:siyah (dişil)|котка:kedi|Това е черна котка.|Bu siyah bir kedi.
бяло:beyaz (nötr)|куче:köpek|Имам бяло куче.|Beyaz bir köpeğim var.`

const elementary = `търся:arıyorum|аптека:eczane|Търся аптека.|Eczane arıyorum.
чакам:bekliyorum|автобус:otobüs|Чакам автобус.|Otobüs bekliyorum.
пътувам:seyahat ediyorum|влак:tren|Пътувам с влак.|Trenle seyahat ediyorum.
завийте:dönün|наляво:sola|Завийте наляво.|Sola dönün.
продължете:devam edin|направо:dümdüz|Продължете направо.|Dümdüz devam edin.
влизам:giriyorum|магазин:mağaza|Влизам в магазина.|Mağazaya giriyorum.
плащам:ödüyorum|карта:kart|Плащам с карта.|Kartla ödüyorum.
поръчвам:sipariş ediyorum|супа:çorba|Поръчвам супа.|Çorba sipariş ediyorum.
сметка:hesap|моля:lütfen|Сметката, моля.|Hesap lütfen.
отворено:açık|затворено:kapalı|Тук отворено ли е или затворено?|Burası açık mı kapalı mı?
болка:ağrı|крак:bacak|Имам болка в десния крак.|Sağ bacağımda ağrı var.
трябва:gerekiyor|помощ:yardım|Трябва ми помощ.|Yardıma ihtiyacım var.
разбирам:anlıyorum|всичко:her şey|Разбирам всичко.|Her şeyi anlıyorum.
повторете:tekrarlayın|бавно:yavaşça|Повторете бавно.|Yavaşça tekrarlayın.
пиша:yazıyorum|писмо:mektup|Пиша писмо.|Mektup yazıyorum.
отварям:açıyorum|прозорец:pencere|Отварям прозореца.|Pencereyi açıyorum.
затварям:kapatıyorum|врата:kapı|Затварям вратата.|Kapıyı kapatıyorum.
пера:yıkıyorum (çamaşır)|дрехи:giysiler|Пера дрехи.|Çamaşır yıkıyorum.
мия:yıkıyorum|ръце:eller|Мия си ръцете.|Ellerimi yıkıyorum.
приготвям:hazırlıyorum|вечеря:akşam yemeği|Приготвям вечеря.|Akşam yemeği hazırlıyorum.`

function cards(text:string, level:Word['level']){
  return text.split('\n').flatMap(line=>{
    const [first,second,enExample,trExample]=line.split('|')
    return [first,second].map(pair=>{
      const [en,tr]=pair.split(':')
      return {id:'bg-'+en,en,tr,level,enExample,trExample,pos:'',alternatives:[]}
    })
  })
}
export const words:Word[]=[...cards(beginner,'A1'),...cards(elementary,'A2')]
