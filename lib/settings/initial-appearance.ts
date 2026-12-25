import { APP_SETTINGS_STORAGE_KEY } from './app-settings'
import {
  BACKGROUND_SETTINGS_STORAGE_KEY,
  DEFAULT_LAST_GAME_BACKGROUND_IMAGE,
} from './background-settings'
import { BROWSER_FONT_FAMILIES, FONT_SETTINGS_STORAGE_KEY, FONT_SIZE_RANGE } from './font-settings'
import { GLASS_SETTINGS_STORAGE_KEY } from './glass-settings'
import { BORDERLESS_STORAGE_KEY, MAX_GAME_CARD_RADIUS } from './layout-settings'

// Run synchronously before the body is painted. Only static constants are interpolated here.
export const initialAppearanceScript = `
(() => {
  const root = document.documentElement;
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }
  const borderless = read(${JSON.stringify(BORDERLESS_STORAGE_KEY)});
  if (typeof borderless === 'boolean') root.toggleAttribute('data-borderless', borderless);
  const font = read(${JSON.stringify(FONT_SETTINGS_STORAGE_KEY)});
  if (Number.isFinite(font?.fontSize)) {
    const size = Math.min(${FONT_SIZE_RANGE.max}, Math.max(${FONT_SIZE_RANGE.min}, Math.round(font.fontSize)));
    root.style.setProperty('--app-font-size', size + 'px');
  }
  for (const edge of ['header', 'sidebar']) {
    if (read('vnweb.layout.' + edge + '-hidden') === true) {
      root.setAttribute('data-initial-' + edge + '-hidden', '');
    }
  }
  if (Number.isFinite(font?.fontWeight)) {
    root.style.setProperty('--app-font-weight', String(Math.min(900, Math.max(100,Math.round(font.fontWeight/100)*100))));
  }
  const pathFont = font?.fontPath;
  if (typeof pathFont==='string' && pathFont.startsWith('system:') && ${JSON.stringify(BROWSER_FONT_FAMILIES)}.includes(pathFont.slice(7))) {
    root.style.setProperty('--app-font-family', pathFont.slice(7));
  } else if(typeof pathFont==='string' && pathFont.startsWith('/assets/fonts/')) {
    try {
      const url = new URL(pathFont,location.href);
      if(url.origin===location.origin && url.pathname.startsWith('/assets/fonts/')){
        const face = new FontFace('VNWebCustomFont','url('+JSON.stringify(url.href)+')',{display:'swap'});
        document.fonts.add(face);
        window.__VNWEB_INITIAL_FONT__ = {path: pathFont, face};
        root.style.setProperty('--app-font-family', 'VNWebCustomFont, sans-serif');
        face.load().catch(()=>document.fonts.delete(face));
      }
    } catch {}
  }
  const glass=read(${JSON.stringify(GLASS_SETTINGS_STORAGE_KEY)});
  if(Number.isFinite(glass?.blur))root.style.setProperty('--app-glass-blur',Math.min(150,Math.max(0,Math.round(glass.blur)))+'px');
  if(Number.isFinite(glass?.opacity))root.style.setProperty('--app-glass-opacity',String(Math.min(100,Math.max(0,Math.round(glass.opacity)))/100));
  const icon=read(${JSON.stringify(APP_SETTINGS_STORAGE_KEY)})?.iconPath;
  if(typeof icon==='string' && icon.startsWith('/assets/app/')){
    try {
      const url=new URL(icon,location.href);
      if(url.origin===location.origin && url.pathname.startsWith('/assets/app/')){
        root.style.setProperty('--initial-app-icon','url('+JSON.stringify(url.href)+')');
      }
    }catch{}
  }
  if (location.pathname.startsWith('/game/')) {
    if (read('vnweb.layout.game-card-title-hidden') === true) root.style.setProperty('--game-card-title-display', 'none');
    const radius = read('vnweb.layout.game-card-radius');
    if (Number.isInteger(radius) && radius >= 0 && radius <= ${MAX_GAME_CARD_RADIUS}) root.style.setProperty('--game-card-radius', radius + 'px');
  }
  if (location.pathname.replace(/\\/$/, '') === '/game/home') {
    const layout = read('vnweb.layout.game-library');
    const display = read('vnweb.layout.game-library-grid-display');
    const params = new URLSearchParams(location.search);
    if (layout === 'mixed') root.dataset.initialView = 'list';
    if (layout === 'grid') {
      root.dataset.initialView = display === 'ungrouped' || params.has('folder') || params.has('status')
        ? 'grid' : display === 'sections' ? 'sections' : 'folders';
    }
    const split = layout !== 'mixed' && layout !== 'grid';
    root.setAttribute('data-initial-library', split ? 'hybrid' : 'single');
    // Match the initial React Query GET only when collections are needed on first paint.
    if (split || (layout === 'grid' && root.dataset.initialView !== 'grid')) {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'fetch';
      link.crossOrigin = 'use-credentials';
      link.href = '/api/collection';
      document.head.appendChild(link);
    }
    const width = read('vnweb.layout.library-category-width');
    if (Number.isFinite(width) && width >= 0 && width <= 100) {
      root.style.setProperty('--initial-category-width', String(width));
    }
  }
  const bg = read(${JSON.stringify(BACKGROUND_SETTINGS_STORAGE_KEY)});
  const custom = innerWidth < 768 ? bg?.customBackgroundImageMobile : bg?.customBackgroundImagePc;
  const path = (bg?.customBackgroundEnabled !== false && custom) || bg?.lastGameBackgroundImage || ${JSON.stringify(DEFAULT_LAST_GAME_BACKGROUND_IMAGE)};
  if (typeof path !== 'string' || /[\\x00-\\x1f]/.test(path)) return;
  try {
    const url = new URL(path, location.href);
    if (url.origin !== location.origin || !['http:', 'https:'].includes(url.protocol)) return;
    root.style.setProperty('--initial-app-bg', 'url(' + JSON.stringify(url.href) + ')');
  } catch {}
})();
`
