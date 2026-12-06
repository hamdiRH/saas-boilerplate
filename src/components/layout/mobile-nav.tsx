'use client';

import { Menu } from 'lucide-react';
import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import { useState } from 'react';

import { Button } from '@/components/ui/button';

export interface NavLink {
  href: string;
  label: string;
}

const MobileMenu = dynamic(() =>
  import('@/components/layout/mobile-menu').then((module) => module.MobileMenu),
);

export function MobileNav({ links }: { links?: readonly NavLink[] }) {
  const [opened, setOpened] = useState(false);
  const t = useTranslations('common');

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        aria-label={t('openMenu')}
        onClick={() => setOpened(true)}
      >
        <Menu aria-hidden className="size-5" />
      </Button>
      {opened ? (
        <MobileMenu links={links} title={t('menu')} defaultOpen onClose={() => setOpened(false)} />
      ) : null}
    </>
  );
}
