import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router';
import { useAuth } from '../../context/contexts';
import { refreshBookingData, useSevaCase } from '../../hooks/queries';
import { errorMessage, sevaApi } from '../../services/api';
import { statusLabel } from '../../constants/statuses';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { Card, PageShell, PrimaryButton } from '../../components/common/PageShell';
import { FormAlert } from '../../components/auth/FormField';
import { USER_PATHS } from '../../paths';
import { checkFile } from '../../utils/files';
import { UPLOAD_RULES } from '../../constants/config';
import { formatDate } from '../hospitals/hospitalConfig';

export const SevaCaseDetailPage = () => {
  const { caseId } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const { data: c, error, isLoading, reload } = useSevaCase(caseId);
  const [files, setFiles] = useState({});
  const [fileErr, setFileErr] = useState({});
  const [reason, setReason] = useState('');
  const [reconsider, setReconsider] = useState(false);
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');
  const refs = useRef({});
  const back = { to: USER_PATHS.sevaCases, label: 'My cases' };

  const active = !!c && !['declined', 'completed'].includes(c.status) && c.status !== 'documents_needed';
  useEffect(() => {
    if (!active) return undefined;
    const t = setInterval(reload, 5000);
    return () => clearInterval(t);
  }, [active, reload]);

  if (error && !c) return <PageShell title="Case" back={back}><ErrorState error={error} onRetry={reload} title="We could not find this case" /></PageShell>;
  if (isLoading || !c) return <LoadingState label="Loading…" />;

  const run = async (name, fn) => {
    setBusy(name); setProblem('');
    try { await fn(); refreshBookingData(user.id); await reload(); return true; } catch (e) { setProblem(errorMessage(e)); return false; } finally { setBusy(''); }
  };
  const pick = (id, f) => {
    const bad = checkFile(f);
    setFileErr((x) => ({ ...x, [id]: bad }));
    setFiles((x) => ({ ...x, [id]: bad ? null : f }));
  };
  const upload = () => {
    const missing = c.documentsRequested.filter((r) => !files[r.id]);
    if (missing.length) { setFileErr(Object.fromEntries(missing.map((r) => [r.id, 'Attach this document.']))); return; }
    run('docs', () => sevaApi.addDocuments(c.id, c.documentsRequested.map((r) => ({ id: r.id, name: files[r.id].name, size: files[r.id].size }))));
  };

  return (
    <PageShell title={c.programName} back={back}>
      {problem && <div className="mb-3"><FormAlert message={problem} /></div>}
      {location.state?.justApplied && <p role="status" className="mb-3 rounded-xl bg-emerald-50 text-emerald-800 text-[13px] p-3">Application received. This does not guarantee approval. We will tell you when the status changes.</p>}
      <Card>
        <h2 className="lg:hidden text-[18px] font-bold break-words">{c.programName}</h2>
        <p className="text-[15px] font-bold" data-testid="case-status">{statusLabel('seva', c.status)}</p>
        <p className="text-[12px] text-on-surface-variant">{c.id} · For {c.patient.name} · Applied {formatDate(c.createdAt)}</p>
        {c.decision && <p className={`mt-2 text-[13px] rounded-xl p-3 ${c.decision.outcome === 'declined' ? 'bg-error-container text-on-error-container' : 'bg-emerald-50 text-emerald-800'}`}><strong>{c.decision.outcome === 'declined' ? 'Declined' : 'Approved'}.</strong> {c.decision.reason}</p>}
      </Card>

      {c.status === 'documents_needed' && (
        <Card title="Documents needed" className="mt-3">
          <ul className="flex flex-col gap-3">
            {c.documentsRequested.map((r) => {
              const label = c.documents.find((d) => d.id === r.id)?.label ?? r.id;
              return (
                <li key={r.id}>
                  <p className="text-[13px] font-semibold">{label}</p><p className="text-[12px] text-on-surface-variant">{r.reason}</p>
                  <input ref={(el) => { refs.current[r.id] = el; }} type="file" accept={UPLOAD_RULES.accept} aria-label={label} className="sr-only" onChange={(e) => pick(r.id, e.target.files?.[0])} />
                  <button type="button" onClick={() => refs.current[r.id]?.click()} className="mt-1 h-11 w-full rounded-xl border-2 border-dashed border-primary/50 text-[13px] font-semibold px-3 truncate">{files[r.id] ? files[r.id].name : 'Choose a file'}</button>
                  {fileErr[r.id] && <p role="alert" className="text-[12px] text-error mt-1">{fileErr[r.id]}</p>}
                </li>
              );
            })}
          </ul>
          <div className="mt-3"><PrimaryButton onClick={upload} loading={busy === 'docs'} loadingText="Sending…">Send documents</PrimaryButton></div>
        </Card>
      )}

      {c.status === 'declined' && !c.reconsiderationRequested && (
        <Card title="Think this is wrong?" className="mt-3">
          {!reconsider ? <button type="button" onClick={() => setReconsider(true)} className="h-10 px-4 rounded-xl border border-outline-variant text-[13px] font-semibold">Request reconsideration</button> : (
            <>
              <label htmlFor="why" className="sr-only">Why should it be reconsidered</label>
              <textarea id="why" rows={3} maxLength={400} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Tell us what we should look at again" className="w-full rounded-xl border border-outline-variant p-3 text-[14px]" />
              <div className="mt-2"><PrimaryButton onClick={async () => { if (await run('reconsider', () => sevaApi.reconsider(c.id, reason))) setReconsider(false); }} loading={busy === 'reconsider'} loadingText="Sending…" disabled={reason.trim().length < 5}>Send request</PrimaryButton></div>
            </>
          )}
        </Card>
      )}

      <Card title="Progress" className="mt-3">
        <ol className="flex flex-col gap-3">
          {c.timeline.map((e, i) => (
            <li key={i} className="flex gap-3"><span className={`mt-1 w-2.5 h-2.5 rounded-full shrink-0 ${i === c.timeline.length - 1 ? 'bg-primary' : 'bg-outline-variant'}`} aria-hidden="true" />
              <div className="min-w-0"><p className="text-[13px] font-semibold">{statusLabel('seva', e.status)}</p><p className="text-[12px] text-on-surface-variant">{e.note}</p><p className="text-[11px] text-outline">{new Date(e.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p></div></li>
          ))}
        </ol>
        {active && <p className="text-[11px] text-on-surface-variant mt-3">Demo: the sample programme reviews cases about every 20 seconds.</p>}
      </Card>

      <Card title="What you sent" className="mt-3">
        <dl className="grid grid-cols-[120px_1fr] gap-y-1.5 text-[13px]">{Object.entries(c.fields).map(([k, v]) => <React.Fragment key={k}><dt className="text-on-surface-variant capitalize">{k.replace(/([A-Z])/g, ' $1')}</dt><dd className="break-words">{v}</dd></React.Fragment>)}</dl>
        <ul className="mt-2 text-[13px]">{c.documents.map((d) => <li key={d.id}>{d.label}: {d.name}</li>)}</ul>
      </Card>
    </PageShell>
  );
};
