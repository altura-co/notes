import { Plus } from 'lucide-react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useFateClient, useListView, useRequest } from 'react-fate';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { DeleteNoteDialog } from '@/components/DeleteNoteDialog';
import {
  type DeleteNoteTarget,
  NoteListItem,
} from '@/components/NoteListItem';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty';
import { Item, ItemActions, ItemContent } from '@/components/ui/item';
import { Skeleton } from '@/components/ui/skeleton';
import { NoteListView } from '@/views';

const skeletonRows = [
  { excerptWidth: 'w-4/5', titleWidth: 'w-2/5' },
  { excerptWidth: 'w-3/4', titleWidth: 'w-1/2' },
  { excerptWidth: 'w-2/3', titleWidth: 'w-1/3' },
  { excerptWidth: 'w-5/6', titleWidth: 'w-3/5' },
] as const;

const maxStaggerRows = 8;
const staggerStepSeconds = 0.02;
const relativeTimeTickMs = 30_000;

function useNow(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, relativeTimeTickMs);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  return now;
}

export function HomePageSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading notes"
      className="-mx-3 flex flex-col"
    >
      {skeletonRows.map(({ excerptWidth, titleWidth }, index) => (
        <div className="py-0.5" key={index}>
          <Item
            className="flex-nowrap items-center gap-1 border-transparent p-0"
            variant="default"
          >
            <div className="flex min-h-14 min-w-0 flex-1 items-center gap-4 py-2.5 pr-2 pl-3">
              <ItemContent className="min-w-0 gap-1.5">
                <Skeleton className={`h-4 ${titleWidth}`} />
                <Skeleton className={`h-3.5 ${excerptWidth}`} />
              </ItemContent>
              <Skeleton className="h-3.5 w-12 shrink-0" />
            </div>
            <ItemActions className="shrink-0 pr-1.5">
              <div aria-hidden="true" className="size-10 shrink-0" />
            </ItemActions>
          </Item>
        </div>
      ))}
    </div>
  );
}

function NotesCount() {
  const result = useRequest(
    { notes: { list: NoteListView } },
    { mode: 'cache-only' },
  );
  const [items] = useListView(NoteListView, result?.notes);

  if (!items) {
    return null;
  }

  const count = items.length;
  const label = count === 1 ? '1 note' : `${count} notes`;

  return (
    <span className="text-sm text-muted-foreground tabular-nums">{label}</span>
  );
}

function NotesList() {
  const { notes } = useRequest(
    { notes: { list: NoteListView } },
    { mode: 'stale-while-revalidate' },
  );
  const [items, loadNext] = useListView(NoteListView, notes);
  const fate = useFateClient();
  const now = useNow();

  const [deleteTarget, setDeleteTarget] = useState<DeleteNoteTarget | null>(
    null,
  );
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [initialOrder] = useState(
    () =>
      new Map(
        items.map(({ node }, index) => [String(node.id), index]),
      ),
  );
  const linkRefs = useRef(new Map<string, HTMLAnchorElement>());
  const emptyActionRef = useRef<HTMLAnchorElement | null>(null);
  const deleteTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeReasonRef = useRef<'cancel' | 'confirm'>('cancel');
  const nextFocusNoteIdRef = useRef<string | null>(null);

  const registerLink = useCallback(
    (id: string, element: HTMLAnchorElement | null) => {
      if (element) {
        linkRefs.current.set(id, element);
        return;
      }
      linkRefs.current.delete(id);
    },
    [],
  );

  const handleRequestDelete = useCallback(
    (target: DeleteNoteTarget, trigger: HTMLButtonElement) => {
      deleteTriggerRef.current = trigger;
      closeReasonRef.current = 'cancel';
      nextFocusNoteIdRef.current = null;
      setDeleteTarget(target);
      setIsDeleteDialogOpen(true);
    },
    [],
  );

  const handleDialogOpenChange = useCallback((open: boolean) => {
    setIsDeleteDialogOpen(open);
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    const { id } = deleteTarget;
    const currentIndex = items.findIndex(({ node }) => String(node.id) === id);
    const nextItem =
      currentIndex >= 0
        ? (items[currentIndex + 1] ?? items[currentIndex - 1] ?? null)
        : null;

    nextFocusNoteIdRef.current = nextItem ? String(nextItem.node.id) : null;
    closeReasonRef.current = 'confirm';
    setIsDeleteDialogOpen(false);

    try {
      const { error } = await fate.mutations.note.delete({
        delete: true,
        input: { id },
      });

      if (error) {
        toast.error('Couldn’t delete note');
        return;
      }

      toast('Note deleted');
    } catch {
      toast.error('Couldn’t delete note');
    }
  };

  const handleDialogCloseAutoFocus = useCallback((event: Event) => {
    event.preventDefault();

    if (closeReasonRef.current === 'confirm') {
      const nextId = nextFocusNoteIdRef.current;
      window.requestAnimationFrame(() => {
        if (nextId) {
          const nextLink = linkRefs.current.get(nextId);
          if (nextLink) {
            nextLink.focus();
            return;
          }
        }
        emptyActionRef.current?.focus();
      });
      return;
    }

    deleteTriggerRef.current?.focus();
  }, []);

  const handleLoadMore = async () => {
    if (!loadNext || isLoadingMore) {
      return;
    }

    setIsLoadingMore(true);
    try {
      await loadNext();
    } catch {
      toast.error('Couldn’t load more notes');
    } finally {
      setIsLoadingMore(false);
    }
  };

  return (
    <>
      {items.length === 0 ? (
        <Empty className="py-16">
          <EmptyHeader>
            <EmptyTitle>No notes yet</EmptyTitle>
            <EmptyDescription>
              Open a new sheet and start typing. It saves itself.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild className="min-h-10 px-4">
              <Link ref={emptyActionRef} to="/new">
                <Plus aria-hidden="true" data-icon="inline-start" />
                New note
              </Link>
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <>
          <ul aria-label="Notes" className="-mx-3 flex flex-col">
            <AnimatePresence>
              {items.map(({ node }) => {
                const id = String(node.id);
                const initialIndex = initialOrder.get(id);
                const staggerDelay =
                  initialIndex === undefined
                    ? 0
                    : Math.min(initialIndex, maxStaggerRows - 1) *
                      staggerStepSeconds;

                return (
                  <NoteListItem
                    isDeleteDialogOpen={
                      isDeleteDialogOpen && deleteTarget?.id === id
                    }
                    key={id}
                    noteRef={node}
                    now={now}
                    onRequestDelete={handleRequestDelete}
                    registerLink={registerLink}
                    staggerDelay={staggerDelay}
                  />
                );
              })}
            </AnimatePresence>
          </ul>
          {loadNext ? (
            <div className="mt-4 flex justify-center">
              <Button
                className="min-h-10 px-4 text-muted-foreground"
                disabled={isLoadingMore}
                onClick={handleLoadMore}
                type="button"
                variant="ghost"
              >
                {isLoadingMore ? 'Loading…' : 'Load more'}
              </Button>
            </div>
          ) : null}
        </>
      )}

      <DeleteNoteDialog
        noteTitle={deleteTarget?.title ?? null}
        onCloseAutoFocus={handleDialogCloseAutoFocus}
        onConfirm={handleConfirmDelete}
        onOpenChange={handleDialogOpenChange}
        open={isDeleteDialogOpen}
      />
    </>
  );
}

export default function HomePage() {
  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-labelledby="notes-heading"
        className="flex flex-1 flex-col pt-8"
      >
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h1
            className="text-xl font-semibold tracking-tight text-foreground"
            id="notes-heading"
          >
            Notes
          </h1>
          <NotesCount />
        </div>
        <Suspense fallback={<HomePageSkeleton />}>
          <NotesList />
        </Suspense>
      </section>
    </MotionConfig>
  );
}
