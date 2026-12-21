'use client';

/* oxlint-disable react/no-react-children -- Stagger wraps server-rendered children, which only Children.toArray can enumerate */

import type { Variants } from 'motion/react';
import * as m from 'motion/react-m';
import { Children, isValidElement } from 'react';
import type { ReactNode } from 'react';

const EASE = [0.16, 1, 0.3, 1] as const;

const CONTAINER: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

const ITEM: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

interface Props {
  'aria-hidden'?: boolean;
  children: ReactNode;
  className?: string;
}

const TAGS = {
  div: m.div,
  header: m.header,
  li: m.li,
  section: m.section,
  span: m.span,
  ul: m.ul,
} as const;

export function Stagger({
  as = 'div',
  children,
  className,
  itemAs = 'div',
  itemClassName,
}: Props & { as?: 'div' | 'header' | 'ul'; itemAs?: 'div' | 'li'; itemClassName?: string }) {
  const Container = TAGS[as];
  const Item = TAGS[itemAs];

  return (
    <Container className={className} variants={CONTAINER} initial="hidden" animate="show">
      {Children.toArray(children).map((child, index) => (
        <Item
          key={isValidElement(child) ? child.key : index}
          className={itemClassName}
          variants={ITEM}
        >
          {child}
        </Item>
      ))}
    </Container>
  );
}

export function Reveal({
  as = 'div',
  children,
  className,
  delay = 0,
  labelledBy,
}: Props & { as?: 'div' | 'li' | 'section'; delay?: number; labelledBy?: string }) {
  const Tag = TAGS[as];

  return (
    <Tag
      aria-labelledby={labelledBy}
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -80px 0px' }}
      transition={{ duration: 0.6, ease: EASE, delay }}
    >
      {children}
    </Tag>
  );
}

export function Rise({ 'aria-hidden': ariaHidden, children, className }: Props) {
  return (
    <m.div
      aria-hidden={ariaHidden}
      className={className}
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: EASE }}
    >
      {children}
    </m.div>
  );
}

export function Float({
  as = 'div',
  children,
  className,
  delay = 0,
  distance = 10,
}: Props & { as?: 'div' | 'span'; delay?: number; distance?: number }) {
  const Tag = TAGS[as];

  return (
    <Tag
      className={className}
      animate={{ y: [0, -distance, 0] }}
      transition={{ duration: 6, ease: 'easeInOut', repeat: Infinity, delay }}
    >
      {children}
    </Tag>
  );
}

export function Wipe({ children, className }: Props) {
  return (
    <m.div
      className={className}
      initial={{ clipPath: 'inset(0 100% 0 0)' }}
      animate={{ clipPath: 'inset(-20% -5% -20% -5%)' }}
      transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
    >
      {children}
    </m.div>
  );
}

export function Lift({ as = 'div', children, className }: Props & { as?: 'div' | 'li' }) {
  const Tag = TAGS[as];

  return (
    <Tag className={className} whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
      {children}
    </Tag>
  );
}
