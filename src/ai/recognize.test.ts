import { describe, expect, it } from 'vitest';
import {
  applyExtract,
  parseExtractReply,
  type BeanExtract,
  type FillableBeanFields,
} from './recognize';

const extract: BeanExtract = {
  name: '耶加雪菲 G1',
  roaster: '栅炉',
  country: '埃塞俄比亚',
  region: '西达摩',
  altitudeM: 1950,
  variety: 'Heirloom',
  process: '水洗',
  roastLevel: '浅',
};

function expectOk(result: ReturnType<typeof parseExtractReply>): BeanExtract {
  if (!result.ok) throw new Error(`应为成功，实际 ${result.error}`);
  return result.data;
}

describe('parseExtractReply', () => {
  it('parses a bare JSON reply', () => {
    const data = expectOk(parseExtractReply(JSON.stringify(extract)));
    expect(data).toEqual(extract);
  });

  it('parses a reply wrapped in a fenced code block', () => {
    const fenced = '好的，识别结果如下：\n```json\n' + JSON.stringify(extract, null, 2) + '\n```';
    const data = expectOk(parseExtractReply(fenced));
    expect(data).toEqual(extract);
  });

  it('returns a parse failure when the reply has no JSON', () => {
    const result = parseExtractReply('抱歉，我无法识别这张照片。');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe('parse');
  });

  it('returns a parse failure for invalid JSON', () => {
    expect(parseExtractReply('{ "name": 耶加雪菲 }').ok).toBe(false);
  });

  it('keeps only an exact roast level and blanks everything else', () => {
    const data = expectOk(parseExtractReply('{"roastLevel": "中深", "name": " 测试豆 "}'));
    expect(data.roastLevel).toBe('中深');
    expect(data.name).toBe('测试豆');
  });

  it('maps a non-member roast level to null', () => {
    const data = expectOk(parseExtractReply('{"roastLevel": "浅烘"}'));
    expect(data.roastLevel).toBeNull();
  });

  it('keeps altitude as an integer inside 0..4000', () => {
    const data = expectOk(parseExtractReply('{"altitudeM": 1900.4}'));
    expect(data.altitudeM).toBe(1900);
  });

  it('maps altitude outside 0..4000 to null', () => {
    const tooHigh = expectOk(parseExtractReply('{"altitudeM": 4500}'));
    const negative = expectOk(parseExtractReply('{"altitudeM": -100}'));
    expect(tooHigh.altitudeM).toBeNull();
    expect(negative.altitudeM).toBeNull();
  });
});

const emptyForm: FillableBeanFields = {
  name: '',
  roaster: '',
  country: '',
  region: '',
  altitude: '',
  variety: '',
  process: '',
  roastLevel: '极浅',
};

describe('applyExtract', () => {
  it('fills empty fields and keeps values the user typed', () => {
    const applied = applyExtract(
      { ...emptyForm, roaster: '我的常喝' },
      extract,
    );
    expect(applied.form.name).toBe('耶加雪菲 G1');
    expect(applied.form.roaster).toBe('我的常喝');
    expect(applied.form.altitude).toBe('1950');
    expect(applied.filled).toEqual(['名称', '国家', '产区', '品种', '处理法', '海拔']);
    expect(applied.kept).toEqual(['烘焙商', '烘焙度']);
  });

  it('treats whitespace-only fields as empty', () => {
    const applied = applyExtract(
      { ...emptyForm, name: '   ' },
      { ...extract, name: '新名字' },
    );
    expect(applied.form.name).toBe('新名字');
    expect(applied.filled).toContain('名称');
  });

  it('leaves the altitude alone when the user typed one', () => {
    const applied = applyExtract({ ...emptyForm, altitude: '2100' }, extract);
    expect(applied.form.altitude).toBe('2100');
    expect(applied.filled).not.toContain('海拔');
    expect(applied.kept).toContain('海拔');
  });

  it('reports nothing when the extract is empty', () => {
    const applied = applyExtract(emptyForm, {
      name: '',
      roaster: '',
      country: '',
      region: '',
      altitudeM: null,
      variety: '',
      process: '',
      roastLevel: null,
    });
    expect(applied.form).toEqual(emptyForm);
    expect(applied.filled).toEqual([]);
    expect(applied.kept).toEqual([]);
  });

  it('fills the roast level when the caller allows it', () => {
    const applied = applyExtract(emptyForm, extract, { fillRoastLevel: true });
    expect(applied.form.roastLevel).toBe('浅');
    expect(applied.filled).toContain('烘焙度');
    expect(applied.kept).not.toContain('烘焙度');
  });

  it('leaves a matching roast level without reporting it', () => {
    const applied = applyExtract({ ...emptyForm, roastLevel: '浅' }, extract, { fillRoastLevel: true });
    expect(applied.form.roastLevel).toBe('浅');
    expect(applied.filled).not.toContain('烘焙度');
    expect(applied.kept).not.toContain('烘焙度');
  });
});
