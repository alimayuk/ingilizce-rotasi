import additions from './data/bg-cards.json?raw'
import forms from './data/bg-forms.json?raw'
import guided from './data/bg-samples.json'
import type { Word } from './types'

const starter:Word[]=`здравей:merhaba|Здравей, приятел!|Merhaba arkadaşım!
приятел:arkadaş|Той е стар приятел.|O eski bir arkadaş.
благодаря:teşekkür ederim|Благодаря много!|Çok teşekkür ederim!
много:çok|Много ми харесва.|Çok hoşuma gidiyor.
добро:iyi (nötr)|Добро утро!|Günaydın!
утро:sabah|Всяко утро пия чай.|Her sabah çay içerim.
лека:hafif (dişil)|Лека нощ!|İyi geceler!
нощ:gece|Тази нощ е тиха.|Bu gece sessiz.
да:evet|Да, разбира се.|Evet, elbette.
разбира се:elbette|Разбира се, заповядайте.|Elbette, buyurun.
аз:ben|Аз уча български.|Ben Bulgarca öğreniyorum.
уча:öğreniyorum|Уча нови думи.|Yeni kelimeler öğreniyorum.
ти:sen|Ти говориш турски.|Sen Türkçe konuşuyorsun.
говориш:konuşuyorsun|Говориш много ясно.|Çok anlaşılır konuşuyorsun.
той:o (erkek)|Той е лекар.|O doktor.
лекар:doktor|Тук има лекар.|Burada bir doktor var.
тя:o (kadın)|Тя е учителка.|O öğretmen.
учителка:kadın öğretmen|Моята учителка се казва Елена.|Öğretmenimin adı Elena.
ние:biz|Ние сме тук.|Biz buradayız.
тук:burada|Седни тук, моля.|Buraya otur lütfen.
майка:anne|Майка ми работи.|Annem çalışıyor.
работи:çalışıyor|Елена работи в хотел.|Elena bir otelde çalışıyor.
баща:baba|Баща ми чете.|Babam okuyor.
чете:okuyor|Дядо чете вестник.|Dedem gazete okuyor.
сестра:kız kardeş|Сестра ми пее.|Kız kardeşim şarkı söylüyor.
пее:şarkı söylüyor|Ана пее добре.|Ana güzel şarkı söylüyor.
брат:erkek kardeş|Брат ми спи.|Erkek kardeşim uyuyor.
спи:uyuyor|Бебето спи спокойно.|Bebek huzur içinde uyuyor.
баба:büyükanne|Баба готви.|Büyükannem yemek pişiriyor.
готви:yemek pişiriyor|Татко готви вечеря.|Babam akşam yemeği pişiriyor.
искам:istiyorum|Искам вода.|Su istiyorum.
вода:su|Бутилката е пълна с вода.|Şişe suyla dolu.
ям:yiyorum|Ям хляб.|Ekmek yiyorum.
хляб:ekmek|Купи пресен хляб.|Taze ekmek al.
пия:içiyorum|Пия мляко.|Süt içiyorum.
мляко:süt|Кафето е с мляко.|Kahve sütlü.
обичам:seviyorum|Обичам сирене.|Beyaz peynir seviyorum.
сирене:beyaz peynir|Това сирене е солено.|Bu beyaz peynir tuzlu.
купувам:satın alıyorum|Купувам ябълка.|Elma alıyorum.
ябълка:elma|Ябълката е зелена.|Elma yeşil.
имам:var (sahibim)|Имам книга.|Kitabım var.
книга:kitap|Чета интересна книга.|İlginç bir kitap okuyorum.
нямам:yok (sahip değilim)|Нямам време.|Vaktim yok.
време:zaman|Имаш ли малко време?|Biraz vaktin var mı?
това:bu|Това е къща.|Bu bir ev.
къща:ev|Къщата има градина.|Evin bahçesi var.
къде:nerede|Къде е гарата?|Tren istasyonu nerede?
гара:tren istasyonu|Влакът спира на всяка гара.|Tren her istasyonda duruyor.
колко:ne kadar|Колко струва?|Ne kadar tutuyor?
струва:fiyatı olmak|Това струва пет лева.|Bu beş leva tutuyor.
един:bir (eril)|Един билет, моля.|Bir bilet lütfen.
билет:bilet|Покажете билета си, моля.|Biletinizi gösterin lütfen.
две:iki (dişil veya nötr)|Искам две чаши.|İki bardak istiyorum.
чаши:bardaklar|Чашите са на масата.|Bardaklar masanın üstünde.
три:üç|Имам три яйца.|Üç yumurtam var.
яйца:yumurtalar|За закуска ям яйца.|Kahvaltıda yumurta yerim.
четири:dört|Тук има четири стола.|Burada dört sandalye var.
стола:sandalye (sayıyla)|В кухнята има шест стола.|Mutfakta altı sandalye var.
пет:beş|Чакам пет минути.|Beş dakika bekliyorum.
минути:dakikalar|Автобусът идва след десет минути.|Otobüs on dakika sonra geliyor.
днес:bugün|Днес е студено.|Bugün hava soğuk.
студено:soğuk|В стаята е студено.|Oda soğuk.
утре:yarın|Утре ще бъде топло.|Yarın hava sıcak olacak.
топло:sıcak|През май е топло.|Mayısta hava sıcak olur.
вчера:dün|Вчера валя.|Dün yağmur yağdı.
валя:yağmur yağdı|Снощи валя дълго.|Dün gece uzun süre yağmur yağdı.
сега:şimdi|Сега тръгвам.|Şimdi yola çıkıyorum.
тръгвам:yola çıkıyorum|Тръгвам след час.|Bir saat sonra yola çıkıyorum.
вечер:akşam|Вечер почивам.|Akşamları dinleniyorum.
почивам:dinleniyorum|Почивам в неделя.|Pazar günleri dinleniyorum.
малко:küçük (nötr)|Виждам малко дете.|Küçük bir çocuk görüyorum.
дете:çocuk|Детето рисува слънце.|Çocuk güneş çiziyor.
голям:büyük|София е голям град.|Sofya büyük bir şehir.
град:şehir|Пловдив е красив град.|Filibe güzel bir şehir.
нова:yeni (dişil)|Имам нова кола.|Yeni bir arabam var.
кола:araba|Колата е пред блока.|Araba apartmanın önünde.
черна:siyah (dişil)|Това е черна котка.|Bu siyah bir kedi.
котка:kedi|Котката играе с топка.|Kedi topla oynuyor.
бяло:beyaz (nötr)|Имам бяло куче.|Beyaz bir köpeğim var.
куче:köpek|Кучето тича в двора.|Köpek bahçede koşuyor.
търся:arıyorum|Търся аптека.|Eczane arıyorum.
аптека:eczane|Аптеката е отворена до осем.|Eczane sekize kadar açık.
чакам:bekliyorum|Чакам автобус.|Otobüs bekliyorum.
автобус:otobüs|Кой автобус спира тук?|Burada hangi otobüs duruyor?
пътувам:seyahat ediyorum|Пътувам с влак.|Trenle seyahat ediyorum.
влак:tren|Чакам влака за Варна.|Varna trenini bekliyorum.
завийте:dönün|Завийте наляво.|Sola dönün.
наляво:sola|Пощата е наляво.|Postane solda.
продължете:devam edin|Продължете направо.|Dümdüz devam edin.
направо:dümdüz|Вървете направо до моста.|Köprüye kadar dümdüz yürüyün.
влизам:giriyorum|Влизам в магазина.|Mağazaya giriyorum.
магазин:mağaza|Магазинът е близо до нас.|Mağaza evimize yakın.
плащам:ödüyorum|Плащам с карта.|Kartla ödüyorum.
карта:kart|Приемате ли плащане с карта?|Kartla ödeme kabul ediyor musunuz?
поръчвам:sipariş ediyorum|Поръчвам супа.|Çorba sipariş ediyorum.
супа:çorba|Супата е още гореща.|Çorba hâlâ sıcak.
сметка:hesap|Сметката, моля.|Hesap lütfen.
моля:lütfen (rica ediyorum)|Една вода, моля.|Bir su lütfen.
отворено:açık|Тук отворено ли е или затворено?|Burası açık mı kapalı mı?
затворено:kapalı|В неделя тук е затворено.|Pazar günü burası kapalı.
болка:ağrı|Имам болка в десния крак.|Sağ bacağımda ağrı var.
крак:bacak|Левият ми крак е добре.|Sol bacağım iyi.
трябва:gerekiyor|Трябва ми помощ.|Yardıma ihtiyacım var.
помощ:yardım|Благодаря за помощта.|Yardım için teşekkürler.
разбирам:anlıyorum|Разбирам всичко.|Her şeyi anlıyorum.
всичко:her şey|Всичко е готово.|Her şey hazır.
повторете:tekrarlayın|Повторете бавно.|Yavaşça tekrarlayın.
бавно:yavaşça|Костенурката върви бавно.|Kaplumbağa yavaş yürüyor.
пиша:yazıyorum|Пиша писмо.|Mektup yazıyorum.
писмо:mektup|Получих писмо от брат ми.|Erkek kardeşimden mektup aldım.
отварям:açıyorum|Отварям прозореца.|Pencereyi açıyorum.
прозорец:pencere|Прозорецът гледа към парка.|Pencere parka bakıyor.
затварям:kapatıyorum|Затварям вратата.|Kapıyı kapatıyorum.
врата:kapı|Вратата е синя.|Kapı mavi.
пера:yıkıyorum (çamaşır)|Пера дрехи.|Çamaşır yıkıyorum.
дрехи:giysiler|В куфара има дрехи.|Bavulda giysiler var.
мия:yıkıyorum|Мия си ръцете.|Ellerimi yıkıyorum.
ръце:eller|Ръцете ми са чисти.|Ellerim temiz.
приготвям:hazırlıyorum|Приготвям вечеря.|Akşam yemeği hazırlıyorum.
вечеря:akşam yemeği|Вечерята е в седем.|Akşam yemeği saat yedide.`.split('\n').map((line,i)=>{
  const [pair,enExample,trExample]=line.split('|')
  const [en,tr]=pair.split(':')
  return {id:'bg-'+en,en,tr,level:i<80?'A1':'A2',enExample,trExample,pos:'',alternatives:[]}
})

type Pair = [string,string] | [string,string,string,number] | [string,string,number,string,number,string,number]
const tables:Record<string,string[][]> = JSON.parse(forms)
const samples:Record<string,string[]> = guided
const extra=(JSON.parse(additions) as [string,string,string,Pair][]).map(([en,tr,pos,pair],i):Word=>{
  const [enExample,trExample]=pair
  const exampleCredit=pair.length===7 ? {enId:pair[2],enAuthor:pair[3],trId:pair[4],trAuthor:pair[5],indirect:!!pair[6]} : undefined
  return {id:'bg-'+en,en,tr,pos,enExample,trExample,alternatives:[],exampleCredit,
    meaningSource:'bg-dictionary',note:pair.length===4 ? 'OPUS · '+({setimes:'SETIMES',gv:'Global Voices',wiki:'WikiMatrix',wiki2:'Wikimedia'}[pair[2]])+' · '+pair[3] : undefined,
    level:i<795?'A1':i<1574?'A2':i<2282?'B1':i<3585?'B2':'C1'}
})
export const words:Word[]=[...starter,...extra].map(w=>({
  ...w,pos:tables[w.en]?'fiil':w.pos||'temel söz varlığı',conjugations:tables[w.en],samples:samples[w.en]
}))
