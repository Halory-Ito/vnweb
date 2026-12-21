import { defineConfig, type MarkdownRenderer } from 'vitepress'

import { guideModules } from './guide-modules'

// https://vitepress.dev/reference/site-config
export default defineConfig({
  title: 'vnweb',
  description: 'An open-source, local-first library for visual novels and single-player games.',
  lang: 'en-US',
  lastUpdated: true,
  cleanUrls: true,
  appearance: 'dark',
  head: [
    ['link', { rel: 'icon', type: 'image/png', href: '/vnweb-icon.png' }],
    ['meta', { property: 'og:title', content: 'vnweb — Local-First Game Library' }],
    [
      'meta',
      {
        property: 'og:description',
        content: 'An open-source, local-first library for visual novels and single-player games.',
      },
    ],
    ['meta', { property: 'og:type', content: 'website' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    [
      'link',
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
      },
    ],
  ],

  markdown: {
    theme: {
      light: 'vitesse-light',
      dark: 'vitesse-dark',
    },
    config(md: MarkdownRenderer) {
      const tableOpen = md.renderer.rules.table_open
      const tableClose = md.renderer.rules.table_close

      md.renderer.rules.table_open = (tokens, idx, options, env, self) =>
        `<div class="docs-table-scroll">${
          tableOpen
            ? tableOpen(tokens, idx, options, env, self)
            : self.renderToken(tokens, idx, options)
        }`

      md.renderer.rules.table_close = (tokens, idx, options, env, self) =>
        `${
          tableClose
            ? tableClose(tokens, idx, options, env, self)
            : self.renderToken(tokens, idx, options)
        }</div>`
    },
  },

  transformPageData({ frontmatter }, { siteConfig }) {
    if (frontmatter.layout !== 'home') return

    const sprite = `${siteConfig.site.base}guide-icons.svg`
    for (const feature of frontmatter.features ?? []) {
      if (typeof feature.icon !== 'string' || !/^[a-z-]+$/.test(feature.icon)) continue

      feature.icon = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="${sprite}#${feature.icon}"></use></svg>`
    }
  },

  themeConfig: {
    logo: { src: '/vnweb-icon.png', alt: 'vnweb' },
    socialLinks: [{ icon: 'github', link: 'https://github.com/Halory-Ito/vnweb' }],
    search: {
      provider: 'local',
      options: {
        locales: {
          zh: {
            translations: {
              button: {
                buttonText: '搜索文档',
                buttonAriaLabel: '搜索文档',
              },
              modal: {
                noResultsText: '无法找到相关结果',
                resetButtonTitle: '清除查询条件',
                footer: {
                  selectText: '选择',
                  navigateText: '切换',
                  closeText: '关闭',
                },
              },
            },
          },
        },
      },
    },
  },

  locales: {
    root: {
      label: 'English',
      lang: 'en-US',
      themeConfig: {
        nav: [
          { text: 'User Guide', link: '/roadmap' },
          { text: 'Quick Start', link: '/guide/intro/quick-start' },
          { text: 'Common Questions', link: '/guide/advanced/faq' },
        ],
        sidebar: guideModules('en-US'),

        footer: {
          message: 'Released under the AGPL-3.0 License.',
          copyright: 'Copyright © 2026 vnweb',
        },

        outline: {
          level: [2, 3],
          label: 'On this page',
        },

        docFooter: {
          prev: 'Previous',
          next: 'Next',
        },

        lastUpdated: {
          text: 'Last updated',
          formatOptions: {
            dateStyle: 'short',
            timeStyle: 'medium',
          },
        },

        langMenuLabel: 'Languages',
        returnToTopLabel: 'Back to top',
        sidebarMenuLabel: 'Menu',
        darkModeSwitchLabel: 'Appearance',
        lightModeSwitchTitle: 'Switch to light theme',
        darkModeSwitchTitle: 'Switch to dark theme',
      },
    },

    zh: {
      label: '简体中文',
      lang: 'zh-CN',
      link: '/zh/',
      description: '面向视觉小说与单机游戏的开源、本地优先资料库',
      themeConfig: {
        nav: [
          { text: '使用指南', link: '/zh/roadmap' },
          { text: '快速开始', link: '/zh/guide/intro/quick-start' },
          { text: '常见问题', link: '/zh/guide/advanced/faq' },
        ],
        sidebar: guideModules('zh-CN'),

        footer: {
          message: '基于 AGPL-3.0 协议开源。',
          copyright: 'Copyright © 2026 vnweb',
        },

        outline: {
          level: [2, 3],
          label: '页面导航',
        },

        docFooter: {
          prev: '上一页',
          next: '下一页',
        },

        lastUpdated: {
          text: '最后更新于',
          formatOptions: {
            dateStyle: 'short',
            timeStyle: 'medium',
          },
        },

        langMenuLabel: '多语言',
        returnToTopLabel: '回到顶部',
        sidebarMenuLabel: '菜单',
        darkModeSwitchLabel: '主题',
        lightModeSwitchTitle: '切换到浅色模式',
        darkModeSwitchTitle: '切换到深色模式',
      },
    },
  },
})
