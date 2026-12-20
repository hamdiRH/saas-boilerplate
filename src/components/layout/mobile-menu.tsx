'use client';

import type { Route } from 'next';

import type { NavLink } from '@/components/layout/mobile-nav';
import { useAppLinks } from '@/components/org/app-nav';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Link } from '@/i18n/navigation';

export function MobileMenu({
  links,
  title,
  defaultOpen,
  onClose,
}: {
  links?: readonly NavLink[];
  title: string;
  defaultOpen: boolean;
  onClose: () => void;
}) {
  const appLinks = useAppLinks();
  const items = links ?? [...appLinks.workspace, ...appLinks.account];

  return (
    <Sheet
      open={defaultOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <SheetContent side="start">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col gap-4 p-4">
          {items.map((link) => (
            <Link key={link.href} href={link.href as Route} onClick={onClose}>
              {link.label}
            </Link>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
