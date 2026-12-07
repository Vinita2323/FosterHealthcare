import React, { useRef, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../context/contexts';
import { refreshBookingData, useRecords } from '../../hooks/queries';
import { errorMessage, recordsApi } from '../../services/api';
import { UPLOAD_RULES } from '../../constants/config';
import { checkFile, fileForUpload } from '../../utils/files';
import { recordPath } from '../../paths';

/**
 * Choose a prescription for one family member: pick one already in Records, or upload a new file.
 * `value` is a record id (or ''); `onChange(recordId)`.
 */
export const PrescriptionPicker = ({ memberId, value, onChange, error }) => {
  const { user } = useAuth();
  const { data: records = [], reload } = useRecords({ memberId, category: 'prescription' });
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const upload = async (file) => {
    const bad = checkFile(file);
    if (bad) return setProblem(bad);
    setBusy(true);
    setProblem('');
    try {
      const rec = await recordsApi.upload({
        memberId,
        title: `Prescription – ${file.name.replace(/\.[^.]+$/, '').slice(0, 60) || 'uploaded'}`,
        category: 'prescription',
        date: new Date().toISOString().slice(0, 10),
        file: await fileForUpload(file)
      });
      refreshBookingData(user.id);
      await reload();
      onChange(rec.id);
    } catch (e) {
      setProblem(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {records.length > 0 ? (
        <div role="radiogroup" aria-label="Prescription" className="flex flex-col gap-2">
          {records.map((r) => (
            <label key={r.id} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer ${value === r.id ? 'border-primary bg-primary/5' : 'border-outline-variant'}`}>
              <input type="radio" name="rx" checked={value === r.id} onChange={() => onChange(r.id)} className="accent-primary" />
              <span className="flex-1 min-w-0">
                <span className="block text-[14px] font-semibold truncate">{r.title}</span>
                <span className="block text-[12px] text-on-surface-variant">{r.date} · {r.source}</span>
              </span>
              <Link to={recordPath(r.id)} className="text-[12px] text-primary font-semibold hover:underline">View</Link>
            </label>
          ))}
        </div>
      ) : (
        <p className="text-[13px] text-on-surface-variant">No prescription found in Records for this person.</p>
      )}
      <input ref={fileRef} type="file" accept={UPLOAD_RULES.accept} className="sr-only" aria-label="Upload a prescription file" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
      <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className="h-11 rounded-xl border border-dashed border-primary text-primary text-[14px] font-semibold flex items-center justify-center gap-2 disabled:opacity-60">
        <span className="material-symbols-outlined text-[18px]">{busy ? 'progress_activity' : 'upload_file'}</span>
        {busy ? 'Uploading…' : 'Upload a new prescription (PDF, JPG or PNG, up to 10 MB)'}
      </button>
      {(problem || error) && <p role="alert" className="text-[13px] text-error">{problem || error}</p>}
    </div>
  );
};
