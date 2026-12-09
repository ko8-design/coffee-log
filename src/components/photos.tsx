import type { RoastLevel } from '../domain/types';

const BASE = import.meta.env.BASE_URL;

export function photoUrl(file: string): string {
  return `${BASE}photos/${file}`;
}

const BEAN_TONE: Record<RoastLevel, 'light' | 'medium' | 'dark'> = {
  极浅: 'light',
  浅: 'light',
  中浅: 'medium',
  中: 'medium',
  中深: 'dark',
  深: 'dark',
};

export function beanPhoto(roastLevel: RoastLevel): string {
  const tone = BEAN_TONE[roastLevel] ?? 'medium';
  return photoUrl(`beans-${tone}.jpg`);
}

export const PHOTOS = {
  origin: photoUrl('origin-farm.jpg'),
  cup: photoUrl('cup-top.jpg'),
  stillLife: photoUrl('still-life.jpg'),
} as const;

export function Photo({
  src,
  alt,
  className,
  loading = 'lazy',
}: {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}) {
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={loading}
      decoding="async"
      onError={(event) => {
        event.currentTarget.style.visibility = 'hidden';
      }}
    />
  );
}
