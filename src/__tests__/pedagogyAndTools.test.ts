import { describe, expect, it } from 'vitest'
import {
  claimDailyWeakReviewBonus,
  exportSaveBackupCode,
  makeParentChallenge,
  noteWordHit,
  noteWordMiss,
  parentState,
  parseSaveBackupCode,
  prioritizeWeakWords,
} from '../composables/useParentTools'
import {
  buyMeadowPartyTreat,
  buyOrEquipMeadowSkyTheme,
  meadowStarsLeft,
  persistState,
} from '../composables/useProgress'
import {
  looselyHeard,
  matchSpokenWord,
  recognitionUnavailable,
} from '../composables/useRecognition'
import {
  createChildProfile,
  profilesState,
  switchChildProfile,
} from '../composables/useSafeStorage'
import { CHAPTERS, listLessons } from '../data/chapters'
import { countAloud, countPieces } from '../data/mathLessons'
import { buildSpellTiles, wordLetters } from '../data/spellTiles'
import { normalizeMeadow } from '../meadow/meadowConfig'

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
    expect(prioritizeWeakWords(['cat', 'yak', 'fox'])[0]).toBe('yak')
  })

  it('caps daily weak-word review bonus star to once per date', () => {
    parentState.weakBonusDate = ''
    expect(claimDailyWeakReviewBonus('2026-12-20')).toBe(true)
    expect(claimDailyWeakReviewBonus('2026-12-20')).toBe(false)
    expect(claimDailyWeakReviewBonus('2026-12-21')).toBe(true)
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

describe('Star Meadow sky themes & party treat star economy', () => {
  it('normalizes legacy meadow saves with default day sky theme', () => {
    const legacy = normalizeMeadow({ spentStars: 10, decorations: [] })
    expect(legacy.skyTheme).toBe('day')
    expect(legacy.ownedThemes).toEqual(['day'])
  })

  it('purchases sky themes and party treats while enforcing star balances', () => {
    persistState.lifetime.totalStars = 30
    persistState.meadow.spentStars = 0
    persistState.meadow.ownedThemes = ['day']
    persistState.meadow.skyTheme = 'day'
    persistState.meadow.owned = [
      { id: 'bunny', x: 50, y: 50, hearts: 1, accessory: 'none', lastFedAt: Date.now(), storedAt: 0 },
    ]

    // 60-star starry theme rejected when balance is 30
    expect(buyOrEquipMeadowSkyTheme('starry')).toBe(false)
    // 25-star sunset theme succeeds, leaving 5 stars
    expect(buyOrEquipMeadowSkyTheme('sunset')).toBe(true)
    expect(persistState.meadow.skyTheme).toBe('sunset')
    expect(meadowStarsLeft()).toBe(5)

    // 5-star party treat succeeds and boosts active bunny hearts
    const boosted = buyMeadowPartyTreat()
    expect(boosted).toEqual(['bunny'])
    expect(persistState.meadow.owned[0]?.hearts).toBeCloseTo(1.35, 2)
    expect(meadowStarsLeft()).toBe(0)
  })
})

describe('Multi-child profile manager', () => {
  it('creates up to 3 independent kid profiles and switches cleanly', () => {
    const mem = new Map<string, string>()
    const fakeStorage = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => {
        mem.set(k, v)
      },
      removeItem: (k: string) => {
        mem.delete(k)
      },
      clear: () => mem.clear(),
      key: (i: number) => Array.from(mem.keys())[i] ?? null,
      get length() {
        return mem.size
      },
    }
    const prevStorage = globalThis.localStorage
    Object.defineProperty(globalThis, 'localStorage', {
      value: fakeStorage,
      configurable: true,
    })

    try {
      profilesState.activeId = 'p1'
      profilesState.list = [
        { id: 'p1', name: '大宝', avatar: '🐰', progressJson: '', parentJson: '', updatedAt: 1 },
      ]
      fakeStorage.setItem('starWords.v2', '{"kid":1}')

      const p2 = createChildProfile('二宝', '🐼')
      expect(p2).not.toBeNull()
      const p3 = createChildProfile('三宝', '🦊')
      expect(p3).not.toBeNull()
      // 4th profile capped
      expect(createChildProfile('四宝', '🐻')).toBeNull()

      expect(switchChildProfile(p2!.id)).toBe(true)
      expect(fakeStorage.getItem('starWords.v2')).toBeNull()
      fakeStorage.setItem('starWords.v2', '{"kid":2}')

      expect(switchChildProfile('p1')).toBe(true)
      expect(fakeStorage.getItem('starWords.v2')).toBe('{"kid":1}')
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        value: prevStorage,
        configurable: true,
      })
    }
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
