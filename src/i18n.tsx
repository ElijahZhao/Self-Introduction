import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

export type Lang = 'zh' | 'en' | 'es' | 'de' | 'fr' | 'ar';

/** Languages written right-to-left. Only Arabic here, but keep it a set. */
export const RTL_LANGS: ReadonlySet<Lang> = new Set<Lang>(['ar']);

/** Every UI string must exist in all six languages — the type enforces it. */
type UIEntry = Record<Lang, string>;

interface LangContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
  /** Pick a localized literal: zh, en, then es / de / fr / ar. */
  pick: (zh: string, en: string, es?: string, de?: string, fr?: string, ar?: string) => string;
  /** Pick a localized array, falling back to English and then Chinese. */
  pickList: (zh: string[], en?: string[], es?: string[], de?: string[], fr?: string[], ar?: string[]) => string[];
}

export const LangContext = createContext<LangContextValue>({
  lang: 'zh',
  setLang: () => {},
  t: (k: string) => k,
  pick: (zh) => zh,
  pickList: (zh) => zh,
});

export const useLang = () => useContext(LangContext);

// UI string dictionary. Key -> { zh, en, es, de, fr, ar }.
export const UI: Record<string, UIEntry> = {
  // Header controls
  'header.theme.dark': { zh: '深色星空', en: 'Dark Space', es: 'Espacio oscuro', de: 'Dunkler Raum', fr: 'Espace sombre', ar: 'فضاء داكن' },
  'header.theme.light': { zh: '明亮展台', en: 'Bright Stage', es: 'Escenario claro', de: 'Helle Bühne', fr: 'Scène claire', ar: 'منصة فاتحة' },
  'header.theme.darkTip': {
    zh: '切换至沉浸深色太空星轨风',
    en: 'Switch to dark space theme',
    es: 'Cambiar al tema espacial oscuro',
    de: 'Zum dunklen Weltraum-Thema wechseln',
    fr: 'Passer au thème spatial sombre',
    ar: 'التبديل إلى سمة الفضاء الداكن',
  },
  'header.theme.lightTip': {
    zh: '切换至明亮马卡龙白黏土风',
    en: 'Switch to bright clay theme',
    es: 'Cambiar al tema claro tipo arcilla',
    de: 'Zum hellen Ton-in-Ton-Thema wechseln',
    fr: 'Passer au thème clair façon argile',
    ar: 'التبديل إلى السمة الفاتحة',
  },
  'header.sfx.on': { zh: 'UI 音效: 开', en: 'SFX: On', es: 'Efectos: sí', de: 'Sound: an', fr: 'Effets : on', ar: 'المؤثرات: تشغيل' },
  'header.sfx.off': { zh: 'UI 音效: 关', en: 'SFX: Off', es: 'Efectos: no', de: 'Sound: aus', fr: 'Effets : off', ar: 'المؤثرات: إيقاف' },
  'header.sfx.tip': {
    zh: '切换清脆游戏 UI 音效',
    en: 'Toggle crisp UI sounds',
    es: 'Activar o desactivar los efectos de sonido',
    de: 'Knackige UI-Sounds umschalten',
    fr: 'Activer ou couper les sons d’interface',
    ar: 'تشغيل أو إيقاف مؤثرات الواجهة',
  },
  'header.cursor.on': { zh: '光标: 开', en: 'Cursor: On', es: 'Cursor: sí', de: 'Cursor: an', fr: 'Curseur : on', ar: 'المؤشر: تشغيل' },
  'header.cursor.off': { zh: '光标: 关', en: 'Cursor: Off', es: 'Cursor: no', de: 'Cursor: aus', fr: 'Curseur : off', ar: 'المؤشر: إيقاف' },
  'header.cursor.onTip': {
    zh: '关闭流体光标',
    en: 'Disable fluid cursor',
    es: 'Desactivar el cursor fluido',
    de: 'Fluid-Cursor deaktivieren',
    fr: 'Désactiver le curseur fluide',
    ar: 'إيقاف المؤشر السائل',
  },
  'header.cursor.offTip': {
    zh: '开启流体光标',
    en: 'Enable fluid cursor',
    es: 'Activar el cursor fluido',
    de: 'Fluid-Cursor aktivieren',
    fr: 'Activer le curseur fluide',
    ar: 'تشغيل المؤشر السائل',
  },
  'header.cursor.rainbow': { zh: '彩虹', en: 'Rainbow', es: 'Arcoíris', de: 'Regenbogen', fr: 'Arc-en-ciel', ar: 'قوس قزح' },
  'header.cursor.star': { zh: '星夜', en: 'Starry', es: 'Noche estrellada', de: 'Sternennacht', fr: 'Nuit étoilée', ar: 'ليلة النجوم' },
  'header.cursor.rainbowTip': {
    zh: '切换为星夜流光光标',
    en: 'Switch to starry cursor',
    es: 'Cambiar al cursor de noche estrellada',
    de: 'Zum Sternennacht-Cursor wechseln',
    fr: 'Passer au curseur nuit étoilée',
    ar: 'التبديل إلى مؤشر ليلة النجوم',
  },
  'header.cursor.starTip': {
    zh: '切换为彩虹流体光标',
    en: 'Switch to rainbow fluid cursor',
    es: 'Cambiar al cursor de arcoíris fluido',
    de: 'Zum Regenbogen-Fluid-Cursor wechseln',
    fr: 'Passer au curseur fluide arc-en-ciel',
    ar: 'التبديل إلى المؤشر السائل بألوان قوس قزح',
  },
  'header.fullscreen': { zh: '全屏', en: 'Full', es: 'Pantalla completa', de: 'Vollbild', fr: 'Plein écran', ar: 'ملء الشاشة' },
  'header.fullscreen.tip': {
    zh: '沉浸式全屏（导航自动收起，Esc 退出）',
    en: 'Immersive fullscreen (chrome hides, Esc exits)',
    es: 'Pantalla completa inmersiva (la navegación se oculta, Esc para salir)',
    de: 'Immersives Vollbild (Navigation blendet aus, Esc beendet)',
    fr: 'Plein écran immersif (la navigation s’efface, Échap pour sortir)',
    ar: 'ملء شاشة غامر (تختفي الواجهة، Esc للخروج)',
  },
  'header.exitFullscreen.tip': {
    zh: '退出全屏',
    en: 'Exit fullscreen',
    es: 'Salir de pantalla completa',
    de: 'Vollbild beenden',
    fr: 'Quitter le plein écran',
    ar: 'الخروج من ملء الشاشة',
  },
  'header.lang.zh': { zh: '中', en: '中', es: '中', de: '中', fr: '中', ar: '中' },
  'header.lang.en': { zh: 'EN', en: 'EN', es: 'EN', de: 'EN', fr: 'EN', ar: 'EN' },
  'header.lang.es': { zh: 'ES', en: 'ES', es: 'ES', de: 'ES', fr: 'ES', ar: 'ES' },
  'header.lang.de': { zh: 'DE', en: 'DE', es: 'DE', de: 'DE', fr: 'DE', ar: 'DE' },
  'header.lang.fr': { zh: 'FR', en: 'FR', es: 'FR', de: 'FR', fr: 'FR', ar: 'FR' },
  'header.lang.ar': { zh: 'AR', en: 'AR', es: 'AR', de: 'AR', fr: 'AR', ar: 'AR' },
  'header.lang.zhName': { zh: '中文', en: 'Chinese', es: 'Chino', de: 'Chinesisch', fr: 'Chinois', ar: 'الصينية' },
  'header.lang.enName': { zh: 'English', en: 'English', es: 'Inglés', de: 'Englisch', fr: 'Anglais', ar: 'الإنجليزية' },
  'header.lang.esName': { zh: 'Español', en: 'Spanish', es: 'Español', de: 'Spanisch', fr: 'Espagnol', ar: 'الإسبانية' },
  'header.lang.deName': { zh: 'Deutsch', en: 'German', es: 'Alemán', de: 'Deutsch', fr: 'Allemand', ar: 'الألمانية' },
  'header.lang.frName': { zh: 'Français', en: 'French', es: 'Francés', de: 'Französisch', fr: 'Français', ar: 'الفرنسية' },
  'header.lang.arName': { zh: 'العربية', en: 'Arabic', es: 'Árabe', de: 'Arabisch', fr: 'Arabe', ar: 'العربية' },
  'header.lang.tip': { zh: '切换语言', en: 'Switch language', es: 'Cambiar idioma', de: 'Sprache wechseln', fr: 'Changer de langue', ar: 'تغيير اللغة' },

  // Official NetEase listening dock (audio is never bundled into the repo)
  'player.label': {
    zh: '官方音乐试听',
    en: 'Official music listening',
    es: 'Escucha musical oficial',
    de: 'Offizielle Hörprobe',
    fr: 'Écoute musicale officielle',
    ar: 'استماع موسيقي رسمي',
  },
  'player.tip': {
    zh: '三首官方试听 · 网易云外链播放器 · 音频不随仓库分发',
    en: 'Three official listens · NetEase outchain player · audio is not bundled',
    es: 'Tres escuchas oficiales · reproductor externo de NetEase · el audio no se distribuye con el repositorio',
    de: 'Drei offizielle Hörproben · NetEase-Player · Audio nicht im Repo',
    fr: 'Trois écoutes officielles · lecteur NetEase · audio non inclus dans le dépôt',
    ar: 'ثلاث مقاطع رسمية · مشغل NetEase · الصوت غير مضمّن في المستودع',
  },
  'player.open': { zh: '试听', en: 'Listen', es: 'Escuchar', de: 'Anhören', fr: 'Écouter', ar: 'استمع' },
  'player.panelTitle': { zh: '官方试听', en: 'Official listening', es: 'Escucha oficial', de: 'Offizielle Hörprobe', fr: 'Écoute officielle', ar: 'استماع رسمي' },
  'player.panelSub': {
    zh: '网易云官方播放器 · 仓库不托管音频',
    en: 'NetEase official player · no audio in this repo',
    es: 'Reproductor oficial de NetEase · audio no alojado en el repositorio',
    de: 'Offizieller NetEase-Player · kein Audio im Repo',
    fr: 'Lecteur NetEase officiel · aucun audio hébergé',
    ar: 'مشغل NetEase الرسمي · لا يُستضاف الصوت هنا',
  },
  'player.close': { zh: '关闭', en: 'Close', es: 'Cerrar', de: 'Schließen', fr: 'Fermer', ar: 'إغلاق' },
  'player.prev': { zh: '上一首', en: 'Previous track', es: 'Pista anterior', de: 'Titel zurück', fr: 'Piste précédente', ar: 'المقطع السابق' },
  'player.next': { zh: '下一首', en: 'Next track', es: 'Pista siguiente', de: 'Nächster Titel', fr: 'Piste suivante', ar: 'المقطع التالي' },
  'player.panelNote': {
    zh: '音频由网易云提供；若遇版权或地区限制，请点右侧链接到网易云打开。',
    en: 'Audio is streamed by NetEase. If a licence or region block appears, open it on NetEase.',
    es: 'El audio lo transmite NetEase. Si aparece un bloqueo por licencia o región, ábrelo en NetEase.',
    de: 'Das Audio wird von NetEase gestreamt. Bei Lizenz- oder Regionssperre bitte direkt bei NetEase öffnen.',
    fr: 'L’audio est diffusé par NetEase. En cas de blocage de licence ou de région, ouvrez-le sur NetEase.',
    ar: 'يُبث الصوت عبر NetEase. إذا ظهر حظر ترخيص أو منطقة، افتحه على NetEase.',
  },
  'player.openIn': { zh: '在网易云打开', en: 'Open in NetEase', es: 'Abrir en NetEase', de: 'Bei NetEase öffnen', fr: 'Ouvrir sur NetEase', ar: 'افتح في NetEase' },
  'player.iframe': {
    zh: '网易云官方播放器',
    en: 'NetEase official player',
    es: 'Reproductor oficial de NetEase',
    de: 'Offizieller NetEase-Player',
    fr: 'Lecteur NetEase officiel',
    ar: 'مشغل NetEase الرسمي',
  },

  // Dock
  'dock.hint': {
    zh: '拖拽环绕视角 · 点击环绕的土星、纸飞机、能量球与地月打开介绍 · 底部右侧切换主角',
    en: 'Drag to orbit · click Saturn / plane / orb / Moon for details · switch avatars on the right',
    es: 'Arrastra para orbitar · haz clic en Saturno, el avión, la esfera o la Luna para ver detalles · cambia de avatar a la derecha',
    de: 'Ziehen zum Orbitieren · Saturn, Papierflieger, Kugel und Mond für Details anklicken · Avatare rechts wechseln',
    fr: 'Glisser pour orbiter · cliquez sur Saturne, l’avion en papier, l’orbe et la Lune pour les détails · changez d’avatar à droite',
    ar: 'اسحب للدوران · انقر على زحل والطائرة الورقية والكرة والقمر لعرض التفاصيل · بدّل الشخصيات من اليمين',
  },
  'dock.hint.mobile': {
    zh: '点击下方板块查看详情 · 单指拖动可环绕展台',
    en: 'Tap a section below · drag to orbit the stage',
    es: 'Toca un módulo abajo · arrastra para orbitar el escenario',
    de: 'Unten ein Modul antippen · mit einem Finger orbitieren',
    fr: 'Touchez un module ci-dessous · glissez pour orbiter',
    ar: 'اضغط على قسم بالأسفل · اسحب بإصبع واحد للدوران',
  },
  'dock.hint.about': { zh: '土星 · 个人画像', en: 'Saturn · Profile', es: 'Saturno · Perfil', de: 'Saturn · Profil', fr: 'Saturne · Profil', ar: 'زحل · الملف الشخصي' },
  'dock.hint.projects': { zh: '纸飞机 · 经历作品', en: 'Plane · Work', es: 'Avión de papel · Proyectos', de: 'Papierflieger · Arbeiten', fr: 'Avion en papier · Projets', ar: 'الطائرة الورقية · الأعمال' },
  'dock.hint.hobbies': { zh: '能量球 · 技术栈', en: 'Orb · Stack', es: 'Esfera · Stack técnico', de: 'Kugel · Stack', fr: 'Orbe · Stack', ar: 'الكرة · التقنيات' },
  'dock.hint.contact': { zh: '地月 · 社交渠道', en: 'Moon · Channels', es: 'Tierra y Luna · Canales', de: 'Erde & Mond · Kanäle', fr: 'Terre et Lune · Canaux', ar: 'الأرض والقمر · قنوات التواصل' },
  'dock.module.about': { zh: '关于我', en: 'About', es: 'Sobre mí', de: 'Über mich', fr: 'À propos', ar: 'نبذة عني' },
  'dock.module.projects': { zh: '代表作品', en: 'Projects', es: 'Proyectos', de: 'Projekte', fr: 'Projets', ar: 'المشاريع' },
  'dock.module.hobbies': { zh: '技能图谱', en: 'Skills', es: 'Habilidades', de: 'Skills', fr: 'Compétences', ar: 'المهارات' },
  'dock.module.contact': { zh: '联络交流', en: 'Contact', es: 'Contacto', de: 'Kontakt', fr: 'Contact', ar: 'التواصل' },

  // Loading
  'loading.title': {
    zh: 'Elijah Zhao · 3D Personal Showcase',
    en: 'Elijah Zhao · 3D Personal Showcase',
    es: 'Elijah Zhao · Escenario 3D personal',
    de: 'Elijah Zhao · 3D-Portfolio',
    fr: 'Elijah Zhao · Portfolio 3D',
    ar: 'إليجا زاو · معرض ثلاثي الأبعاد',
  },
  'loading.subtitle': {
    zh: '正在构筑三维星轨空间与角色模型',
    en: 'Building the 3D orbit space & characters',
    es: 'Construyendo el espacio orbital 3D y los personajes',
    de: '3D-Orbitraum und Figuren werden aufgebaut',
    fr: 'Construction de l’espace orbital 3D et des personnages',
    ar: 'جارٍ بناء الفضاء المداري ثلاثي الأبعاد والشخصيات',
  },
  'loading.progress': {
    zh: '正在构筑展台 ({done}/{total})…',
    en: 'Building stage ({done}/{total})…',
    es: 'Construyendo el escenario ({done}/{total})…',
    de: 'Bühne wird aufgebaut ({done}/{total})…',
    fr: 'Construction de la scène ({done}/{total})…',
    ar: 'جارٍ بناء المنصة ({done}/{total})…',
  },
  'loading.decor': {
    zh: '正在补缀环绕装饰 ({done}/{total})…',
    en: 'Finishing decorations ({done}/{total})…',
    es: 'Terminando las decoraciones orbitales ({done}/{total})…',
    de: 'Deko wird ergänzt ({done}/{total})…',
    fr: 'Finitions des décors ({done}/{total})…',
    ar: 'جارٍ إكمال الزخارف ({done}/{total})…',
  },
  'loading.ready': {
    zh: '展台就绪，正在补缀环绕细节…',
    en: 'Stage ready, finishing details…',
    es: 'Escenario listo, terminando los detalles…',
    de: 'Bühne bereit, Details folgen…',
    fr: 'Scène prête, finitions en cours…',
    ar: 'المنصة جاهزة، جارٍ إكمال التفاصيل…',
  },
  'loading.readyShort': { zh: '展台就绪', en: 'Ready', es: 'Listo', de: 'Bereit', fr: 'Prêt', ar: 'جاهز' },
  'loading.character': {
    zh: '正在加载 3D 角色 ({pct}%)...',
    en: 'Loading 3D character ({pct}%)...',
    es: 'Cargando el personaje 3D ({pct}%)...',
    de: '3D-Figur wird geladen ({pct}%)...',
    fr: 'Chargement du personnage 3D ({pct}%)...',
    ar: 'جارٍ تحميل الشخصية ثلاثية الأبعاد ({pct}%)...',
  },
  'loading.transfer': {
    zh: '正在传输 3D 资产数据...',
    en: 'Transferring 3D assets...',
    es: 'Transfiriendo los recursos 3D...',
    de: '3D-Assets werden übertragen...',
    fr: 'Transfert des ressources 3D...',
    ar: 'جارٍ نقل الأصول ثلاثية الأبعاد...',
  },
  'loading.aria': {
    zh: '3D 资产加载进度',
    en: '3D asset loading progress',
    es: 'Progreso de carga de recursos 3D',
    de: 'Ladefortschritt der 3D-Assets',
    fr: 'Progression du chargement des ressources 3D',
    ar: 'تقدم تحميل الأصول ثلاثية الأبعاد',
  },

  // Canvas & orbit tooltip
  'toast.placeholder': { zh: '提示信息', en: 'Notice', es: 'Aviso', de: 'Hinweis', fr: 'Avis', ar: 'تنبيه' },
  'canvas.aria': {
    zh: '3D 角色与星轨交互画布',
    en: '3D character and orbit interaction canvas',
    es: 'Lienzo interactivo de personaje 3D y órbita',
    de: 'Interaktive 3D-Leinwand für Figur und Orbit',
    fr: 'Toile interactive 3D : personnage et orbite',
    ar: 'لوحة تفاعلية ثلاثية الأبعاد للشخصية والمدار',
  },
  // Visitor avatar / roam mode
  'roam.enter': { zh: '进入漫游', en: 'Enter roam', es: 'Explorar', de: 'Freies Laufen', fr: 'Se balader', ar: 'التجول' },
  'roam.exit': { zh: '退出漫游', en: 'Exit roam', es: 'Salir', de: 'Laufen beenden', fr: 'Quitter', ar: 'إنهاء التجول' },
  'roam.bubble.title': { zh: '我是访客化身', en: "I'm your visitor avatar", es: 'Soy tu avatar de visita', de: 'Ich bin dein Besucher-Avatar', fr: 'Je suis votre avatar visiteur', ar: 'أنا تجسيدك كزائر' },
  'roam.bubble.body': {
    zh: '点「🎮 进入漫游」，就能操控我去逛这个场景。',
    en: 'Tap “🎮 Enter roam” and you can drive me around.',
    es: 'Pulsa «🎮 Explorar» y podrás llevarme por la escena.',
    de: 'Tippe auf „🎮 Freies Laufen“ und du steuerst mich durch die Szene.',
    fr: 'Touchez « 🎮 Se balader » pour me piloter dans la scène.',
    ar: 'اضغط «🎮 التجول» لتقودني في المشهد.',
  },
  'roam.hint': {
    zh: 'WASD / 方向键移动 · 空格跳跃 · Esc 退出',
    en: 'WASD / arrows to move · Space to jump · Esc to exit',
    es: 'WASD / flechas para moverte · Espacio para saltar · Esc para salir',
    de: 'WASD / Pfeiltasten zum Bewegen · Leertaste zum Springen · Esc zum Beenden',
    fr: 'WASD / flèches pour bouger · Espace pour sauter · Échap pour sortir',
    ar: 'WASD / الأسهم للحركة · المسافة للقفز · Esc للخروج',
  },
  // Touch controls (phones / tablets): wording short enough to sit above the stick.
  'roam.hintTouch': {
    zh: '摇杆移动 · 按钮跳跃',
    en: 'Stick to move · button to jump',
    es: 'Joystick para moverte · botón para saltar',
    de: 'Stick zum Bewegen · Knopf zum Springen',
    fr: 'Joystick pour bouger · bouton pour sauter',
    ar: 'العصا للحركة · الزر للقفز',
  },
  'roam.jump': { zh: '跳跃', en: 'Jump', es: 'Saltar', de: 'Springen', fr: 'Sauter', ar: 'قفز' },
  'roam.stick': { zh: '移动摇杆', en: 'Move stick', es: 'Joystick de movimiento', de: 'Bewegungs-Stick', fr: 'Joystick de déplacement', ar: 'عصا الحركة' },

  'orbit.hover.default': { zh: '关于我', en: 'About', es: 'Sobre mí', de: 'Über mich', fr: 'À propos', ar: 'نبذة عني' },
  'orbit.hover.cta': {
    zh: '点击探索',
    en: 'Click to explore',
    es: 'Haz clic para explorar',
    de: 'Zum Erkunden klicken',
    fr: 'Cliquez pour explorer',
    ar: 'انقر للاستكشاف',
  },
};

const STORAGE_KEY = 'avatar_portfolio_lang';

const LANGS: readonly Lang[] = ['zh', 'en', 'es', 'de', 'fr', 'ar'];

const isLang = (value: string | null): value is Lang =>
  value !== null && (LANGS as readonly string[]).includes(value);

/** <html lang> value per UI language, for screen readers and crawlers. */
export const HTML_LANG: Record<Lang, string> = {
  zh: 'zh-CN',
  en: 'en',
  es: 'es',
  de: 'de',
  fr: 'fr',
  ar: 'ar',
};

export const LangProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLanguage] = useState<Lang>(() => {
    try {
      // Static work pages link back with ?lang=de so the SPA opens in the
      // language the visitor came from; the preference still persists after.
      const queryLang = new URLSearchParams(window.location.search).get('lang');
      if (isLang(queryLang)) return queryLang;
      // A returning visitor's explicit in-app choice wins over the snapshot
      // file they landed on, so switching to Chinese on en.html survives a
      // reload (setLang persists the choice and drops ?lang for zh).
      const saved = localStorage.getItem(STORAGE_KEY);
      if (isLang(saved)) return saved;
      // Build-time home snapshots (en.html, ar.html, ...) embed their language
      // so a first visitor without a saved preference gets the page language.
      const snapshotLang = (
        window as unknown as { __INITIAL_LANG__?: unknown }
      ).__INITIAL_LANG__;
      if (typeof snapshotLang === 'string' && isLang(snapshotLang)) return snapshotLang;
      // Browser language heuristic for first visit
      const browserLang = navigator.language?.toLowerCase() || '';
      if (browserLang.startsWith('zh')) return 'zh';
      if (browserLang.startsWith('es')) return 'es';
      if (browserLang.startsWith('de')) return 'de';
      if (browserLang.startsWith('fr')) return 'fr';
      if (browserLang.startsWith('ar')) return 'ar';
      return 'en';
    } catch {
      return 'zh';
    }
  });

  // Announce the active language to the document itself: screen readers pick
  // pronunciation from <html lang>, and search engines use it for language
  // targeting. Arabic also flips the document direction, which mirrors the
  // whole shell — the CSS has almost no physical left/right offsets, so the
  // layout follows dir on its own.
  useEffect(() => {
    document.documentElement.lang = HTML_LANG[lang];
    document.documentElement.dir = RTL_LANGS.has(lang) ? 'rtl' : 'ltr';
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLanguage(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
      // A static project page links back with ?lang=de. If the visitor then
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
    (zh: string, en: string, es?: string, de?: string, fr?: string, ar?: string) => {
      switch (lang) {
        case 'zh':
          return zh;
        case 'es':
          return es || en;
        case 'de':
          return de || en;
        case 'fr':
          return fr || en;
        case 'ar':
          return ar || en;
        default:
          return en;
      }
    },
    [lang]
  );

  const pickList = useCallback(
    (zh: string[], en?: string[], es?: string[], de?: string[], fr?: string[], ar?: string[]) => {
      if (lang === 'zh') return zh;
      const candidates =
        lang === 'es' ? [es, en] :
        lang === 'de' ? [de, en] :
        lang === 'fr' ? [fr, en] :
        lang === 'ar' ? [ar, en] :
        [en];
      for (const candidate of candidates) {
        if (candidate && candidate.length > 0) return candidate;
      }
      return zh;
    },
    [lang]
  );

  return (
    <LangContext.Provider value={{ lang, setLang, t, pick, pickList }}>
      {children}
    </LangContext.Provider>
  );
};
