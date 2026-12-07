import { ref } from 'vue'
import { pickPraise, type PraiseKind } from '../data/praisePhrases'
import { speechLang, speechLookupKey } from '../audio/speechKey'

export { playNudge, playPop, playSuccess, playTap, setSfxMuted, sfxMuted } from './useSfx'
export { pickPraise }
export type { PraiseKind }

const SLOW_KEY = 'starWords.slowSpeech'
export const slowSpeech = ref(typeof localStorage !== 'undefined' && localStorage.getItem(SLOW_KEY) === '1')

export function setSlowSpeech(slow: boolean) {
  slowSpeech.value = slow
  try {
    if (slow) localStorage.setItem(SLOW_KEY, '1')
    else localStorage.removeItem(SLOW_KEY)
  } catch {
    /* ignore storage quota */
  }
}

export function toggleSlowSpeech() {
  setSlowSpeech(!slowSpeech.value)
}

/** One silent wav so the first tap can unlock audio on iOS. */
const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA='

type ManifestClips = Record<string, string>

let clips: ManifestClips | null = null
let manifestReady: Promise<void> | null = null
let audio: HTMLAudioElement | null = null
let unlocked = false
let seq = 0
let currentResolve: (() => void) | null = null

const PHONEME_FALLBACK_TEXT: Record<string, string> = {
  a: 'aah',
  b: 'buh',
  c: 'kuh',
  d: 'duh',
  e: 'eh',
  f: 'fff',
  g: 'guh',
  h: 'huh',
  i: 'ih',
  j: 'juh',
  k: 'kuh',
  l: 'lll',
  m: 'mmm',
  n: 'nnn',
  o: 'aw',
  p: 'puh',
  q: 'kwuh',
  r: 'rrr',
  s: 'sss',
  t: 'tuh',
  u: 'uh',
  v: 'vvv',
  w: 'wuh',
  x: 'ks',
  y: 'yuh',
  z: 'zzz',
  ch: 'chuh',
  sh: 'shh',
  th: 'thh',
  ck: 'kuh',
  ng: 'ngg',
  nk: 'nk',
  qu: 'kwuh',
  ll: 'lll',
  ss: 'sss',
  zz: 'zzz',
}

export async function speakPraise(kind: PraiseKind): Promise<string> {
  const line = pickPraise(kind)
  await speak(line)
  return line
}

function pickZhVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis?.getVoices() ?? []
  return (
    voices.find((voice) => /^zh[-_]cn/i.test(voice.lang)) ??
    voices.find((voice) => /^zh/i.test(voice.lang))
  )
}

if (typeof window !== 'undefined' && window.speechSynthesis) {
  window.speechSynthesis.addEventListener('voiceschanged', () => {
    window.speechSynthesis.getVoices()
  })
}

function clipUrl(file: string): string {
  const base = import.meta.env.BASE_URL
  return `${base}${file.replace(/^\//, '')}`
}

function loadManifest(): Promise<void> {
  if (!manifestReady) {
    const url = clipUrl('audio/manifest.json')
    manifestReady = fetch(url)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { clips?: ManifestClips } | null) => {
        clips = data && data.clips && typeof data.clips === 'object' ? data.clips : {}
      })
      .catch(() => {
        clips = {}
      })
  }
  return manifestReady
}

function element(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio()
    audio.preload = 'auto'
  }
  return audio
}

function unlockAudio(): void {
  if (unlocked) return
  const el = element()
  if (el.src && !el.src.startsWith('data:')) {
    unlocked = true
    return
  }
  el.volume = 0
  el.src = SILENT_WAV
  const pending = el.play()
  el.volume = 1
  void pending
    .then(() => {
      unlocked = true
      if (el.src.startsWith('data:')) el.pause()
    })
    .catch(() => {
      unlocked = false
    })
}

if (typeof window !== 'undefined') {
  void loadManifest()
  window.addEventListener('pointerdown', unlockAudio, { capture: true })
}

function releaseCurrent(): void {
  const resolve = currentResolve
  currentResolve = null
  resolve?.()
}

function effectiveSynthRate(lang: string, baseRate: number): number {
  if (speechLang(lang) === 'zh-CN') return baseRate
  return slowSpeech.value ? Math.min(baseRate, 0.66) : baseRate
}

function effectiveAudioPlaybackRate(lang: string): number {
  if (speechLang(lang) === 'zh-CN') return 1
  return slowSpeech.value ? 0.76 : 1
}

function systemSpeak(text: string, lang: string, rate: number, token: number): void {
  if (!window.speechSynthesis || seq !== token) {
    releaseCurrent()
    return
  }
  window.speechSynthesis.cancel()
  const utter = new SpeechSynthesisUtterance(text)
  utter.lang = lang
  utter.rate = effectiveSynthRate(lang, rate)
  utter.pitch = 1.12
  if (speechLang(lang) === 'zh-CN') {
    const voice = pickZhVoice()
    if (voice) utter.voice = voice
  }
  const finish = () => {
    if (seq !== token) return
    releaseCurrent()
  }
  utter.onend = finish
  utter.onerror = finish
  window.speechSynthesis.speak(utter)
}

const STORY_CACHE = 'star-words-story'

/** Fetch this chapter's story mp3s into the Cache API. Missing files stay on system speech. */
export async function warmChapterStoryAudio(files: string[]): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return
  const cache = await caches.open(STORY_CACHE)
  await Promise.all(
    files.map(async (file) => {
      const url = clipUrl(file)
      try {
        if (await cache.match(url)) return
        const res = await fetch(url)
        if (res.ok) await cache.put(url, res)
      } catch {
        /* offline, or this chapter has not been generated yet */
      }
    }),
  )
}

/** Gently pre-warm word audio clips into Workbox runtime cache during idle time. */
export function warmLessonSpeech(lines: string[]): void {
  if (typeof window === 'undefined' || !lines.length) return
  void loadManifest().then(() => {
    const urls: string[] = []
    for (const raw of lines) {
      const key = speechLookupKey(raw.trim(), 'en-US')
      const file = clips?.[key]
      if (file) urls.push(clipUrl(file))
    }
    const task = () => {
      for (const url of urls.slice(0, 16)) {
        void fetch(url, { priority: 'low' } as RequestInit).catch(() => undefined)
      }
    }
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
      .requestIdleCallback
    if (typeof ric === 'function') {
      ric(task, { timeout: 2000 })
    } else {
      globalThis.setTimeout(task, 500)
    }
  })
}

function playResolved(
  src: string,
  text: string,
  lang: string,
  rate: number,
  token: number,
  cleanup?: () => void,
  forceNormalSpeed = false,
): void {
  const el = element()
  let handed = false
  const finishCleanup = () => {
    cleanup?.()
    cleanup = undefined
  }
  const fail = () => {
    finishCleanup()
    if (seq !== token || handed) return
    handed = true
    el.onended = null
    el.onerror = null
    el.playbackRate = 1
    systemSpeak(text, lang, rate, token)
  }
  el.onended = null
  el.onerror = null
  el.pause()
  el.src = src
  el.playbackRate = forceNormalSpeed ? 1 : effectiveAudioPlaybackRate(lang)
  el.onended = () => {
    finishCleanup()
    el.playbackRate = 1
    if (seq !== token || handed) return
    handed = true
    releaseCurrent()
  }
  el.onerror = fail
  void el.play().catch(fail)
}

/**
 * Speak a phonics grapheme/digraph sound (e.g. 'c' -> /k/, 'ch' -> /tʃ/, 'ng' -> /ŋ/)
 * using pre-generated neural phoneme clips in public/audio/phonemes/.
 */
export function speakPhoneme(grapheme: string): Promise<void> {
  const clean = grapheme.trim().toLowerCase().replace(/[^a-z]/g, '')
  if (!clean) return Promise.resolve()
  stopSpeech()
  const token = seq
  const fallback = PHONEME_FALLBACK_TEXT[clean] ?? clean
  const src = clipUrl(`audio/phonemes/${clean}.mp3`)
  return new Promise((resolve) => {
    currentResolve = resolve
    playResolved(src, fallback, 'en-US', 0.9, token, undefined, true)
  })
}

/**
 * Prefer a named story mp3 (cache, then network). Fall back to system speech.
 * The promise settles when the clip ends, play errors then system speech finishes, or stopSpeech runs.
 */
export function speakStoryLine(file: string, text: string, lang = 'en-US'): Promise<void> {
  stopSpeech()
  const token = seq
  const line = text.trim()
  if (!line) return Promise.resolve()
  const rate = speechLang(lang) === 'zh-CN' ? 1 : 0.86
  return new Promise((resolve) => {
    currentResolve = resolve
    void (async () => {
      const url = clipUrl(file)
      let src = url
      let blobUrl = ''
      try {
        if ('caches' in window) {
          const cache = await caches.open(STORY_CACHE)
          const hit = await cache.match(url)
          if (hit) {
            blobUrl = URL.createObjectURL(await hit.blob())
            src = blobUrl
          }
        }
      } catch {
        src = url
      }
      if (seq !== token) {
        if (blobUrl) URL.revokeObjectURL(blobUrl)
        releaseCurrent()
        return
      }
      playResolved(src, line, lang, rate, token, () => {
        if (blobUrl) URL.revokeObjectURL(blobUrl)
      })
    })()
  })
}

function playClip(file: string, text: string, lang: string, rate: number, token: number): void {
  playResolved(clipUrl(file), text, lang, rate, token)
}

/** The promise settles when the clip ends, play errors then system speech finishes, or stopSpeech runs. */
export function speak(text: string, lang = 'en-US', rate = 0.86): Promise<void> {
  stopSpeech()
  const token = seq
  const line = text.trim()
  if (!line) return Promise.resolve()
  return new Promise((resolve) => {
    currentResolve = resolve
    void loadManifest().then(() => {
      if (seq !== token) return
      const file = clips?.[speechLookupKey(line, lang)]
      if (!file) {
        systemSpeak(line, lang, rate, token)
        return
      }
      playClip(file, line, lang, rate, token)
    })
  })
}

export function speakZh(text: string): Promise<void> {
  return speak(text, 'zh-CN')
}

export function stopSpeech(): void {
  seq += 1
  window.speechSynthesis?.cancel()
  if (audio) {
    audio.onended = null
    audio.onerror = null
    audio.pause()
    audio.playbackRate = 1
  }
  releaseCurrent()
}
