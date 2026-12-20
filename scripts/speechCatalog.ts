import { CHAPTERS } from '../src/data/chapters'
import { MATH_LESSONS, countAloud, countPieces } from '../src/data/mathLessons'
import { families, wordZh } from '../src/data/phonicsFamily'
import { monsterOrderLine } from '../src/data/monsterOrders'
import { bookCoverLine } from '../src/data/spokenLines'
import { finishPhrases, softPhrases, stepPhrases } from '../src/data/praisePhrases'
import { sentenceForWord, shortSentences } from '../src/data/shortSentences'
import { ALBUM_STICKERS } from '../src/data/stickers'
import { chapterLockHint, gateBookBlendHint } from '../src/data/todayTasks'
import { EN_SPEECH, ZH_SPEECH, normalizeSpeechText, speechLookupKey, type SpeechLang } from '../src/audio/speechKey'
import {
  MEADOW_DECORATIONS,
  MEADOW_FOODS,
  MEADOW_ROSTER,
  introLine,
  yumLine,
} from '../src/meadow/meadowConfig'

export type CatalogClip = {
  key: string
  text: string
  lang: SpeechLang
  voice: string
  rate: string
}

/**
 * Spoken lines that stay on speechSynthesis.
 * Isolated phonemes now use public/audio/phonemes/*.mp3 via speakPhoneme().
 */
export const dynamicFallbacks = [
  {
    where: '音族热身',
    example: 'k、qu、ch',
    why: '独立音素走 public/audio/phonemes/ 神经网络音素库',
  },
] as const

const phonemeTokens = new Set<string>()
for (const family of Object.values(families)) {
  for (const phoneme of family.warmupPhonemes) {
    const token = phoneme.speak.trim().toLowerCase()
    if (token) phonemeTokens.add(token)
  }
}

function isRealSingleLetterWord(text: string): boolean {
  return text === 'I' || text === 'a' || text === 'A'
}

function isIsolatedPhoneme(text: string): boolean {
  if (isRealSingleLetterWord(text)) return false
  if (/^[A-Za-z]$/.test(text)) return true
  const token = text.toLowerCase()
  return phonemeTokens.has(token) && token.length <= 3
}

const seen = new Set<string>()
const clips: CatalogClip[] = []

function addClip(raw: string, lang: SpeechLang, allowSingleLetter = false) {
  const text = normalizeSpeechText(raw)
  if (!text) return
  if (lang === 'en-US' && !allowSingleLetter && isIsolatedPhoneme(text)) return
  const key = speechLookupKey(text, lang)
  if (seen.has(key)) return
  seen.add(key)
  const voice = lang === 'zh-CN' ? ZH_SPEECH : EN_SPEECH
  clips.push({ key, text, lang, voice: voice.voice, rate: voice.rate })
}

function stripPunct(raw: string): string {
  return raw.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '')
}

function addSentenceWordTokens(sentence: string | undefined) {
  if (!sentence) return
  for (const part of sentence.trim().split(/\s+/)) {
    const clean = stripPunct(part)
    if (!clean) continue
    addClip(clean, 'en-US', true)
    if (clean.length > 1) addClip(clean.toLowerCase(), 'en-US')
  }
}

function addWord(raw: string | undefined) {
  if (!raw) return
  const text = normalizeSpeechText(raw)
  if (!text || isIsolatedPhoneme(text)) return
  addClip(text, 'en-US')
  if (text.length > 1) {
    addClip(`Find the ${text}!`, 'en-US')
    addClip(sentenceForWord(text), 'en-US')
  }
  const zh = wordZh(text)
  if (zh) addClip(zh, 'zh-CN')
}

const words = new Set<string>()
function noteWord(raw: string | undefined) {
  const text = raw?.trim()
  if (text) words.add(text)
}

for (const chapter of CHAPTERS) {
  for (const word of chapter.words) noteWord(word)
  for (const lesson of chapter.lessons) {
    if (lesson.sentence) {
      addClip(lesson.sentence, 'en-US')
      addSentenceWordTokens(lesson.sentence)
    }
    for (const word of lesson.words) noteWord(word)
    for (const word of lesson.sightWords) {
      noteWord(word)
      addClip(word, 'en-US')
    }
    for (const level of lesson.levels) {
      noteWord(level.focusWord)
      for (const word of level.words ?? []) noteWord(word)
      for (const word of level.appearWords ?? []) noteWord(word)
      for (const page of level.storyPages ?? []) {
        noteWord(page.word)
        addClip(page.line, 'en-US')
        addClip(monsterOrderLine(page.line, page.word), 'en-US')
      }
      for (const item of level.numbers ?? []) {
        noteWord(item.word)
        addClip(item.sentence, 'en-US')
        addSentenceWordTokens(item.sentence)
        addClip(monsterOrderLine(item.sentence, item.word), 'en-US')
        addClip(item.zh, 'zh-CN')
      }
    }
  }
}

for (const family of Object.values(families)) {
  for (const word of family.targets) noteWord(word)
  for (const word of family.distractors) noteWord(word)
  for (const word of Object.keys(family.wordArt)) noteWord(word)
}

for (const lesson of Object.values(MATH_LESSONS)) {
  for (const item of lesson) {
    noteWord(item.word)
    addClip(item.sentence, 'en-US')
    addSentenceWordTokens(item.sentence)
    addClip(item.zh, 'zh-CN')
    for (const piece of [...countPieces(item.value).tens, ...countPieces(item.value).ones]) {
      addClip(piece.speak, 'en-US')
    }
  }
}

// All sequential 1..100 count words for 1-to-1 correspondence counting
for (let n = 1; n <= 100; n += 1) {
  addClip(countAloud(n), 'en-US')
}

for (const sentence of Object.values(shortSentences)) {
  addClip(sentence, 'en-US')
  addSentenceWordTokens(sentence)
}

for (const line of [...stepPhrases, ...finishPhrases, ...softPhrases]) addClip(line, 'en-US')

for (const animal of MEADOW_ROSTER) {
  noteWord(animal.name)
  addClip(introLine(animal.name), 'en-US')
}

for (const food of MEADOW_FOODS) {
  noteWord(food.name)
  addClip(yumLine(food.id, false), 'en-US')
  addClip(yumLine(food.id, true), 'en-US')
}

for (const decor of MEADOW_DECORATIONS) {
  addClip(decor.line, 'en-US')
  if (decor.wakeLine) addClip(decor.wakeLine, 'en-US')
}

addClip("Let's play!", 'en-US')
addClip('So fun!', 'en-US')
addClip('Count!', 'en-US')
addClip('Count with me!', 'en-US')
addClip('zero', 'en-US')
addClip('Look!', 'en-US')
addClip('Read a word!', 'en-US')
addClip(gateBookBlendHint(), 'zh-CN')
addClip(chapterLockHint(), 'zh-CN')
addClip('四课都玩完，就能听这一章的故事。', 'zh-CN')
addClip('去动物岛闯关就能收集它哦！', 'zh-CN')
addClip('快去闯关赢徽章吧！', 'zh-CN')

for (const st of ALBUM_STICKERS) {
  if (st.label) addClip(st.label, 'zh-CN')
}

for (const chapter of CHAPTERS) {
  if (chapter.kidTitle) addClip(bookCoverLine(chapter.kidTitle), 'zh-CN')
  for (const lesson of chapter.lessons) {
    if (lesson.titleZh) addClip(bookCoverLine(lesson.titleZh), 'zh-CN')
  }
}
addClip(bookCoverLine('小小书'), 'zh-CN')

for (const word of words) addWord(word)

export const speechClips = clips
