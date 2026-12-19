import { PlusIcon } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router';
import { Button } from '@/components/ui/button';

export function AppShell() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm">
        <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between px-5">
          <Link className="text-sm font-semibold tracking-tight" to="/home">
            fastnote
          </Link>
          <nav className="flex items-center gap-1">
            <Button asChild size="sm" variant="ghost">
              <NavLink className="aria-[current=page]:bg-accent" to="/home">
                Notes
              </NavLink>
            </Button>
            <Button asChild size="sm">
              <Link reloadDocument={false} to="/new">
                <PlusIcon data-icon="inline-start" />
                New note
              </Link>
            </Button>
          </nav>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 pb-16">
        <Outlet />
      </main>
    </div>
  );
}
