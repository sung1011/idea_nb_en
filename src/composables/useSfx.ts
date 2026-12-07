import { Howl } from 'howler'
import { ref } from 'vue'

type WaveKind = 'sine' | 'triangle'

type ToneNote = {
  freq: number
  startMs: number
  durMs: number
  kind?: WaveKind
  gain?: number
}

const SFX_MUTE_KEY = 'starWords.sfxMuted'
export const sfxMuted = ref(typeof localStorage !== 'undefined' && localStorage.getItem(SFX_MUTE_KEY) === '1')

export function setSfxMuted(muted: boolean) {
  sfxMuted.value = muted
  try {
    if (muted) localStorage.setItem(SFX_MUTE_KEY, '1')
    else localStorage.removeItem(SFX_MUTE_KEY)
  } catch {
    /* ignore storage quota */
  }
}

function sampleWave(kind: WaveKind, freq: number, t: number): number {
  if (kind === 'triangle') {
    const phase = (freq * t) % 1
    return 1 - 4 * Math.abs(phase - 0.5)
  }
  return Math.sin(2 * Math.PI * freq * t)
}

function envelope(i: number, len: number): number {
  const attack = Math.min(24, Math.floor(len / 8))
  const release = Math.min(96, Math.floor(len / 2))
  if (i < attack) return i / Math.max(1, attack)
  if (i > len - release) return Math.max(0, (len - i) / Math.max(1, release))
  return 1
}

function wavUrl(notes: ToneNote[], totalMs: number): string {
  const sampleRate = 22050
  const count = Math.ceil((totalMs / 1000) * sampleRate)
  const pcm = new Int16Array(count)

  for (const note of notes) {
    const start = Math.floor((note.startMs / 1000) * sampleRate)
    const len = Math.floor((note.durMs / 1000) * sampleRate)
    const kind = note.kind ?? 'sine'
    const gain = note.gain ?? 0.4
    for (let i = 0; i < len && start + i < count; i += 1) {
      const t = i / sampleRate
      // Add gentle 2nd harmonic for warm wooden marimba timbre
      const fund = sampleWave(kind, note.freq, t)
      const overtone = Math.sin(2 * Math.PI * note.freq * 2 * t) * 0.18
      const sample = (fund + overtone) * envelope(i, len) * gain
      const mixed = pcm[start + i] + Math.round(sample * 32767)
      pcm[start + i] = Math.max(-32767, Math.min(32767, mixed))
    }
  }

  const bytes = new Uint8Array(44 + count * 2)
  const view = new DataView(bytes.buffer)
  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i))
  }
  ascii(0, 'RIFF')
  view.setUint32(4, 36 + count * 2, true)
  ascii(8, 'WAVE')
  ascii(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  ascii(36, 'data')
  view.setUint32(40, count * 2, true)
  bytes.set(new Uint8Array(pcm.buffer), 44)
  return URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }))
}

function makeHowl(notes: ToneNote[], totalMs: number, volume: number): Howl {
  return new Howl({
    src: [wavUrl(notes, totalMs)],
    format: ['wav'],
    volume,
    preload: true,
  })
}

// Warm wooden marimba tap
const tapHowl = makeHowl(
  [
    { freq: 520, startMs: 0, durMs: 65, kind: 'triangle', gain: 0.36 },
    { freq: 780, startMs: 18, durMs: 55, kind: 'sine', gain: 0.2 },
  ],
  95,
  0.32,
)

// Bright playful bubble pop (distinct from tap!)
const popHowl = makeHowl(
  [
    { freq: 480, startMs: 0, durMs: 55, kind: 'sine', gain: 0.34 },
    { freq: 740, startMs: 32, durMs: 75, kind: 'sine', gain: 0.38 },
  ],
  125,
  0.34,
)

// Soft gentle wooden nudge (non-punitive)
const nudgeHowl = makeHowl(
  [
    { freq: 310, startMs: 0, durMs: 95, kind: 'triangle', gain: 0.28 },
    { freq: 260, startMs: 70, durMs: 100, kind: 'sine', gain: 0.24 },
  ],
  185,
  0.26,
)

// Sparkling 4-note marimba fanfare
const successHowl = makeHowl(
  [
    { freq: 523.25, startMs: 0, durMs: 130, gain: 0.34 },
    { freq: 659.25, startMs: 85, durMs: 130, gain: 0.34 },
    { freq: 783.99, startMs: 170, durMs: 140, gain: 0.36 },
    { freq: 1046.5, startMs: 255, durMs: 240, gain: 0.38 },
  ],
  520,
  0.32,
)

const burpHowl = makeHowl(
  [
    { freq: 196, startMs: 0, durMs: 160 },
    { freq: 140, startMs: 120, durMs: 180 },
    { freq: 92, startMs: 260, durMs: 220 },
  ],
  520,
  0.34,
)

export function playTap() {
  if (!sfxMuted.value) tapHowl.play()
}

export function playPop(comboStep = 0) {
  if (sfxMuted.value) return
  const id = popHowl.play()
  if (comboStep > 0) {
    const rate = Math.min(1.45, 1 + comboStep * 0.08)
    popHowl.rate(rate, id)
  }
}

export function playNudge() {
  if (!sfxMuted.value) nudgeHowl.play()
}

export function playSuccess() {
  if (!sfxMuted.value) successHowl.play()
}

export function playBurp() {
  if (!sfxMuted.value) burpHowl.play()
}
