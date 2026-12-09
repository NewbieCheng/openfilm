'use client';

/** The greeting and shortcuts shown before a project conversation has any messages. */
import React from 'react';

import { AssetsIcon } from './ConversationSessionBar';
import { useT } from '@/i18n';
import { app } from '../app-bridge';

export function ProjectStarters() {
  const t = useT();
  const cards = [
    { id: 'library', icon: <AssetsIcon size={14} />, name: t('project.assets'), note: t('starter.libraryNote'), open: () => app.setAssetsOpen(true) },
  ];
  return (
    <div className="mx-auto flex w-full max-w-[360px] flex-col items-center py-2 text-center" data-project-starters="">
      <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[var(--text)]">{t('starter.title')}</h2>
      <p className="mt-2 whitespace-pre-line text-[13px] leading-[20px] text-[var(--text-muted)]">{t('starter.subtitle')}</p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {cards.map((card) => (
          <button key={card.id} type="button" onClick={card.open} title={card.note} data-starter-hint={card.id}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-field)] px-3.5 text-[13px] text-[var(--text)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]">
            <span className="text-[var(--text-muted)]">{card.icon}</span>
            {card.name}
          </button>
        ))}
      </div>
    </div>
  );
}
