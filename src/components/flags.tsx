const COUNTRIES: Record<string, { emoji: string; name: string }> = {
  et: { emoji: '🇪🇹', name: '埃塞俄比亚' },
  ke: { emoji: '🇰🇪', name: '肯尼亚' },
  co: { emoji: '🇨🇴', name: '哥伦比亚' },
  pa: { emoji: '🇵🇦', name: '巴拿马' },
  cr: { emoji: '🇨🇷', name: '哥斯达黎加' },
  br: { emoji: '🇧🇷', name: '巴西' },
  id: { emoji: '🇮🇩', name: '印度尼西亚' },
  gt: { emoji: '🇬🇹', name: '危地马拉' },
  hn: { emoji: '🇭🇳', name: '洪都拉斯' },
  cn: { emoji: '🇨🇳', name: '中国' },
  rw: { emoji: '🇷🇼', name: '卢旺达' },
  bi: { emoji: '🇧🇮', name: '布隆迪' },
  pe: { emoji: '🇵🇪', name: '秘鲁' },
  mx: { emoji: '🇲🇽', name: '墨西哥' },
  vn: { emoji: '🇻🇳', name: '越南' },
  ye: { emoji: '🇾🇪', name: '也门' },
  jm: { emoji: '🇯🇲', name: '牙买加' },
  tz: { emoji: '🇹🇿', name: '坦桑尼亚' },
  sv: { emoji: '🇸🇻', name: '萨尔瓦多' },
  ni: { emoji: '🇳🇮', name: '尼加拉瓜' },
  bo: { emoji: '🇧🇴', name: '玻利维亚' },
  ec: { emoji: '🇪🇨', name: '厄瓜多尔' },
  th: { emoji: '🇹🇭', name: '泰国' },
  in: { emoji: '🇮🇳', name: '印度' },
  pg: { emoji: '🇵🇬', name: '巴布亚新几内亚' },
  tw: { emoji: '🇹🇼', name: '台湾' },
};

const ALIASES: Record<string, string> = {
  埃塞俄比亚: 'et',
  埃塞: 'et',
  ethiopia: 'et',
  eth: 'et',
  肯尼亚: 'ke',
  kenya: 'ke',
  哥伦比亚: 'co',
  colombia: 'co',
  巴拿马: 'pa',
  panama: 'pa',
  哥斯达黎加: 'cr',
  costarica: 'cr',
  巴西: 'br',
  brazil: 'br',
  brasil: 'br',
  印度尼西亚: 'id',
  印尼: 'id',
  indonesia: 'id',
  危地马拉: 'gt',
  瓜地马拉: 'gt',
  guatemala: 'gt',
  洪都拉斯: 'hn',
  honduras: 'hn',
  中国: 'cn',
  云南: 'cn',
  china: 'cn',
  yunnan: 'cn',
  卢旺达: 'rw',
  rwanda: 'rw',
  布隆迪: 'bi',
  burundi: 'bi',
  秘鲁: 'pe',
  peru: 'pe',
  墨西哥: 'mx',
  mexico: 'mx',
  越南: 'vn',
  vietnam: 'vn',
  也门: 'ye',
  yemen: 'ye',
  牙买加: 'jm',
  jamaica: 'jm',
  坦桑尼亚: 'tz',
  tanzania: 'tz',
  萨尔瓦多: 'sv',
  elsalvador: 'sv',
  尼加拉瓜: 'ni',
  nicaragua: 'ni',
  玻利维亚: 'bo',
  bolivia: 'bo',
  厄瓜多尔: 'ec',
  ecuador: 'ec',
  泰国: 'th',
  thailand: 'th',
  印度: 'in',
  india: 'in',
  巴布亚新几内亚: 'pg',
  papuanewguinea: 'pg',
  台湾: 'tw',
  taiwan: 'tw',
};

export function countryKey(country: string): string | null {
  const clean = country.trim().toLowerCase().replace(/[\s·・\-—_/、,，.。()（）]/g, '');
  if (!clean) return null;
  return ALIASES[clean] ?? (COUNTRIES[clean] ? clean : null);
}

export function countryName(country: string): string {
  const key = countryKey(country);
  return (key && COUNTRIES[key]?.name) || country;
}

export function countryEmoji(country: string): string {
  const key = countryKey(country);
  return (key && COUNTRIES[key]?.emoji) || '🌍';
}

export function CountryFlag({ country, className }: { country: string; className?: string }) {
  return (
    <span className={className ? `flag-emoji ${className}` : 'flag-emoji'} role="img" aria-label={countryName(country)}>
      {countryEmoji(country)}
    </span>
  );
}
