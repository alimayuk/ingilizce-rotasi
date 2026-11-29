import { describe, expect, it } from 'vitest'
import { findLessons, grammar, tenses } from '../src/content'

describe('Genişletilmiş ders kataloğu',()=>{
  it('kullanıcının konu başlıklarını ve zaman derslerini gramer aramasında bulur',()=>{
    for (const [title,id] of [
      ['READING COMPREHENSION','g-reading-a2'],['PAST PERFECT TENSE','t-past-perfect'],
      ['POSSESSIVE ADJECTIVES','g-possessives'],['CONDITIONAL CLAUSES TYPE-MIXED','g-conditional-mixed'],
      ['EXERCISES WITH WAS – WERE','g-practice-was-were'],['ADVICE – SUGGESTION – RECOMMENDATION','g-advice-suggestions'],
    ]) expect(findLessons('grammar',title).map(lesson=>lesson.id)).toContain(id)
    expect(findLessons('grammar','', 'Zamanlar')).toEqual(tenses)
  })
  it('benzersiz gramer, zaman ve soru kimlikleri tutar ve önemli konuları kapsar',()=>{
    const lessons=[...grammar,...tenses]
    expect(grammar).toHaveLength(167)
    expect(tenses).toHaveLength(13)
    expect(new Set(lessons.map(l=>l.id)).size).toBe(lessons.length)
    const questions=lessons.flatMap(l=>l.questions)
    expect(new Set(questions.map(q=>q.id)).size).toBe(questions.length)
    const ids=new Set(lessons.map(l=>l.id))
    for(const id of [
      't-past-perfect', 't-past-perfect-continuous', 'g-reported-wh', 'g-reported-auxiliaries',
      'g-conditional-zero','g-conditional-one','g-conditional-two','g-conditional-three','g-conditional-mixed',
      'g-relative-quantified','g-passive-reporting','g-subjunctive-adjectives','g-participle-clauses','g-inversion',
      'g-reflexives','g-have-got','g-time-clock','g-irregular-nouns',
    ]) expect(ids.has(id)).toBe(true)
  })
  it('18 bağımsız alıştırma setinde üçer soru ve okumalarda metinle birlikte dörder soru sunar',()=>{
    const practice=grammar.filter(l=>l.group==='Alıştırmalar')
    expect(practice).toHaveLength(18)
    expect(practice.every(l=>l.questions.length===3)).toBe(true)
    const reading=grammar.filter(l=>l.group==='Okuma')
    expect(reading).toHaveLength(2)
    for(const l of reading) {
      expect(l.passage).toBeTruthy()
      expect(l.questions).toHaveLength(4)
      expect(l.questions.every(q=>q.context===l.passage)).toBe(true)
    }
  })
})
