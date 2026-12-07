import { describe, expect, it } from 'vitest'
import {
  exportSaveBackupCode,
  makeParentChallenge,
  noteWordHit,
  noteWordMiss,
  parentState,
  parseSaveBackupCode,
  prioritizeWeakWords,
} from '../composables/useParentTools'
import {
  looselyHeard,
  matchSpokenWord,
  recognitionUnavailable,
} from '../composables/useRecognition'
import { CHAPTERS, listLessons } from '../data/chapters'
import { countAloud, countPieces } from '../data/mathLessons'
import { buildSpellTiles, wordLetters } from '../data/spellTiles'

describe('Phonics digraph tokenizer & spell tiles', () => {
  it('tokenizes CVC words and RISE digraphs into cohesive phonics graphemes', () => {
    expect(wordLetters('cat')).toEqual(['c', 'a', 't'])
    expect(wordLetters('chop')).toEqual(['ch', 'o', 'p'])
    expect(wordLetters('ship')).toEqual(['sh', 'i', 'p'])
    expect(wordLetters('duck')).toEqual(['d', 'u', 'ck'])
    expect(wordLetters('quack')).toEqual(['qu', 'a', 'ck'])
    expect(wordLetters('king')).toEqual(['k', 'i', 'ng'])
    expect(wordLetters('pink')).toEqual(['p', 'i', 'nk'])
  })

  it('keeps terminal double consonants grouped while splitting medial doubles', () => {
    expect(wordLetters('bell')).toEqual(['b', 'e', 'll'])
    expect(wordLetters('mess')).toEqual(['m', 'e', 'ss'])
    expect(wordLetters('buzz')).toEqual(['b', 'u', 'zz'])
    expect(wordLetters('yellow')).toEqual(['y', 'e', 'l', 'l', 'o', 'w'])
  })

  it('builds spell tiles containing all target graphemes plus non-duplicate distractors', () => {
    const tiles = buildSpellTiles('quack', ['quack', 'duck', 'ship', 'chop'], 2, { strict: true })
    const needed = tiles.filter((t) => t.id.startsWith('need-')).map((t) => t.ch)
    const extras = tiles.filter((t) => t.id.startsWith('extra-')).map((t) => t.ch)
    expect(needed.sort()).toEqual(['a', 'ck', 'qu'])
    for (const ex of extras) {
      expect(['qu', 'a', 'ck']).not.toContain(ex)
    }
  })
})

describe('Speech recognition matching & watchdog fallback', () => {
  it('treats watchdog-timeout and network errors as graceful fallback triggers', () => {
    expect(recognitionUnavailable('watchdog-timeout')).toBe(true)
    expect(recognitionUnavailable('network')).toBe(true)
    expect(recognitionUnavailable('not-allowed')).toBe(true)
    expect(recognitionUnavailable('no-speech')).toBe(false)
  })

  it('matches spoken words tolerantly for young learners', () => {
    expect(matchSpokenWord('I see a cat', ['dog', 'cat', 'pig'])).toBe('cat')
    expect(matchSpokenWord('at', ['cat', 'dog'])).toBe('cat')
    expect(looselyHeard('hop!', 'hop')).toBe(true)
    expect(looselyHeard('', 'hop')).toBe(false)
  })
})

describe('Math counting pedagogy', () => {
  it('converts numbers to natural English count words', () => {
    expect(countAloud(1)).toBe('one')
    expect(countAloud(15)).toBe('fifteen')
    expect(countAloud(24)).toBe('twenty-four')
    expect(countAloud(50)).toBe('fifty')
    expect(countAloud(100)).toBe('one hundred')
  })

  it('splits <=20 into individual objects and >20 into ten-bars plus ones', () => {
    const twelve = countPieces(12)
    expect(twelve.tens).toHaveLength(0)
    expect(twelve.ones).toHaveLength(12)

    const fifty = countPieces(50)
    expect(fifty.tens).toHaveLength(5)
    expect(fifty.ones).toHaveLength(0)
  })
})

describe('Parent gate, weak-word adaptive tracker & portable save backup', () => {
  it('generates 4 unique options containing the exact multiplication answer', () => {
    const challenge = makeParentChallenge(() => 0.42)
    expect(challenge.options).toHaveLength(4)
    expect(new Set(challenge.options).size).toBe(4)
    expect(challenge.options).toContain(challenge.answer)
  })

  it('prioritizes missed words until cleared by a 3-hit mastery streak', () => {
    parentState.wordStats = {}
    noteWordMiss('fox')
    noteWordMiss('fox')
    noteWordMiss('yak')
    expect(prioritizeWeakWords(['cat', 'yak', 'fox'])[0]).toBe('fox')

    noteWordHit('fox')
    noteWordHit('fox')
    noteWordHit('fox')
    // fox now has streak 3, so yak becomes top priority
    expect(prioritizeWeakWords(['cat', 'yak', 'fox'])[0]).toBe('yak')
  })

  it('round-trips UTF-8 progress and parent settings via SW2B backup code', () => {
    parentState.restLimitMinutes = 15
    parentState.wordStats = {
      duck: { misses: 2, hits: 1, streak: 1, updatedAt: 100 },
    }
    const sampleProgress = JSON.stringify({
      version: 6,
      totalStars: 42,
      note: '星词岛存档备份',
    })
    const code = exportSaveBackupCode(sampleProgress)
    expect(code.startsWith('SW2B:')).toBe(true)

    const parsed = parseSaveBackupCode(code)
    expect(parsed).not.toBeNull()
    expect(JSON.parse(parsed!.progressJson)).toEqual({
      version: 6,
      totalStars: 42,
      note: '星词岛存档备份',
    })
    expect(parsed!.parent.restLimitMinutes).toBe(15)
    expect(parsed!.parent.wordStats.duck?.misses).toBe(2)
    expect(parseSaveBackupCode('INVALID:123')).toBeNull()
  })
})

describe('12-Chapter × 4-Lesson syllabus integrity', () => {
  it('contains all 12 chapters and 48 non-empty lessons with finale stages', () => {
    expect(CHAPTERS).toHaveLength(12)
    const lessons = listLessons()
    expect(lessons).toHaveLength(48)
    for (const lesson of lessons) {
      expect(lesson.levels.length).toBeGreaterThanOrEqual(7)
      expect(lesson.levels[lesson.levels.length - 1]?.play).toBe('chapterFinale')
      expect(Boolean(lesson.sentence?.trim())).toBe(true)
    }
  })
})
