/**
 * What this release brings, said to the person after an update, in every language Studio speaks (a release without them
 * all does not compile), grouped as new, improved and fixed. Only this release's: the dialog tells what the version now
 * running brings, and the changelog on GitHub keeps every release's.
 *
 * Written when a release is made (the "Version packages" pull request), in place of the release before's: the
 * changesets say everything that changed, for the changelog; these say every change a person would notice, in their
 * words, one line each (at most 24). A version without them fails the tests (whats-new.test.ts), so that pull request
 * cannot be merged until they are written.
 *
 * After an update they appear once (Studio's prefs keep `seenVersion`). A new install shows none: there is nothing it
 * was updated from.
 */
import type { Language } from '@/i18n';

export type NoteKind = 'new' | 'improved' | 'fixed';
export interface ReleaseNote { kind: NoteKind; text: string }
export interface ReleaseNotes { version: string; date: string; notes: Record<Language, ReleaseNote[]> }

/**
 * 本插件的更新公告：只写中文。其它语言沿用同一份——半翻译的公告比中文更糟，
 * 而这里说的都是这个插件自己的变化，跟编辑内核的版本没有关系。
 */
const NO996_NOTES: ReleaseNote[] = [
  { kind: 'new', text: '批量制片模式：选它之后先说清做几条、每条差在哪，AI 先出剧本，你确认后才开工。' },
  { kind: 'new', text: '剧本文件面板：每条影片一份剧本，可在右侧查看、修改，也能一键引用到对话里。' },
  { kind: 'new', text: '对话内进度面板：输入框那一排显示进度，点开能看到逐条状态，并可进入草稿。' },
  { kind: 'improved', text: '设置重写：通用、性能、品牌与 Logo 各自独立，性能面板自动记录剪辑台的加载与刷新。' },
];

export const NO996_ANNOUNCEMENT_VERSION = '0.27.0';

export const RELEASE: ReleaseNotes = {
  version: NO996_ANNOUNCEMENT_VERSION,
  date: '2026-12-08',
  notes: {
    en: NO996_NOTES,
    'zh-CN': NO996_NOTES,
    ja: NO996_NOTES,
    ko: NO996_NOTES,
    es: NO996_NOTES,
  } as ReleaseNotes['notes'],
};

export function compareVersions(a: string, b: string): number {
  const parse = (v: string) => {
    const at = v.indexOf('-');
    return { parts: (at < 0 ? v : v.slice(0, at)).split('.').map((n) => Number(n) || 0), pre: at < 0 ? '' : v.slice(at + 1) };
  };
  const x = parse(a), y = parse(b);
  for (let i = 0; i < 3; i++) {
    const d = (x.parts[i] ?? 0) - (y.parts[i] ?? 0);
    if (d) return Math.sign(d);
  }
  if (x.pre === y.pre) return 0;
  if (!x.pre) return 1;
  if (!y.pre) return -1;
  return Math.sign(x.pre.localeCompare(y.pre, 'en', { numeric: true }));
}

/** This release's notes when `version` is this release, else null. */
export function releaseNotes(version: string, release: ReleaseNotes = RELEASE): ReleaseNotes | null {
  return compareVersions(release.version, version) === 0 ? release : null;
}

/** Said on the window to show this release's notes again (Settings → About, Developer's preview). */
export const WHATS_NEW_EVENT = 'openfilm:whats-new';
export function showWhatsNew(): void {
  window.dispatchEvent(new CustomEvent(WHATS_NEW_EVENT));
}
