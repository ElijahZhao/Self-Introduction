export type PersonaId = 'explorer' | 'creator' | 'lifestyle';
export type OrbitModuleId = 'about' | 'projects' | 'hobbies' | 'contact';
export type ThemeMode = 'light' | 'dark';

export interface ActionLink {
  label: string;
  labelEn?: string;
  labelEs?: string;
  labelDe?: string;
  labelFr?: string;
  labelAr?: string;
  actionPersona?: PersonaId;
  copyText?: string;
}

export interface ProjectItem {
  /** Stable URL segment for the generated static detail page (/work/<slug>.html). */
  slug: string;
  name: string;
  nameEn?: string;
  nameEs?: string;
  nameDe?: string;
  nameFr?: string;
  nameAr?: string;
  tagline: string;
  taglineEn?: string;
  taglineEs?: string;
  taglineDe?: string;
  taglineFr?: string;
  taglineAr?: string;
  desc: string;
  descEn?: string;
  descEs?: string;
  descDe?: string;
  descFr?: string;
  descAr?: string;
  tech: string[];
  techEn?: string[];
  techEs?: string[];
  techDe?: string[];
  techFr?: string[];
  techAr?: string[];
  highlights: string[];
  highlightsEn?: string[];
  highlightsEs?: string[];
  highlightsDe?: string[];
  highlightsFr?: string[];
  highlightsAr?: string[];
  demoUrl?: string;
  demoUrl2?: string;
  papers?: { title: string; url: string }[];
  repoUrl: string;
  accent?: string;
}

export interface OtherRepo {
  name: string;
  nameEs?: string;
  nameDe?: string;
  nameFr?: string;
  nameAr?: string;
  url: string;
  /** Public playable build, when the repo itself is not clickable for visitors. */
  playUrl?: string;
}

export interface ModuleData {
  title: string;
  titleEn?: string;
  titleEs?: string;
  titleDe?: string;
  titleFr?: string;
  titleAr?: string;
  subtitle: string;
  subtitleEn?: string;
  subtitleEs?: string;
  subtitleDe?: string;
  subtitleFr?: string;
  subtitleAr?: string;
  text: string;
  textEn?: string;
  textEs?: string;
  textDe?: string;
  textFr?: string;
  textAr?: string;
  tags: string[];
  tagsEn?: string[];
  tagsEs?: string[];
  tagsDe?: string[];
  tagsFr?: string[];
  tagsAr?: string[];
  links: ActionLink[];
  projectList?: ProjectItem[];
  otherRepos?: OtherRepo[];
}

export interface OutfitConfig {
  topColor: number;
  collarColor: number;
  skirtColor: number;
  shoeColor: number;
  hairColor: number;
  starClip: boolean;
  glasses: boolean;
  beret: boolean;
  headphones: boolean;
  propType: 'none' | 'laptop' | 'camera';
}

export interface PersonaConfig {
  id: PersonaId;
  name: string;
  nameEn?: string;
  nameEs?: string;
  nameDe?: string;
  nameFr?: string;
  nameAr?: string;
  emoji: string;
  badgeClass: string;
  accentHex: string;
  orbitColor: number;
  bgInner: string;
  bgOuter: string;
  bgInnerDark: string;
  bgOuterDark: string;
  desc: string;
  descEn?: string;
  descEs?: string;
  descDe?: string;
  descFr?: string;
  descAr?: string;
  outfit: OutfitConfig;
  modules: Record<OrbitModuleId, ModuleData>;
}

export interface ProfileConfig {
  name: string;
  personas: Record<PersonaId, PersonaConfig>;
}

export interface AccessoryState {
  starClip: boolean;
  glasses: boolean;
  beret: boolean;
  headphones: boolean;
}

export interface OrbitItemMeta {
  id: OrbitModuleId;
  emoji: string;
  label: string;
  radius: number;
  angle: number;
  speed: number;
  baseY: number;
  orientToTangent?: boolean;
}

export interface ScreenCoord {
  x: number;
  y: number;
}

export type BuiltinModelId =
  | 'char-classic-capybara'
  | 'char-scholar'
  | 'char-worker'
  | 'char-home'
  | 'char-sports';

export interface ModelPreset {
  id: BuiltinModelId;
  name: string;
  nameEn?: string;
  nameEs?: string;
  nameDe?: string;
  nameFr?: string;
  nameAr?: string;
  source: string;
  path: string;
  desc: string;
  descEn?: string;
  descEs?: string;
  descDe?: string;
  descFr?: string;
  descAr?: string;
  emoji: string;
  hasAnimations?: boolean;
}