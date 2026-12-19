import { type ReactNode, useMemo } from 'react';
import { FateClient } from 'react-fate';
import { createFateClient } from 'react-fate/client';

const keepaliveLimit = 60_000;

export function FateProvider({ children }: { children: ReactNode }) {
  const client = useMemo(
    () =>
      createFateClient({
        // keepalive lets a save outlive a closing tab; browsers cap such bodies at 64KiB.
        fetch: (input, init) => {
          const { body } = init ?? {};
          const keepalive = typeof body === 'string' && body.length < keepaliveLimit;
          return fetch(input, { ...init, keepalive });
        },
        url: '/fate',
      }),
    [],
  );

  return <FateClient client={client}>{children}</FateClient>;
}
