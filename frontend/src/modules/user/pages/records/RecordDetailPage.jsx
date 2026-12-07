import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '../../context/contexts';
import { refreshBookingData, useRecord, useRecordAccess } from '../../hooks/queries';
import { errorMessage, recordsApi } from '../../services/api';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { Card, PageShell, PrimaryButton } from '../../components/common/PageShell';
import { FormAlert } from '../../components/auth/FormField';
import { RecordViewer } from '../../components/records/RecordViewer';
import { OTHER_KINDS, RECORD_CATEGORIES } from '../../constants/config';
import { USER_PATHS, labBookingPath } from '../../paths';
import { downloadRecord, formatSize } from '../../utils/files';

const ACTION_LABEL = {
  uploaded: 'Uploaded',
  viewed: 'Viewed',
  downloaded: 'Downloaded',
  shared: 'Shared',
  share_revoked: 'Sharing stopped',
  viewed_by_provider: 'Opened by provider',
  received: 'Received'
};

export const RecordDetailPage = () => {
  const { recordId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: record, error, isLoading, reload } = useRecord(recordId);
  const access = useRecordAccess(recordId);
  const [content, setContent] = useState(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const viewed = useRef(null);

  // Opening the page counts as one view (and loads the file for the preview).
  useEffect(() => {
    if (viewed.current === recordId) return;
    viewed.current = recordId;
    recordsApi.file(recordId).then((c) => { setContent(c); access.reload(); }).catch((e) => setProblem(errorMessage(e)));
  }, [recordId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error && !record) return <PageShell title="Record" back={{ to: USER_PATHS.records, label: 'Health records' }}><ErrorState error={error} onRetry={reload} title="We couldn't find this record" /></PageShell>;
  if (isLoading || !record) return <LoadingState label="Loading record…" />;

  const download = async () => {
    setBusy(true);
    setProblem('');
    try {
      const c = await recordsApi.file(recordId, { download: true });
      if (!downloadRecord({ title: record.title, file: c.file, structured: c.structured })) {
        setProblem('This file is not kept in the demo storage, so it cannot be downloaded again.');
      }
      access.reload();
    } catch (e) {
      setProblem(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await recordsApi.remove(recordId);
      refreshBookingData(user.id);
      navigate(USER_PATHS.records, { replace: true });
    } catch (e) {
      setProblem(errorMessage(e));
      setBusy(false);
    }
  };

  const cat = RECORD_CATEGORIES[record.category];
  return (
    <PageShell title={record.title} back={{ to: USER_PATHS.records, label: 'Health records' }}>
      {problem && <div className="mb-3"><FormAlert message={problem} /></div>}
      <Card>
        <h2 className="lg:hidden text-[18px] font-bold break-words mb-3">{record.title}</h2>
        <dl className="grid grid-cols-[110px_1fr] gap-y-2 text-[14px]">
          <dt className="text-on-surface-variant">Type</dt><dd>{cat.label.replace(/s$/, '')}{record.kind ? ` · ${OTHER_KINDS[record.kind]}` : ''}</dd>
          <dt className="text-on-surface-variant">Patient</dt><dd>{record.patientName}</dd>
          <dt className="text-on-surface-variant">Date</dt><dd>{record.date}</dd>
          <dt className="text-on-surface-variant">Source</dt><dd>{record.source}</dd>
          {record.file && <><dt className="text-on-surface-variant">File</dt><dd className="break-all">{record.file.name} · {formatSize(record.file.size)}</dd></>}
          {record.file && <><dt className="text-on-surface-variant">Storage</dt><dd className="text-[13px]">Stored on this device only (demo)</dd></>}
        </dl>
        {record.bookingId && <Link to={labBookingPath(record.bookingId)} className="inline-block mt-2 text-[13px] font-semibold text-primary hover:underline">View the lab booking</Link>}
        {record.appointmentId && <Link to={`${USER_PATHS.bookings}/${record.appointmentId}`} className="inline-block mt-2 text-[13px] font-semibold text-primary hover:underline">View the appointment</Link>}
      </Card>

      <Card title="Document" className="mt-3">
        {content ? <RecordViewer record={record} content={content} /> : <LoadingState label="Opening…" />}
        <div className="flex flex-wrap gap-2 mt-3">
          <PrimaryButton variant="secondary" onClick={download} loading={busy} loadingText="Preparing…"><span className="material-symbols-outlined text-[18px]">download</span>Download</PrimaryButton>
          <Link to={`${USER_PATHS.recordShare}?recordId=${encodeURIComponent(record.id)}`} className="h-11 px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold flex items-center gap-2 hover:bg-[#005a54]">
            <span className="material-symbols-outlined text-[18px]">share</span>Share with a doctor
          </Link>
        </div>
      </Card>

      <Card title="Access history" className="mt-3">
        {!access.data ? <LoadingState label="Loading…" /> : access.data.length === 0 ? <p className="text-[13px] text-on-surface-variant">Nothing yet.</p> : (
          <ul className="flex flex-col gap-2">
            {access.data.map((a) => (
              <li key={a.id} className="text-[13px] flex gap-2">
                <span className="material-symbols-outlined text-[16px] text-outline mt-0.5">history</span>
                <span className="min-w-0">
                  <span className="font-semibold">{ACTION_LABEL[a.action] ?? a.action}</span> by {a.by}
                  {a.note && <span className="block text-on-surface-variant break-words">{a.note}</span>}
                  <span className="block text-[11px] text-outline">{new Date(a.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {record.sourceType === 'uploaded' && (
        <div className="mt-4">
          {confirmDelete ? (
            <div role="alert" className="rounded-xl border border-error/40 p-3 flex flex-col gap-2">
              <p className="text-[13px]">Delete this record from this device? Any active shares of it will stop showing it.</p>
              <div className="flex gap-2"><PrimaryButton variant="secondary" onClick={() => setConfirmDelete(false)}>Keep it</PrimaryButton><PrimaryButton variant="danger" onClick={remove} loading={busy} loadingText="Deleting…">Delete</PrimaryButton></div>
            </div>
          ) : <button type="button" onClick={() => setConfirmDelete(true)} className="text-[13px] font-semibold text-error hover:underline">Delete this record</button>}
        </div>
      )}
    </PageShell>
  );
};
