import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { speechLookupKey } from '../src/audio/speechKey'
import { CHAPTERS } from '../src/data/chapters'
import { countAloud } from '../src/data/mathLessons'
import { PHONICS_DIGRAPHS } from '../src/data/spellTiles'
import { ALBUM_STICKERS } from '../src/data/stickers'
import { chapterLockHint } from '../src/data/todayTasks'

const root = path.resolve(__dirname, '..')
const manifestPath = path.join(root, 'public', 'audio', 'manifest.json')
const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as {
  clips: Record<string, string>
}

function stripPunct(raw: string): string {
  return raw.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '')
}

describe('100% Neural Audio Coverage Audit (Zero Robotic speechSynthesis)', () => {
  it('covers all 36 phonics phoneme mp3 files (a-z + 10 RISE digraphs)', () => {
    const letters = 'abcdefghijklmnopqrstuvwxyz'.split('')
    for (const g of [...letters, ...PHONICS_DIGRAPHS]) {
      const file = path.join(root, 'public', 'audio', 'phonemes', `${g}.mp3`)
      expect(existsSync(file), `missing phoneme audio: ${g}.mp3`).toBe(true)
    }
  })

  it('covers every sight word (including "I"), full lesson sentence, and individual sentence word block', () => {
    for (const ch of CHAPTERS) {
      for (const lesson of ch.lessons) {
        for (const sw of lesson.sightWords) {
          const key = speechLookupKey(sw, 'en-US')
          expect(manifest.clips[key], `missing sightWord clip: ${sw}`).toBeTruthy()
        }
        if (lesson.sentence) {
          const fullKey = speechLookupKey(lesson.sentence, 'en-US')
          expect(manifest.clips[fullKey], `missing sentence clip: ${lesson.sentence}`).toBeTruthy()
          for (const part of lesson.sentence.trim().split(/\s+/)) {
            const clean = stripPunct(part)
            if (!clean) continue
            const tokKey = speechLookupKey(clean, 'en-US')
            expect(manifest.clips[tokKey], `missing sentence token clip: ${clean}`).toBeTruthy()
          }
        }
      }
    }
  })

  it('covers all sequential 1..100 English counting words and Chinese badge/lock hints', () => {
    for (let n = 1; n <= 100; n += 1) {
      const word = countAloud(n)
      const key = speechLookupKey(word, 'en-US')
      expect(manifest.clips[key], `missing count clip: ${word}`).toBeTruthy()
    }
    for (const st of ALBUM_STICKERS) {
      const key = speechLookupKey(st.label, 'zh-CN')
      expect(manifest.clips[key], `missing sticker zh clip: ${st.label}`).toBeTruthy()
    }
    expect(manifest.clips[speechLookupKey(chapterLockHint(), 'zh-CN')]).toBeTruthy()
    expect(manifest.clips[speechLookupKey('四课都玩完，就能听这一章的故事。', 'zh-CN')]).toBeTruthy()
    expect(manifest.clips[speechLookupKey('去动物岛闯关就能收集它哦！', 'zh-CN')]).toBeTruthy()
  })
})
