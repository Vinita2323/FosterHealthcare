import React from 'react';
import { Link, useParams } from 'react-router';
import { useHospitals } from '../../hooks/queries';
import { ErrorState } from '../../components/feedback/StatusViews';
import { Card, PageShell } from '../../components/common/PageShell';
import { SCHEMES, SCHEME_DISCLAIMER } from '../../constants/civic';
import { USER_PATHS, hospitalPath } from '../../paths';
import { formatDate } from '../hospitals/hospitalConfig';

const List = ({ items }) => <ul className="list-disc pl-5 flex flex-col gap-1 text-[14px]">{items.map((i) => <li key={i}>{i}</li>)}</ul>;

export const SchemeDetailPage = () => {
  const { schemeId } = useParams();
  const s = SCHEMES.find((x) => x.id === schemeId);
  const hospitals = useHospitals({});
  const back = { to: USER_PATHS.schemes, label: 'Schemes' };
  if (!s) return <PageShell title="Scheme" back={back}><ErrorState error={new Error('We could not find this scheme.')} title="Not found" /></PageShell>;
  const empanelled = s.empanelmentKey ? (hospitals.data ?? []).filter((h) => h.empanelments.some((e) => e.scheme === s.empanelmentKey && e.verified && e.source && e.verifiedOn)) : null;

  return (
    <PageShell title={s.name} back={back}>
      <p role="note" className="rounded-xl bg-[#fff4d6] text-[#6b4a00] text-[13px] font-semibold p-3 mb-3">{SCHEME_DISCLAIMER}</p>
      <Card><h2 className="lg:hidden text-[18px] font-bold mb-1">{s.name}</h2><p className="text-[14px]">{s.summary}</p></Card>
      <Card title="Who may be eligible (guidance only)" className="mt-3"><List items={s.eligibility} /></Card>
      <Card title="Documents you may need" className="mt-3"><List items={s.documents} /></Card>
      <Card title="Next steps" className="mt-3"><ol className="list-decimal pl-5 flex flex-col gap-1 text-[14px]">{s.steps.map((x) => <li key={x}>{x}</li>)}</ol></Card>
      <Card title="Official links" className="mt-3">
        <ul className="flex flex-col gap-1.5">{s.links.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noopener noreferrer" className="text-primary font-semibold text-[14px]">{l.label}</a></li>)}</ul>
        <p className="text-[11px] text-on-surface-variant mt-2">Check the address in your browser before you enter any personal details.</p>
      </Card>
      {empanelled && (
        <Card title="Empanelled hospitals" className="mt-3">
          {empanelled.length === 0 ? <p className="text-[13px] text-on-surface-variant">No hospital in this app has verified empanelment data for this scheme yet. Ask the hospital or check the official site.</p> : (
            <ul className="flex flex-col gap-1.5">{empanelled.map((h) => { const e = h.empanelments.find((x) => x.scheme === s.empanelmentKey); return <li key={h.id} className="text-[13px]"><Link className="text-primary font-semibold" to={hospitalPath(h.id)}>{h.name}</Link> · Source: {e.source}, checked {formatDate(e.verifiedOn)}</li>; })}</ul>
          )}
        </Card>
      )}
    </PageShell>
  );
};
