/**
 * The one-line pill at the top center that goes away on its own (4s): "the button did nothing, and here is why"
 * (a notice), or something failed (an error: red text, role alert). A notice may carry one action, a button at its end
 * (it stays a little longer then).
 *
 *   const toast = useToast();
 *   toast.show('The video isn’t ready yet');   toast.showError('Rename failed. Please retry.');
 *   toast.show('Added to the top right', { label: 'Open', run: open });
 *   <Toast toast={toast.current} />
 */
import React from 'react';

/** A button at a notice's end: its words, and what it does (the notice goes with it). */
export type ToastAction = { label: string; run: () => void };
export type ToastMessage = { text: string; error?: boolean; action?: ToastAction };

const TOAST_MS = 4000;
const ACTION_MS = 6000;

export interface ToastState {
  /** What is showing now (null: nothing). */
  current: ToastMessage | null;
  /** Show a notice, with an action at its end if given; replaces whatever is showing and restarts the 4s. */
  show: (text: string, action?: ToastAction) => void;
  /** Show an error. */
  showError: (text: string) => void;
  clear: () => void;
}

export function useToast(): ToastState {
  const [current, setCurrent] = React.useState<ToastMessage | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const put = React.useCallback((message: ToastMessage | null) => {
    setCurrent(message);
    if (timer.current) clearTimeout(timer.current);
    timer.current = message ? setTimeout(() => setCurrent(null), message.action ? ACTION_MS : TOAST_MS) : null;
  }, []);
  const show = React.useCallback((text: string, action?: ToastAction) => put(action ? { text, action: { label: action.label, run: () => { put(null); action.run(); } } } : { text }), [put]);
  const showError = React.useCallback((text: string) => {
    const host = window as Window & { __no996ShowError?: (text: string, meta: { code: string; quiet: boolean }) => void; __no996OpenHostDiagnostics?: () => boolean };
    const technical = /\b(?:HTTP\s+\d{3}|OpenFilm capability unavailable|signal timed out)\b/i.test(text) || /^\s*[A-Z][A-Z0-9]+(?:_[A-Z0-9]+)+\b/.test(text);
    host.__no996ShowError?.('Workbench action failed', { code: 'WORKBENCH_ACTION_FAILED', quiet: true });
    const zh = document.documentElement.lang.toLowerCase().startsWith('zh');
    const action = host.__no996OpenHostDiagnostics ? { label: zh ? '查看详情' : 'View details', run: () => { put(null); host.__no996OpenHostDiagnostics?.(); } } : undefined;
    put({ text: technical ? (zh ? '这次操作未完成，请稍后重试。' : 'This action did not complete. Try again shortly.') : text, error: true, action });
  }, [put]);
  const clear = React.useCallback(() => put(null), [put]);
  return React.useMemo(() => ({ current, show, showError, clear }), [current, show, showError, clear]);
}

export function Toast({ toast }: { toast: ToastMessage | null }) {
  if (!toast) return null;
  return (
    <div
      /* keyed by the text so a new message rises again instead of swapping silently */
      key={toast.text}
      role={toast.error ? 'alert' : 'status'}
      className="pointer-events-none fixed left-1/2 top-4 z-[10200] w-max max-w-[calc(100vw-24px)] -translate-x-1/2 rounded-xl border border-[var(--border)] bg-[var(--bg-raised)] px-4 py-2 text-[12.5px] font-medium text-[var(--text)] shadow-[var(--shadow-lg)]"
    >
      {toast.text}
      {toast.action ? (
        <button type="button" onClick={toast.action.run}
          className="pointer-events-auto -my-1 -mr-2 ml-3 rounded-full px-2.5 py-1 font-semibold text-[var(--accent)] hover:bg-[var(--bg-hover)]">
          {toast.action.label}
        </button>
      ) : null}
    </div>
  );
}
