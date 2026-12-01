import { useState } from 'react';
import type { Bean } from '../domain/types';
import { countryKey, countryName } from './flags';
import { beanPhoto, Photo } from './photos';

/** Flagpedia CDN: width 320, height keeps the flag's own ratio. */
export function flagUrl(code: string): string {
  return `https://flagcdn.com/w320/${code}.png`;
}

export interface BeanImageSource {
  kind: 'photo' | 'flag' | 'roast';
  src: string;
}

/** Uploaded package photo first, then the origin flag, then the roast-level still. */
export function beanImageSource(bean: Bean): BeanImageSource {
  if (bean.photo !== '') return { kind: 'photo', src: bean.photo };
  const code = countryKey(bean.country);
  if (code) return { kind: 'flag', src: flagUrl(code) };
  return { kind: 'roast', src: beanPhoto(bean.roastLevel) };
}

export function BeanImage({
  bean,
  className,
  loading = 'lazy',
}: {
  bean: Bean;
  className?: string;
  loading?: 'lazy' | 'eager';
}) {
  const source = beanImageSource(bean);
  const [flagFailed, setFlagFailed] = useState(false);

  if (source.kind === 'flag' && !flagFailed) {
    return (
      <img
        src={source.src}
        alt={`${countryName(bean.country) || bean.country}国旗`}
        className={className ? `${className} bean-flag` : 'bean-flag'}
        loading={loading}
        onError={() => setFlagFailed(true)}
      />
    );
  }

  const roastSrc = beanPhoto(bean.roastLevel);
  return (
    <Photo
      src={source.kind === 'photo' ? source.src : roastSrc}
      alt={source.kind === 'photo' ? `${bean.name} 的包装照片` : `${bean.roastLevel}烘焙咖啡豆`}
      className={className}
      loading={loading}
    />
  );
}
