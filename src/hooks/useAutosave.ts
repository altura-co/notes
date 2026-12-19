import { useLayoutEffect, useState } from 'react';
import { useFateClient } from 'react-fate';
import { NoteEditorView } from '@/views';

export type Sheet = {
  id?: string;
  initialContent?: string;
  onCreated?: (id: string) => void;
};

export type SaveState = 'idle' | 'saving' | 'saved' | 'retrying';

type Client = ReturnType<typeof useFateClient>;

async function saveNote(
  fate: Client,
  { content, createKey, id }: { content: string; createKey: string; id: string | undefined },
) {
  const [firstLine = '', ...rest] = content.trim().split('\n');
  const optimistic = {
    content,
    excerpt: rest.join(' ').replace(/\s+/g, ' ').trim().slice(0, 160),
    title: firstLine.trim().slice(0, 160),
    updatedAt: new Date().toISOString(),
  };

  if (id) {
    const { error } = await fate.mutations.note.update({
      input: { id, content },
      optimistic,
      view: NoteEditorView,
    });
    if (error) throw error;
    return id;
  }

  const { error, result } = await fate.mutations.note.create({
    input: { content, createKey },
    insert: 'before',
    optimistic: { ...optimistic, id: `optimistic:${crypto.randomUUID()}` },
    view: NoteEditorView,
  });
  if (error) throw error;
  if (typeof result.id !== 'string') throw new Error('Missing note ID');
  return result.id;
}

function createQueue(
  fate: Client,
  { id, initialContent = '', onCreated }: Sheet,
  setStatus: (status: SaveState) => void,
) {
  let saved = initialContent;
  let latest = saved;
  let inFlight = false;
  let timer: number | undefined;
  let retryDelay = 1000;
  const createKey = crypto.randomUUID();

  function hasChanges() {
    return latest !== saved && (Boolean(id) || latest.trim().length > 0);
  }

  async function flush() {
    window.clearTimeout(timer);
    if (inFlight || !hasChanges()) return;

    inFlight = true;
    const indicator = window.setTimeout(() => setStatus('saving'), 150);
    try {
      while (hasChanges()) {
        const content = latest;
        const savedId = await saveNote(fate, { content, createKey, id });
        saved = content;
        retryDelay = 1000;
        if (!id) {
          id = savedId;
          onCreated?.(id);
        }
      }
      setStatus(id ? 'saved' : 'idle');
    } catch {
      if (!hasChanges()) {
        setStatus(id ? 'saved' : 'idle');
        return;
      }
      setStatus('retrying');
      timer = window.setTimeout(flush, retryDelay);
      retryDelay = Math.min(retryDelay * 2, 30_000);
    } finally {
      window.clearTimeout(indicator);
      inFlight = false;
    }
  }

  function schedule(content: string) {
    latest = content;
    if (inFlight) return;

    window.clearTimeout(timer);
    if (!hasChanges()) {
      setStatus(id ? 'saved' : 'idle');
      return;
    }
    setStatus('idle');
    timer = window.setTimeout(flush, 600);
  }

  return { flush, schedule };
}

export function useAutosave(sheet: Sheet) {
  const fate = useFateClient();
  const [content, setContent] = useState(sheet.initialContent ?? '');
  const [status, setStatus] = useState<SaveState>(sheet.id ? 'saved' : 'idle');
  const [{ flush, schedule }] = useState(() => createQueue(fate, sheet, setStatus));

  useLayoutEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 's') return;
      event.preventDefault();
      void flush();
    }

    function handleVisibility() {
      if (document.visibilityState === 'hidden') void flush();
    }

    window.addEventListener('keydown', handleKey);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', handleVisibility);
      void flush();
    };
  }, [flush]);

  function edit(value: string) {
    setContent(value);
    schedule(value);
  }

  return { content, edit, flush, status };
}
