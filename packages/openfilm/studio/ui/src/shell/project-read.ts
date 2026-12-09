/**
 * The project read by Studio's shell, with a workbench in the page or none: the project and its film as the folder
 * has them (or why they could not be read), and its files as the folder lists them, kept fresh by the folder's events.
 * A project that is gone is left. What a workbench draws from the film (its picture, film.html missing) it reads
 * itself from the same events; what it reads of the project again is put here with the operations this gives it.
 */
import * as React from 'react';
import { api, ApiError, projectEvents, type Listing, type ProjectRead } from '@/api';
import { leaveProject } from '@/lib/navigate';

export function useProjectRead(projectId: string) {
  /* how many times the project's files changed since it opened (see the folder's events below) */
  const [filesTick, setFilesTick] = React.useState(0);
  const [loaded, setLoaded] = React.useState<ProjectRead | null>(null);
  const [failure, setFailure] = React.useState<string | null>(null);
  const [rawListing, setRawListing] = React.useState<Listing | null>(null);
  /** the first read's answer, once it is taken (a workbench reads what film.html was then from it) */
  const [firstRead, setFirstRead] = React.useState<ProjectRead | null>(null);
  /* snapshots taken from elsewhere (adoptFilm): a first read answered after one of them is of an older film */
  const filmReads = React.useRef(0);
  const filesReady = React.useRef<string | null>(null);

  /** List the project's files again. */
  const listFiles = React.useCallback(() => api.files(projectId).then(setRawListing, () => {}), [projectId]);
  /** Read the project and its film again (a version put back), and take what is read. */
  const readFilm = React.useCallback(() => {
    void api.read(projectId).then((f) => { setLoaded(f); }, () => {});
  }, [projectId]);
  /** A snapshot of the project read elsewhere (a page reconnecting): the film as first loaded stays, the project is read. */
  const adoptFilm = React.useCallback((latest: ProjectRead) => {
    filmReads.current += 1;
    setLoaded((current) => current?.doc ? current : latest);
    setFailure(null);
  }, []);

  const [readAttempt, retryProjectRead] = React.useReducer(n => n + 1, 0);
  /* Only retry the read, never the opening/registration side effect. */
  React.useEffect(() => {
    let live = true;
    const cancelled = new AbortController();
    const deadline = new AbortController();
    const timeout = setTimeout(() => deadline.abort(new DOMException('Project read timed out', 'TimeoutError')), 8000);
    const signal = AbortSignal.any([cancelled.signal, deadline.signal]);
    const first = filmReads.current;
    setFailure(null);
    api.read(projectId, signal).then((l) => {
      if (!live || first !== filmReads.current) return;
      setLoaded(l); setFirstRead(l);
    }, (e: Error) => {
      if (!live || first !== filmReads.current) return;
      if (e instanceof ApiError && (e.status === 404 || e.status === 410)) leaveProject();
      else setFailure(deadline.signal.aborted ? 'PROJECT_READ_TIMEOUT' : e instanceof ApiError && (e.status === 401 || e.status === 403) ? 'PROJECT_READ_DENIED' : 'PROJECT_READ_FAILED');
    }).finally(() => clearTimeout(timeout));
    return () => { live = false; clearTimeout(timeout); cancelled.abort(); };
  }, [projectId, readAttempt]);

  const loadedProjectId = loaded?.project.id;
  React.useEffect(() => {
    if (loadedProjectId !== projectId) return;
    filesReady.current = projectId;
    void listFiles();
    return () => { filesReady.current = null; };
  }, [loadedProjectId, projectId, listFiles]);

  /* ── opening notification and folder events: one subscription per project ── */
  React.useEffect(() => {
    void api.opened(projectId).catch(() => {});
    const stop = projectEvents(projectId, (event) => {
      /* deleted (here, in another tab, by an agent), or its folder gone: this page leaves it (with tabs, its tab closes) */
      if (event.type === 'gone') { leaveProject(); return; }
      /* renamed from another tab, or the projects list */
      if (event.type === 'project') { setLoaded((l) => (l ? { ...l, project: event.project } : l)); return; }
      if (event.type !== 'files' || filesReady.current !== projectId) return;
      void listFiles();
      /* a page's picture depends on the files it loads (its styles, code, pictures): its thumbnails are asked again
         (the server answers an unchanged one in a word) */
      setFilesTick((n) => n + 1);
    });
    return stop;
  }, [projectId, listFiles]);

  return { loaded, setLoaded, failure, retryProjectRead, filesTick, rawListing, setRawListing, firstRead, listFiles, readFilm, adoptFilm };
}
