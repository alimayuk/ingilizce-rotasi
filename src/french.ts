import raw from './data/fr-cards.json?raw'
import forms from './data/fr-forms.json?raw'
import type { Word } from './types'

// Each row belongs to a ten-word unit. Keep the order stable for returning learners.
const cards = `bonjour|merhaba|Bonjour, madame !|Merhaba hanımefendi!
salut|selam|Salut, Paul !|Selam Paul!
merci|teşekkürler|Merci beaucoup !|Çok teşekkürler!
oui|evet|Oui, bien sûr.|Evet, elbette.
non|hayır|Non, merci.|Hayır, teşekkürler.
pardon|affedersiniz|Pardon, monsieur !|Affedersiniz beyefendi!
bonsoir|iyi akşamlar|Bonsoir à tous !|Herkese iyi akşamlar!
demain|yarın|À demain !|Yarın görüşürüz!
bien|iyi|Je vais bien.|İyiyim.
ici|burada|Je suis ici.|Buradayım.
la mère|anne|Ma mère travaille.|Annem çalışıyor.
le père|baba|Mon père cuisine.|Babam yemek yapıyor.
la sœur|kız kardeş|Ma sœur chante.|Kız kardeşim şarkı söylüyor.
le frère|erkek kardeş|Mon frère dort.|Erkek kardeşim uyuyor.
la famille|aile|Voici ma famille.|İşte ailem.
un ami|arkadaş|Paul est un ami.|Paul bir arkadaşım.
un enfant|çocuk|Un enfant joue.|Bir çocuk oynuyor.
la fille|kız|La fille danse.|Kız dans ediyor.
le garçon|erkek çocuk|Le garçon court.|Erkek çocuk koşuyor.
le bébé|bebek|Le bébé sourit.|Bebek gülümsüyor.
la maison|ev|La maison est grande.|Ev büyük.
la chambre|yatak odası|Voici ma chambre.|İşte odam.
la cuisine|mutfak|Il est dans la cuisine.|O mutfakta.
la porte|kapı|Ferme la porte.|Kapıyı kapat.
la fenêtre|pencere|Ouvre la fenêtre.|Pencereyi aç.
la table|masa|Le livre est sur la table.|Kitap masanın üstünde.
la chaise|sandalye|Prends une chaise.|Bir sandalye al.
le lit|yatak|Le chat est sur le lit.|Kedi yatakta.
la clé|anahtar|Où est ma clé ?|Anahtarım nerede?
le jardin|bahçe|Je suis dans le jardin.|Bahçedeyim.
l’eau|su|Je bois de l’eau.|Su içiyorum.
le pain|ekmek|Je voudrais du pain.|Ekmek istiyorum.
le lait|süt|Elle boit du lait.|O süt içiyor.
le café|kahve|Un café, s’il vous plaît.|Bir kahve lütfen.
le thé|çay|Tu aimes le thé ?|Çay sever misin?
la pomme|elma|Je mange une pomme.|Bir elma yiyorum.
le fromage|peynir|Il aime le fromage.|O peynir seviyor.
le poisson|balık|Nous mangeons du poisson.|Balık yiyoruz.
le riz|pirinç|Le riz est chaud.|Pirinç sıcak.
le sucre|şeker|Sans sucre, merci.|Şekersiz, teşekkürler.
la ville|şehir|Paris est une grande ville.|Paris büyük bir şehir.
la rue|sokak|La rue est calme.|Sokak sessiz.
la gare|tren istasyonu|Où est la gare ?|Tren istasyonu nerede?
le train|tren|Le train arrive.|Tren geliyor.
le bus|otobüs|Je prends le bus.|Otobüse biniyorum.
la voiture|araba|Ma voiture est rouge.|Arabam kırmızı.
le vélo|bisiklet|Je vais à vélo.|Bisikletle gidiyorum.
le magasin|mağaza|Le magasin est fermé.|Mağaza kapalı.
une école|okul|Elle va à l’école.|O okula gidiyor.
le marché|pazar yeri|Je vais au marché.|Pazara gidiyorum.
le jour|gün|Quel jour sommes-nous ?|Bugün günlerden ne?
la nuit|gece|Bonne nuit !|İyi geceler!
le matin|sabah|Je marche le matin.|Sabah yürürüm.
le soir|akşam|À ce soir !|Akşam görüşürüz!
la semaine|hafta|À la semaine prochaine !|Gelecek hafta görüşürüz!
le mois|ay (takvim)|Le mois de mai arrive.|Mayıs ayı geliyor.
une année|yıl|Bonne année !|Mutlu yıllar!
une heure|saat (süre)|J’attends une heure.|Bir saat bekliyorum.
une minute|dakika|Une minute, s’il vous plaît.|Bir dakika lütfen.
le temps|zaman|J’ai le temps.|Zamanım var.
être|olmak|Je veux être médecin.|Doktor olmak istiyorum.
avoir|sahip olmak|J’ai une idée.|Bir fikrim var.
aller|gitmek|Je vais à Paris.|Paris’e gidiyorum.
venir|gelmek|Tu viens avec moi ?|Benimle geliyor musun?
faire|yapmak|Que fais-tu ?|Ne yapıyorsun?
parler|konuşmak|Je parle français.|Fransızca konuşuyorum.
aimer|sevmek|J’aime la musique.|Müziği severim.
manger|yemek yemek|Nous mangeons ici.|Burada yemek yiyoruz.
boire|içmek|Je bois du thé.|Çay içiyorum.
dormir|uyumak|Le bébé dort.|Bebek uyuyor.
grand|büyük|Un grand jardin.|Büyük bir bahçe.
petit|küçük|Un petit café.|Küçük bir kahve.
chaud|sıcak|Le thé est chaud.|Çay sıcak.
froid|soğuk|Le lait est froid.|Süt soğuk.
rouge|kırmızı|Une pomme rouge.|Kırmızı bir elma.
bleu|mavi|Le ciel est bleu.|Gökyüzü mavi.
vert|yeşil|Un vélo vert.|Yeşil bir bisiklet.
blanc|beyaz|Un chat blanc.|Beyaz bir kedi.
noir|siyah|Un sac noir.|Siyah bir çanta.
joli|güzel, hoş|Un joli village.|Güzel bir köy.
le billet|bilet|Je prends un billet pour Lyon.|Lyon’a bir bilet alıyorum.
le voyage|seyahat|Bon voyage !|İyi yolculuklar!
la valise|bavul|Ma valise est lourde.|Bavulum ağır.
le départ|hareket, kalkış|Le départ est à midi.|Hareket öğlen.
le retard|gecikme|Le train a du retard.|Tren gecikti.
le chemin|yol|Je cherche mon chemin.|Yolumu arıyorum.
le quartier|mahalle|Ce quartier est calme.|Bu mahalle sakin.
la plage|plaj|Nous allons à la plage.|Plaja gidiyoruz.
la montagne|dağ|Il habite à la montagne.|Dağda yaşıyor.
la forêt|orman|On marche dans la forêt.|Ormanda yürüyoruz.
chercher|aramak|Je cherche mes clés.|Anahtarlarımı arıyorum.
trouver|bulmak|Je trouve la réponse.|Cevabı buluyorum.
choisir|seçmek|Tu choisis le menu.|Menüyü sen seçiyorsun.
attendre|beklemek|J’attends le train.|Treni bekliyorum.
comprendre|anlamak|Je comprends la question.|Soruyu anlıyorum.
apprendre|öğrenmek|J’apprends le français.|Fransızca öğreniyorum.
demander|sormak, istemek|Je demande le prix.|Fiyatı soruyorum.
répondre|yanıtlamak|Elle répond au message.|Mesajı yanıtlıyor.
acheter|satın almak|J’achète du pain.|Ekmek alıyorum.
payer|ödemek|Je paie par carte.|Kartla ödüyorum.`

const starter: Word[] = cards.split('\n').map((line,i)=>{
  const [label,tr,enExample,trExample]=line.split('|')
  const en=label.replace(/^(le |la |un |une |l’)/,'')
  return {id:'fr-'+en,en,tr,enExample,trExample,alternatives:[],level:i<80?'A1':'A2',
    pos:label!==en?'isim':i<10?'ifade':i>=70 && i<80?'sıfat':'fiil',note:label!==en?label:undefined}
})

type Card = [string,string,string,string,string,string,number,string,number,string,number]
const tables:Record<string,string[][]> = JSON.parse(forms)
const additions:Word[] = (JSON.parse(raw) as Card[]).map(([en,tr,pos,gender,enExample,trExample,enId,enAuthor,trId,trAuthor,indirect],i)=>({
  id:'fr-'+en,en,tr,pos,enExample,trExample,alternatives:[],meaningSource:'fr-dictionary',
  note:pos==='isim' && gender ? (gender==='fem'?'une ':'un ')+en : undefined,
  level:i<795?'A1':i<1594?'A2':i<2302?'B1':i<3605?'B2':'C1',
  exampleCredit:{enId,enAuthor,trId,trAuthor,indirect:!!indirect}
}))
// Complements for the 70 verbs in the guided practice track.
const complements:Record<string,string>={
  être:'à la maison',avoir:'un vélo',aller:'au marché',venir:'en train',faire:'du sport',parler:'français',aimer:'la musique',manger:'une pomme',boire:'du thé',dormir:'ici',
  dire:'la vérité',voir:'la mer',prendre:'le bus',mettre:'la table',savoir:'quoi faire',pouvoir:'venir',partir:'à midi',passer:'par Lyon',donner:'un cours',jouer:'au tennis',
  lire:'le journal',vivre:'à Paris',sortir:'avec Paul',laisser:'un message',croire:'en toi',changer:'de train',rester:'ici',aider:'son frère',penser:'à toi',devenir:'plus forte',
  arrêter:'la voiture',utiliser:'cet outil',regarder:'un film',travailler:'à Nice',perdre:'du temps',suivre:'le guide',gagner:'la course',arriver:'à midi',éviter:'la foule',porter:'un manteau',
  entendre:'la musique',obtenir:'une réponse',créer:'un jeu',essayer:'cette veste',commencer:'à neuf heures',montrer:'le chemin',tomber:'dans la neige',assurer:'la sécurité',revenir:'en bus',tenir:'la porte',
  vouloir:'partir',expliquer:'la règle',permettre:'aux enfants de jouer',garder:'le secret',écrire:'une lettre',envoyer:'un message',ouvrir:'la fenêtre',oublier:'son mot de passe',finir:'son travail',vendre:'des livres',
  compter:'les billets',découvrir:'la ville',rencontrer:'le directeur',servir:'le dîner',rire:'avec mes amis',recevoir:'une lettre',présenter:'son projet',entrer:'dans la salle',remettre:'le dossier',protéger:'la forêt'
}
export const frenchWords = [...starter,...additions].map(word=>{
  const conjugations=tables[word.en]
  const suffix=complements[word.en]
  const samples=suffix && conjugations ? conjugations.map(forms=>'Léa '+forms[2]+' '+suffix+'.') : undefined
  return {...word,conjugations,samples}
})
