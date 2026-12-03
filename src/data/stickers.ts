export type StickerDef = {
  id: string
  label: string
  emoji: string
}

/** Catalog ids. Day-complete grants one unused id per Shanghai day; album reads these slots. */
export const PLACEHOLDER_STICKERS: StickerDef[] = [
  { id: 'ear', label: '派对耳朵', emoji: '👂' },
  { id: 'paw', label: '软爪印', emoji: '🐾' },
  { id: 'leaf', label: '小岛叶子', emoji: '🍃' },
  { id: 'shell', label: '贝壳', emoji: '🐚' },
  { id: 'sun', label: '暖太阳', emoji: '☀️' },
]

/** Old island badges. Kept so earlier saves still have a name in the album. */
export const CHAPTER_1_STICKER_ID = 'atParty'
export const CHAPTER_2_STICKER_ID = 'pawPrint'
export const CHAPTER_3_STICKER_ID = 'littleStar'

export const LEGACY_CHAPTER_STICKERS: StickerDef[] = [
  { id: CHAPTER_1_STICKER_ID, label: '-ap 派对徽章', emoji: '🎉' },
  { id: CHAPTER_2_STICKER_ID, label: '爪印徽章', emoji: '🐾' },
  { id: CHAPTER_3_STICKER_ID, label: '小星星徽章', emoji: '⭐' },
]

/** One badge per syllabus chapter. Ids stay stable so album saves keep matching. */
export const RISE_CHAPTER_STICKERS: StickerDef[] = [
  { id: 'rise1', label: '字母朋友徽章', emoji: '🔤' },
  { id: 'rise2', label: '小豹来了徽章', emoji: '🐆' },
  { id: 'rise3', label: '词族和字母徽章', emoji: '🖼️' },
  { id: 'rise4', label: '母鸡徽章', emoji: '🐔' },
  { id: 'rise5', label: '小屋徽章', emoji: '🏡' },
  { id: 'rise6', label: '丹和卡姆徽章', emoji: '👦' },
  { id: 'rise7', label: '义卖徽章', emoji: '🏷️' },
  { id: 'rise8', label: '好朋友徽章', emoji: '👫' },
  { id: 'rise9', label: '森林徽章', emoji: '🌲' },
  { id: 'rise10', label: '做饭徽章', emoji: '🍳' },
  { id: 'rise11', label: '地图徽章', emoji: '🗺️' },
  { id: 'rise12', label: '毕业徽章', emoji: '🎓' },
]

/** Lesson badges for chapters 4–12 (课13–48). Not indexed with chapter stickers. */
export const RISE_LESSON_STICKERS: StickerDef[] = [
  { id: 'rise13', label: '母鸡会跳徽章', emoji: '🐔' },
  { id: 'rise14', label: '字母 G 徽章', emoji: '🐶' },
  { id: 'rise15', label: '大力一击徽章', emoji: '⚾' },
  { id: 'rise16', label: '大胡萝卜徽章', emoji: '🥕' },
  { id: 'rise17', label: '数字徽章', emoji: '💯' },
  { id: 'rise18', label: '书桌帐篷徽章', emoji: '⛺' },
  { id: 'rise19', label: '小屋朋友徽章', emoji: '🦊' },
  { id: 'rise20', label: '看一看徽章', emoji: '👀' },
  { id: 'rise21', label: '能蘸吗徽章', emoji: '🥄' },
  { id: 'rise22', label: '帽子在哪徽章', emoji: '🧢' },
  { id: 'rise23', label: '红色果酱徽章', emoji: '🍓' },
  { id: 'rise24', label: '心情徽章', emoji: '😊' },
  { id: 'rise25', label: '拿到啦徽章', emoji: '🦬' },
  { id: 'rise26', label: '多一个徽章', emoji: '➕' },
  { id: 'rise27', label: '我得到徽章', emoji: '🎁' },
  { id: 'rise28', label: '一起玩徽章', emoji: '🥅' },
  { id: 'rise29', label: '少一个徽章', emoji: '0️⃣' },
  { id: 'rise30', label: '蓝色徽章', emoji: '🔵' },
  { id: 'rise31', label: '坐下徽章', emoji: '🪑' },
  { id: 'rise32', label: '跳起来徽章', emoji: '⚡' },
  { id: 'rise33', label: '好一个徽章', emoji: '👑' },
  { id: 'rise34', label: '跑过去徽章', emoji: '🦌' },
  { id: 'rise35', label: '她说徽章', emoji: '💬' },
  { id: 'rise36', label: '停下徽章', emoji: '🛑' },
  { id: 'rise37', label: '哦一只徽章', emoji: '🐂' },
  { id: 'rise38', label: '爸爸爱做饭徽章', emoji: '👨‍🍳' },
  { id: 'rise39', label: '复习徽章', emoji: '🔁' },
  { id: 'rise40', label: '拍手徽章', emoji: '👏' },
  { id: 'rise41', label: '字母 E 徽章', emoji: '🪺' },
  { id: 'rise42', label: '点一点 E 徽章', emoji: '👆' },
  { id: 'rise43', label: '往前走徽章', emoji: '🧭' },
  { id: 'rise44', label: '给我看徽章', emoji: '👀' },
  { id: 'rise45', label: '跳着数徽章', emoji: '⏭️' },
  { id: 'rise46', label: '翻煎饼徽章', emoji: '🥞' },
  { id: 'rise47', label: '给我一个徽章', emoji: '😁' },
  { id: 'rise48', label: '再见徽章', emoji: '👋' },
]

export const CHAPTER_STICKERS: StickerDef[] = [...RISE_CHAPTER_STICKERS]

export const ALBUM_STICKERS: StickerDef[] = [
  ...PLACEHOLDER_STICKERS,
  ...LEGACY_CHAPTER_STICKERS,
  ...RISE_CHAPTER_STICKERS,
  ...RISE_LESSON_STICKERS,
]

export const PLACEHOLDER_STICKER_IDS = PLACEHOLDER_STICKERS.map((item) => item.id)

const STICKER_ASSET_MAP: Record<string, string> = {
  rise1: 'stickers/rise1.webp',
  rise2: 'stickers/rise2.webp',
  rise3: 'stickers/rise3.webp',
  rise4: 'stickers/rise4.webp',
  rise5: 'stickers/rise5.webp',
  rise6: 'stickers/rise6.webp',
  rise7: 'stickers/rise7.webp',
  rise8: 'stickers/rise8.webp',
  rise9: 'stickers/rise9.webp',
  rise10: 'stickers/rise10.webp',
  rise11: 'stickers/rise11.webp',
  rise12: 'stickers/rise12.webp',
  atParty: 'stickers/rise1.webp',
  pawPrint: 'stickers/rise2.webp',
  littleStar: 'stickers/rise8.webp',
  ear: 'meadow/bunny.webp',
  paw: 'stickers/rise2.webp',
  leaf: 'stickers/rise9.webp',
  shell: 'word-cards/rock.webp',
  sun: 'word-cards/sun.webp',
  rise13: 'word-cards/hen.webp',
  rise14: 'word-cards/dog.webp',
  rise15: 'word-cards/hit.webp',
  rise16: 'word-cards/gift.webp',
  rise17: 'word-cards/star.webp',
  rise18: 'word-cards/tent.webp',
  rise19: 'word-cards/hut.webp',
  rise20: 'word-cards/web.webp',
  rise21: 'word-cards/dip.webp',
  rise22: 'word-cards/cap.webp',
  rise23: 'word-cards/jam.webp',
  rise24: 'word-cards/glad.webp',
  rise25: 'word-cards/yak.webp',
  rise26: 'word-cards/ball.webp',
  rise27: 'word-cards/doll.webp',
  rise28: 'word-cards/net.webp',
  rise29: 'word-cards/bell.webp',
  rise30: 'word-cards/fin.webp',
  rise31: 'word-cards/mat.webp',
  rise32: 'word-cards/zip.webp',
  rise33: 'word-cards/king.webp',
  rise34: 'word-cards/elk.webp',
  rise35: 'word-cards/duck.webp',
  rise36: 'word-cards/bug.webp',
  rise37: 'word-cards/ox.webp',
  rise38: 'word-cards/chop.webp',
  rise39: 'word-cards/cat.webp',
  rise40: 'word-cards/clap.webp',
  rise41: 'word-cards/nest.webp',
  rise42: 'word-cards/bed.webp',
  rise43: 'word-cards/map.webp',
  rise44: 'word-cards/frog.webp',
  rise45: 'word-cards/hop.webp',
  rise46: 'word-cards/pan.webp',
  rise47: 'word-cards/grin.webp',
  rise48: 'word-cards/van.webp',
}

export function stickerImage(id: string): string | null {
  const rel = STICKER_ASSET_MAP[id]
  return rel ? `${import.meta.env.BASE_URL}${rel}` : null
}

export function stickerIsFullMedallion(id: string): boolean {
  const rel = STICKER_ASSET_MAP[id]
  return Boolean(rel && rel.startsWith('stickers/'))
}

export function stickerById(id: string): StickerDef | undefined {
  return ALBUM_STICKERS.find((item) => item.id === id)
}

/** Album / celebrate copy: catalog Chinese name, or a kid-facing fallback. */
export function stickerLabel(id: string): string {
  return stickerById(id)?.label ?? '章节徽章'
}

export function stickerEmoji(id: string): string {
  return stickerById(id)?.emoji ?? '⭐'
}

/** Next unused catalog id; if the child owns all five, fall back to a stable per-day pick. */
export function nextStickerId(owned: readonly string[], day = ''): string {
  const have = new Set(owned)
  const fresh = PLACEHOLDER_STICKER_IDS.find((id) => !have.has(id))
  if (fresh) return fresh
  if (!day) return PLACEHOLDER_STICKER_IDS[0]
  let n = 0
  for (let i = 0; i < day.length; i += 1) {
    n = (n * 33 + day.charCodeAt(i)) >>> 0
  }
  return PLACEHOLDER_STICKER_IDS[n % PLACEHOLDER_STICKER_IDS.length]
}
