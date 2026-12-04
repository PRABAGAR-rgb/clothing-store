import type { ReactNode } from 'react';

export interface ContainerProps {
  width?: 'narrow' | 'standard' | 'wide';
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section' | 'header' | 'footer';
}

export function Container({
  width = 'standard',
  children,
  className,
  as: Tag = 'div',
}: ContainerProps) {
  return (
    <Tag className={`container container--${width} ${className ?? ''}`.trim()}>
      {children}
    </Tag>
  );
}
