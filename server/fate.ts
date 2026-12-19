import { createFateServer, FateRequestError, type SourceInput } from '@nkzw/fate/server';
import { createDrizzleSourceAdapter } from '@nkzw/fate/server/drizzle';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import db from './db/db.ts';
import schema, { note } from './db/schema.ts';
import { noteDataView, Root } from './views.ts';

export * from './views.ts';

type AppContext = Record<string, never>;

type MutationOptions<Input> = {
  ctx: AppContext;
  input: Input;
  select: Array<string>;
  selectionArgs?: SourceInput['selectionArgs'];
};

const source = createDrizzleSourceAdapter<AppContext>({ db, schema, views: Root });

const content = z.string().max(1_000_000, 'Note is too large.');
const id = z.string().min(1, 'Note id is required.');

const resolveNote = async (
  noteId: string,
  { ctx, select, selectionArgs }: MutationOptions<unknown>,
) => {
  const result = await source.resolveById({
    ctx,
    id: noteId,
    input: { select, selectionArgs },
    view: noteDataView,
  });

  if (!result) {
    throw new FateRequestError('NOT_FOUND', 'Note not found.');
  }

  return result;
};

export const fateServer = createFateServer({
  context: (): AppContext => ({}),
  mutations: {
    'note.create': {
      input: z.object({ content: content.refine((value) => value.trim().length > 0, 'Note is empty.') }),
      resolve: async (options: MutationOptions<{ content: string }>) => {
        const [created] = db
          .insert(note)
          .values({ content: options.input.content })
          .returning({ id: note.id })
          .all();

        return resolveNote(created.id, options);
      },
      type: 'Note',
    },
    'note.delete': {
      input: z.object({ id }),
      resolve: async ({ input }: MutationOptions<{ id: string }>) => {
        db.delete(note).where(eq(note.id, input.id)).run();

        return { id: input.id };
      },
      type: 'Note',
    },
    'note.update': {
      input: z.object({ content, id }),
      resolve: async (options: MutationOptions<{ content: string; id: string }>) => {
        const { changes } = db
          .update(note)
          .set({ content: options.input.content, updatedAt: new Date() })
          .where(eq(note.id, options.input.id))
          .run();

        if (!changes) {
          throw new FateRequestError('NOT_FOUND', 'Note not found.');
        }

        return resolveNote(options.input.id, options);
      },
      type: 'Note',
    },
  },
  roots: Root,
  sources: source,
});
