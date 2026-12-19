import { CopyIcon } from 'lucide-react';
import { toast } from 'sonner';
import { SaveStatus } from '@/components/SaveStatus';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useAutosave, type Sheet } from '@/hooks/useAutosave';

function NoteId({ id }: { id: string }) {
  async function copyId() {
    try {
      await navigator.clipboard.writeText(id);
      toast.success('Copied');
    } catch {
      toast.error('Couldn’t copy note ID');
    }
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          aria-label={`Copy note ID ${id.slice(0, 8)}`}
          className="-ml-2 min-h-10 font-normal tabular-nums"
          data-testid="note-id"
          onClick={copyId}
          size="xs"
          variant="ghost"
        >
          {id.slice(0, 8)}
          <CopyIcon aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{id}</TooltipContent>
    </Tooltip>
  );
}

export function NoteEditor(sheet: Sheet) {
  const { id } = sheet;
  const { content, edit, flush, status } = useAutosave(sheet);

  return (
    <>
      <div className="flex min-h-10 items-center gap-3 text-xs text-muted-foreground">
        {id && <NoteId id={id} />}
        <SaveStatus status={status} />
      </div>
      <Textarea
        aria-label="Note"
        autoFocus
        className="field-sizing-content grow resize-none rounded-none border-0 bg-transparent px-0 text-base/7 focus-visible:ring-0 md:text-lg/8 dark:bg-transparent"
        onBlur={flush}
        onChange={({ currentTarget }) => edit(currentTarget.value)}
        placeholder="Start typing…"
        value={content}
      />
    </>
  );
}
