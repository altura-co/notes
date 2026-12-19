import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react';
import type { SaveState } from '@/hooks/useAutosave';

const messages = {
  idle: '',
  saving: 'Saving…',
  saved: 'Saved',
  retrying: 'Couldn’t save — retrying',
};

function Message({ status }: { status: SaveState }) {
  const present = useIsPresent();
  const reducedMotion = useReducedMotion();

  return (
    <motion.span
      animate={{ opacity: 1 }}
      aria-hidden={!present}
      aria-live="polite"
      className="col-start-1 row-start-1"
      data-testid={present ? 'save-status' : undefined}
      exit={{ opacity: 0 }}
      initial={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.15, ease: 'easeOut' }}
    >
      {messages[status]}
    </motion.span>
  );
}

export function SaveStatus({ status }: { status: SaveState }) {
  return (
    <span className="grid" role="status">
      <AnimatePresence initial={false}>
        <Message key={status} status={status} />
      </AnimatePresence>
    </span>
  );
}
