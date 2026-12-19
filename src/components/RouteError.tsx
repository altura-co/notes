import type { FallbackProps } from 'react-error-boundary';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty';

export function RouteError({ error, resetErrorBoundary }: FallbackProps) {
  const message = error instanceof Error ? error.message : 'Something went wrong.';

  return (
    <Empty className="min-h-dvh">
      <EmptyHeader>
        <EmptyTitle>That didn’t load</EmptyTitle>
        <EmptyDescription>{message}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={resetErrorBoundary} variant="outline">
          Try again
        </Button>
      </EmptyContent>
    </Empty>
  );
}
