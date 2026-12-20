import { computed, reactive } from 'vue'
import { CHAPTERS } from '../data/chapters'
import {
  DAILY_CHAIN,
  GATE_ROUTES,
  addStar,
  advanceIslandDayOncePerDate,
  claimDayCompleteRewards,
  completeDailyIfReady,
  completeGate,
  completeLevel,
  dateKey,
  ensureTodayTask,
  getChapterProgress,
  getLessonProgress,
  getNextLevel,
  isChapterUnlocked,
  latestClearedChapterId,
  listClearedChapterIds,
  locationForDayComplete,
  locationForIslandChapter,
  grantSticker,
  hasDecoration,
  hasSticker,
  isChainStepDone,
  isLevelCleared,
  isLevelUnlocked,
  markWordSeen,
  maxOutProgressFromConfig,
  persistState,
  resetAllProgress,
  setCurrentLesson,
  routeAfterGate,
  routeForChainStep,
  routeForNextMainline,
  locationAfterClear,
  locationAfterGate,
  locationForLevel,
  locationForNextMainline,
  unlockWord,
  warmupKindForDate,
} from './progressStore'

export {
  ALL_GATES,
  DAILY_CHAIN,
  GATE_ORDER,
  GATE_ROUTES,
  GATE_TO_LEVEL,
  addStar,
  advanceIslandDayOncePerDate,
  claimDayCompleteRewards,
  completeDailyIfReady,
  completeGate,
  completeLevel,
  countChainDone,
  dateKey,
  ensureToday,
  ensureTodayTask,
  getChapterProgress,
  getCurrentChapterId,
  getFrontierLesson,
  getLessonProgress,
  getNextLevel,
  isChapterCleared,
  isChapterStoryUnlocked,
  claimChapterStoryStar,
  setStoriesUnlockedAll,
  isChapterUnlocked,
  latestClearedChapterId,
  listClearedChapterIds,
  locationForDayComplete,
  locationForIslandChapter,
  grantSticker,
  hasDecoration,
  hasSticker,
  isChainStepDone,
  isLevelCleared,
  isLevelUnlocked,
  isWarmupDone,
  isWordUnlocked,
  locationAfterClear,
  locationAfterGate,
  locationForLevel,
  locationForNextMainline,
  markWordSeen,
  maxOutProgressFromConfig,
  persistState,
  setCurrentLesson,
  pickRotatingFocusWord,
  progressStore,
  resetAllProgress,
  buyMeadowDecoration,
  buyOrEquipMeadowSkyTheme,
  buyMeadowPartyTreat,
  feedMeadowAnimal,
  flushMeadowClock,
  hatchMeadowEgg,
  meadowStarsLeft,
  saveMeadowAccessory,
  restoreMeadowAnimal,
  restoreMeadowDecoration,
  saveMeadowDecor,
  storeMeadowAnimal,
  storeMeadowDecoration,
  saveMeadowHearts,
  saveMeadowLayout,
  setMeadowOpenAnytime,
  skipMeadowHunger,
  routeAfterGate,
  routeForChainStep,
  routeForNextMainline,
  todayKey,
  unlockWord,
  warmupKindForDate,
} from './progressStore'

export type {
  ChainStep,
  ChapterLevelView,
  ChapterProgressView,
  ChapterSave,
  LessonProgressView,
  LessonStatus,
  CompleteLevelResult,
  DailyGateId,
  ChapterLocation,
  LevelLocation,
  ProgressLocation,
  DailyProgress,
  DayCompleteClaim,
  GateId,
  LifetimeProgress,
  ProgressState,
  TodayProgress,
  WarmupKind,
} from './progressStore'

export type { LessonDef, LessonType, LevelDef, LevelStatus, PlayKind } from '../data/chapters'
export {
  ANIMALS_CHAPTER_ID,
  CHAPTER_1,
  CHAPTER_1_ID,
  CHAPTER_2,
  CHAPTER_2_ID,
  CHAPTER_3,
  CHAPTER_3_ID,
  CHAPTERS,
  DEFAULT_CHAPTER_ID,
  chapterLevelTotal,
  CHAPTER_LOBBY_EMOJI,
  chapterKidTitle,
  chapterUnlocksAfter,
  getChapter,
  getLesson,
  getChapterNumber,
  getChapterOrDefault,
  getNextChapter,
  getPriorChapter,
  defaultLevelIdForPlay,
  levelIdForPlay,
  getLevel,
  isAnimalsChapterId,
  listAllLevels,
  listChapterLessons,
  listChapterLevels,
  listChapters,
  listLessons,
  resolveLevelId,
} from '../data/chapters'

export { ISLAND_DAY_CAP } from './progressStore'
export {
  ALBUM_STICKERS,
  CHAPTER_1_STICKER_ID,
  CHAPTER_2_STICKER_ID,
  CHAPTER_3_STICKER_ID,
  CHAPTER_STICKERS,
  PLACEHOLDER_STICKER_IDS,
  PLACEHOLDER_STICKERS,
  nextStickerId,
  stickerById,
  stickerEmoji,
  stickerLabel,
} from '../data/stickers'

export function useProgress() {
  ensureTodayTask()

  const dateKeyRef = computed(() => persistState.dateKey)
  const today = persistState.today
  const lifetime = persistState.lifetime
  const state = reactive({
    get stars() {
      return persistState.lifetime.totalStars
    },
    get dayStars() {
      return persistState.lifetime.animalsIslandDays
    },
    get decorations() {
      return persistState.decorations
    },
    get stickers() {
      return persistState.lifetime.stickers
    },
    get daily() {
      return {
        date: persistState.dateKey,
        familyId: persistState.familyId,
        gates: {
          flashFlip: Boolean(persistState.gates.flashFlip),
          whackWord: Boolean(persistState.gates.whackWord),
          soundFish: Boolean(persistState.gates.soundFish),
          echoCave: Boolean(persistState.gates.echoCave),
        },
        dayComplete: persistState.today.completed,
      }
    },
  })

  const nextLevel = computed(() => getNextLevel())
  const lesson = computed(() => getLessonProgress())
  const chapter = computed(() => {
    const next = nextLevel.value
    if (next) return getChapterProgress(next.chapterId)
    const frontier = lesson.value
    if (frontier) return getChapterProgress(frontier.chapterId)
    return getChapterProgress(CHAPTERS[CHAPTERS.length - 1].id)
  })
  const gatesDone = computed(() => lesson.value?.clearedCount ?? 0)
  const gateTotal = computed(() => lesson.value?.levelTotal ?? 0)
  const allDoneToday = computed(() => !nextLevel.value && lesson.value?.status === 'cleared')
  const nextGate = computed(
    () => DAILY_CHAIN.find((step) => !isChainStepDone(step, persistState.gates)) ?? null,
  )
  const nextRoute = computed(() => locationForNextMainline())
  const startLabel = computed(() => {
    if (lesson.value?.status === 'soon') return '即将开放'
    if (!nextLevel.value) return '看章节奖励'
    if ((lesson.value?.clearedCount ?? 0) > 0) return '继续冒险'
    return '开始第1课'
  })
  const warmupKind = computed(() => warmupKindForDate(persistState.dateKey))

  return {
    dateKey: dateKeyRef,
    shanghaiDateKey: dateKey,
    today,
    lifetime,
    chapter,
    lesson,
    nextLevel,
    state,
    gatesDone,
    gateTotal,
    allDoneToday,
    nextGate,
    nextRoute,
    startLabel,
    warmupKind,
    routeAfterGate,
    routeForChainStep,
    routeForNextMainline,
    locationAfterClear,
    locationAfterGate,
    locationForLevel,
    locationForNextMainline,
    ensureTodayTask,
    addStar,
    completeGate,
    completeLevel,
    isLevelUnlocked,
    isLevelCleared,
    isChapterUnlocked,
    getChapterProgress,
    getLessonProgress,
    getNextLevel,
    latestClearedChapterId,
    listClearedChapterIds,
    locationForDayComplete,
    locationForIslandChapter,
    markWordSeen,
    unlockWord,
    grantSticker,
    completeDailyIfReady,
    claimDayCompleteRewards,
    advanceIslandDayOncePerDate,
    hasDecoration,
    hasSticker,
    resetAllProgress,
    setCurrentLesson,
    maxOutProgressFromConfig,
    gateRoutes: GATE_ROUTES,
  }
}
