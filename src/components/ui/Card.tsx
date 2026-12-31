import type { ReactNode } from 'react';

interface SurfaceCardProps {
  children: ReactNode;
  interactive?: boolean;
  className?: string;
  as?: 'div' | 'article' | 'section';
}

export function SurfaceCard({
  children,
  interactive = false,
  className = '',
  as: Tag = 'div',
}: SurfaceCardProps) {
  return (
    <Tag
      className={`rounded-xl nexus-surface ${
        interactive ? 'nexus-surface-interactive' : ''
      } ${className}`}
    >
      {children}
    </Tag>
  );
}
