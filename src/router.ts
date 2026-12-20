import { createRouter, createWebHashHistory } from 'vue-router'
import { noteNavigation } from './composables/usePwaUpdate'
import animalIslandView from './views/animalIslandView.vue'
import homeView from './views/homeView.vue'

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: homeView },
    { path: '/animal-island', name: 'animalIsland', component: animalIslandView },
    { path: '/letter-workshop', redirect: '/' },
    { path: '/collection', redirect: '/word-atlas' },
    { path: '/word-atlas', name: 'wordAtlas', component: () => import('./views/wordAtlasView.vue') },
    { path: '/sentence-atlas', name: 'sentenceAtlas', component: () => import('./views/sentenceAtlasView.vue') },
    { path: '/sticker-album', name: 'stickerAlbum', component: () => import('./views/stickerAlbumView.vue') },
    { path: '/play-gallery', name: 'playGallery', component: () => import('./views/playGalleryView.vue') },
    { path: '/sound-fish', name: 'soundFish', component: () => import('./views/soundFishView.vue') },
    { path: '/echo-cave', name: 'echoCave', component: () => import('./views/echoCaveView.vue') },
    { path: '/flash-flip', name: 'flashFlip', component: () => import('./views/flashFlipView.vue') },
    { path: '/monster-feeding', name: 'monsterFeeding', component: () => import('./views/monsterFeedingView.vue') },
    { path: '/bubble-shot', name: 'bubbleShot', component: () => import('./views/bubbleShotView.vue') },
    { path: '/whack-word', name: 'whackWord', component: () => import('./views/whackWordView.vue') },
    { path: '/sound-spell', name: 'soundSpell', component: () => import('./views/soundSpellView.vue') },
    { path: '/story-book', name: 'storyBook', component: () => import('./views/storyBookView.vue') },
    { path: '/day-complete', name: 'dayComplete', component: () => import('./views/dayCompleteView.vue') },
    { path: '/star-meadow', name: 'starMeadow', component: () => import('./meadow/meadowView.vue') },
    { path: '/chapter-finale', name: 'chapterFinale', component: () => import('./views/chapterFinaleView.vue') },
    { path: '/chapter-story/:chapterId', name: 'chapterStory', component: () => import('./views/chapterStoryView.vue') },
    { path: '/number-flash', name: 'numberFlash', component: () => import('./views/numberFlashView.vue') },
    { path: '/number-tap', name: 'numberTap', component: () => import('./views/numberTapView.vue') },
    { path: '/number-count', name: 'numberCount', component: () => import('./views/numberCountView.vue') },
  ],
})

router.beforeEach((to) => {
  if (to.query.review === '1') return { path: '/' }
})

router.afterEach((to) => {
  noteNavigation(to.path)
})
