const WATCHDOG_MS = 4800

export function canUseRecognition(): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
}

/** Permission, missing mic, timeout, or no network: the gate still finishes by voice energy or tap. */
export function recognitionUnavailable(error: string): boolean {
  return (
    error === 'network' ||
    error === 'not-allowed' ||
    error === 'service-not-allowed' ||
    error === 'audio-capture' ||
    error === 'watchdog-timeout'
  )
}

export function createRecognizer(handlers: {
  onResult: (transcript: string) => void
  onEnd?: () => void
  onError?: (error: string) => void
}) {
  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!Ctor) return null

  const rec = new Ctor()
  rec.lang = 'en-US'
  rec.continuous = false
  rec.interimResults = false
  rec.maxAlternatives = 3

  let watchdog = 0
  const clearWatchdog = () => {
    if (watchdog) {
      window.clearTimeout(watchdog)
      watchdog = 0
    }
  }

  const origStart = rec.start.bind(rec)
  rec.start = () => {
    clearWatchdog()
    origStart()
    watchdog = window.setTimeout(() => {
      watchdog = 0
      try {
        rec.abort()
      } catch {
        /* ignore */
      }
      handlers.onError?.('watchdog-timeout')
      handlers.onEnd?.()
    }, WATCHDOG_MS)
  }

  const origStop = rec.stop.bind(rec)
  rec.stop = () => {
    clearWatchdog()
    origStop()
  }

  rec.onresult = (event) => {
    clearWatchdog()
    const bits: string[] = []
    for (let i = 0; i < event.results.length; i += 1) {
      for (let alt = 0; alt < event.results[i].length; alt += 1) {
        bits.push(event.results[i][alt].transcript)
      }
    }
    handlers.onResult(bits.join(' ').trim())
  }
  rec.onerror = (event) => {
    clearWatchdog()
    handlers.onError?.(event.error)
    handlers.onEnd?.()
  }
  rec.onend = () => {
    clearWatchdog()
    handlers.onEnd?.()
  }
  return rec
}

function normalizeSaid(transcript: string): string {
  return transcript.toLowerCase().replace(/[^a-z]/g, '')
}

function looseScore(said: string, word: string): number {
  const target = word.toLowerCase().replace(/[^a-z]/g, '')
  if (!said || !target) return 0
  if (said === target || said.includes(target)) return 3
  if (target.includes(said) && said.length >= 2) return 2
  if (target.length >= 2 && said.includes(target.slice(1))) return 1
  return 0
}

/** Always loose: any spoken attempt or a matching word counts. */
export function looselyHeard(transcript: string, word: string): boolean {
  const said = normalizeSaid(transcript)
  if (!said) return false
  if (looseScore(said, word) > 0) return true
  return said.length >= 2
}

/** Pick the best remaining word. Shared rime (e.g. “at”) takes the first remaining fish. */
export function matchSpokenWord(transcript: string, words: string[]): string | null {
  const parts = transcript
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean)
  const full = normalizeSaid(transcript)
  if (!full) return null

  const ranked = words
    .map((word) => {
      const target = word.toLowerCase()
      const exactToken = parts.includes(target) ? 4 : 0
      const score = Math.max(exactToken, looseScore(full, word))
      return { word, score }
    })
    .filter((item) => item.score > 0)

  if (!ranked.length) return null
  ranked.sort((a, b) => b.score - a.score)
  const best = ranked[0]
  const ties = ranked.filter((item) => item.score === best.score)
  return ties[0]?.word ?? null
}
