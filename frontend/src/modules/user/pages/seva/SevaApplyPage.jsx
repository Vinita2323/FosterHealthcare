import React, { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useAuth, usePatient } from '../../context/contexts';
import { refreshBookingData, useSevaProgrammes } from '../../hooks/queries';
import { errorMessage, sevaApi } from '../../services/api';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { Card, PageShell, PrimaryButton } from '../../components/common/PageShell';
import { FormAlert } from '../../components/auth/FormField';
import { USER_PATHS, sevaCasePath } from '../../paths';
import { isViewOnly, memberLabel } from '../../utils/family';
import { checkFile, formatSize } from '../../utils/files';
import { UPLOAD_RULES } from '../../constants/config';
import { AVAILABILITY, availabilityText } from './sevaConfig';

/** /user/seva/apply/:programId — asks only for the programme's own fields and documents. */
export const SevaApplyPage = () => {
  const { programId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { family, selectedPatient, profile } = usePatient();
  const { data, error, isLoading, reload } = useSevaProgrammes();
  const [memberId, setMemberId] = useState(selectedPatient && !isViewOnly(selectedPatient) ? selectedPatient.id : '');
  const [values, setValues] = useState({});
  const [files, setFiles] = useState({});
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const refs = useRef({});
  const back = { to: USER_PATHS.seva, label: 'Seva Healthcare' };

  if (error && !data) return <PageShell title="Apply" back={back}><ErrorState error={error} onRetry={reload} /></PageShell>;
  if (isLoading || !data) return <LoadingState label="Loading…" />;
  const p = data.find((x) => x.id === programId);
  if (!p || !p.fields) return <PageShell title="Apply" back={back}><ErrorState error={new Error('This programme does not take applications.')} title="Not available" /></PageShell>;
  if (!AVAILABILITY[p.availability].act) {
    return <PageShell title={p.name} back={back}><p role="alert" className="rounded-2xl bg-surface-container p-4 text-[14px]">{availabilityText(p)}. You cannot apply right now.</p></PageShell>;
  }

  const pick = (id, f) => {
    const bad = checkFile(f);
    setErrors((e) => ({ ...e, [`doc_${id}`]: bad }));
    setFiles((x) => ({ ...x, [id]: bad ? null : f }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!memberId) errs.member = 'Choose who this is for.';
    p.fields.forEach((f) => { if (f.required && !String(values[f.id] ?? '').trim()) errs[f.id] = `${f.label} is required.`; });
    p.documents.forEach((d) => { if (d.required && !files[d.id]) errs[`doc_${d.id}`] = errs[`doc_${d.id}`] || `Attach: ${d.label}.`; });
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true); setProblem('');
    try {
      const c = await sevaApi.createCase({
        programId: p.id, memberId, fields: values,
        documents: Object.entries(files).filter(([, f]) => f).map(([id, f]) => ({ id, name: f.name, size: f.size }))
      });
      refreshBookingData(user.id);
      navigate(sevaCasePath(c.id), { replace: true, state: { justApplied: true } });
    } catch (err) {
      if (err?.field) setErrors({ [err.field]: err.message }); else setProblem(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <PageShell title={p.name} back={back}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-3">
        {problem && <FormAlert message={problem} />}
        <p role="note" className="rounded-xl bg-[#fff4d6] text-[#6b4a00] text-[13px] p-3">Submitting does not guarantee approval. We only ask for what this programme needs.{p.quotaLeft != null ? ` ${availabilityText(p)}.` : ''}</p>
        <Card title="Who is it for?">
          <div role="radiogroup" aria-label="Patient" className="flex flex-wrap gap-2">
            {family.map((m) => <button key={m.id} type="button" disabled={isViewOnly(m)} aria-pressed={memberId === m.id} onClick={() => setMemberId(m.id)} className={`h-10 px-3 rounded-xl text-[13px] font-semibold border disabled:opacity-40 ${memberId === m.id ? 'bg-primary text-on-primary border-primary' : 'border-outline-variant bg-surface-container-lowest'}`}>{memberLabel(m, profile.name)}</button>)}
          </div>
          {errors.member && <p role="alert" className="text-[12px] text-error mt-1">{errors.member}</p>}
        </Card>
        <Card title="Details">
          <div className="flex flex-col gap-3">
            {p.fields.map((f) => (
              <div key={f.id}>
                <label htmlFor={`f-${f.id}`} className="text-[13px] font-semibold text-on-surface-variant">{f.label}</label>
                {f.type === 'textarea'
                  ? <textarea id={`f-${f.id}`} rows={3} maxLength={500} value={values[f.id] ?? ''} onChange={(e) => setValues({ ...values, [f.id]: e.target.value })} className="mt-1 w-full rounded-xl border border-outline-variant bg-white p-3 text-[14px]" />
                  : <input id={`f-${f.id}`} type={f.type === 'number' ? 'number' : 'text'} min={f.type === 'number' ? 1 : undefined} maxLength={120} value={values[f.id] ?? ''} onChange={(e) => setValues({ ...values, [f.id]: e.target.value })} className="mt-1 w-full h-11 rounded-xl border border-outline-variant bg-white px-3 text-[14px]" />}
                {errors[f.id] && <p role="alert" className="text-[12px] text-error mt-1">{errors[f.id]}</p>}
              </div>
            ))}
          </div>
        </Card>
        <Card title="Documents">
          <div className="flex flex-col gap-3">
            {p.documents.map((d) => (
              <div key={d.id}>
                <p className="text-[13px] font-semibold">{d.label}{d.required ? '' : ' (optional)'}</p>
                <input ref={(el) => { refs.current[d.id] = el; }} type="file" accept={UPLOAD_RULES.accept} aria-label={d.label} className="sr-only" onChange={(e) => pick(d.id, e.target.files?.[0])} />
                <button type="button" onClick={() => refs.current[d.id]?.click()} className="mt-1 h-11 w-full rounded-xl border-2 border-dashed border-primary/50 text-[13px] font-semibold px-3 truncate">{files[d.id] ? `${files[d.id].name} · ${formatSize(files[d.id].size)}` : 'Choose a PDF, JPG or PNG (up to 10 MB)'}</button>
                {errors[`doc_${d.id}`] && <p role="alert" className="text-[12px] text-error mt-1">{errors[`doc_${d.id}`]}</p>}
              </div>
            ))}
            <p className="text-[12px] text-on-surface-variant">Only the file name is kept in this demo. Nothing is uploaded to a server.</p>
          </div>
        </Card>
        <PrimaryButton type="submit" loading={busy} loadingText="Submitting…">Submit application</PrimaryButton>
      </form>
    </PageShell>
  );
};
