import { Listen } from './listen'
import { useState } from 'react'
import { createQuiz, moduleNames } from './learning'
import { Back, Heading, RowLink, nav } from './ui'
import type { Quiz } from './types'
import { searchText } from './search'
import { useUrlString } from './url-state'

type Kind = 'verbs'|'grammar'|'tenses'|'conversation'|'sentences'
function lesson(kind:Kind,id:string,title:string,summary:string,lines:string) {
  const examples=lines.split('|').map(pair=>pair.split('='))
  return {kind,id:'fr-'+id,title,summary,examples}
}
export const lessons=[
  lesson('grammar','articles','İsimler ve artikeller','Eril isimlerde le, dişil isimlerde la kullanılır. Sesli harften önce ikisi de l’ olur. Çoğulda les kullanılır.','le livre=kitap|la maison=ev|l’école=okul|les enfants=çocuklar'),
  lesson('grammar','negative','Olumsuz cümleler','Çekimli fiili ne ve pas arasına al. Sesli harften önce ne, n’ olur.','Je ne parle pas.=Konuşmuyorum.|Il ne vient pas.=O gelmiyor.|Je n’aime pas le café.=Kahve sevmiyorum.|Nous ne savons pas.=Bilmiyoruz.'),
  lesson('verbs','etre','Être · olmak','Özne değişince fiilin biçimi de değişir. Meslek bildirirken genellikle artikel kullanma.','Je suis médecin.=Ben doktorum.|Tu es ici.=Sen buradasın.|Elle est à Paris.=O Paris’te.|Nous sommes prêts.=Hazırız.|Vous êtes là.=Siz oradasınız.|Ils sont amis.=Onlar arkadaş.'),
  lesson('verbs','avoir','Avoir · sahip olmak','Yaş, açlık ve susuzluk için avoir kullanılır. Je, sesli harften önce j’ olur.','J’ai vingt ans.=Yirmi yaşındayım.|Tu as faim.=Açsın.|Il a soif.=O susamış.|Nous avons le temps.=Vaktimiz var.|Vous avez raison.=Haklısınız.|Elles ont un chat.=Onların bir kedisi var.'),
  lesson('tenses','present','Le présent · Şimdiki ve geniş zaman','Düzenli -er fiillerinde köke sırasıyla -e, -es, -e, -ons, -ez, -ent ekle. Son -ent okunmaz.','Je parle français.=Fransızca konuşuyorum.|Tu parles vite.=Hızlı konuşuyorsun.|Elle parle anglais.=İngilizce konuşuyor.|Nous parlons turc.=Türkçe konuşuyoruz.|Vous parlez bien.=İyi konuşuyorsunuz.|Ils parlent ici.=Burada konuşuyorlar.'),
  lesson('tenses','future','Le futur proche · Yakın gelecek','Aller fiilini özneye göre çek ve ardından asıl fiili mastar hâlinde getir.','Je vais partir.=Ayrılacağım.|Tu vas manger.=Yemek yiyeceksin.|Il va dormir.=Uyuyacak.|Nous allons étudier.=Ders çalışacağız.'),
  lesson('tenses','past','Le passé composé · Geçmiş zaman','Bu örneklerde avoir ve geçmiş zaman ortacı birlikte kullanılır. Düzenli -er fiilleri -é ile biter.','J’ai parlé.=Konuştum.|Tu as travaillé.=Çalıştın.|Elle a mangé.=Yemek yedi.|Nous avons marché.=Yürüdük.'),
  lesson('conversation','meet','Tanışma','Tanımadığın birine vous ile hitap edebilirsin. Arkadaşlar arasında tu yaygındır.','Bonjour !=Merhaba!|Comment vous appelez-vous ?=Adınız ne?|Je m’appelle Ali.=Benim adım Ali.|Et toi ?=Ya sen?|À bientôt !=Yakında görüşürüz!'),
  lesson('conversation','cafe','Kafede sipariş','Je voudrais kibarca istekte bulunmanı sağlar. S’il vous plaît ifadesini isteğinin sonuna ekleyebilirsin.','Je voudrais un café.=Bir kahve istiyorum.|Sans sucre, merci.=Şekersiz, teşekkürler.|C’est combien ?=Ne kadar?|L’addition, s’il vous plaît.=Hesap lütfen.'),
  lesson('conversation','directions','Yol tarifi','Où est … ? ile yer sorabilirsin. À droite sağa, à gauche sola demektir.','Où est la gare ?=Gar nerede?|Tournez à gauche.=Sola dönün.|Allez tout droit.=Dümdüz gidin.|C’est à droite.=Sağda.'),
  lesson('sentences','daily','Günlük rutin','Özneyle başla, çekimli fiili ve ardından nesneyi yerleştir.','Je bois du lait.=Süt içiyorum.|Tu lis un livre.=Kitap okuyorsun.|Nous prenons le bus.=Otobüse biniyoruz.|Elle aime la musique.=Müziği seviyor.'),
  lesson('sentences','questions','Soru kurma','Est-ce que ifadesini düz cümlenin başına getir. Soru sözcüğü varsa onu en başa yerleştir.','Est-ce que tu viens ?=Geliyor musun?|Où est-ce que tu habites ?=Nerede oturuyorsun?|Quand est-ce que tu pars ?=Ne zaman ayrılıyorsun?|Est-ce que vous avez faim ?=Aç mısınız?')
]
export function FrenchLessons({kind,start,completed}:{kind:Kind;start:(quiz:Quiz)=>void;completed:Set<string>}) {
  const [active,setActive]=useState<typeof lessons[number]>()
  const [query,setQuery]=useUrlString('q')
  const list=lessons.filter(item=>item.kind===kind && searchText([item.title,item.summary,...item.examples.flat()].join(' ')).includes(searchText(query)))
  if(!active)return <><Heading title={moduleNames[kind]} description="Fransızca · Başlangıç"/><input className="mb-4 w-full" type="search" placeholder="Ders veya ifade ara" aria-label="Ders ara" value={query} onChange={e=>setQuery(e.target.value)}/><div className="grid gap-3 sm:grid-cols-2">{list.map(item=><RowLink key={item.id} title={item.title} description={completed.has(item.id)?'Tamamlandı':item.summary} icon={nav[kind][1]} accent="purple" onClick={()=>setActive(item)}/>)}</div>{!list.length && <p>Ders bulunamadı.</p>}</>
  const practice=()=>start(createQuiz(active.id,kind,active.title,active.examples.map(([fr,tr],i)=>({
    id:active.id+'-'+i,prompt:tr,language:'tr',correct:fr,explanation:fr+' · '+tr,
    ...(kind==='sentences'?{tokens:fr.split(' ')}:{input:true})
  }))))
  return <><Back onClick={()=>setActive(undefined)}>Derslere dön</Back><Heading title={active.title} description={active.summary}/><section className="panel lesson padded">{active.examples.map(([fr,tr])=><div className="example" key={fr}><strong lang="fr">{fr}</strong><span>{tr}</span><Listen text={fr}/></div>)}<button className="primary" onClick={practice}>Konu testini çöz</button></section></>
}
