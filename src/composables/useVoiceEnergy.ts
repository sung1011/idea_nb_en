import { ref } from 'vue'

/**
 * Local microphone voice-energy meter & child voice replay (zero server upload).
 * Works across WeChat WebView, iPad Safari, and Android tablets even when cloud SpeechRecognition is absent.
 */
export function useVoiceEnergy(opts: { onCharged?: () => void } = {}) {
  const bars = ref<number[]>([14, 18, 22, 18, 14])
  const charge = ref(0)
  const micActive = ref(false)
  const micSupported = ref(typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia))
  const lastClipUrl = ref('')
  const playingClip = ref(false)

  let stream: MediaStream | null = null
  let ctx: AudioContext | null = null
  let analyser: AnalyserNode | null = null
  let recorder: MediaRecorder | null = null
  let chunks: BlobPart[] = []
  let rafId = 0
  let firedCharge = false
  let clipAudio: HTMLAudioElement | null = null

  function revokeClip() {
    if (lastClipUrl.value) {
      URL.revokeObjectURL(lastClipUrl.value)
      lastClipUrl.value = ''
    }
  }

  async function startMeter(): Promise<boolean> {
    if (!micSupported.value) return false
    stopMeter(false)
    charge.value = 0
    firedCharge = false
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      })
    } catch {
      micSupported.value = false
      return false
    }

    try {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (AudioCtor) {
        ctx = new AudioCtor()
        const source = ctx.createMediaStreamSource(stream)
        analyser = ctx.createAnalyser()
        analyser.fftSize = 64
        source.connect(analyser)
      }

      if (typeof MediaRecorder !== 'undefined') {
        chunks = []
        recorder = new MediaRecorder(stream)
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunks.push(ev.data)
        }
        recorder.onstop = () => {
          if (!chunks.length) return
          revokeClip()
          const blob = new Blob(chunks, { type: recorder?.mimeType || 'audio/webm' })
          lastClipUrl.value = URL.createObjectURL(blob)
        }
        recorder.start()
      }
    } catch {
      /* analyser or MediaRecorder optional */
    }

    micActive.value = true
    const data = new Uint8Array(analyser?.frequencyBinCount || 16)

    const tick = () => {
      if (!micActive.value || !analyser) return
      analyser.getByteFrequencyData(data)
      let sum = 0
      for (let i = 1; i < Math.min(12, data.length); i += 1) sum += data[i]
      const avg = sum / 11 // 0..255
      const norm = Math.min(1, Math.max(0, (avg - 18) / 95))

      bars.value = [
        Math.round(14 + norm * 52 * 0.7),
        Math.round(16 + norm * 64 * 0.9),
        Math.round(18 + norm * 74),
        Math.round(16 + norm * 64 * 0.85),
        Math.round(14 + norm * 52 * 0.65),
      ]

      if (norm > 0.16 && !firedCharge) {
        charge.value = Math.min(100, charge.value + norm * 4.2)
        if (charge.value >= 100) {
          firedCharge = true
          stopMeter(false)
          opts.onCharged?.()
          return
        }
      }
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return true
  }

  function stopMeter(clearClip = false) {
    micActive.value = false
    if (rafId) {
      window.cancelAnimationFrame(rafId)
      rafId = 0
    }
    bars.value = [14, 18, 22, 18, 14]
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop()
      } catch {
        /* ignore */
      }
    }
    recorder = null
    if (stream) {
      for (const track of stream.getTracks()) track.stop()
      stream = null
    }
    if (ctx) {
      void ctx.close().catch(() => undefined)
      ctx = null
    }
    analyser = null
    if (clearClip) revokeClip()
  }

  function playMyVoice(): Promise<void> {
    if (!lastClipUrl.value) return Promise.resolve()
    if (!clipAudio) clipAudio = new Audio()
    playingClip.value = true
    clipAudio.src = lastClipUrl.value
    return new Promise((resolve) => {
      const done = () => {
        playingClip.value = false
        resolve()
      }
      clipAudio!.onended = done
      clipAudio!.onerror = done
      void clipAudio!.play().catch(done)
    })
  }

  function dispose() {
    if (clipAudio) {
      clipAudio.pause()
      clipAudio = null
    }
    stopMeter(true)
  }

  return {
    bars,
    charge,
    micActive,
    micSupported,
    lastClipUrl,
    playingClip,
    startMeter,
    stopMeter,
    playMyVoice,
    dispose,
  }
}
