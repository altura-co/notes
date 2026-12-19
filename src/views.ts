import { view } from 'react-fate';
import type { Note } from '../server/fate.ts';

export const NoteSummaryView = view<Note>()({
  excerpt: true,
  id: true,
  title: true,
  updatedAt: true,
});

export const NoteEditorView = view<Note>()({
  ...NoteSummaryView,
  content: true,
});

export const NoteListView = {
  args: { first: 30 },
  items: { node: NoteSummaryView },
  pagination: { hasNext: true },
};
