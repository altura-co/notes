import { useEffect, useState } from 'react';
import { ErrorBoundary, type FallbackProps } from 'react-error-boundary';
import { useRequest, useView } from 'react-fate';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { NoteEditor } from '@/components/NoteEditor';
import { Button } from '@/components/ui/button';
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { NoteEditorView } from '@/views';

function NoteError({ error }: FallbackProps) {
  if (!(error instanceof Error) || !('code' in error) || error.code !== 'NOT_FOUND') {
    throw error;
  }

  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>Note not found</EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild className="min-h-10">
          <Link to="/new">New note</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}

function ExistingNote({ id }: { id: string }) {
  const { note } = useRequest({ note: { id, view: NoteEditorView } });
  const { content } = useView(NoteEditorView, note);

  return <NoteEditor id={id} initialContent={content} />;
}

function NoteSheet() {
  const { id } = useParams();
  const { key } = useLocation();
  const navigate = useNavigate();
  const [createdId, setCreatedId] = useState<string>();

  useEffect(() => {
    if (!createdId || id) return;
    // BrowserRouter can keep this sheet mounted while the next route suspends.
    if ((window.history.state?.key ?? 'default') !== key) return;
    void navigate(`/n/${createdId}`, { replace: true, state: { sheetKey: key } });
  }, [createdId, id, key, navigate]);

  if (id && id !== createdId) return <ExistingNote id={id} />;

  return <NoteEditor id={createdId} onCreated={setCreatedId} />;
}

export default function NotePage() {
  const { key, state } = useLocation();

  return (
    <ErrorBoundary FallbackComponent={NoteError} key={state?.sheetKey ?? key}>
      <NoteSheet />
    </ErrorBoundary>
  );
}
