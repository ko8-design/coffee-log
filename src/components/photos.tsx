import type { EquipmentCategory, RoastLevel } from '../domain/types';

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
  return `/photos/beans-${tone}.jpg`;
}

const EQUIPMENT_PHOTO: Record<EquipmentCategory, string> = {
  磨豆机: '/photos/gear-grinder.jpg',
  壶: '/photos/gear-kettle.jpg',
  秤: '/photos/gear-scale.jpg',
  滤杯: '/photos/gear-dripper.jpg',
  滤纸: '/photos/cup-top.jpg',
};

export function equipmentPhoto(category: EquipmentCategory): string {
  return EQUIPMENT_PHOTO[category];
}

export const PHOTOS = {
  heroBrew: '/photos/hero-brew.jpg',
  bag: '/photos/bag-kraft.jpg',
  origin: '/photos/origin-farm.jpg',
  cup: '/photos/cup-top.jpg',
  stillLife: '/photos/still-life.jpg',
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
