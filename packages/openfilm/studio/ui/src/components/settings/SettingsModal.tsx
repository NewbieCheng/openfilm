/**
 * Settings, opened from the app menu at the top left: a search and the sections in groups on the left, the section on the
 * right as a page of titled groups. General (the account, the theme and the language), Agents (in an app with a chat: the agents
 * it can use), Services (which model makes each kind of media, and the services connected for it), the keyboard
 * shortcuts, Advanced and Developer; the search finds a section by any phrase on it. At the
 * foot of the nav, links to OpenFilm's code and website.
 */
import React from 'react';
import { Settings2, Sun, Moon, Monitor, Boxes, Bot, SquareTerminal, ChevronLeft, Blocks, Scissors, Keyboard } from 'lucide-react';
import type { Plugin } from '@/lib/plugins';
import { PluginSettingsContent, usePluginSettingsPhrases } from './PluginSettings';
import { useHasKeys } from './PluginKeys';
import { LANGUAGES, phrasesUnder, useLanguage, useLanguageChoice, useT, type LanguageChoice } from '@/i18n';
import { studioHost, type HostDeveloper } from '@/lib/host';
import { api, type StudioVersion } from '@/api';
import { AgentsSection } from './AgentsSection';
import { DiagnosticsGroup } from './DiagnosticsGroup';
import { ModelsSection } from './ModelsSection';
import { SettingsSelect } from './SettingsSelect';
import { PRODUCT_NAME, PRODUCT_NAME_ZH } from '../../../../../../shared/src/no996-brand';
import { SettingsGroup, SettingsItem, SettingsPage, SettingsSegmented, SettingsSwitch } from './ui';
import { useEmbeddedTheme, useThemeMode, type ThemeMode } from './theme';
import { WorkbenchAccountSummary } from '../WorkbenchAccount';
import { No996BrandSettings } from '../No996Brand';
import { ExtensionsSection } from './ExtensionsSection';
import { StorageGroup, StorageEntry } from './StorageGroup';
import { LargeDialog, LargeDialogGroup, LargeDialogPage, LargeDialogPlace, LargeDialogSearch } from '../LargeDialog';

/**
 * A page of Settings: OpenFilm's own only. A plugin's settings, its keyboard shortcuts among them, are its own, opened
 * from its toolbar at the top bar's right (components/settings/PluginSettings), never mixed in here.
 */
export type SettingsSection = 'general' | 'editing' | 'editingKeys' | 'agents' | 'models' | 'extensions' | 'developer';
type OwnSection = SettingsSection;

/* the nav, in groups: OpenFilm's own, then help (Agents only inside an app with a chat: lib/host.ts `agents`;
   Developer always, for its diagnostics). Read as it is shown: the app may give Studio its host after this module
   has run (a build split into several files) */
const ownNav = (editing: boolean, keys: boolean): Array<{ group: 'settings' | 'help'; sections: OwnSection[] }> => [
  { group: 'settings', sections: ['general', ...(editing ? ['editing' as const] : []), ...(keys ? ['editingKeys' as const] : []), ...(studioHost?.agents ? ['agents' as const] : []), 'models', 'extensions'] },
  { group: 'help', sections: ['developer'] },
];


/** Fallback when Studio has not reported a version yet; keep in sync with the pinned OpenFilm. */
const OPENFILM_PIN = '0.5.2';

/** Side-nav foot: No996 shows the plugin version; plain OpenFilm keeps the kernel pin. */
function SettingsNavVersion() {
  const language = useLanguage();
  const [pluginVersion, setPluginVersion] = React.useState('');
  React.useEffect(() => {
    if (!studioHost?.no996) return undefined;
    let live = true;
    void fetch('/__dsh/official-rpc', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: 'client:version', payload: {} }),
    })
      .then(async (reply) => (reply.ok ? reply.json() as Promise<{ version?: unknown }> : null))
      .then((body) => {
        if (!live || typeof body?.version !== 'string' || !body.version.trim()) return;
        setPluginVersion(body.version.trim());
      })
      .catch(() => {});
    return () => { live = false; };
  }, []);
  const text = studioHost?.no996
    ? `${language === 'zh-CN' ? '不加班剪辑' : PRODUCT_NAME}${pluginVersion ? ` ${pluginVersion}` : ''}`
    : `OpenFilm ${OPENFILM_PIN}`;
  return <div className="mt-auto px-2.5 pt-6 text-[13px] text-[var(--text-faint)]">{text}</div>;
}

const SECTION_ICON: Record<OwnSection, React.ReactNode> = {
  general: <Settings2 size={18} strokeWidth={1.75} />,
  editing: <Scissors size={18} strokeWidth={1.75} />,
  editingKeys: <Keyboard size={18} strokeWidth={1.75} />,
  agents: <Bot size={18} strokeWidth={1.75} />,
  models: <Boxes size={18} strokeWidth={1.75} />,
  extensions: <Blocks size={18} strokeWidth={1.75} />,
  developer: <SquareTerminal size={18} strokeWidth={1.75} />,
};

/** what a search through each section reads: its name and every phrase it shows (Notifications only where it shows:
    inside an app that offers them, lib/host.ts `notifications`) */
const SECTION_WORDS: Record<OwnSection, string | string[]> = {
  general: ['settings.account', 'settings.appearance', 'settings.storage', ...(studioHost?.notifications ? ['settings.notifications'] : [])],
  editing: [],
  editingKeys: 'settings.shortcuts',
  agents: 'settings.agents',
  models: ['settings.models', 'settings.providers'],
  extensions: 'settings.sections.extensions',
  developer: ['settings.developer', 'settings.report'],
};

export interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  /** Where it opens (General when not given). */
  section?: SettingsSection;
  editingPlugin?: Plugin | null;
}

/** Opens on General each time, or on the section asked for. */
export function SettingsModal({ open, onClose, section: opening, editingPlugin }: SettingsModalProps) {
  const t = useT();
  const language = useLanguage();
  const editPhrases = usePluginSettingsPhrases(editingPlugin, 'settings');
  const developerPhrases = usePluginSettingsPhrases(editingPlugin, 'settings.developer');
  const hasEditingKeys = useHasKeys(editingPlugin?.id ?? '');
  const [section, setSectionNow] = React.useState<SettingsSection>('general');
  /* a page under General (Storage), opened from its row; any other section shown leaves it */
  const [sub, setSub] = React.useState<'storage' | null>(null);
  const setSection = (id: SettingsSection) => { setSectionNow(id); setSub(null); };
  const [query, setQuery] = React.useState('');
  const search = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => { if (open) { setSectionNow(opening ?? 'general'); setSub(null); setQuery(''); } }, [open, opening]);

  const nameOf = (id: SettingsSection) => id === 'editing' ? (language === 'zh-CN' ? '剪辑' : 'Editing')
    : id === 'editingKeys' ? t('pluginSettings.keys') : t(`settings.sections.${id}`);

  /* the sections a search finds: by their names and by every phrase on them */
  const words = Object.fromEntries((Object.keys(SECTION_WORDS) as OwnSection[]).map(id => {
    const keys = [...[SECTION_WORDS[id]].flat(), ...(id === 'editing' ? editPhrases : id === 'developer' ? developerPhrases : [])];
    const phrases = keys.flatMap(under => phrasesUnder(under, language));
    const searchable = studioHost?.no996 && id !== 'developer' ? phrases.filter(text => !/open\s*film/i.test(text)) : phrases;
    return [id, [nameOf(id), ...searchable].join('\n').toLowerCase()];
  })) as Record<SettingsSection, string>;
  const needle = query.trim().toLowerCase();
  const nav = ownNav(Boolean(editingPlugin), Boolean(editingPlugin && hasEditingKeys)).map((group) => ({ ...group, sections: group.sections.filter((id) => !needle || words[id].includes(needle)) }))
    .filter((group) => group.sections.length > 0);
  const found = nav.flatMap((group) => group.sections);
  const showing: SettingsSection | null = found.includes(section) ? section : found[0] ?? null;
  const iconOf = (id: SettingsSection) => SECTION_ICON[id];

  if (!open) return null;

  return (
    <LargeDialog labelledBy="settings-title" label={t('settings.title')} closeLabel={t('settings.done')} onClose={onClose} focusFirst={search}
      side={(
        <>
          <LargeDialogSearch ref={search} value={query} onChange={setQuery} placeholder={t('settings.search')} />
          {nav.map((group) => (
            <LargeDialogGroup key={group.group} title={t(group.group === 'help' ? 'settings.groups.help' : 'settings.title')}>
              {group.sections.map((id) => (
                <LargeDialogPlace key={id} active={showing === id} onClick={() => setSection(id)} icon={iconOf(id)}>
                  {nameOf(id)}
                </LargeDialogPlace>
              ))}
            </LargeDialogGroup>
          ))}
          {found.length === 0 ? <p className="px-2.5 pt-4 text-[14px] text-[var(--text-faint)]">{t('settings.noResults')}</p> : null}
          <SettingsNavVersion />
        </>
      )}>
      {/* one column in the middle of whatever room the window gives */}
      <LargeDialogPage pageKey={`${showing ?? 'none'}${showing === 'general' && sub ? `/${sub}` : ''}`} titleId="settings-title"
        title={showing === 'general' && sub ? (
          /* a page under General: the way back to it, then its own name */
          <span className="flex items-center gap-1.5">
            <button type="button" onClick={() => setSub(null)} data-settings-back=""
              className="-ml-2 flex items-center gap-0.5 rounded-[8px] px-2 py-0.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text)]">
              <ChevronLeft size={20} aria-hidden />{t('settings.sections.general')}
            </button>
            <span className="text-[var(--text-faint)]">/</span>
            {t('settings.storage.group')}
          </span>
        ) : showing ? nameOf(showing) : undefined}>
        {showing === 'general' && (sub === 'storage' ? <StorageGroup titled={false} /> : <GeneralSection onStorage={() => setSub('storage')} onClose={onClose} />)}
        {showing === 'agents' && <AgentsSection />}
        {showing === 'models' && <ModelsSection />}
        {showing === 'extensions' && <ExtensionsSection />}
        {showing === 'editing' && editingPlugin && <PluginSettingsContent plugin={editingPlugin} section="general" />}
        {showing === 'editingKeys' && editingPlugin && <PluginSettingsContent plugin={editingPlugin} section="keys" />}
        {showing === 'developer' && <><DeveloperSection />{editingPlugin && <PluginSettingsContent plugin={editingPlugin} section="developer" />}</>}
      </LargeDialogPage>
    </LargeDialog>
  );
}

type Presentation = 'focus' | 'embedded';

function StudioPresentationSetting({ zh }: { zh: boolean }) {
  const [mode, setMode] = React.useState<Presentation | null>(null);
  const parentOrigin = React.useRef('*');
  React.useEffect(() => {
    if (!studioHost?.no996 || window.parent === window) return;
    const receive = (event: MessageEvent) => {
      if (event.source !== window.parent || event.data?.type !== 'no996-openfilm:presentation-state' || event.data.version !== 1) return;
      const selected = event.data.mode;
      if (selected !== 'focus' && selected !== 'embedded') return;
      parentOrigin.current = event.origin === 'null' ? '*' : event.origin;
      setMode(selected);
    };
    window.addEventListener('message', receive);
    window.parent.postMessage({ type: 'no996-openfilm:presentation', version: 1 }, '*');
    return () => window.removeEventListener('message', receive);
  }, []);
  if (!mode) return null;
  const label = zh ? '打开剪辑区时' : 'When opening the editor';
  return <SettingsGroup title={zh ? '显示模式' : 'Display mode'}>
    <SettingsItem title={label} description={zh ? '沉浸模式隐藏 DSH 工作区，嵌入模式保留 DSH 侧栏。选择立即生效，下次打开也会沿用。' : 'Immersive hides the DSH workspace. Embedded keeps the DSH sidebar. Your choice applies now and next time.'} control={
      <SettingsSegmented<Presentation> label={label} value={mode} options={[
        { value: 'focus', label: zh ? '沉浸模式' : 'Immersive' },
        { value: 'embedded', label: zh ? '嵌入模式' : 'Embedded' },
      ]} onChange={selected => window.parent.postMessage({ type: 'no996-openfilm:presentation', version: 1, mode: selected }, parentOrigin.current)} />
    } />
  </SettingsGroup>;
}

function GeneralSection({ onStorage, onClose }: { onStorage: () => void; onClose: () => void }) {
  const t = useT();
  const [mode, setMode] = useThemeMode();
  const embeddedTheme = useEmbeddedTheme();
  const [language, setLanguage] = useLanguageChoice();
  const [showBrand, setShowBrand] = React.useState(false);
  const zh = document.documentElement.lang.toLowerCase().startsWith('zh');

  return (
    <SettingsPage>
      <StudioPresentationSetting zh={zh} />
      <SettingsGroup title={t('settings.account.group')}>
        <div className="py-3"><WorkbenchAccountSummary surface="settings" /></div>
      </SettingsGroup>
      <SettingsGroup title={(
        <span className="flex w-full items-center justify-between gap-3">
          <span>{zh ? '品牌与 Logo' : 'Brand & logo'}</span>
          <button
            type="button"
            aria-expanded={showBrand}
            aria-label={showBrand ? (zh ? '收起品牌编辑' : 'Hide brand editor') : (zh ? '编辑品牌默认值' : 'Edit brand defaults')}
            onClick={() => setShowBrand(!showBrand)}
            className="inline-flex h-7 shrink-0 items-center rounded-[8px] border border-[var(--border)] bg-[var(--bg-field)] px-2.5 text-[12.5px] font-medium text-[var(--text)] transition hover:bg-[var(--bg-hover)]"
          >
            {showBrand ? (zh ? '收起' : 'Hide') : (zh ? '编辑' : 'Edit')}
          </button>
        </span>
      )}>
        {showBrand ? (
          <div className="mt-1 rounded-[14px] border border-[var(--border)] bg-[var(--bg-panel)] p-4">
            <No996BrandSettings />
          </div>
        ) : null}
      </SettingsGroup>
      <SettingsGroup title={t('settings.appearance.group')}>
        <SettingsItem
          title={t('settings.appearance.theme')}
          description={embeddedTheme ? (zh ? '嵌入模式跟随 DSH 外观；切回沉浸模式会恢复剪辑台原有设置。' : 'Embedded mode follows DSH. Immersive mode restores your Studio theme.') : t('settings.appearance.themeHint')}
          control={embeddedTheme ? <span className="text-xs text-[var(--text-muted)]">{zh ? '跟随 DSH' : 'Follow DSH'}</span> : (
            <SettingsSegmented<ThemeMode>
              label={t('settings.appearance.theme')}
              value={mode}
              onChange={setMode}
              options={[
                { value: 'system', label: t('settings.appearance.system'), icon: <Monitor size={15} /> },
                { value: 'light', label: t('settings.appearance.light'), icon: <Sun size={15} /> },
                { value: 'dark', label: t('settings.appearance.dark'), icon: <Moon size={15} /> },
              ]}
            />
          )}
        />
        <SettingsItem
          title={t('settings.appearance.language')}
          description={t('settings.appearance.languageHint')}
          control={(
            /* each language named in itself, so a person who cannot read the one shown still finds theirs */
            <SettingsSelect<LanguageChoice>
              label={t('settings.appearance.language')}
              value={language}
              onChange={setLanguage}
              options={[
                { value: 'system', label: t('settings.appearance.languageSystem') },
                ...LANGUAGES.map((l) => ({ value: l.code, label: l.name })),
              ]}
            />
          )}
        />
      </SettingsGroup>
      <SettingsGroup title={zh ? '新手教程' : 'Quick Guide'}>
        <SettingsItem
          title={zh ? '做出第一支片' : 'Make your first video'}
          description={zh ? '从新建项目开始，学会放素材、找剪辑助理、预览和导出。' : 'Start a project, add material, use the editing assistant, preview, and export.'}
          control={(
            <button
              type="button"
              onClick={() => {
                onClose();
                window.dispatchEvent(new Event('no996-openfilm:reopen-onboarding'));
              }}
              className="rounded-md border border-[var(--border)] px-3 py-1.5 text-sm text-[var(--text)] transition hover:bg-[var(--bg-hover)]"
            >
              {zh ? '从头播放教程' : 'Replay guide'}
            </button>
          )}
        />
      </SettingsGroup>
      {/* what OpenFilm takes on this computer, and where its projects live: one row, its page a click away */}
      <SettingsGroup title={t('settings.storage.group')}>
        <StorageEntry onOpen={onStorage} />
      </SettingsGroup>
      {studioHost?.notifications ? <NotificationsGroup /> : null}
      <EmbeddedAboutGroup />
    </SettingsPage>
  );
}

/** In the app: the system's notification of a chat's turn done, stopped or waiting, while its window is not in front. */
function NotificationsGroup() {
  const t = useT();
  const notifications = studioHost?.notifications;
  const [on, setOn] = React.useState<boolean | null>(null);
  React.useEffect(() => {
    if (!notifications) return undefined;
    void notifications.get().then(setOn);
    return notifications.onChange(setOn);
  }, [notifications]);
  return (
    <SettingsGroup title={t('settings.notifications.group')}>
      <SettingsItem
        title={t('settings.notifications.turns')}
        description={t('settings.notifications.turnsHint')}
        /* drawn once the app has said whether they are on: no switch slid on each time the page opens */
        control={on === null ? null : <SettingsSwitch checked={on} label={t('settings.notifications.turns')} onChange={(next) => { setOn(next); void notifications?.set(next); }} />}
      />
    </SettingsGroup>
  );
}

/**
 * DSH-embedded About: this build cannot self-update through Studio, so do not
 * show check/download/fail rows. Attribution stays on screen as a stable line.
 */
function EmbeddedAboutGroup() {
  const t = useT();
  const language = useLanguage();
  const [info, setInfo] = React.useState<StudioVersion | null>(null);
  React.useEffect(() => { void api.version().then(setInfo).catch(() => {}); }, []);
  return (
    <SettingsGroup title={t('settings.about.group')}>
      <SettingsItem title={language === 'zh-CN' ? PRODUCT_NAME_ZH : PRODUCT_NAME}
        description={`${t('settings.about.embedded')} · ${info?.version || OPENFILM_PIN}`} />
    </SettingsGroup>
  );
}





/**
 * Diagnostics (DiagnosticsGroup), for when something does not work; in the app, what its chat shows of each turn:
 * what it changed in the files, and its full log (lib/host.ts `developer`). A plugin's own (the film's playback
 * stats) are on its page.
 */
function DeveloperSection() {
  const t = useT();
  const developer = studioHost?.developer;
  const zh = useLanguage() === 'zh-CN';
  const [prefs, setPrefs] = React.useState<HostDeveloper | null>(null);
  React.useEffect(() => {
    if (!developer) return undefined;
    void developer.get().then(setPrefs);
    return developer.onChange(setPrefs);
  }, [developer]);
  const change = (next: Partial<HostDeveloper>) => {
    setPrefs((was) => (was ? { ...was, ...next } : was));
    void developer?.set(next);
  };
  return (
    <SettingsPage note={t('settings.developer.intro')}>
      <DiagnosticsGroup />
      {studioHost?.no996 && <SettingsGroup title={zh ? '剪辑环境与更新' : 'Editing environment and updates'}>
        <button type="button" data-no996-components-trigger="" className="rounded border px-2 py-1 text-sm" onClick={() => window.dispatchEvent(new Event('no996:components'))}>{zh ? '检测组件与检查主程序更新' : 'Check components and editor updates'}</button>
      </SettingsGroup>}
      {developer ? (
        <SettingsGroup title={t('settings.developer.group')} footnote={t('settings.developer.where')}>
          {/* drawn once the app has said whether each is on: drawn off first, a switch slid on each time the page opened */}
          <SettingsItem
            title={t('settings.developer.changes')}
            description={t('settings.developer.changesHint')}
            control={prefs ? <SettingsSwitch checked={prefs.changes} label={t('settings.developer.changes')} onChange={(on) => change({ changes: on })} /> : null}
          />
          <SettingsItem
            title={t('settings.developer.logs')}
            description={t('settings.developer.logsHint')}
            control={prefs ? <SettingsSwitch checked={prefs.logs} label={t('settings.developer.logs')} onChange={(on) => change({ logs: on })} /> : null}
          />
        </SettingsGroup>
      ) : null}
    </SettingsPage>
  );
}
