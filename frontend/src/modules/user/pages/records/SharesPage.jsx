import React, { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../../context/contexts';
import { refreshBookingData, useShares } from '../../hooks/queries';
import { errorMessage, sharesApi } from '../../services/api';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { PageShell } from '../../components/common/PageShell';
import { FormAlert } from '../../components/auth/FormField';
import { USER_PATHS, sharePreviewPath } from '../../paths';

const when = (iso) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const TONE = { active: 'bg-primary-fixed text-on-primary-fixed', expired: 'bg-surface-container text-on-surface-variant', revoked: 'bg-[#ffdad6] text-[#93000a]' };

export const SharesPage = () => {
  const { user } = useAuth();
  const { state } = useLocation();
  const { data, error, isLoading, reload } = useShares();
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');

  const revoke = async (id) => {
    setBusy(id);
    setProblem('');
    try {
      await sharesApi.revoke(id);
      refreshBookingData(user.id);
      await reload();
    } catch (e) {
      setProblem(errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  return (
    <PageShell title="Who can see my records" subtitle="Everything you have shared, and for how long" back={{ to: USER_PATHS.records, label: 'Health records' }}>
      {state?.justShared && <div role="status" className="rounded-xl bg-primary-fixed text-on-primary-fixed text-[13px] font-semibold p-3 mb-3">Shared. You can stop sharing below at any time.</div>}
      {problem && <div className="mb-3"><FormAlert message={problem} /></div>}
      <Link to={USER_PATHS.recordShare} className="self-start mb-3 h-10 px-4 rounded-xl bg-primary text-on-primary text-[14px] font-semibold flex items-center gap-1.5"><span className="material-symbols-outlined text-[18px]">share</span>New share</Link>
      {error && !data ? <ErrorState error={error} onRetry={reload} title="Couldn't load shares" />
        : isLoading ? <LoadingState label="Loading…" />
          : data.length === 0 ? <div className="py-12 text-center bg-surface-container-lowest rounded-2xl border border-surface-container"><span className="material-symbols-outlined text-[36px] text-outline">lock</span><p className="text-[15px] font-semibold mt-2">You have not shared anything</p><p className="text-[13px] text-on-surface-variant">Your records are private until you share them.</p></div>
            : (
              <ul className="flex flex-col gap-3">
                {data.map((s) => (
                  <li key={s.id} className="bg-surface-container-lowest rounded-2xl border border-surface-container p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0"><p className="text-[15px] font-bold truncate">{s.providerName}</p><p className="text-[12px] text-on-surface-variant">For {s.patientName}</p></div>
                      <span className={`px-2.5 py-0.5 rounded-full text-[12px] font-semibold capitalize ${TONE[s.state]}`}>{s.state}</span>
                    </div>
                    <ul className="mt-2 text-[13px] list-disc pl-5">{s.recordTitles.map((t) => <li key={t} className="break-words">{t}</li>)}</ul>
                    <p className="text-[12px] text-on-surface-variant mt-2">Purpose: {s.purpose}</p>
                    <p className="text-[12px] text-on-surface-variant">Shared {when(s.createdAt)} · {s.state === 'revoked' ? `Stopped ${when(s.revokedAt)}` : `Ends ${when(s.expiresAt)}`}</p>
                    <div className="flex items-center gap-4 mt-3">
                      {s.state === 'active' && (
                        <button type="button" disabled={busy === s.id} onClick={() => revoke(s.id)} className="h-9 px-4 rounded-xl bg-error text-white text-[13px] font-semibold disabled:opacity-60">{busy === s.id ? 'Stopping…' : 'Revoke access'}</button>
                      )}
                      <Link to={sharePreviewPath(s.id)} className="text-[12px] font-semibold text-primary hover:underline">Test: open as the provider</Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
    </PageShell>
  );
};
