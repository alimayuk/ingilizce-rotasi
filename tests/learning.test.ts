import { describe, expect, it } from 'vitest'
import { conversation, conversationQuestions, grammar, sentences, tenses } from '../src/content'
import frequencies from '../src/data/word-frequencies.json'
import { createQuiz, dayKey, derive, grade, intervals, mergeEvents, restartAttempt, shiftDay, verbQuestions, verbSections, wordQuestion, wordSections, wordStatus, words } from '../src/learning'
import type { EventData, Question, StudyEvent } from '../src/types'
const today = '2026-11-27'
const date = (day: string) => Date.parse(day + 'T12:00:00Z')
const event = (data: EventData, day = today): StudyEvent => ({...data, id: crypto.randomUUID(), at: date(day)})
const complete = (verb = false) => {
  const group = (verb ? verbSections : wordSections)[0]
  let quiz = createQuiz(verb ? 'vsec-1' : 'wsec-1', verb ? 'verbs' : 'words', 'Bölüm 1', verb ? verbQuestions(group) : group.map(word=>wordQuestion(word)), true)
  const outcomes: ReturnType<typeof grade>[] = []
  for (const question of quiz.questions) {
    const result = grade(quiz,question.correct)
    outcomes.push(result)
    quiz = result.quiz
  }
  return { outcomes, quiz }
}
describe('10 soruluk hatasız bölümler', () => {
  for (const [module, sections, build] of [['words',wordSections,(group: typeof words) => group.map(word=>wordQuestion(word))],['verbs',verbSections,verbQuestions]] as const) {
    it(module + ' · 10. sorudaki hata ilerlemeyi ve kilidi sıfırlar', () => {
      let quiz = createQuiz(module + '-1', module, 'İlk bölüm', build(sections[0]), true)
      const expectedOrder = quiz.questions.map(q => q.id)
      const initial = quiz
      for (let i = 0; i < 9; i++) {
        const answer = grade(quiz, quiz.questions[i].correct)
        expect(answer.completion).toBeUndefined()
        quiz = answer.quiz
      }
      const tenth = quiz.questions[9]
      const missed = grade(quiz, tenth.options!.find(option => option !== tenth.correct)!)
      expect(missed).toMatchObject({correct:false, learned:[], quiz:{index:9, done:false, errors:1, attemptCorrect:0, restartAfter:missed.selected}})
      expect(missed.completion).toBeUndefined()
      expect(missed.quiz.questions.map(q => q.id)).toEqual(expectedOrder)
      const restored = derive([event(JSON.parse(JSON.stringify(missed)))],today)
      expect(restored.completed.size).toBe(0)
      expect(restored.quiz).toMatchObject({index:9,restartAfter:missed.selected})
      expect(initial.index).toBe(0)
      quiz = restartAttempt(missed.quiz)
      expect(quiz).toMatchObject({index:0,errors:1,attemptCorrect:0})
      expect(quiz.restartAfter).toBeUndefined()
      for (let i = 0; i < 10; i++) {
        const answer = grade(quiz, quiz.questions[i].correct)
        if (i === 9) {
          expect(answer.completion).toBe(quiz.id)
          expect(answer.learned).toHaveLength(module === 'words' ? 10 : 0)
          expect(answer.quiz).toMatchObject({done:true,index:10,errors:1,attemptCorrect:10})
        }
        quiz = answer.quiz
      }
    })
  }
  it('deneme boyunca cevapların konumunu karıştırır ve yeniden denemede değiştirir', () => {
    const raw = wordSections[0].map(word=>wordQuestion(word))
    const orders = new Set(Array.from({length:30}, () => createQuiz('wsec-1','words','Bölüm',raw,true).questions[0].options!.join('|')))
    expect(orders.size).toBeGreaterThan(5)
  })
})
describe('tekrar takvimi ve istatistikler', () => {
  it('önceki kelime bölümünü tamamlanmış olarak gösterir ve tekrar çözmeleri tek sayar', () => {
    const {outcomes,quiz} = complete()
    const completion = outcomes.at(-1)!
    const events = [event(completion),event(completion)]
    const p = derive(events,today)
    expect(p.wordCompletions.size).toBe(1)
    expect(p.wordCompletions.get('wsec-1')).toEqual(quiz)
    expect(p.started).toBe(10)
    expect(derive([...events,event({type:'reset'})],today).wordCompletions.size).toBe(0)
  })
  it('yalnızca tamamlanan bölüm kelimeyi ertesi gün tekrar listesine alır ve yedi başarılı tekrarla öğrenildi sayar', () => {
    const { outcomes } = complete()
    const events = outcomes.map((outcome,i) => ({...event(outcome), at:date(today)+i}))
    const word = wordSections[0][0]
    expect(derive(events.slice(0,1),today).byWord.get(word.id)?.due).toBeUndefined()
    expect(derive(events,today)).toMatchObject({started:10,learned:0,due:[]})
    let day = shiftDay(today,1)
    expect(derive(events,day).due).toContain(word.id)
    const quiz = createQuiz('review','review','Tekrar',[wordQuestion(word)])
    for (let stage = 0; stage < intervals.length; stage++) {
      events.push(event(grade(quiz,word.tr),day) as typeof events[number])
      const projection = derive(events,day)
      expect(projection.byWord.get(word.id)?.stage).toBe(stage+1)
      expect(projection.completed).toContain('wsec-1')
      expect(projection.learned).toBe(stage===6 ? 1 : 0)
      day = shiftDay(day, intervals[Math.min(stage+1,6)])
      expect(projection.byWord.get(word.id)?.due).toBe(day)
    }
    const miss = quiz.questions[0].options!.find(option => option !== word.tr)!
    const result = grade(quiz,miss)
    const broken = derive([...events,event(result,day)], day)
    expect(broken.byWord.get(word.id)).toMatchObject({stage:0,due:shiftDay(day,1),wrong:1})
    expect(wordStatus(broken.byWord.get(word.id),shiftDay(day,1))).toBe('Tekrar gerekiyor')
    expect(broken.completed).toContain('wsec-1')
  })
  it('iki cihaz aynı tekrar aralığını cevapladığında takvimi bir kez ilerletir', () => {
    const { outcomes } = complete()
    const word = wordSections[0][0]
    const quiz = createQuiz('review','review','Tekrar',[wordQuestion(word)])
    const day = shiftDay(today,1)
    const result = grade(quiz,word.tr)
    const progress = derive([...outcomes.map(outcome => event(outcome)),event(result,day),event(result,day)],day)
    expect(progress.review.right).toBe(2)
    expect(progress.byWord.get(word.id)).toMatchObject({stage:1,due:shiftDay(day,3)})
  })
  it('kayıtları kimliğe göre birleştirir ve sıfırlamadan önceki çalışmaları atlar', () => {
    const e = event({type:'time',seconds:59})
    const tomorrow = shiftDay(today,1)
    const other = event({type:'time',seconds:18},tomorrow)
    expect(derive(mergeEvents([e],[e,other]),tomorrow)).toMatchObject({streak:2,longest:2,today:{seconds:18}})
    const wipe = {...event({type:'reset'},tomorrow), at:other.at+1}
    expect(derive(mergeEvents([e,other],[wipe]),tomorrow)).toMatchObject({streak:0,longest:0,today:{seconds:0}})
  })
  it('gün değişimini İstanbul saatine göre hesaplar', () => {
    expect(dayKey(Date.parse('2026-11-26T21:00:00Z'))).toBe(today)
    expect(dayKey(Date.parse('2026-11-26T20:59:59Z'))).toBe('2026-11-26')
  })
})
describe('yayına alınan içerik grubunun tutarlılığı', () => {
  it('benzersiz kelime ve fiil bölümlerinde onar öğe tutar', () => {
    expect(new Set(words.map(w => w.id)).size).toBe(words.length)
    expect(new Set(words.map(w => w.en)).size).toBe(words.length)
    expect(wordSections.flat()).toHaveLength(words.length)
    expect(verbSections.every(section => section.length === 10)).toBe(true)
    expect(verbSections.flat()).toHaveLength(70)
    expect(words.every(w => w.tr && w.pos && w.level && w.enExample && w.trExample)).toBe(true)
  })
  it('bir seviyedeki kelimeleri kullanım sıklığı azalan sırada sunar', () => {
    const scores: Record<string, number> = frequencies.scores
    for (let i = 1; i < words.length; i++) {
      if (words[i].level === words[i-1].level) expect(scores[words[i].en]).toBeLessThanOrEqual(scores[words[i-1].en])
    }
  })
  it('her çoktan seçmeli soruda birbirinden farklı beş seçenek ve tek doğru bulunur', () => {
    const check = (q: Question) => {
      if (!q.options) return
      expect(q.options).toHaveLength(5)
      expect(new Set(q.options).size).toBe(5)
      expect(q.options.filter(option => option === q.correct)).toHaveLength(1)
    }
    for (let i=0;i<3;i++) {
      for (const word of words) {
        const question = wordQuestion(word)
        check(question)
        expect(question.options?.some(s => word.alternatives.includes(s) && s !== word.tr)).toBe(false)
      }
      verbSections.flatMap(verbQuestions).forEach(check)
      conversation.flatMap(conversationQuestions).forEach(check)
    }
    ;[...grammar,...tenses,...sentences].flatMap(lesson => lesson.questions).forEach(check)
    expect(tenses).toHaveLength(13)
    expect(conversation).toHaveLength(18)
    expect(sentences).toHaveLength(4)
  })
})
