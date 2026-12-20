import { createRouter, createWebHistory } from 'vue-router'
import Home from '../pages/Home.vue'
import News from '../pages/News.vue'
import NewsArticle from '../pages/NewsArticle.vue'
import Schedule from '../pages/Schedule.vue'
import GameDetail from '../pages/GameDetail.vue'
import Standings from '../pages/Standings.vue'
import Playoffs from '../pages/Playoffs.vue'
import Players from '../pages/Players.vue'
import PlayerDetail from '../pages/PlayerDetail.vue'
import Teams from '../pages/Teams.vue'
import TeamDetail from '../pages/TeamDetail.vue'
import History from '../pages/History.vue'
import About from '../pages/About.vue'
import NotFound from '../pages/NotFound.vue'
import { setPageMeta } from '../utils/seo'

const routes = [
  { path: '/', name: 'home', component: Home, meta: { seo: {} } },
  {
    path: '/news',
    name: 'news',
    component: News,
    meta: { seo: { title: 'News', description: 'CGYBallers announcements and league news.' } },
  },
  { path: '/news/:newsId', name: 'news-article', component: NewsArticle, meta: { seo: { title: 'News' } } },
  {
    path: '/schedule',
    name: 'schedule',
    component: Schedule,
    meta: { seo: { title: 'Schedule & Results', description: 'CGYBallers game schedule, results and final scores for every team.' } },
  },
  { path: '/games/:gameId', name: 'game-detail', component: GameDetail, meta: { seo: { title: 'Box Score' } } },
  {
    path: '/standings',
    name: 'standings',
    component: Standings,
    meta: { seo: { title: 'Standings', description: 'CGYBallers league standings: wins, losses and games played for all teams.' } },
  },
  {
    path: '/playoffs',
    name: 'playoffs',
    component: Playoffs,
    meta: { seo: { title: 'Playoffs', description: 'CGYBallers playoff bracket, matchups and results.' } },
  },
  {
    path: '/players',
    name: 'players',
    component: Players,
    meta: { seo: { title: 'Players', description: 'Every CGYBallers player with season stats: points, rebounds, assists and more.' } },
  },
  { path: '/players/:playerId', name: 'player-detail', component: PlayerDetail, meta: { seo: { title: 'Player' } } },
  {
    path: '/teams',
    name: 'teams',
    component: Teams,
    meta: { seo: { title: 'Teams', description: 'All CGYBallers teams, rosters and records.' } },
  },
  { path: '/teams/:teamId', name: 'team-detail', component: TeamDetail, meta: { seo: { title: 'Team' } } },
  {
    path: '/history',
    name: 'history',
    component: History,
    meta: { seo: { title: 'History', description: 'Every CGYBallers league champion, season by season.' } },
  },
  {
    path: '/about',
    name: 'about',
    component: About,
    meta: {
      seo: {
        title: 'About Us',
        description: 'CGYBallers is a local basketball club in Cagayan de Oro, with regular games every Wednesday, 5:30 to 8 PM.',
      },
    },
  },
  { path: '/admin/login', name: 'admin-login', component: () => import('../pages/admin/Login.vue') },
  {
    path: '/admin',
    component: () => import('../pages/admin/AdminLayout.vue'),
    children: [
    { path: '', name: 'admin-dashboard', component: () => import('../pages/admin/Dashboard.vue') },
    { path: 'games/new', name: 'admin-game-new', component: () => import('../pages/admin/GameForm.vue') },
    {
      path: 'games/:gameId/edit',
      name: 'admin-game-edit',
      component: () => import('../pages/admin/GameForm.vue'),
    },
    {
      path: 'games/:gameId/boxscore',
      name: 'admin-boxscore',
      component: () => import('../pages/admin/BoxScoreEntry.vue'),
    },
    {
      path: 'games/:gameId/status',
      name: 'admin-game-status',
      component: () => import('../pages/admin/GameStatus.vue'),
    },
    { path: 'players', name: 'admin-players', component: () => import('../pages/admin/PlayersList.vue') },
    { path: 'players/new', name: 'admin-player-new', component: () => import('../pages/admin/PlayerForm.vue') },
    {
      path: 'players/:playerId/edit',
      name: 'admin-player-edit',
      component: () => import('../pages/admin/PlayerForm.vue'),
    },
    { path: 'seasons', name: 'admin-seasons', component: () => import('../pages/admin/SeasonsList.vue') },
    { path: 'teams', name: 'admin-teams', component: () => import('../pages/admin/TeamsList.vue') },
    { path: 'teams/new', name: 'admin-team-new', component: () => import('../pages/admin/TeamForm.vue') },
    {
      path: 'teams/:teamId/edit',
      name: 'admin-team-edit',
      component: () => import('../pages/admin/TeamForm.vue'),
    },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: NotFound,
    meta: { seo: { title: 'Page not found', noindex: true } },
  },
]

// Scroll restoration is handled by the ScrollToTop component (mirrors the React version).
const router = createRouter({
  history: createWebHistory(),
  routes,
})

// Default title/description per page. Team, player and game pages start with
// a generic title here, then fill in the real name once their data loads.
// Admin pages (no seo meta) are kept out of search results.
router.afterEach((to) => {
  setPageMeta(to.meta.seo ?? { title: 'Admin', noindex: true })
})

export default router
