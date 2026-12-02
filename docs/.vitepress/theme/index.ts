import DefaultTheme from 'vitepress/theme-without-fonts'
import { h } from 'vue'

import GuideBreadcrumb from './components/GuideBreadcrumb.vue'
import HomeShowcase from './components/HomeShowcase.vue'
import ReadingProgress from './components/ReadingProgress.vue'
import './theme.css'
import './home.css'
import './doc.css'

export default {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      'layout-top': () => h(ReadingProgress),
      'home-hero-after': () => h(HomeShowcase),
      'doc-before': () => h(GuideBreadcrumb),
    }),
}
