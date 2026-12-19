import { Trash2 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { type MouseEvent, useCallback } from 'react';
import { useView, type ViewRef } from 'react-fate';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '@/components/ui/item';
import {
  formatFullTimestamp,
  formatRelativeTime,
  toIsoTimestamp,
} from '@/lib/formatRelativeTime';
import { cn } from '@/lib/utils';
import { NoteSummaryView } from '@/views';

export type DeleteNoteTarget = {
  id: string;
  title: string | null;
};

type NoteListItemProps = {
  isDeleteDialogOpen: boolean;
  noteRef: ViewRef<'Note'>;
  now: Date;
  onRequestDelete: (target: DeleteNoteTarget, trigger: HTMLButtonElement) => void;
  registerLink: (id: string, element: HTMLAnchorElement | null) => void;
  staggerDelay: number;
};

export function NoteListItem({
  isDeleteDialogOpen,
  noteRef,
  now,
  onRequestDelete,
  registerLink,
  staggerDelay,
}: NoteListItemProps) {
  const { excerpt, id, title, updatedAt } = useView(NoteSummaryView, noteRef);
  const shouldReduceMotion = useReducedMotion();

  const trimmedTitle = title.trim();
  const hasTitle = trimmedTitle.length > 0;
  const displayTitle = hasTitle ? trimmedTitle : 'Untitled';

  const trimmedExcerpt = excerpt.trim();
  const hasExcerpt = trimmedExcerpt.length > 0;

  const relativeTime = formatRelativeTime(updatedAt, now);
  const fullTimestamp = formatFullTimestamp(updatedAt);
  const isoTimestamp = toIsoTimestamp(updatedAt);

  const handleLinkRef = useCallback(
    (element: HTMLAnchorElement | null) => {
      registerLink(id, element);
    },
    [id, registerLink],
  );

  const handleDeleteClick = (event: MouseEvent<HTMLButtonElement>) => {
    onRequestDelete({ id, title: hasTitle ? trimmedTitle : null }, event.currentTarget);
  };

  return (
    <motion.li
      animate={{ opacity: 1, y: 0 }}
      data-testid="note-row"
      exit={
        shouldReduceMotion
          ? { opacity: 0, transition: { duration: 0 } }
          : {
              height: 0,
              opacity: 0,
              overflow: 'hidden',
              transition: { duration: 0.18, ease: 'easeOut' },
            }
      }
      initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : { delay: staggerDelay, duration: 0.18, ease: 'easeOut' }
      }
    >
      <div className="py-0.5">
        <Item
          className="group/row flex-nowrap items-center gap-1 border-transparent p-0 transition-none hover:bg-muted/60 focus-within:bg-muted/40"
          variant="default"
        >
          <Link
            className="flex min-h-14 min-w-0 flex-1 items-center gap-4 rounded-lg py-2.5 pr-2 pl-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
            ref={handleLinkRef}
            to={`/n/${id}`}
          >
            <ItemContent className="min-w-0 gap-0.5">
              <ItemTitle
                className={cn(
                  'block w-full truncate',
                  !hasTitle && 'text-muted-foreground',
                )}
              >
                {displayTitle}
              </ItemTitle>
              {hasExcerpt ? (
                <ItemDescription className="line-clamp-1">
                  {trimmedExcerpt}
                </ItemDescription>
              ) : null}
            </ItemContent>
            <time
              className="shrink-0 text-xs text-muted-foreground tabular-nums"
              dateTime={isoTimestamp}
              title={fullTimestamp}
            >
              {relativeTime}
            </time>
          </Link>
          <ItemActions className="shrink-0 pr-1.5">
            <Button
              aria-label="Delete note"
              className={cn(
                'size-10 text-muted-foreground opacity-0 transition-opacity duration-75 hover:bg-destructive/10 hover:text-destructive group-hover/row:opacity-100 group-focus-within/row:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100',
                isDeleteDialogOpen && 'opacity-100',
              )}
              onClick={handleDeleteClick}
              size="icon"
              type="button"
              variant="ghost"
            >
              <Trash2 aria-hidden="true" className="size-4" />
            </Button>
          </ItemActions>
        </Item>
      </div>
    </motion.li>
  );
}
