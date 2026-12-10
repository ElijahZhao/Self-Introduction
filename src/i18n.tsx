import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

export type Lang = 'zh' | 'en' | 'es';

interface LangContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
  /** Pick between a Chinese, English and Spanish literal by the active language. */
  pick: (zh: string, en: string, es?: string) => string;
  /** Pick a localized array, falling back to English and then Chinese. */
  pickList: (zh: string[], en?: string[], es?: string[]) => string[];
}

export const LangContext = createContext<LangContextValue>({
  lang: 'zh',
  setLang: () => {},
  t: (k: string) => k,
  pick: (zh, _en, _es) => zh,
  pickList: (zh) => zh,
});

export const useLang = () => useContext(LangContext);

// UI string dictionary. Key -> { zh, en, es }.
export const UI: Record<string, { zh: string; en: string; es: string }> = {
  // Header controls
  'header.theme.dark': { zh: '深色星空', en: 'Dark Space', es: 'Espacio oscuro' },
  'header.theme.light': { zh: '明亮展台', en: 'Bright Stage', es: 'Escenario claro' },
  'header.theme.darkTip': {
    zh: '切换至沉浸深色太空星轨风',
    en: 'Switch to dark space theme',
    es: 'Cambiar al tema espacial oscuro',
  },
  'header.theme.lightTip': {
    zh: '切换至明亮马卡龙白黏土风',
    en: 'Switch to bright clay theme',
    es: 'Cambiar al tema claro tipo arcilla',
  },
  'header.sfx.on': { zh: 'UI 音效: 开', en: 'SFX: On', es: 'Efectos: sí' },
  'header.sfx.off': { zh: 'UI 音效: 关', en: 'SFX: Off', es: 'Efectos: no' },
  'header.sfx.tip': {
    zh: '切换清脆游戏 UI 音效',
    en: 'Toggle crisp UI sounds',
    es: 'Activar o desactivar los efectos de sonido',
  },
  'header.cursor.on': { zh: '光标: 开', en: 'Cursor: On', es: 'Cursor: sí' },
  'header.cursor.off': { zh: '光标: 关', en: 'Cursor: Off', es: 'Cursor: no' },
  'header.cursor.onTip': { zh: '关闭流体光标', en: 'Disable fluid cursor', es: 'Desactivar el cursor fluido' },
  'header.cursor.offTip': { zh: '开启流体光标', en: 'Enable fluid cursor', es: 'Activar el cursor fluido' },
  'header.cursor.rainbow': { zh: '彩虹', en: 'Rainbow', es: 'Arcoíris' },
  'header.cursor.star': { zh: '星夜', en: 'Starry', es: 'Noche estrellada' },
  'header.cursor.rainbowTip': {
    zh: '切换为星夜流光光标',
    en: 'Switch to starry cursor',
    es: 'Cambiar al cursor de noche estrellada',
  },
  'header.cursor.starTip': {
    zh: '切换为彩虹流体光标',
    en: 'Switch to rainbow cursor',
    es: 'Cambiar al cursor de arcoíris fluido',
  },
  'header.fullscreen': { zh: '全屏', en: 'Full', es: 'Pantalla completa' },
  'header.fullscreen.tip': {
    zh: '沉浸式全屏（导航自动收起，Esc 退出）',
    en: 'Immersive fullscreen (chrome hides, Esc exits)',
    es: 'Pantalla completa inmersiva (la navegación se oculta, Esc para salir)',
  },
  'header.exitFullscreen.tip': { zh: '退出全屏', en: 'Exit fullscreen', es: 'Salir de pantalla completa' },
  'header.lang.zh': { zh: '中', en: '中', es: '中' },
  'header.lang.en': { zh: 'EN', en: 'EN', es: 'EN' },
  'header.lang.es': { zh: 'ES', en: 'ES', es: 'ES' },
  'header.lang.zhName': { zh: '中文', en: 'Chinese', es: 'Chino' },
  'header.lang.enName': { zh: 'English', en: 'English', es: 'Inglés' },
  'header.lang.esName': { zh: 'Español', en: 'Spanish', es: 'Español' },
  'header.lang.tip': { zh: '切换语言', en: 'Switch language', es: 'Cambiar idioma' },

  // Official NetEase listening dock (audio is never bundled into the repo)
  'player.label': { zh: '官方音乐试听', en: 'Official music listening', es: 'Escucha musical oficial' },
  'player.tip': {
    zh: '三首官方试听 · 网易云外链播放器 · 音频不随仓库分发',
    en: 'Three official listens · NetEase outchain player · audio is not bundled',
    es: 'Tres escuchas oficiales · reproductor externo de NetEase · el audio no se distribuye con el repositorio',
  },
  'player.open': { zh: '试听', en: 'Listen', es: 'Escuchar' },
  'player.panelTitle': { zh: '官方试听', en: 'Official listening', es: 'Escucha oficial' },
  'player.panelSub': {
    zh: '网易云官方播放器 · 仓库不托管音频',
    en: 'NetEase official player · no audio in this repo',
    es: 'Reproductor oficial de NetEase · audio no alojado en el repositorio',
  },
  'player.close': { zh: '关闭', en: 'Close', es: 'Cerrar' },
  'player.prev': { zh: '上一首', en: 'Previous track', es: 'Pista anterior' },
  'player.next': { zh: '下一首', en: 'Next track', es: 'Pista siguiente' },
  'player.panelNote': {
    zh: '音频由网易云提供；若遇版权或地区限制，请点右侧链接到网易云打开。',
    en: 'Audio is streamed by NetEase. If a licence or region block appears, open it on NetEase.',
    es: 'El audio lo transmite NetEase. Si aparece un bloqueo por licencia o región, ábrelo en NetEase.',
  },
  'player.openIn': { zh: '在网易云打开', en: 'Open in NetEase', es: 'Abrir en NetEase' },
  'player.iframe': { zh: '网易云官方播放器', en: 'NetEase official player', es: 'Reproductor oficial de NetEase' },

  // Dock
  'dock.hint': {
    zh: '拖拽环绕视角 · 点击环绕的土星、纸飞机、能量球与地月打开介绍 · 底部右侧切换主角',
    en: 'Drag to orbit · click Saturn / plane / orb / Moon for details · switch avatars on the right',
    es: 'Arrastra para orbitar · haz clic en Saturno, el avión, la esfera o la Luna para ver detalles · cambia de avatar a la derecha',
  },
  'dock.hint.mobile': {
    zh: '点击下方板块查看详情 · 单指拖动可环绕展台',
    en: 'Tap a section below · drag to orbit the stage',
    es: 'Toca un módulo abajo · arrastra para orbitar el escenario',
  },
  'dock.hint.about': { zh: '土星 · 个人画像', en: 'Saturn · Profile', es: 'Saturno · Perfil' },
  'dock.hint.projects': { zh: '纸飞机 · 经历作品', en: 'Plane · Work', es: 'Avión de papel · Proyectos' },
  'dock.hint.hobbies': { zh: '能量球 · 技术栈', en: 'Orb · Stack', es: 'Esfera · Stack técnico' },
  'dock.hint.contact': { zh: '地月 · 社交渠道', en: 'Moon · Channels', es: 'Tierra y Luna · Canales' },
  'dock.module.about': { zh: '关于我', en: 'About', es: 'Sobre mí' },
  'dock.module.projects': { zh: '代表作品', en: 'Projects', es: 'Proyectos' },
  'dock.module.hobbies': { zh: '技能图谱', en: 'Skills', es: 'Habilidades' },
  'dock.module.contact': { zh: '联络交流', en: 'Contact', es: 'Contacto' },

  // Loading
  'loading.title': {
    zh: 'Elijah Zhao · 3D Personal Showcase',
    en: 'Elijah Zhao · 3D Personal Showcase',
    es: 'Elijah Zhao · Escenario 3D personal',
  },
  'loading.subtitle': {
    zh: '正在构筑三维星轨空间与角色模型',
    en: 'Building the 3D orbit space & characters',
    es: 'Construyendo el espacio orbital 3D y los personajes',
  },
  'loading.progress': {
    zh: '正在构筑展台 ({done}/{total})…',
    en: 'Building stage ({done}/{total})…',
    es: 'Construyendo el escenario ({done}/{total})…',
  },
  'loading.decor': {
    zh: '正在补缀环绕装饰 ({done}/{total})…',
    en: 'Finishing decorations ({done}/{total})…',
    es: 'Terminando las decoraciones orbitales ({done}/{total})…',
  },
  'loading.ready': {
    zh: '展台就绪，正在补缀环绕细节…',
    en: 'Stage ready, finishing details…',
    es: 'Escenario listo, terminando los detalles…',
  },
  'loading.readyShort': { zh: '展台就绪', en: 'Ready', es: 'Listo' },
  'loading.character': {
    zh: '正在加载 3D 角色 ({pct}%)...',
    en: 'Loading 3D character ({pct}%)...',
    es: 'Cargando el personaje 3D ({pct}%)...',
  },
  'loading.transfer': {
    zh: '正在传输 3D 资产数据...',
    en: 'Transferring 3D assets...',
    es: 'Transfiriendo los recursos 3D...',
  },
  'loading.aria': { zh: '3D 资产加载进度', en: '3D asset loading progress', es: 'Progreso de carga de recursos 3D' },

  // Canvas & orbit tooltip
  'toast.placeholder': { zh: '提示信息', en: 'Notice', es: 'Aviso' },
  'canvas.aria': {
    zh: '3D 角色与星轨交互画布',
    en: '3D character and orbit interaction canvas',
    es: 'Lienzo interactivo de personaje 3D y órbita',
  },
  'orbit.hover.default': { zh: '关于我', en: 'About', es: 'Sobre mí' },
  'orbit.hover.cta': { zh: '点击探索', en: 'Click to explore', es: 'Haz clic para explorar' },
};

const STORAGE_KEY = 'avatar_portfolio_lang';

const isLang = (value: string | null): value is Lang =>
  value === 'zh' || value === 'en' || value === 'es';

export const LangProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLanguage] = useState<Lang>(() => {
    try {
      // Static work pages link back with ?lang=es so the SPA opens in the
      // language the visitor came from; the preference still persists after.
      const queryLang = new URLSearchParams(window.location.search).get('lang');
      if (isLang(queryLang)) return queryLang;
      const saved = localStorage.getItem(STORAGE_KEY);
      if (isLang(saved)) return saved;
      // Browser language heuristic for first visit
      const browserLang = navigator.language?.toLowerCase() || '';
      if (browserLang.startsWith('zh')) return 'zh';
      if (browserLang.startsWith('es')) return 'es';
      return 'en';
    } catch {
      return 'zh';
    }
  });

  // Announce the active language to the document itself: screen readers pick
  // pronunciation from <html lang>, and search engines use it for language
  // targeting.
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang === 'es' ? 'es' : 'en';
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLanguage(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
      // A static project page links back with ?lang=es. If the visitor then
      // switches language, keep the URL in sync so a reload does not snap back
      // to the language they just left. replaceState avoids a history entry.
      const url = new URL(window.location.href);
      if (next === 'zh') url.searchParams.delete('lang');
      else url.searchParams.set('lang', next);
      window.history.replaceState(window.history.state, '', url);
    } catch {}
  }, []);

  const t = useCallback(
    (key: string) => {
      const entry = UI[key];
      if (!entry) return key;
      return entry[lang] || entry.en;
    },
    [lang]
  );

  const pick = useCallback(
    (zh: string, en: string, es?: string) => {
      if (lang === 'zh') return zh;
      if (lang === 'es') return es || en;
      return en;
    },
    [lang]
  );

  const pickList = useCallback(
    (zh: string[], en?: string[], es?: string[]) => {
      if (lang === 'zh') return zh;
      if (lang === 'es') return es && es.length > 0 ? es : en && en.length > 0 ? en : zh;
      return en && en.length > 0 ? en : zh;
    },
    [lang]
  );

  return (
    <LangContext.Provider value={{ lang, setLang, t, pick, pickList }}>
      {children}
    </LangContext.Provider>
  );
};
