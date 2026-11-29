import { describe, expect, it } from 'vitest'
import type { Course, Item, Lesson } from '../content/types.ts'
import { answer, current, FADE_STABILITY_DAYS, fadedItems, next, progress, result, reveal, REVIEW_IN_LESSON, REVIEW_SIZE, sandhiItem, startLesson, startReview, type Answer, type Exercise, type Grade, type LessonRun, type Step } from './engine.ts'
import { scheduleSession, type CardState } from '../progress/scheduler.ts'

// A copy of the Unit 4 sample Lesson, so content edits don't move these tests.
const ITEMS: Item[] = [
  { id: 'nihao', hanzi: '你好', pinyin: 'nǐ hǎo', german: 'Hallo', kind: 'phrase', level: 'travel', source: 'handedict' },
  { id: 'xiexie', hanzi: '谢谢', pinyin: 'xièxie', german: 'Danke', kind: 'phrase', level: 1, source: 'handedict' },
  { id: 'shui', hanzi: '水', pinyin: 'shuǐ', german: 'Wasser', kind: 'word', level: 1, source: 'handedict' },
  { id: 'cha', hanzi: '茶', pinyin: 'chá', german: 'Tee', kind: 'word', level: 1, source: 'handedict' },
  { id: 'woyao', hanzi: '我要', pinyin: 'wǒ yào', german: 'Ich möchte …', kind: 'phrase', level: 'travel', source: 'ai' },
  { id: 'zhege', hanzi: '这个', pinyin: 'zhège', german: 'dieses hier', kind: 'word', level: 'travel', source: 'handedict' },
  { id: 'bula', hanzi: '不辣', pinyin: 'bú là', german: 'nicht scharf', kind: 'phrase', level: 'travel', source: 'ai', phonemes: 'pu↗la↘' },
  { id: 'maidan', hanzi: '买单', pinyin: 'mǎidān', german: 'Die Rechnung, bitte!', kind: 'phrase', level: 'travel', source: 'handedict' },
]

const line = (speaker: string, hanzi: string, pinyin: string, german: string, items: string[] = []) => ({
  speaker,
  learner: speaker === 'Du',
  hanzi,
  pinyin,
  german,
  items,
})

const LESSON: Lesson = {
  id: 'food-drink-1',
  unit: 'food-drink',
  stage: 1,
  order: 1,
  title: 'Im Restaurant bestellen',
  scene: [
    line('Kellnerin', '你好！', 'nǐ hǎo!', 'Hallo!'),
    line('Du', '你好！我要这个。', 'nǐ hǎo! wǒ yào zhège.', 'Hallo! Ich möchte das hier.', ['woyao', 'zhege']),
    line('Kellnerin', '辣吗？', 'là ma?', 'Scharf?'),
    line('Du', '不辣，谢谢。我要茶。', 'bú là, xièxie. wǒ yào chá.', 'Nicht scharf, danke. Ich möchte Tee.', ['bula', 'cha']),
    line('Kellnerin', '水呢？', 'shuǐ ne?', 'Und Wasser?', ['shui']),
    line('Du', '要，谢谢！', 'yào, xièxie!', 'Ja, danke!'),
    line('Du', '买单！', 'mǎidān!', 'Die Rechnung, bitte!', ['maidan']),
  ],
  newItems: ['shui', 'cha', 'woyao', 'zhege', 'bula', 'maidan'],
  sentences: [
    { id: 'want-this', items: ['woyao', 'zhege'], german: 'Ich möchte das hier.' },
    { id: 'want-tea', items: ['woyao', 'cha'], german: 'Ich möchte Tee.' },
    { id: 'not-spicy-thanks', items: ['bula', 'xiexie'], german: 'Nicht scharf, danke.' },
  ],
  pinned: [],
  drills: { tones: [], sounds: [] },
}

// A Unit 0 tone Lesson: no Scene, built around syllables heard alone.
const TONE_LESSON: Lesson = {
  id: 'pinyin-1',
  unit: 'pinyin',
  stage: 1,
  order: 1,
  title: 'Die vier Töne',
  scene: [],
  newItems: [],
  sentences: [],
  pinned: [],
  drills: {
    tones: ['ma1', 'ma2', 'ma3', 'ma4', 'nü3', 'lü4'],
    sounds: [
      ['zhi1', 'chi1', 'shi1'],
      ['ji1', 'qi1', 'xi1'],
    ],
  },
}

function course(lesson: Lesson = LESSON): Course {
  return {
    items: Object.fromEntries(ITEMS.map((item) => [item.id, item])),
    stages: [{ stage: 1, title: 'Survival', units: [{ id: lesson.unit, stage: 1, order: 4, title: 'Essen', lessons: [lesson] }] }],
  }
}

/** A fixed pseudo-random sequence, so generation is repeatable. */
function seeded(seed = 1): () => number {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

const start = (options: Parameters<typeof startLesson>[2] = {}, lesson = LESSON) =>
  startLesson(course(lesson), lesson.id, { random: seeded(), ...options })

/** Every step from here to the end, without answering. */
function steps(run: LessonRun): Step[] {
  const all: Step[] = []
  for (let r = run; current(r).type !== 'done'; r = next(r)) all.push(current(r))
  return all
}

/** The right answer to a step, from the step's own data. */
function rightAnswer(step: Step): Answer {
  if (step.type === 'role-play') return { line: step.turn.line }
  if (step.type !== 'exercise') throw new Error(`${step.type} takes no answer`)
  const e = step.exercise
  switch (e.kind) {
    case 'listen':
      return { choice: e.item }
    case 'tone':
    case 'sound':
      return { choice: e.syllable.pinyin }
    case 'tiles-zh':
    case 'tiles-de':
      return { tiles: e.answer }
    case 'match':
      return { mismatched: [] }
  }
}

function wrongAnswer(step: Step): Answer {
  if (step.type === 'role-play') return { line: step.turn.options.find((o) => o !== step.turn.line)! }
  if (step.type !== 'exercise') throw new Error(`${step.type} takes no answer`)
  const e = step.exercise
  switch (e.kind) {
    case 'listen':
      return { choice: e.options.find((o) => o !== e.item)! }
    case 'tone':
    case 'sound':
      return { choice: e.options.find((o) => o !== e.syllable.pinyin)! }
    case 'tiles-zh':
    case 'tiles-de':
      return { tiles: [...e.answer].reverse() }
    case 'match':
      return { mismatched: [e.items[0]] }
  }
}

interface PlayOptions {
  /** Answer wrong while this returns true for the step. */
  miss?: (step: Step) => boolean
  /** Milliseconds taken per answer. */
  ms?: (step: Step) => number
  hint?: (step: Step) => boolean
}

/** Plays a Lesson to the end; returns the finished run and the steps in the order they came. */
function play(run: LessonRun, { miss = () => false, ms = () => 3000, hint = () => false }: PlayOptions = {}) {
  const seen: Step[] = []
  while (current(run).type !== 'done') {
    const step = current(run)
    seen.push(step)
    if (step.type !== 'scene' && step.type !== 'learn') {
      run = answer(run, miss(step) ? wrongAnswer(step) : rightAnswer(step), { ms: ms(step), hint: hint(step) }).run
    }
    run = next(run)
  }
  return { run, seen }
}

const isKind = (kind: Exercise['kind']) => (step: Step) => step.type === 'exercise' && step.exercise.kind === kind

describe('a Lesson', () => {
  it('opens with its Scene, then 10–15 Exercises of every kind, then the Role-play, then the end', () => {
    const all = steps(start())

    expect(all[0].type).toBe('scene')
    const exercises = all.filter((s) => s.type === 'exercise')
    expect(exercises.length).toBeGreaterThanOrEqual(10)
    expect(exercises.length).toBeLessThanOrEqual(15)
    expect(new Set(exercises.map((s) => s.exercise.kind))).toEqual(new Set(['listen', 'tone', 'tiles-zh', 'tiles-de', 'match']))
    const firstRole = all.findIndex((s) => s.type === 'role-play')
    expect(firstRole).toBeGreaterThan(all.findLastIndex((s) => s.type === 'exercise'))
  })

  it('asks to listen and pick the meaning of every new Item, against two other Items with a different German', () => {
    const listens = exercisesOf(start(), 'listen')

    expect(listens.map((e) => e.item).sort()).toEqual([...LESSON.newItems].sort())
    for (const e of listens) {
      expect(e.options).toHaveLength(3)
      expect(e.options).toContain(e.item)
      expect(new Set(e.options.map((id) => ITEMS.find((i) => i.id === id)!.german)).size).toBe(3)
    }
  })

  it('drills the base tone of a syllable heard alone: 辣 or 不 in 不辣 (bú là) is asked as là or bù', () => {
    const tones = exercisesOf(start(), 'tone')

    expect(tones.length).toBeGreaterThanOrEqual(2)
    for (const e of tones) {
      expect(e.options).toHaveLength(4)
      expect(e.options).toContain(e.syllable.pinyin)
    }
    const bula = [1, 2, 3, 4, 5, 6, 7, 8]
      .flatMap((seed) => exercisesOf(start({ random: seeded(seed) }), 'tone'))
      .find((e) => e.item === 'bula')!
    expect(bula.syllable).toMatchObject({ hanzi: '不', pinyin: 'bù', tone: 4 })
    expect(bula.options).toEqual(['bū', 'bú', 'bǔ', 'bù'])
  })
})

function exercisesOf<K extends Exercise['kind']>(run: LessonRun, kind: K): Extract<Exercise, { kind: K }>[] {
  return steps(run).flatMap((s) => (s.type === 'exercise' && s.exercise.kind === kind ? [s.exercise as Extract<Exercise, { kind: K }>] : []))
}

/** Moves on to the first Exercise. */
function toFirstExercise(run: LessonRun): LessonRun {
  while (current(run).type !== 'exercise') run = next(run)
  return run
}

describe('answering', () => {
  it('says whether an answer is right', () => {
    const run = toFirstExercise(start())
    const step = current(run)

    expect(answer(run, wrongAnswer(step), { ms: 1000 }).correct).toBe(false)
    expect(answer(run, rightAnswer(step), { ms: 1000 }).correct).toBe(true)
  })

  it('brings every missed Exercise back once, after the other Exercises and before the Role-play', () => {
    const missedOnce = new Set<Exercise>()
    const { seen } = play(start(), {
      miss: (step) => {
        if (!isKind('listen')(step) || step.type !== 'exercise') return false
        if (missedOnce.has(step.exercise)) return true // wrong again on the retry
        missedOnce.add(step.exercise)
        return true
      },
    })

    const listens = seen.filter(isKind('listen'))
    expect(listens).toHaveLength(LESSON.newItems.length * 2)
    const retries = seen.flatMap((s, i) => (s.type === 'exercise' && s.retry ? [i] : []))
    expect(retries).toHaveLength(LESSON.newItems.length)
    const lastFirstTry = seen.findLastIndex((s) => s.type === 'exercise' && !s.retry)
    const firstRole = seen.findIndex((s) => s.type === 'role-play')
    expect(Math.min(...retries)).toBeGreaterThan(lastFirstTry)
    expect(Math.max(...retries)).toBeLessThan(firstRole)
  })
})

describe('the session result', () => {
  it('grades every practised Item Good when it was always answered cleanly', () => {
    const { run } = play(start())

    const { grades } = result(run)
    expect(Object.keys(grades).sort()).toEqual(['bula', 'cha', 'maidan', 'shui', 'woyao', 'xiexie', 'zhege'])
    expect(Object.values(grades).every((g) => g === 'good')).toBe(true)
  })

  it('grades an Item Again after any mistake, even when the retry was right', () => {
    let missed = false
    const { run } = play(start(), {
      miss: (step) => {
        if (missed || !(step.type === 'exercise' && step.exercise.kind === 'listen' && step.exercise.item === 'cha')) return false
        missed = true
        return true
      },
    })

    expect(result(run).grades).toMatchObject({ cha: 'again', shui: 'good' })
  })

  it('grades an Item Hard when a hint was used or an answer took longer than 15 seconds', () => {
    const about = (id: string) => (step: Step) => step.type === 'exercise' && step.exercise.kind === 'listen' && step.exercise.item === id
    const { run } = play(start(), {
      hint: about('shui'),
      ms: (step) => (about('maidan')(step) ? 15_001 : about('cha')(step) ? 15_000 : 3000),
    })

    expect(result(run).grades).toMatchObject({ shui: 'hard', maidan: 'hard', cha: 'good' })
  })

  it('grades a mistake in the Role-play as Again for the Items of that line', () => {
    const { run } = play(start(), {
      miss: (step) => step.type === 'role-play' && LESSON.scene[step.turn.line].items.includes('maidan'),
    })

    expect(result(run).grades).toMatchObject({ maidan: 'again', cha: 'good' })
  })
})

describe('XP', () => {
  it('is 15 for a first finish without mistakes (10 + 5)', () => {
    expect(result(play(start()).run)).toMatchObject({ mistakes: 0, xp: 15 })
  })

  it('is 10 for a first finish with mistakes', () => {
    const { run } = play(start(), { miss: isKind('match') })
    expect(result(run)).toMatchObject({ mistakes: 2, xp: 10 })
  })

  it('is 5 for redoing a finished Lesson, with or without mistakes', () => {
    expect(result(play(start({ redo: true })).run).xp).toBe(5)
    expect(result(play(start({ redo: true }), { miss: isKind('match') }).run).xp).toBe(5)
  })
})

describe('generated Exercises', () => {
  it('uses every authored sentence for tiles, both ways, with extra tiles in the bank', () => {
    const run = start()
    const zh = exercisesOf(run, 'tiles-zh')
    const de = exercisesOf(run, 'tiles-de')

    expect([...zh, ...de].map((e) => e.sentence).sort()).toEqual(['not-spicy-thanks', 'want-tea', 'want-this'])
    expect(zh.length).toBeGreaterThan(0)
    expect(de.length).toBeGreaterThan(0)
    const tea = [...zh, ...de].find((e) => e.sentence === 'want-tea')!
    expect(tea.answer).toEqual(tea.kind === 'tiles-zh' ? ['woyao', 'cha'] : ['Ich', 'möchte', 'Tee.'])
    for (const e of [...zh, ...de]) {
      expect(e.bank.length).toBeGreaterThan(e.answer.length)
      expect(e.bank).toEqual(expect.arrayContaining(e.answer))
    }
  })

  it('matches pairs of new Items', () => {
    const [match] = exercisesOf(start(), 'match')
    expect(match.items.length).toBeGreaterThanOrEqual(4)
    expect(LESSON.newItems).toEqual(expect.arrayContaining(match.items))
  })

  it("plays the Role-play from the Scene: the other speaker's line, then the Learner picks their answer", () => {
    const turns = steps(start()).flatMap((s) => (s.type === 'role-play' ? [s.turn] : []))

    expect(turns.map((t) => t.line)).toEqual([1, 3, 5, 6])
    expect(turns.map((t) => t.prompt)).toEqual([0, 2, 4, undefined])
    for (const turn of turns) {
      expect(turn.options).toContain(turn.line)
      expect(turn.options.length).toBe(3)
      expect(turn.options.every((i) => LESSON.scene[i].learner)).toBe(true)
    }
  })

  it('uses a pinned Exercise in place of the generated one', () => {
    const lesson: Lesson = { ...LESSON, pinned: [{ type: 'tone', items: ['maidan'] }, { type: 'listen', items: ['xiexie'] }] }
    const run = start({}, lesson)

    const tones = exercisesOf(run, 'tone').filter((e) => e.item === 'maidan')
    expect(tones).toHaveLength(1)
    expect(tones[0].syllable.pinyin).toBe('mǎi')
    expect(exercisesOf(run, 'listen').map((e) => e.item)).toContain('xiexie')
    expect(steps(run).filter((s) => s.type === 'exercise').length).toBeLessThanOrEqual(15)
  })

  it('skips the Scene in a Lesson without one (Unit 0 tone Lessons)', () => {
    const lesson: Lesson = { ...LESSON, scene: [] }
    const all = steps(start({}, lesson))
    expect(all[0].type).toBe('learn')
    expect(all.some((s) => s.type === 'role-play')).toBe(false)
  })
})

describe('a tone Lesson (Unit 0)', () => {
  const run = () => start({}, TONE_LESSON)

  it('is a tones card and a sounds card, then only Exercises: no Scene and no Role-play', () => {
    const all = steps(run())
    expect(all.slice(0, 2).map((s) => s.type === 'learn' && s.card.kind)).toEqual(['tones', 'sounds'])
    expect(all.slice(2).every((s) => s.type === 'exercise')).toBe(true)
  })

  it('drills the tone of every authored syllable, heard alone, against its four toned spellings', () => {
    const tones = exercisesOf(run(), 'tone')

    expect(tones.map((e) => e.syllable.key).sort()).toEqual(['lü4', 'ma1', 'ma2', 'ma3', 'ma4', 'nü3'])
    const nü = tones.find((e) => e.syllable.key === 'nü3')!
    expect(nü.syllable).toMatchObject({ pinyin: 'nǚ', tone: 3 })
    expect(nü.options).toEqual(['nǖ', 'nǘ', 'nǚ', 'nǜ'])
    expect(nü.items).toEqual([])
  })

  it('asks which of a set of similar syllables is heard, once per set, playing any one of them', () => {
    const sounds = exercisesOf(run(), 'sound')

    expect(sounds).toHaveLength(2)
    expect(sounds.map((e) => [...e.options].sort())).toEqual(
      expect.arrayContaining([
        ['chī', 'shī', 'zhī'],
        ['jī', 'qī', 'xī'],
      ]),
    )
    for (const e of sounds) {
      expect(e.options).toContain(e.syllable.pinyin)
      expect(e.items).toEqual([])
    }
    const heard = new Set(
      [1, 2, 3, 4, 5, 6, 7, 8].flatMap((seed) => exercisesOf(start({ random: seeded(seed) }, TONE_LESSON), 'sound')).map((e) => e.syllable.key),
    )
    expect(heard.size).toBeGreaterThan(2)
  })

  it('takes the spelling of the heard syllable as the right answer to a sound drill', () => {
    let r = run()
    while (current(r).type !== 'done' && !isKind('sound')(current(r))) r = next(r)
    const e = (current(r) as Extract<Step, { type: 'exercise' }>).exercise as Extract<Exercise, { kind: 'sound' }>

    expect(answer(r, { choice: e.syllable.pinyin }, { ms: 1000 }).correct).toBe(true)
    expect(answer(r, { choice: e.options.find((o) => o !== e.syllable.pinyin)! }, { ms: 1000 }).correct).toBe(false)
  })

  it('earns XP for a clean finish, with no Item to grade', () => {
    expect(result(play(run()).run)).toEqual({ grades: {}, mistakes: 0, xp: 15 })
  })
})

describe('the third-tone sandhi hint', () => {
  const keyi: Item = { id: 'keyi', hanzi: '可以', pinyin: 'kěyǐ', german: 'darf ich?', kind: 'word', level: 2, source: 'handedict' }
  const withKeyi = (lesson: Lesson): Course => ({ ...course(lesson), items: { ...course(lesson).items, keyi } })
  const exercise = (items: string[]): Step => ({ type: 'exercise', exercise: { kind: 'match', items }, retry: false })

  it('names the Item of a step where two third tones meet: 可以 kěyǐ, 你好 nǐ hǎo', () => {
    expect(sandhiItem(withKeyi(LESSON), LESSON, exercise(['shui', 'keyi']))).toBe('keyi')
    expect(sandhiItem(course(), LESSON, exercise(['nihao']))).toBe('nihao')
  })

  it('names none where no two third tones meet: 水 shuǐ, 买单 mǎidān, 我要 wǒ yào', () => {
    expect(sandhiItem(course(), LESSON, exercise(['shui', 'maidan', 'woyao']))).toBeUndefined()
    expect(sandhiItem(course(), LESSON, { type: 'scene' })).toBeUndefined()
  })

  it('looks at the Items highlighted in the Scene for the Scene step', () => {
    const lesson: Lesson = { ...LESSON, scene: [...LESSON.scene, line('Du', '可以吗？', 'kěyǐ ma?', 'Darf ich?', ['keyi'])] }
    expect(sandhiItem(withKeyi(lesson), lesson, { type: 'scene' })).toBe('keyi')
  })
})

describe('progress', () => {
  it('runs from 0 to 1 over the steps, and grows with a re-queued Exercise', () => {
    let run = start()
    expect(progress(run)).toBe(0)
    run = toFirstExercise(run)
    const before = run.steps.length
    run = answer(run, wrongAnswer(current(run)), { ms: 1000 }).run
    expect(run.steps.length).toBe(before + 1)
    expect(progress(play(run).run)).toBe(1)
  })
})

// Items learnt in earlier Lessons, not used by the sample Lesson.
const OLD_ITEMS: Item[] = [
  { id: 'qian', hanzi: '钱', pinyin: 'qián', german: 'Geld', kind: 'word', level: 1, source: 'handedict' },
  { id: 'duoshao', hanzi: '多少', pinyin: 'duōshao', german: 'wie viel', kind: 'word', level: 1, source: 'handedict' },
  { id: 'yuan', hanzi: '元', pinyin: 'yuán', german: 'Yuan', kind: 'word', level: 1, source: 'handedict' },
]

function courseWithOldItems(): Course {
  const c = course()
  return { ...c, items: { ...c.items, ...Object.fromEntries(OLD_ITEMS.map((item) => [item.id, item])) } }
}

const review = (items: string[], options: Parameters<typeof startReview>[2] = {}) =>
  startReview(courseWithOldItems(), items, { random: seeded(), ...options })

describe('a review session', () => {
  const due = ['qian', 'nihao', 'duoshao', 'yuan']

  it('is only Exercises: a listen-and-pick for every due Item, then match pairs of them', () => {
    const all = steps(review(due))

    expect(all.every((s) => s.type === 'exercise')).toBe(true)
    expect(exercisesOf(review(due), 'listen').map((e) => e.item).sort()).toEqual([...due].sort())
    expect(all.at(-1)).toMatchObject({ exercise: { kind: 'match' } })
    expect((all.at(-1) as Extract<Step, { type: 'exercise' }>).exercise.items.sort()).toEqual([...due].sort())
  })

  it('picks wrong options from the other Items with a different German', () => {
    for (const e of exercisesOf(review(due), 'listen')) {
      expect(e.options).toHaveLength(3)
      expect(e.options).toContain(e.item)
      expect(new Set(e.options).size).toBe(3)
    }
  })

  it('brings a missed Exercise back once at the end, and grades its Item Again', () => {
    const { run, seen } = play(review(due), { miss: (step) => step.type === 'exercise' && !step.retry && isKind('listen')(step) && step.exercise.items[0] === 'qian' })

    expect(seen.at(-1)).toMatchObject({ type: 'exercise', retry: true, exercise: { kind: 'listen', item: 'qian' } })
    expect(result(run).grades).toEqual({ qian: 'again', nihao: 'good', duoshao: 'good', yuan: 'good' })
    expect(result(run).mistakes).toBe(1)
  })

  it('grades Hard for a slow answer, like a Lesson', () => {
    const { run } = play(review(['qian', 'nihao']), { ms: (step) => (isKind('listen')(step) && step.type === 'exercise' && step.exercise.items[0] === 'nihao' ? 20_000 : 2000) })

    expect(result(run).grades).toEqual({ qian: 'good', nihao: 'hard' })
  })

  it('earns no Lesson XP: reviewed Items earn their XP when the session is saved', () => {
    expect(result(play(review(due)).run).xp).toBe(0)
  })

  it(`takes at most ${REVIEW_SIZE} Items, in the order given (the most overdue first)`, () => {
    const big = courseWithOldItems()
    for (let i = 0; i < REVIEW_SIZE + 5; i++) big.items[`w${i}`] = { ...OLD_ITEMS[0], id: `w${i}`, german: `Wort ${i}` }
    const all = Array.from({ length: REVIEW_SIZE + 5 }, (_, i) => `w${i}`)
    const listens = exercisesOf(startReview(big, all, { random: seeded() }), 'listen')
    expect(listens.map((e) => e.item).sort()).toEqual(all.slice(0, REVIEW_SIZE).sort())
  })

  it('skips Items that are no longer in the Course', () => {
    expect(exercisesOf(review(['qian', 'gone']), 'listen').map((e) => e.item)).toEqual(['qian'])
  })
})

describe('review Items mixed into a Lesson', () => {
  const mixed = (due: string[]) => startLesson(courseWithOldItems(), LESSON.id, { random: seeded(), review: due })

  it(`adds a listen-and-pick for up to ${REVIEW_IN_LESSON} due Items from earlier Lessons, among the other Exercises`, () => {
    const run = mixed(['qian', 'nihao', 'duoshao', 'yuan'])
    const all = steps(run)

    const reviewed = exercisesOf(run, 'listen').filter((e) => !LESSON.newItems.includes(e.item)).map((e) => e.item)
    expect(reviewed).toEqual(['qian', 'nihao', 'duoshao'])
    const exercises = all.filter((s) => s.type === 'exercise')
    expect(exercises.length).toBeLessThanOrEqual(15)
    expect(all.findIndex((s) => s.type === 'role-play')).toBeGreaterThan(all.findLastIndex((s) => s.type === 'exercise'))
  })

  it('gives a due Item the Lesson practises anyway no extra Exercise', () => {
    const run = mixed(['shui', 'qian'])

    expect(exercisesOf(run, 'listen').filter((e) => e.item === 'shui')).toHaveLength(1)
    expect(exercisesOf(run, 'listen').filter((e) => e.item === 'qian')).toHaveLength(1)
  })

  it('grades the mixed-in Items with the rest, and leaves the Lesson XP as it is', () => {
    const { run } = play(mixed(['qian', 'yuan']), { miss: (step) => step.type === 'exercise' && !step.retry && isKind('listen')(step) && step.exercise.items[0] === 'yuan' })

    const r = result(run)
    expect(r.grades).toMatchObject({ qian: 'good', yuan: 'again', shui: 'good' })
    expect(r.xp).toBe(10)
  })

  it('adds nothing when no Item is due', () => {
    const plain = startLesson(courseWithOldItems(), LESSON.id, { random: seeded() })
    expect(steps(mixed([]))).toEqual(steps(plain))
  })
})

describe('learning before practice', () => {
  const learnSteps = (run: LessonRun) => steps(run).flatMap((s) => (s.type === 'learn' ? [s.card] : []))

  it('shows every new Item as a card, in order, after the Scene and before the first Exercise', () => {
    const all = steps(start())

    expect(learnSteps(start())).toEqual(LESSON.newItems.map((item) => ({ kind: 'item', item })))
    const learn = all.flatMap((s, i) => (s.type === 'learn' ? [i] : []))
    expect(Math.min(...learn)).toBe(1)
    expect(Math.max(...learn)).toBeLessThan(all.findIndex((s) => s.type === 'exercise'))
  })

  it('introduces the tones of a tone Lesson with every drill syllable once, by tone', () => {
    const [tones] = learnSteps(start({}, { ...TONE_LESSON, drills: { ...TONE_LESSON.drills, tones: ['ma3', 'lü4', 'ma1', 'ma3'] } }))

    expect(tones).toEqual({
      kind: 'tones',
      syllables: [
        { pinyin: 'mā', tone: 1, key: 'ma1' },
        { pinyin: 'mǎ', tone: 3, key: 'ma3' },
        { pinyin: 'lǜ', tone: 4, key: 'lü4' },
      ],
    })
  })

  it('lets a tone Lesson compare its sound sets side by side', () => {
    const sounds = learnSteps(start({}, TONE_LESSON))[1]

    expect(sounds).toEqual({
      kind: 'sounds',
      sets: [
        ['zhī', 'chī', 'shī'],
        ['jī', 'qī', 'xī'],
      ].map((set) => set.map((pinyin) => expect.objectContaining({ pinyin }))),
    })
  })

  it('introduces the new Items of a tone Lesson after its tones and sounds', () => {
    const lesson: Lesson = { ...TONE_LESSON, newItems: ['shui', 'cha'] }

    expect(learnSteps(start({}, lesson)).map((c) => c.kind)).toEqual(['tones', 'sounds', 'item', 'item'])
  })

  it('has no card for review Items: not in a review session, not when mixed into a Lesson', () => {
    expect(learnSteps(review(['qian', 'nihao']))).toEqual([])
    const mixed = startLesson(courseWithOldItems(), LESSON.id, { random: seeded(), review: ['qian'] })
    expect(learnSteps(mixed).map((c) => c.kind === 'item' && c.item)).toEqual(LESSON.newItems)
  })

  it('takes no answer and grades nothing', () => {
    let run = next(start())
    expect(current(run).type).toBe('learn')
    expect(() => answer(run, { choice: 'shui' }, { ms: 1000 })).toThrow()
    run = toFirstExercise(run)
    expect(result(run).grades).toEqual({})
  })
})

describe('Pinyin fading', () => {
  const LEARNT = new Date('2026-12-01T10:00:00.000Z')
  /** The card after the Item's first Lesson and then one session per grade, each when it fell due. */
  function cardAfter(...grades: Grade[]): CardState {
    let card = scheduleSession({}, { shui: 'good' }, LEARNT).cards[0]
    for (const grade of grades) card = scheduleSession({ shui: card }, { shui: grade }, new Date(card.due)).cards[0]
    return card
  }
  const faded = (card: CardState) => fadedItems({ shui: card }).has('shui')

  // The first 'good' is the 10-minute learning step; the next falls due 2 days later.
  it(`fades once the card is stable for ${FADE_STABILITY_DAYS} days: after the first Lesson and 2 clean reviews`, () => {
    expect(FADE_STABILITY_DAYS).toBe(10)
    expect(faded(cardAfter())).toBe(false)
    expect(faded(cardAfter('good'))).toBe(false)
    expect(faded(cardAfter('good', 'good'))).toBe(true)
  })

  it('stays shown while the Learner only manages Hard', () => {
    expect(faded(cardAfter('hard', 'hard', 'hard'))).toBe(false)
  })

  it('shows the Pinyin again after a mistake, until 3 clean reviews make the card stable again', () => {
    expect(faded(cardAfter('good', 'good', 'again'))).toBe(false)
    expect(faded(cardAfter('good', 'good', 'again', 'good', 'good'))).toBe(false)
    expect(faded(cardAfter('good', 'good', 'again', 'good', 'good', 'good'))).toBe(true)
  })

  it('fades nothing without a card', () => {
    expect(fadedItems({}).size).toBe(0)
  })
})

describe('revealing faded Pinyin', () => {
  it('grades the revealed Item Hard and leaves the other Items of the step alone', () => {
    let run = toFirstExercise(start())
    const step = current(run) as Extract<Step, { type: 'exercise' }>
    const other = LESSON.newItems.find((id) => !step.exercise.items.includes(id))!
    run = reveal(run, other)
    const grades = result(play(run).run).grades

    expect(grades[other]).toBe('hard')
    for (const id of step.exercise.items) expect(grades[id]).toBe('good')
    expect(Object.values(grades).filter((g) => g === 'hard')).toHaveLength(1)
  })

  it('keeps a mistake Again', () => {
    const run = reveal(start(), 'shui')
    const { run: played } = play(run, { miss: (step) => step.type === 'exercise' && !step.retry && step.exercise.items.includes('shui') })

    expect(result(played).grades.shui).toBe('again')
  })

  it('counts on a learning card, before the Item is asked', () => {
    let run = next(start())
    expect(current(run)).toMatchObject({ type: 'learn', card: { kind: 'item', item: LESSON.newItems[0] } })
    run = reveal(run, LESSON.newItems[0])

    expect(result(play(run).run).grades[LESSON.newItems[0]]).toBe('hard')
  })

  it('counts in a review session', () => {
    const run = reveal(review(['qian', 'nihao']), 'nihao')

    expect(result(play(run).run).grades).toEqual({ qian: 'good', nihao: 'hard' })
  })

  it('grades nothing for an Item the session does not practise', () => {
    expect(result(play(reveal(review(['qian']), 'nihao')).run).grades).toEqual({ qian: 'good' })
  })
})
