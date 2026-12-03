<script setup lang="ts">
import gsap from 'gsap'
import { Application, Assets, Circle, Container, FillGradient, Graphics, Rectangle, Sprite, Text, type Texture } from 'pixi.js'
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

const props = defineProps<{
  words: string[]
  caught: string[]
  locked: boolean
  listening: boolean
}>()

const emit = defineEmits<{
  tap: [word: string]
  hear: [word: string]
}>()

type FishMark = {
  word: string
  node: Container
  fishBody: Container
  plaque: Graphics
  speaker: Container
  lane: number
  caught: boolean
}

const host = ref<HTMLElement | null>(null)
const base = import.meta.env.BASE_URL
const FISH_FILES = ['fish/fish-coral.webp', 'fish/fish-purple.webp', 'fish/fish-gold.webp']

let app: Application | null = null
let dead = false
let bg: Graphics | null = null
let shore: Container | null = null
let bucket: Container | null = null
let hookLine: Graphics | null = null
let hookStar: Graphics | null = null
let observer: ResizeObserver | null = null
let catTex: Texture | null = null
let basketTex: Texture | null = null
const fishTextures: Array<Texture | null> = [null, null, null]
const marks: FishMark[] = []

async function loadTex(rel: string): Promise<Texture | null> {
  try {
    return await Assets.load<Texture>(`${base}${rel}`)
  } catch {
    return null
  }
}

async function preloadTextures() {
  const [cat, bsk, f0, f1, f2] = await Promise.all([
    loadTex('fish/fisher-cat.webp'),
    loadTex('fish/fish-basket.webp'),
    loadTex(FISH_FILES[0]),
    loadTex(FISH_FILES[1]),
    loadTex(FISH_FILES[2]),
  ])
  catTex = cat
  basketTex = bsk
  fishTextures[0] = f0
  fishTextures[1] = f1
  fishTextures[2] = f2
}

function shoreBottom(height: number) {
  return Math.max(96, Math.min(126, height * 0.25))
}

function laneY(height: number, lane: number) {
  const top = shoreBottom(height)
  const waterH = Math.max(160, height - top)
  const ratios = [0.24, 0.53, 0.81]
  return top + waterH * (ratios[lane % ratios.length] ?? 0.53)
}

function rodTipPoint(width: number, height: number) {
  return { x: width * 0.35, y: shoreBottom(height) - 10 }
}

function bucketPoint(width: number, height: number) {
  return { x: Math.min(width - 66, width * 0.79), y: shoreBottom(height) - 24 }
}

function paintPond(width: number, height: number) {
  if (!bg) return
  const bankY = shoreBottom(height)
  const skyGrass = new FillGradient({
    type: 'linear',
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
    colorStops: [
      { offset: 0, color: '#6fc75d' },
      { offset: 0.72, color: '#58b347' },
      { offset: 1, color: '#459638' },
    ],
  })
  const water = new FillGradient({
    type: 'linear',
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
    colorStops: [
      { offset: 0, color: '#6fe0ee' },
      { offset: 0.35, color: '#39bfd2' },
      { offset: 0.75, color: '#26a5b9' },
      { offset: 1, color: '#1b899c' },
    ],
  })

  bg.clear()
  // Water fill
  bg.rect(0, 0, width, height)
  bg.fill(water)

  // Sculpted clay grass bank + brown soil lip
  bg.moveTo(0, 0)
  bg.lineTo(width, 0)
  bg.lineTo(width, bankY + 4)
  bg.bezierCurveTo(width * 0.72, bankY + 18, width * 0.32, bankY - 8, 0, bankY + 8)
  bg.closePath()
  bg.fill({ color: 0x7b4f28 })

  bg.moveTo(0, 0)
  bg.lineTo(width, 0)
  bg.lineTo(width, bankY - 6)
  bg.bezierCurveTo(width * 0.72, bankY + 8, width * 0.32, bankY - 18, 0, bankY - 2)
  bg.closePath()
  bg.fill(skyGrass)

  // White foam shoreline ripple
  bg.moveTo(0, bankY + 10)
  bg.bezierCurveTo(width * 0.32, bankY - 4, width * 0.72, bankY + 22, width, bankY + 8)
  bg.stroke({ width: 3.5, color: 0xffffff, alpha: 0.55 })

  // Soft horizontal wave ribbons between swim lanes
  for (const frac of [0.38, 0.67]) {
    const wy = bankY + (height - bankY) * frac
    bg.moveTo(0, wy)
    bg.bezierCurveTo(width * 0.33, wy - 10, width * 0.66, wy + 10, width, wy - 4)
    bg.stroke({ width: 3, color: 0xbaf6ff, alpha: 0.38 })
  }

  // Soft translucent underwater bubbles
  const bubbles = [
    [0.16, 0.44, 7],
    [0.82, 0.48, 9],
    [0.24, 0.74, 8],
    [0.76, 0.84, 6],
    [0.54, 0.62, 5],
  ]
  for (const [bx, by, br] of bubbles) {
    bg.circle(width * bx, height * by, br)
    bg.fill({ color: 0xffffff, alpha: 0.24 })
    bg.circle(width * bx, height * by, br)
    bg.stroke({ width: 1.5, color: 0xffffff, alpha: 0.45 })
  }

  // Sculpted clay lily pads on left & right shoreline
  for (const [lx, ly, rx, ry] of [
    [42, bankY + 14, 28, 12],
    [width - 42, bankY + 18, 26, 11],
  ]) {
    bg.ellipse(lx, ly, rx, ry)
    bg.fill({ color: 0x56b949 })
    bg.ellipse(lx, ly - 2, rx - 3, ry - 2)
    bg.fill({ color: 0x74d464 })
  }
}

function paintShore(width: number, height: number) {
  if (!shore) return
  shore.removeChildren()
  const bankY = shoreBottom(height)

  if (catTex) {
    const cat = new Sprite(catTex)
    cat.anchor.set(0.5, 0.88)
    const targetH = Math.min(108, bankY * 0.96)
    const scale = targetH / Math.max(1, catTex.height)
    cat.scale.set(scale)
    cat.position.set(width * 0.46, bankY + 4)
    shore.addChild(cat)
  }
}

function paintBucket() {
  const netBox = bucket
  if (!netBox || !app) return
  netBox.removeChildren()
  const { width, height } = app.screen
  const pt = bucketPoint(width, height)
  netBox.position.set(pt.x, pt.y)

  const caughtWords = marks.filter((item) => item.caught).map((item) => item.word)
  caughtWords.forEach((word, index) => {
    const pill = new Container()
    const card = new Graphics()
    card.roundRect(-28, -14, 56, 28, 12)
    card.fill({ color: 0xfff8e6 })
    card.roundRect(-28, -14, 56, 28, 12)
    card.stroke({ color: 0xc99c62, width: 2 })
    const txt = new Text({
      text: word,
      style: {
        fontFamily: 'Fredoka, "PingFang SC", sans-serif',
        fontSize: 14,
        fill: 0x4f2e12,
        fontWeight: '700',
      },
    })
    txt.anchor.set(0.5)
    pill.addChild(card, txt)
    pill.rotation = (index - 1) * 0.16
    pill.position.set((index - 1) * 18, -24 - (index % 2) * 5)
    netBox.addChild(pill)
  })

  if (basketTex) {
    const bsk = new Sprite(basketTex)
    bsk.anchor.set(0.5, 0.55)
    const scale = 82 / Math.max(1, basketTex.width)
    bsk.scale.set(scale)
    netBox.addChild(bsk)
  } else {
    const fallback = new Graphics()
    fallback.roundRect(-38, -22, 76, 46, 16)
    fallback.fill({ color: 0xb0733d })
    netBox.addChild(fallback)
  }
}

function buildStarHook(): Graphics {
  const g = new Graphics()
  const pts: number[] = []
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? 15 : 7.5
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    pts.push(Math.cos(a) * r, Math.sin(a) * r)
  }
  g.poly(pts)
  g.fill({ color: 0xffd54a })
  g.poly(pts)
  g.stroke({ color: 0x5c3614, width: 2.5 })
  return g
}

function drawPlaque(g: Graphics, glow: boolean) {
  g.clear()
  g.roundRect(-48, -19, 96, 38, 18)
  g.fill({ color: glow ? 0xfffbe6 : 0xfff6df })
  g.roundRect(-48, -19, 96, 38, 18)
  g.stroke({ color: glow ? 0xffb326 : 0xd6b78a, width: glow ? 3 : 2.2 })
}

function restyle() {
  for (const mark of marks) {
    drawPlaque(mark.plaque, props.listening && !mark.caught)
  }
}

function startSwim(mark: FishMark) {
  if (!app || mark.caught) return
  const { width, height } = app.screen
  const left = 86
  const right = Math.max(left + 40, width - 86)
  const goingRight = mark.node.x <= (left + right) / 2
  const dest = goingRight ? right : left
  // Clay fish sprite natively faces right (+1); flip horizontally when swimming left (-1)
  mark.fishBody.scale.x = goingRight ? 1 : -1
  const dist = Math.abs(dest - mark.node.x)
  gsap.killTweensOf(mark.node)
  gsap.to(mark.node, {
    x: dest,
    y: laneY(height, mark.lane) + (goingRight ? -5 : 5),
    duration: Math.max(2.6, dist / 54),
    ease: 'sine.inOut',
    onComplete: () => startSwim(mark),
  })
}

function placeFish() {
  if (!app) return
  const { width, height } = app.screen
  if (width < 8 || height < 8) return
  paintPond(width, height)
  paintShore(width, height)
  paintBucket()

  // Show idle dangling star hook near shoreline when not lifting a fish
  const tip = rodTipPoint(width, height)
  drawHook(tip.x, tip.y - 26, tip.y + 18, true)

  marks.forEach((mark, index) => {
    if (mark.caught) {
      mark.node.visible = false
      return
    }
    mark.node.visible = true
    const x = width * (0.24 + (index % 3) * 0.26)
    const y = laneY(height, mark.lane)
    mark.node.position.set(x, y)
    startSwim(mark)
  })
}

function clearMarks() {
  for (const mark of marks) {
    gsap.killTweensOf(mark.node)
    gsap.killTweensOf(mark.node.scale)
    mark.node.destroy({ children: true })
  }
  marks.length = 0
}

async function makeFish(word: string, index: number): Promise<FishMark> {
  const node = new Container()
  const fishBody = new Container()
  const tex = fishTextures[index % fishTextures.length]

  if (tex) {
    const sp = new Sprite(tex)
    sp.anchor.set(0.5)
    const s = 158 / Math.max(1, tex.width)
    sp.scale.set(s)
    fishBody.addChild(sp)
  } else {
    const fallback = new Graphics()
    const colors = [0xff825c, 0xa888fa, 0xffcf48]
    fallback.ellipse(0, 0, 66, 36)
    fallback.fill({ color: colors[index % colors.length] })
    fishBody.addChild(fallback)
  }

  const plaque = new Graphics()
  drawPlaque(plaque, props.listening)
  plaque.position.set(2, 2)

  const label = new Text({
    text: word,
    style: {
      fontFamily: 'Fredoka, "PingFang SC", sans-serif',
      fontSize: word.length > 4 ? 20 : 24,
      fontWeight: '700',
      fill: 0x4d2e12,
    },
  })
  label.anchor.set(0.5)
  label.position.set(-10, 1)

  const speaker = new Container()
  const speakerDisc = new Graphics()
  speakerDisc.circle(0, 0, 13)
  speakerDisc.fill({ color: 0xf4e3c3 })
  const speakerTxt = new Text({
    text: '🔊',
    style: { fontSize: 13 },
  })
  speakerTxt.anchor.set(0.5)
  speaker.addChild(speakerDisc, speakerTxt)
  speaker.position.set(31, 2)
  speaker.eventMode = 'static'
  speaker.cursor = 'pointer'
  speaker.hitArea = new Circle(0, 0, 20)
  speaker.on('pointertap', (event) => {
    event.stopPropagation()
    if (props.locked) return
    const mark = marks.find((item) => item.word === word)
    if (!mark || mark.caught) return
    emit('hear', word)
  })

  node.addChild(fishBody, plaque, label, speaker)
  node.eventMode = 'static'
  node.cursor = 'pointer'
  node.hitArea = new Rectangle(-80, -46, 160, 92)
  node.on('pointertap', (event) => {
    event.stopPropagation()
    if (props.locked) return
    const mark = marks.find((item) => item.word === word)
    if (!mark || mark.caught) return
    emit('tap', word)
  })
  app?.stage.addChild(node)
  return { word, node, fishBody, plaque, speaker, lane: index, caught: props.caught.includes(word) }
}

async function rebuildMarks() {
  if (!app) return
  clearMarks()
  for (const [index, word] of props.words.entries()) {
    if (dead) return
    marks.push(await makeFish(word, index))
  }
  if (!app || dead) return
  if (shore) app.stage.addChild(shore)
  if (bucket) app.stage.addChild(bucket)
  if (hookLine) app.stage.addChild(hookLine)
  if (hookStar) app.stage.addChild(hookStar)
  placeFish()
}

function drawHook(x: number, fromY: number, toY: number, show = true) {
  if (!hookLine || !hookStar) return
  hookLine.visible = show
  hookStar.visible = show
  if (!show) return
  hookLine.clear()
  hookLine.moveTo(x, fromY)
  hookLine.lineTo(x, toY)
  hookLine.stroke({ width: 3, color: 0xfff6dc, alpha: 0.92 })
  hookStar.position.set(x, toY)
}

function liftFish(word: string): Promise<void> {
  const mark = marks.find((item) => item.word === word)
  if (!mark || mark.caught || !app) return Promise.resolve()
  mark.caught = true
  mark.node.eventMode = 'none'
  mark.speaker.eventMode = 'none'
  gsap.killTweensOf(mark.node)
  gsap.killTweensOf(mark.node.scale)

  const { width, height } = app.screen
  const dest = bucketPoint(width, height)
  const tip = rodTipPoint(width, height)
  const startX = mark.node.x
  const startY = mark.node.y
  const topY = tip.y - 22
  const hook = { x: startX, y: topY + 26 }

  return new Promise((resolve) => {
    drawHook(hook.x, topY, hook.y, true)
    const tl = gsap.timeline({
      onComplete: () => {
        mark.node.visible = false
        mark.node.scale.set(1)
        paintBucket()
        drawHook(tip.x, tip.y - 26, tip.y + 18, true)
        resolve()
      },
    })
    tl.to(hook, {
      y: startY - 28,
      duration: 0.26,
      ease: 'power2.in',
      onUpdate: () => drawHook(startX, topY, hook.y, true),
    })
    tl.to(mark.node.scale, { x: 1.12, y: 1.12, duration: 0.12, yoyo: true, repeat: 1, ease: 'back.out(2)' }, '>-0.02')
    tl.to(
      mark.node,
      {
        x: dest.x,
        y: dest.y - 16,
        duration: 0.56,
        ease: 'power2.inOut',
        onUpdate: () => drawHook(mark.node.x, topY, mark.node.y - 24, true),
      },
      '>-0.04',
    )
    tl.to(mark.node.scale, { x: 0.25, y: 0.25, duration: 0.18, ease: 'power1.in' }, '>-0.08')
  })
}

function nudgeRemaining() {
  for (const mark of marks) {
    if (mark.caught) continue
    const start = mark.node.x
    gsap.fromTo(
      mark.node,
      { x: start - 7 },
      {
        x: start + 7,
        duration: 0.06,
        yoyo: true,
        repeat: 5,
        ease: 'power1.inOut',
        onComplete: () => {
          if (!mark.caught) mark.node.x = start
        },
      },
    )
  }
}

function layout() {
  if (!app) return
  const { width, height } = app.screen
  if (width < 8 || height < 8) return
  paintPond(width, height)
  paintShore(width, height)
  paintBucket()
  const tip = rodTipPoint(width, height)
  drawHook(tip.x, tip.y - 26, tip.y + 18, true)
  for (const mark of marks) {
    if (mark.caught) {
      mark.node.visible = false
      continue
    }
    mark.node.y = laneY(height, mark.lane)
    if (mark.node.x < 76) mark.node.x = 76
    if (mark.node.x > width - 76) mark.node.x = width - 76
    startSwim(mark)
  }
}

async function waitForBox(el: HTMLElement) {
  await nextTick()
  for (let i = 0; i < 24; i += 1) {
    if (el.clientWidth >= 120 && el.clientHeight >= 160) return
    await new Promise((resolve) => requestAnimationFrame(resolve))
  }
}

async function boot() {
  const el = host.value
  if (!el) return
  await Promise.all([waitForBox(el), preloadTextures()])
  if (dead) return
  const stage = new Application()
  await stage.init({
    width: Math.max(el.clientWidth, 280),
    height: Math.max(el.clientHeight, 300),
    background: '#2fb8cc',
    antialias: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    autoDensity: true,
    preference: 'webgl',
  })
  if (dead) {
    stage.destroy(true, true)
    return
  }
  app = stage
  el.appendChild(stage.canvas)
  stage.canvas.style.touchAction = 'none'
  stage.canvas.style.display = 'block'

  bg = new Graphics()
  stage.stage.addChild(bg)
  shore = new Container()
  shore.eventMode = 'none'
  bucket = new Container()
  bucket.eventMode = 'none'
  hookLine = new Graphics()
  hookLine.eventMode = 'none'
  hookStar = buildStarHook()
  hookStar.eventMode = 'none'

  await rebuildMarks()

  observer = new ResizeObserver(() => {
    if (!app || !host.value) return
    const width = host.value.clientWidth
    const height = host.value.clientHeight
    if (width < 8 || height < 8) return
    app.renderer.resize(width, height)
    layout()
  })
  observer.observe(el)
}

onMounted(() => {
  void boot()
})

onUnmounted(() => {
  dead = true
  observer?.disconnect()
  observer = null
  clearMarks()
  shore = null
  bg = null
  bucket = null
  hookLine = null
  hookStar = null
  app?.destroy(true, true)
  app = null
})

watch(
  () => props.words.join('|'),
  () => {
    if (app) void rebuildMarks()
  },
)

watch(
  () => props.listening,
  () => restyle(),
)

watch(
  () => props.caught.join('|'),
  () => {
    for (const word of props.caught) {
      const mark = marks.find((item) => item.word === word)
      if (!mark || mark.caught) continue
      mark.caught = true
      gsap.killTweensOf(mark.node)
      mark.node.visible = false
      mark.node.eventMode = 'none'
    }
    paintBucket()
  },
)

defineExpose({ liftFish, nudgeRemaining })
</script>

<template>
  <div ref="host" class="pond" />
</template>

<style scoped>
.pond {
  position: relative;
  flex: 1;
  min-height: 310px;
  margin: 4px -4px;
  border-radius: 34px;
  overflow: hidden;
  border: 4px solid rgba(255, 255, 255, 0.92);
  background: linear-gradient(180deg, #6fc75d 0%, #39bfd2 30%, #1b899c 100%);
  box-shadow:
    0 10px 0 rgba(36, 102, 118, 0.24),
    0 18px 28px rgba(24, 66, 82, 0.18);
}

.pond :deep(canvas) {
  width: 100%;
  height: 100%;
  touch-action: none;
}
</style>
