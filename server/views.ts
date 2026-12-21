import { dataView, list, memo, type Entity } from '@nkzw/fate/server';
import { deriveNoteSummary } from './noteSummary.ts';
import type { NoteRow } from './db/schema.ts';

export const noteDataView = dataView<NoteRow>('Note')({
  content: true,
  createdAt: true,
  excerpt: memo<NoteRow, string>({
    resolve: (_note, { content }) => deriveNoteSummary(content as string).excerpt,
    select: { content: true },
  }),
  id: true,
  title: memo<NoteRow, string>({
    resolve: (_note, { content }) => deriveNoteSummary(content as string).title,
    select: { content: true },
  }),
  updatedAt: true,
});

export type Note = Entity<typeof noteDataView, 'Note'>;

export const Root = {
  notes: list(noteDataView, { orderBy: { updatedAt: 'desc', id: 'desc' } }),
};
