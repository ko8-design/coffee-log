import { describe, expect, it } from 'vitest';
import type { Bean } from '../domain/types';
import { beanImageSource, flagUrl } from './BeanImage';

function bean(overrides: Partial<Bean> = {}): Bean {
  return {
    id: 'b1',
    name: '耶加雪菲',
    roaster: '晨光烘焙',
    country: '埃塞俄比亚',
    region: '科契尔',
    altitudeM: 1950,
    variety: 'Heirloom',
    process: '水洗',
    roastLevel: '浅',
    roastDate: '2026-11-24',
    purchasedDate: '2026-11-26',
    price: 108,
    weightG: 200,
    status: '最佳赏味',
    notes: '',
    photo: '',
    createdAt: '2026-11-24T00:00:00.000Z',
    updatedAt: '2026-11-24T00:00:00.000Z',
    ...overrides,
  };
}

describe('beanImageSource', () => {
  it('prefers the uploaded package photo', () => {
    const result = beanImageSource(bean({ photo: 'data:image/jpeg;base64,AAAA' }));
    expect(result).toEqual({ kind: 'photo', src: 'data:image/jpeg;base64,AAAA' });
  });

  it('falls back to the country flag when there is no photo', () => {
    const result = beanImageSource(bean());
    expect(result).toEqual({ kind: 'flag', src: flagUrl('et') });
  });

  it('recognises English country names for the flag', () => {
    const result = beanImageSource(bean({ country: 'Kenya' }));
    expect(result).toEqual({ kind: 'flag', src: flagUrl('ke') });
  });

  it('falls back to the roast-level still when the country is unknown', () => {
    const result = beanImageSource(bean({ country: '火星' }));
    expect(result).toEqual({ kind: 'roast', src: '/photos/beans-light.jpg' });
  });

  it('falls back to the roast-level still when the country is empty', () => {
    const result = beanImageSource(bean({ country: '', roastLevel: '深' }));
    expect(result).toEqual({ kind: 'roast', src: '/photos/beans-dark.jpg' });
  });
});
