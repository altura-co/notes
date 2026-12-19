import { type ReactNode, useMemo } from 'react';
import { FateClient } from 'react-fate';
import { createFateClient } from 'react-fate/client';

export function FateProvider({ children }: { children: ReactNode }) {
  const client = useMemo(() => createFateClient({ url: '/fate' }), []);

  return <FateClient client={client}>{children}</FateClient>;
}
