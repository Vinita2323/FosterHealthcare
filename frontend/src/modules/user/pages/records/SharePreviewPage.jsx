import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { sharesApi, errorMessage } from '../../services/api';
import { LoadingState } from '../../components/feedback/StatusViews';
import { Card, PageShell } from '../../components/common/PageShell';
import { RecordViewer } from '../../components/records/RecordViewer';
import { USER_PATHS } from '../../paths';

/** Test screen: what the provider receives for a share. A revoked or expired share shows an error instead. */
export const SharePreviewPage = () => {
  const { shareId } = useParams();
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    let live = true;
    sharesApi.providerView(shareId).then((r) => live && setState({ status: 'ok', ...r })).catch((e) => live && setState({ status: 'error', code: e.code, message: errorMessage(e) }));
    return () => { live = false; };
  }, [shareId]);

  return (
    <PageShell title="Provider's view (test)" subtitle="This is what the doctor can open right now" back={{ to: USER_PATHS.recordShares, label: 'Shared with' }}>
      {state.status === 'loading' && <LoadingState label="Opening as the provider…" />}
      {state.status === 'error' && (
        <div role="alert" className="rounded-2xl border border-error/40 bg-[#ffdad6]/40 p-5 text-center">
          <span className="material-symbols-outlined text-[36px] text-error">block</span>
          <p className="text-[16px] font-bold mt-1">Access denied</p>
          <p className="text-[13px] text-on-surface-variant mt-1">{state.message}</p>
        </div>
      )}
      {state.status === 'ok' && (
        <div className="flex flex-col gap-3">
          <p className="text-[13px] text-on-surface-variant">Shared with {state.share.providerName} for: {state.share.purpose}. This view is recorded in each record's access history.</p>
          {state.records.map((r) => (
            <Card key={r.id} title={r.title}><RecordViewer record={r} content={{ structured: r.structured, file: null }} /></Card>
          ))}
        </div>
      )}
    </PageShell>
  );
};
