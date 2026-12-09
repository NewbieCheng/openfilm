import React from 'react';
import { studioHost } from '../../lib/host';
import type { SettingsSection } from './SettingsModal';

/** Asked of any page by `openSettings` (studio/index.ts) where no project's frame is there to open them (the home). */
export const OPEN_SETTINGS_EVENT = 'openfilm:open-settings';

/**
 * Both editor and launcher follow the native Settings command; each page has its own dialog. A page with no project
 * (the home, its Community) opens it on `OPEN_SETTINGS_EVENT` too, on the section asked for.
 */
export function useSettings() {
  const [section, setSection] = React.useState<SettingsSection | null>(null);
  React.useEffect(() => studioHost?.settings?.onOpen(() => setSection('general')), []);
  React.useEffect(() => {
    const open = (e: Event) => setSection(((e as CustomEvent<SettingsSection | undefined>).detail) ?? 'general');
    window.addEventListener(OPEN_SETTINGS_EVENT, open);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, open);
  }, []);
  /* no996-editor: account panel deep-links into settings (e.g. third-party API). */
  React.useEffect(() => {
    const onNavigate = (event: Event) => {
      const detail = (event as CustomEvent<{ section?: SettingsSection }>).detail;
      if (detail?.section) setSection(detail.section);
    };
    window.addEventListener('no996:navigate-settings', onNavigate);
    return () => window.removeEventListener('no996:navigate-settings', onNavigate);
  }, []);
  return [section, setSection] as const;
}
