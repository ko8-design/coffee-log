import { useMemo, useState } from 'react';
import type { Bean, BrewRecord } from '../domain/types';
import { buildBeanPoster, buildBrewPoster } from '../share/builders';
import { SharePosterSheet } from './SharePosterSheet';

export function BeanShareButton({
  bean,
  records,
  className = 'btn btn-ghost btn-small',
}: {
  bean: Bean;
  records: BrewRecord[];
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const payload = useMemo(() => buildBeanPoster(bean, records), [bean, records]);

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        分享
      </button>
      <SharePosterSheet open={open} payload={payload} onClose={() => setOpen(false)} />
    </>
  );
}

export function BrewShareButton({
  bean,
  record,
  className = 'btn btn-ghost btn-small',
}: {
  bean: Bean | undefined;
  record: BrewRecord;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const payload = useMemo(() => buildBrewPoster(bean, record), [bean, record]);

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        分享
      </button>
      <SharePosterSheet open={open} payload={payload} onClose={() => setOpen(false)} />
    </>
  );
}
