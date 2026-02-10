import Intro from './pages/Intro.vue'
import SerpApi from './pages/SerpApi.vue'
import PageScrape from './pages/PageScrape.vue'
import SearchFlow from './pages/SearchFlow.vue'
import Learnings from './pages/Learnings.vue'
import BlockerInsights from './pages/BlockerInsights.vue'
import PlaywrightDemo from './pages/PlaywrightDemo.vue'
import PlaywrightHtml from './pages/PlaywrightHtml.vue'
import Limits from './pages/Limits.vue'
import StatusCodes from './pages/StatusCodes.vue'
import FieldSearch from './pages/FieldSearch.vue'
import Outro from './pages/Outro.vue'

export const routeItems = [
  { path: '/', name: 'Intro', component: Intro },
  { path: '/serp', name: 'SERP API', component: SerpApi },
  { path: '/playwright', name: 'Playwright', component: PlaywrightDemo },
  { path: '/playwright-html', name: 'Playwright HTML', component: PlaywrightHtml },
  { path: '/field-search', name: 'Field Finder', component: FieldSearch },
  { path: '/learnings', name: 'Learnings', component: Learnings },
  { path: '/status-codes', name: 'Status Codes', component: StatusCodes },
  { path: '/blockers', name: 'Blocker', component: BlockerInsights },
  { path: '/page', name: 'Page Scrape', component: PageScrape },
  { path: '/search-flow', name: 'Search Flow', component: SearchFlow },
  { path: '/limits', name: 'Limits', component: Limits },
  { path: '/outro', name: 'Outro', component: Outro },
]

export const routes = routeItems.map((item, index) => ({
  ...item,
  meta: { index, title: item.name },
}))
