import React from 'react';
import { Link } from 'react-router';
import { PageShell } from '../../components/common/PageShell';
import { SCHEMES, SCHEME_DISCLAIMER } from '../../constants/civic';
import { schemePath } from '../../paths';

export const SchemesPage = () => (
  <PageShell title="Government schemes" subtitle="Information to help you find official support">
    <p role="note" className="rounded-xl bg-surface-container text-[13px] p-3 mb-3">{SCHEME_DISCLAIMER}</p>
    <ul className="flex flex-col gap-3">
      {SCHEMES.map((s) => (
        <li key={s.id}><Link to={schemePath(s.id)} className="block rounded-2xl border border-surface-container bg-surface-container-lowest p-4">
          <h2 className="text-[15px] font-bold">{s.name}</h2><p className="text-[13px] text-on-surface-variant">{s.short}</p>
        </Link></li>
      ))}
    </ul>
  </PageShell>
);
