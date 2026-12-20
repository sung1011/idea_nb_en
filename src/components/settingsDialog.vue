<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getChapterNumber, listChapters } from '../data/chapters'
import { appVersionLabel, noteSettingsOpen } from '../composables/usePwaUpdate'
import { noteUpdateUiOpen, useAppUpdate } from '../composables/useAppUpdate'
import {
  applySaveBackupCode,
  exportSaveBackupCode,
  makeParentChallenge,
  parentState,
  setRestLimitMinutes,
  topWeakWords,
} from '../composables/useParentTools'
import {
  activeProfile,
  createChildProfile,
  profilesState,
  switchChildProfile,
  syncActiveProfileSnapshot,
} from '../composables/useSafeStorage'
import { playNudge, playPop, setSfxMuted, sfxMuted } from '../composables/useSfx'
import {
  slowSpeech,
  speak,
  toggleSlowSpeech,
  warmChapterStoryAudio,
  warmLessonSpeech,
} from '../composables/useSpeech'
import { decorHitZonesVisible, setDecorHitZonesVisible } from '../meadow/meadowConfig'
import {
  addStar,
  dateKey,
  getFrontierLesson,
  maxOutProgressFromConfig,
  persistState,
  resetAllProgress,
  setCurrentLesson,
  setMeadowOpenAnytime,
  setStoriesUnlockedAll,
  skipMeadowHunger,
  useProgress,
} from '../composables/useProgress'
import appSelect from './appSelect.vue'
import bigButton from './bigButton.vue'

type Step = 'gate' | 'main' | 'backup' | 'confirmWipe' | 'confirmMax' | 'pickLesson' | 'confirmLesson'

const open = defineModel<boolean>({ default: false })
const showHitZones = ref(decorHitZonesVisible())
const step = ref<Step>('gate')
const challenge = ref(makeParentChallenge())
const wrongGateOpt = ref<number | null>(null)
const gmOpen = ref(false)
let versionTaps = 0

const lessonMenuOpen = ref(false)
const pickedLessonId = ref(getFrontierLesson().id)
const backupInput = ref('')
const offlineState = ref<'idle' | 'working' | 'done'>('idle')
const offlinePct = ref(0)

const router = useRouter()
const chapters = listChapters()
const { getChapterProgress } = useProgress()
const versionLabel = appVersionLabel()
const { updateReady, remoteVersion, behindNotes, extraBehindCount, checkRemoteAppUpdate, reloadToNewVersion } =
  useAppUpdate()
const checking = ref(false)
const toast = ref('')
let toastTimer = 0

const clearedChapters = computed(() =>
  chapters.filter((ch) => getChapterProgress(ch.id).complete),
)
const clearedChaptersCount = computed(() => clearedChapters.value.length)
const unlockedWordsCount = computed(() => persistState.lifetime.unlockedWords.length)

const recentActiveDays = computed(() => {
  const days = new Set<string>()
  const today = dateKey()
  if (persistState.today.starsEarned > 0) days.add(today)
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000
  for (const d of Object.values(persistState.chapter.firstClearAt ?? {})) {
    if (!d) continue
    const ts = Date.parse(`${d}T12:00:00+08:00`)
    if (!Number.isNaN(ts) && ts >= cutoff) days.add(d)
  }
  return days.size
})

const currentChapterMeta = computed(() => {
  const curId = persistState.chapter.currentChapterId || 'ch1'
  return chapters.find((ch) => ch.id === curId) ?? chapters[0]
})

const lessonGroups = computed(() =>
  chapters.map((chapter, index) => ({
    label: `第${index + 1}章 ${chapter.kidTitle}`,
    options: chapter.lessons.map((lesson) => ({
      value: lesson.id,
      label: `第${lesson.order}课 ${lesson.titleZh} ${lesson.syllabusRange}`,
    })),
  })),
)
const pickedLesson = computed(() => {
  for (const chapter of chapters) {
    const lesson = chapter.lessons.find((item) => item.id === pickedLessonId.value)
    if (lesson) return { chapter, lesson }
  }
  return null
})

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) close()
}

watch(step, () => {
  lessonMenuOpen.value = false
})

watch(
  open,
  (value) => {
    noteSettingsOpen(value)
    noteUpdateUiOpen(value)
    if (value) {
      syncActiveProfileSnapshot()
      challenge.value = makeParentChallenge()
      wrongGateOpt.value = null
      step.value = 'gate'
      offlineState.value = 'idle'
      versionTaps = 0
      window.addEventListener('keydown', onKey)
      return
    }
    window.removeEventListener('keydown', onKey)
  },
  { immediate: true },
)

onUnmounted(() => {
  noteSettingsOpen(false)
  noteUpdateUiOpen(false)
  window.removeEventListener('keydown', onKey)
  window.clearTimeout(toastTimer)
})

function showToast(message: string) {
  toast.value = message
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toast.value = ''
  }, 2400)
}

function answerGate(opt: number) {
  if (opt === challenge.value.answer) {
    playPop()
    step.value = 'main'
    return
  }
  playNudge()
  wrongGateOpt.value = opt
  window.setTimeout(() => {
    challenge.value = makeParentChallenge()
    wrongGateOpt.value = null
  }, 420)
}

function onSwitchProfile(id: string) {
  if (id === profilesState.activeId) return
  if (switchChildProfile(id)) {
    playPop(2)
    showToast('已切换宝贝档案，正在加载...')
    window.setTimeout(() => {
      window.location.reload()
    }, 360)
  }
}

function onCreateProfile() {
  const created = createChildProfile()
  if (!created) {
    playNudge()
    showToast('最多支持 3 个宝贝档案')
    return
  }
  playPop(2)
  showToast(`已添加「${created.avatar} ${created.name}」，点头像可切换`)
}

function downloadCertificate() {
  const latest = clearedChapters.value[clearedChapters.value.length - 1]
  if (!latest) return
  playPop(3)
  const chNo = getChapterNumber(latest.id)
  const canvas = document.createElement('canvas')
  canvas.width = 880
  canvas.height = 600
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Warm polymer-clay parchment background
  const grad = ctx.createLinearGradient(0, 0, 0, 600)
  grad.addColorStop(0, '#fffdf6')
  grad.addColorStop(1, '#f9e8c2')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 880, 600)

  ctx.strokeStyle = '#f59e0b'
  ctx.lineWidth = 14
  ctx.strokeRect(28, 28, 824, 544)

  ctx.strokeStyle = '#fbbf24'
  ctx.lineWidth = 4
  ctx.strokeRect(46, 46, 788, 508)

  ctx.textAlign = 'center'
  ctx.fillStyle = '#b45309'
  ctx.font = 'bold 26px Fredoka, sans-serif'
  ctx.fillText('⭐ STAR WORDS · 星词岛荣誉小奖状 ⭐', 440, 112)

  ctx.fillStyle = '#3e2a1e'
  ctx.font = 'bold 48px sans-serif'
  const kidName = `${activeProfile.value?.avatar ?? '🐰'} ${activeProfile.value?.name ?? '小宝贝'}`
  ctx.fillText(kidName, 440, 200)

  ctx.fillStyle = '#7c2d12'
  ctx.font = 'bold 34px sans-serif'
  ctx.fillText(`圆满通关 第 ${chNo} 章「${latest.kidTitle}」！`, 440, 282)

  ctx.fillStyle = '#65472c'
  ctx.font = 'bold 24px sans-serif'
  ctx.fillText(
    `已点亮 ${unlockedWordsCount.value} 个英语单词 · 累计收获 ${persistState.lifetime.totalStars} 颗星星`,
    440,
    356,
  )

  ctx.fillStyle = '#15803d'
  ctx.font = 'bold 22px sans-serif'
  ctx.fillText('Keep shining & reading happily every day!', 440, 432)

  ctx.fillStyle = '#8a7256'
  ctx.font = '18px sans-serif'
  ctx.fillText(`颁发日期：${dateKey()}`, 440, 504)

  const link = document.createElement('a')
  link.download = `star-words-ch${chNo}-certificate.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
  showToast('毕业小奖状已生成下载！')
}

async function cacheCurrentChapterOffline() {
  if (offlineState.value === 'working') return
  const ch = currentChapterMeta.value
  if (!ch) return
  playPop()
  offlineState.value = 'working'
  offlinePct.value = 5

  const base = import.meta.env.BASE_URL
  const chNo = getChapterNumber(ch.id)
  const { storyAudioFile, storyImageFile } = await import('../data/chapterStories')
  const urls: string[] = []
  for (const w of ch.words) {
    if (/^[a-z]+$/i.test(w)) urls.push(`${base}word-cards/${w.toLowerCase()}.webp`)
  }
  const storyAudioFiles: string[] = []
  for (let p = 1; p <= 15; p += 1) {
    const img = storyImageFile(chNo, p)
    if (img) urls.push(img)
    storyAudioFiles.push(storyAudioFile(chNo, p, 'en'))
    storyAudioFiles.push(storyAudioFile(chNo, p, 'zh'))
  }

  warmLessonSpeech([
    ...ch.words,
    ...ch.lessons.flatMap((l) => [...l.sightWords, ...(l.sentence ? [l.sentence] : [])]),
  ])

  let finished = 0
  const totalTasks = Math.max(1, urls.length + 1)
  await Promise.all(
    urls.map(async (u) => {
      try {
        await fetch(u)
      } catch {
        /* ignore offline/missing */
      } finally {
        finished += 1
        offlinePct.value = Math.min(95, Math.round((finished / totalTasks) * 100))
      }
    }),
  )
  await warmChapterStoryAudio(storyAudioFiles)
  offlinePct.value = 100
  offlineState.value = 'done'
  showToast(`第${chNo}章离线包已缓存就绪！`)
}

function tapVersionLine() {
  versionTaps += 1
  if (versionTaps >= 5) {
    versionTaps = 0
    gmOpen.value = !gmOpen.value
    playPop()
    showToast(gmOpen.value ? '已显示调试工具' : '已隐藏调试工具')
  }
}

async function checkUpdate() {
  if (checking.value) return
  playPop()
  checking.value = true
  try {
    const result = await checkRemoteAppUpdate('manual')
    showToast(result === 'updated' ? '有新版本' : '已是当前版本')
  } finally {
    checking.value = false
  }
}

function goUpdate() {
  playPop()
  reloadToNewVersion()
}

function close() {
  open.value = false
  step.value = 'gate'
}

function refreshRoute() {
  const current = router.currentRoute.value
  void router.replace({
    path: current.path,
    query: { ...current.query },
    hash: current.hash,
  })
}

function toggleMeadow() {
  playPop()
  setMeadowOpenAnytime(!persistState.meadow.openAnytime)
}

function toggleSfx() {
  setSfxMuted(!sfxMuted.value)
  if (!sfxMuted.value) playPop()
}

function toggleTurtle() {
  playPop()
  toggleSlowSpeech()
}

function cycleRestLimit() {
  playPop()
  const cur = parentState.restLimitMinutes
  const next = cur === 0 ? 15 : cur === 15 ? 25 : 0
  setRestLimitMinutes(next)
}

function toggleStories() {
  playPop()
  setStoriesUnlockedAll(!persistState.chapter.storiesUnlockedAll)
}

function toggleHitZones() {
  playPop()
  showHitZones.value = !showHitZones.value
  setDecorHitZonesVisible(showHitZones.value)
}

function skipHunger() {
  playPop()
  skipMeadowHunger()
  showToast('草地时钟已推进 12 小时')
}

function grantStars() {
  playPop()
  addStar(50)
  showToast('已增加 50 颗星')
}

function hearWeakWord(word: string) {
  playPop()
  void speak(word)
}

function openBackup() {
  playPop()
  backupInput.value = ''
  step.value = 'backup'
}

async function copyBackupCode() {
  playPop()
  const code = exportSaveBackupCode()
  try {
    await navigator.clipboard.writeText(code)
    showToast('存档口令已复制，可发到新设备恢复')
  } catch {
    backupInput.value = code
    showToast('请长按复制框内的存档口令')
  }
}

function restoreBackup() {
  if (!backupInput.value.trim()) {
    playNudge()
    showToast('请先粘贴存档口令')
    return
  }
  const ok = applySaveBackupCode(backupInput.value)
  if (!ok) {
    playNudge()
    showToast('存档口令格式不正确')
    return
  }
  playPop()
  showToast('存档已恢复，正在刷新...')
  window.setTimeout(() => {
    window.location.reload()
  }, 450)
}

function askWipeConfirm() {
  playPop()
  step.value = 'confirmWipe'
}

function askMaxConfirm() {
  playPop()
  step.value = 'confirmMax'
}

function askLesson() {
  playPop()
  pickedLessonId.value = getFrontierLesson().id
  step.value = 'pickLesson'
}

function askLessonConfirm() {
  playPop()
  if (!pickedLesson.value) return
  step.value = 'confirmLesson'
}

function wipeAll() {
  playPop()
  resetAllProgress()
  close()
  void router.replace('/')
}

function maxAll() {
  playPop()
  maxOutProgressFromConfig()
  close()
  refreshRoute()
}

function applyLesson() {
  playPop()
  if (!pickedLesson.value) return
  setCurrentLesson(pickedLesson.value.lesson.id)
  close()
  void router.replace('/')
}
</script>

<template>
  <Teleport to="body">
    <p v-if="toast" class="update-toast" role="status">{{ toast }}</p>
    <div
      v-if="open"
      class="settings-mask"
      @click.self="close"
    >
      <div
        class="settings-card popin"
        role="dialog"
        :aria-modal="lessonMenuOpen ? 'false' : 'true'"
        aria-labelledby="settings-title"
      >
        <template v-if="step === 'gate'">
          <p class="eyebrow">Parent Gate</p>
          <h2 id="settings-title" class="title">家长中心验证</h2>
          <p class="warn">为防宝宝误触清空进度，请算出下面这道题：</p>
          <div class="gate-box">
            <p class="gate-math">{{ challenge.prompt }}</p>
            <div class="gate-grid">
              <button
                v-for="opt in challenge.options"
                :key="opt"
                type="button"
                class="gate-choice"
                :class="{ shake: wrongGateOpt === opt }"
                @click="answerGate(opt)"
              >
                {{ opt }}
              </button>
            </div>
          </div>
          <big-button compact variant="soft" @click="close">返回游戏</big-button>
        </template>

        <template v-else-if="step === 'main'">
          <p class="eyebrow">Parent Center</p>
          <h2 id="settings-title" class="title">家长设置</h2>

          <section class="profile-box" aria-label="宝贝档案切换">
            <div class="profile-head">
              <b>👨‍👩‍👧 宝贝独立档案</b>
              <button
                v-if="profilesState.list.length < 3"
                type="button"
                class="profile-add"
                @click="onCreateProfile"
              >
                + 添加宝贝
              </button>
            </div>
            <div class="profile-chips">
              <button
                v-for="prof in profilesState.list"
                :key="prof.id"
                type="button"
                class="profile-chip"
                :class="{ active: prof.id === profilesState.activeId }"
                @click="onSwitchProfile(prof.id)"
              >
                <span>{{ prof.avatar }}</span>
                <b>{{ prof.name }}</b>
              </button>
            </div>
          </section>

          <section class="report-box" aria-label="学习概览">
            <div class="report-stats three">
              <div class="stat-cell">
                <b>{{ clearedChaptersCount }}/{{ chapters.length }}</b>
                <small>通关章节</small>
              </div>
              <div class="stat-cell">
                <b>{{ unlockedWordsCount }}</b>
                <small>点亮单词</small>
              </div>
              <div class="stat-cell">
                <b>{{ recentActiveDays }} 天</b>
                <small>近7天打卡</small>
              </div>
            </div>
            <button
              v-if="clearedChaptersCount > 0"
              type="button"
              class="cert-btn"
              @click="downloadCertificate"
            >
              🏅 生成下载最新章节毕业小奖状
            </button>
            <div v-if="topWeakWords.length" class="weak-box">
              <p class="weak-title">需多听多练（点词发音）：</p>
              <div class="weak-chips">
                <button
                  v-for="item in topWeakWords"
                  :key="item.word"
                  type="button"
                  class="weak-chip"
                  @click="hearWeakWord(item.word)"
                >
                  🔊 {{ item.word }}
                </button>
              </div>
            </div>
          </section>

          <button class="meadow-toggle" type="button" @click="cycleRestLimit">
            <span>🌙 护眼休息提醒</span>
            <span class="toggle" :class="{ on: parentState.restLimitMinutes > 0 }">
              {{ parentState.restLimitMinutes > 0 ? `${parentState.restLimitMinutes}分钟` : '不限' }}
            </span>
          </button>

          <button class="meadow-toggle" type="button" @click="toggleTurtle">
            <span>🐢 慢速英语朗读</span>
            <span class="toggle" :class="{ on: slowSpeech }">
              {{ slowSpeech ? '开' : '关' }}
            </span>
          </button>

          <button class="meadow-toggle" type="button" @click="toggleSfx">
            <span>🎵 按键互动音效</span>
            <span class="toggle" :class="{ on: !sfxMuted }">
              {{ !sfxMuted ? '开' : '静音' }}
            </span>
          </button>

          <button class="meadow-toggle" type="button" @click="toggleMeadow">
            <span>🌿 随时进星星草地</span>
            <span class="toggle" :class="{ on: persistState.meadow.openAnytime }">
              {{ persistState.meadow.openAnytime ? '开' : '关' }}
            </span>
          </button>

          <button
            class="meadow-toggle offline-btn"
            type="button"
            :disabled="offlineState === 'working'"
            @click="cacheCurrentChapterOffline"
          >
            <span>✈️ 缓存本章离线包（{{ currentChapterMeta?.kidTitle }}）</span>
            <span class="toggle" :class="{ on: offlineState === 'done' }">
              {{
                offlineState === 'working'
                  ? `${offlinePct}%`
                  : offlineState === 'done'
                    ? '已就绪 ✓'
                    : '下载'
              }}
            </span>
          </button>

          <big-button compact variant="primary" @click="askLesson">设置当前课进度</big-button>
          <big-button compact variant="soft" @click="openBackup">跨设备存档备份 / 恢复</big-button>

          <section v-if="updateReady" class="update-box">
            <p class="update-kicker">发现新版本 v{{ remoteVersion }}</p>
            <ul v-if="behindNotes.length" class="update-notes">
              <li v-for="(note, index) in behindNotes" :key="`${note.at}-${index}`">{{ note.title }}</li>
            </ul>
            <p v-if="extraBehindCount > 0" class="update-more">还有 {{ extraBehindCount }} 条更早的更新</p>
            <big-button variant="primary" compact @click="goUpdate">去更新</big-button>
          </section>

          <div class="dual-row">
            <big-button compact variant="soft" :disabled="checking" @click="checkUpdate">检查更新</big-button>
            <big-button compact variant="danger" @click="askWipeConfirm">初始化</big-button>
          </div>

          <section v-if="gmOpen" class="gm-box">
            <p class="gm-title">调试工具（连点版本号关闭）</p>
            <button class="meadow-toggle" type="button" @click="toggleStories">
              <span>全部章节故事</span>
              <span class="toggle" :class="{ on: persistState.chapter.storiesUnlockedAll }">
                {{ persistState.chapter.storiesUnlockedAll ? '开' : '关' }}
              </span>
            </button>
            <button class="meadow-toggle" type="button" @click="toggleHitZones">
              <span>装饰热区虚线</span>
              <span class="toggle" :class="{ on: showHitZones }">
                {{ showHitZones ? '开' : '关' }}
              </span>
            </button>
            <div class="dual-row">
              <big-button compact variant="soft" @click="skipHunger">+12小时</big-button>
              <big-button compact variant="soft" @click="grantStars">星星+50</big-button>
            </div>
            <big-button compact variant="soft" @click="askMaxConfirm">完全化（一键满档）</big-button>
          </section>

          <button type="button" class="version-btn" @click="tapVersionLine">
            当前版本 {{ versionLabel }}
          </button>
          <big-button compact variant="soft" @click="close">完成关闭</big-button>
        </template>

        <template v-else-if="step === 'backup'">
          <p class="eyebrow">Backup & Sync</p>
          <h2 id="settings-title" class="title">存档备份与恢复</h2>
          <p class="warn">复制存档口令可发到微信或备忘录，在平板或新手机粘贴即可同步全部进度与小动物。</p>
          <big-button compact variant="primary" @click="copyBackupCode">📋 一键复制当前存档口令</big-button>
          <textarea
            v-model="backupInput"
            class="backup-textarea"
            rows="3"
            placeholder="在此粘贴 SW2B:... 开头的存档口令"
          />
          <big-button compact variant="soft" @click="restoreBackup">恢复此存档口令</big-button>
          <big-button compact variant="outline" @click="step = 'main'">返回</big-button>
        </template>

        <template v-else-if="step === 'pickLesson'">
          <p class="eyebrow">Lesson</p>
          <h2 id="settings-title" class="title">设置当前课</h2>
          <p class="warn">选学校现在上到的那一课。更早的课会记成已过。</p>
          <label class="pick-label" for="lesson-pick">当前课</label>
          <app-select
            id="lesson-pick"
            v-model="pickedLessonId"
            :groups="lessonGroups"
            placeholder="选一课"
            @open-change="lessonMenuOpen = $event"
          />
          <big-button compact variant="primary" @click="askLessonConfirm">就设成这课</big-button>
          <big-button compact variant="soft" @click="step = 'main'">返回</big-button>
        </template>

        <template v-else-if="step === 'confirmLesson'">
          <p class="eyebrow">Lesson</p>
          <h2 id="settings-title" class="title">设成这一课？</h2>
          <p class="warn">
            {{
              pickedLesson
                ? `第${chapters.indexOf(pickedLesson.chapter) + 1}章 · 第${pickedLesson.lesson.order}课 ${pickedLesson.lesson.titleZh}（${pickedLesson.lesson.syllabusRange}）。前面的课会记成已过，星星和章节徽章一起补上。`
                : '请先选一课。'
            }}
          </p>
          <big-button compact variant="primary" @click="applyLesson">确认</big-button>
          <big-button compact variant="soft" @click="step = 'pickLesson'">再选选</big-button>
        </template>

        <template v-else-if="step === 'confirmWipe'">
          <p class="eyebrow">Reset</p>
          <h2 id="settings-title" class="title">真的清空吗？</h2>
          <p class="warn">清空后不能找回，会回到新玩家的起点（建议先备份存档口令）。</p>
          <big-button compact variant="danger" @click="wipeAll">真的清空</big-button>
          <big-button compact variant="soft" @click="step = 'main'">再想想</big-button>
        </template>

        <template v-else>
          <p class="eyebrow">Max</p>
          <h2 id="settings-title" class="title">一键打满所有进度？</h2>
          <p class="warn">会按当前配置解锁全部关卡、贴纸和图鉴，并把 12 只小动物直接放到星星草地，每只爱心都是满的。</p>
          <big-button compact variant="primary" @click="maxAll">打满</big-button>
          <big-button compact variant="soft" @click="step = 'main'">再想想</big-button>
        </template>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.settings-mask {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: 20px 16px;
  background: rgba(20, 42, 58, 0.52);
  backdrop-filter: blur(5px);
}

.settings-card {
  width: min(100%, 392px);
  max-height: min(88dvh, 680px);
  overflow-y: auto;
  padding: 20px 18px 18px;
  border-radius: 32px;
  background: linear-gradient(180deg, #fffef9 0%, #f9edd5 100%);
  border: 3px solid #ffffff;
  box-shadow:
    inset 0 3px 0 #ffffff,
    0 12px 0 #c79e65,
    0 24px 40px rgba(24, 34, 46, 0.28);
  display: grid;
  gap: 10px;
}

.eyebrow {
  margin: 0;
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted);
}

.title {
  margin: 0;
  font-size: 25px;
  font-weight: 800;
  line-height: 1.15;
}

.warn {
  margin: 0 0 4px;
  font-size: 15px;
  font-weight: 650;
  line-height: 1.4;
  color: var(--ink);
}

.gate-box {
  padding: 16px 14px;
  border-radius: 24px;
  background: #ead9bc;
  box-shadow: inset 0 4px 8px rgba(112, 76, 34, 0.18);
  display: grid;
  gap: 12px;
  text-align: center;
}

.gate-math {
  margin: 0;
  font-size: 30px;
  font-weight: 800;
  color: #4f2e0d;
}

.gate-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.gate-choice {
  min-height: 54px;
  border-radius: 18px;
  background: linear-gradient(180deg, #ffffff 0%, #faedd2 100%);
  border: 2px solid #ffffff;
  color: var(--ink);
  font-size: 22px;
  font-weight: 800;
  box-shadow: 0 5px 0 #cbb086;
}

.gate-choice:active {
  transform: translateY(2px);
}

.profile-box {
  padding: 10px 12px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.82);
  border: 2px solid #ffffff;
  box-shadow: 0 4px 0 #dec79e;
  display: grid;
  gap: 8px;
}

.profile-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  color: var(--ink);
}

.profile-add {
  padding: 3px 10px;
  border-radius: 999px;
  background: #fef3c7;
  border: 1.5px solid #f59e0b;
  color: #92400e;
  font-size: 12px;
  font-weight: 800;
}

.profile-chips {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.profile-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 38px;
  padding: 4px 6px;
  border-radius: 14px;
  background: #f7ebd2;
  border: 2px solid transparent;
  color: #5c3713;
  font-size: 13px;
}

.profile-chip.active {
  background: linear-gradient(180deg, #dcfce7 0%, #86efac 100%);
  border-color: #16a34a;
  color: #14532d;
  box-shadow: 0 3px 0 rgba(22, 163, 74, 0.25);
}

.report-box {
  padding: 12px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.78);
  border: 2px solid #ffffff;
  box-shadow: 0 4px 0 #dec79e;
  display: grid;
  gap: 8px;
}

.report-stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.report-stats.three {
  grid-template-columns: repeat(3, 1fr);
}

.stat-cell {
  padding: 8px 4px;
  border-radius: 16px;
  background: #f7ebd2;
  display: grid;
  justify-items: center;
}

.stat-cell b {
  font-size: 18px;
  font-weight: 800;
  color: #5c3713;
}

.stat-cell small {
  font-size: 12px;
  font-weight: 700;
  color: var(--muted);
}

.cert-btn {
  min-height: 38px;
  padding: 6px 12px;
  border-radius: 14px;
  background: linear-gradient(180deg, #fef08a 0%, #facc15 100%);
  border: 2px solid #ffffff;
  box-shadow: 0 3px 0 #ca8a04;
  color: #713f12;
  font-size: 13px;
  font-weight: 800;
}

.cert-btn:active {
  transform: translateY(2px);
}

.weak-box {
  display: grid;
  gap: 6px;
}

.weak-title {
  margin: 0;
  font-size: 13px;
  font-weight: 800;
  color: #8c4d12;
}

.weak-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.weak-chip {
  padding: 4px 10px;
  border-radius: 999px;
  background: #fff3cd;
  border: 1.5px solid #f2c96b;
  color: #5c3713;
  font-size: 14px;
  font-weight: 800;
}

.meadow-toggle {
  width: 100%;
  min-height: 50px;
  padding: 0 14px;
  border-radius: 18px;
  background: linear-gradient(180deg, #ffffff 0%, #f6e7c9 100%);
  border: 2px solid #ffffff;
  box-shadow: 0 4px 0 #d8c19a;
  color: var(--ink);
  font-size: 16px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.toggle {
  min-width: 52px;
  min-height: 32px;
  padding: 0 12px;
  border-radius: 999px;
  background: #eadbc2;
  color: var(--muted);
  font-size: 14px;
  display: grid;
  place-items: center;
}

.toggle.on {
  background: #3aa664;
  color: #ffffff;
}

.dual-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.gm-box {
  padding: 10px;
  border-radius: 20px;
  background: rgba(234, 217, 188, 0.65);
  border: 2px dashed #bfa276;
  display: grid;
  gap: 8px;
}

.gm-title {
  margin: 0;
  font-size: 12px;
  font-weight: 800;
  color: #7c5830;
  text-align: center;
}

.backup-textarea {
  width: 100%;
  padding: 10px 12px;
  border-radius: 16px;
  border: 2px solid #d5bc92;
  background: #fffdf9;
  color: var(--ink);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 13px;
  resize: none;
}

.pick-label {
  font-size: 14px;
  font-weight: 800;
}

.version-btn {
  margin: 2px 0 0;
  padding: 4px 8px;
  background: transparent;
  text-align: center;
  font-size: 13px;
  font-weight: 700;
  color: var(--muted);
}

.update-box {
  padding: 12px 14px 10px;
  border-radius: 18px;
  background: #fff7d6;
  box-shadow: 0 4px 0 rgba(45, 58, 74, 0.08);
  display: grid;
  gap: 8px;
}

.update-kicker {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  color: var(--ink);
}

.update-notes {
  margin: 0;
  padding: 0 0 0 18px;
  display: grid;
  gap: 4px;
  color: var(--muted);
  font-size: 14px;
  font-weight: 650;
  line-height: 1.35;
}

.update-more {
  margin: 0;
  font-size: 13px;
  font-weight: 650;
  color: var(--muted);
}

.update-toast {
  position: fixed;
  left: 50%;
  bottom: 28px;
  z-index: 80;
  margin: 0;
  max-width: min(320px, calc(100% - 32px));
  padding: 12px 18px;
  border-radius: 999px;
  background: #fffdf6;
  border: 2px solid #ffffff;
  color: var(--ink);
  font-size: 15px;
  font-weight: 800;
  text-align: center;
  box-shadow: 0 8px 20px rgba(45, 32, 18, 0.24);
  transform: translate3d(-50%, 0, 0);
}
</style>
