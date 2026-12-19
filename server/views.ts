import { dataView, list, memo, type Entity } from '@nkzw/fate/server';
import type { NoteRow } from './db/schema.ts';

const excerptLength = 160;

const splitContent = (content: string) => {
  const [firstLine = '', ...rest] = content.trim().split('\n');
  return { body: rest.join(' ').replace(/\s+/g, ' ').trim(), title: firstLine.trim() };
};

export const noteDataView = dataView<NoteRow>('Note')({
  content: true,
  createdAt: true,
  excerpt: memo<NoteRow, string>({
    resolve: (_note, { content }) => splitContent(content as string).body.slice(0, excerptLength),
    select: { content: true },
  }),
  id: true,
  title: memo<NoteRow, string>({
    resolve: (_note, { content }) => splitContent(content as string).title.slice(0, excerptLength),
    select: { content: true },
  }),
  updatedAt: true,
});

export type Note = Entity<typeof noteDataView, 'Note'>;

export const Root = {
  notes: list(noteDataView, { orderBy: { updatedAt: 'desc', id: 'desc' } }),
};
