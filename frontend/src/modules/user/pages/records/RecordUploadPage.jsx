import React, { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useAuth, usePatient } from '../../context/contexts';
import { refreshBookingData } from '../../hooks/queries';
import { errorMessage, recordsApi } from '../../services/api';
import { Card, PageShell, PrimaryButton } from '../../components/common/PageShell';
import { ChoiceSelect as SelectField } from '../../components/common/ChoiceSelect';
import { FormAlert, FormField } from '../../components/auth/FormField';
import { OTHER_KINDS, RECORD_CATEGORIES, UPLOAD_RULES } from '../../constants/config';
import { USER_PATHS, recordPath } from '../../paths';
import { checkFile, fileForUpload, formatSize } from '../../utils/files';
import { isViewOnly, memberLabel } from '../../utils/family';

export const RecordUploadPage = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { family, selectedPatient, profile } = usePatient();
  const fileRef = useRef(null);
  const writable = family.filter((m) => !isViewOnly(m));

  const [file, setFile] = useState(null);
  const [memberId, setMemberId] = useState(selectedPatient && !isViewOnly(selectedPatient) ? selectedPatient.id : writable[0]?.id ?? '');
  const [category, setCategory] = useState(RECORD_CATEGORIES[params.get('category')] ? params.get('category') : 'prescription');
  const [kind, setKind] = useState('discharge');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  const pick = (f) => {
    const bad = checkFile(f);
    setErrors((e) => ({ ...e, file: bad }));
    setFile(bad ? null : f);
    if (!bad && !title) setTitle(f.name.replace(/\.[^.]+$/, '').slice(0, 80));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!file) errs.file = errors.file || 'Choose a file to upload.';
    if (title.trim().length < 2) errs.title = 'Enter a title (at least 2 letters).';
    if (!memberId) errs.member = 'Choose whose record this is.';
    if (!date) errs.date = 'Choose the date on the document.';
    else if (date > new Date().toISOString().slice(0, 10)) errs.date = 'The date cannot be in the future.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    setProblem('');
    try {
      const rec = await recordsApi.upload({ memberId, title: title.trim(), category, kind: category === 'other' ? kind : undefined, date, file: await fileForUpload(file) });
      refreshBookingData(user.id);
      navigate(recordPath(rec.id), { replace: true });
    } catch (err) {
      setProblem(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <PageShell title="Upload a record" back={{ to: USER_PATHS.records, label: 'Health records' }}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        {problem && <FormAlert message={problem} />}
        <Card>
          <input ref={fileRef} id="record-file" type="file" accept={UPLOAD_RULES.accept} className="sr-only" aria-label="Choose a file" onChange={(e) => pick(e.target.files?.[0])} />
          <button type="button" onClick={() => fileRef.current?.click()} className={`w-full min-h-[96px] rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1 px-3 text-center ${errors.file ? 'border-error' : 'border-primary/50'}`}>
            <span className="material-symbols-outlined text-primary text-[30px]">upload_file</span>
            <span className="text-[14px] font-semibold text-on-surface">{file ? file.name : 'Choose a PDF, JPG or PNG'}</span>
            <span className="text-[12px] text-on-surface-variant">{file ? formatSize(file.size) : 'Up to 10 MB'}</span>
          </button>
          {errors.file && <p role="alert" className="text-[12px] text-error mt-1">{errors.file}</p>}
          <p className="text-[12px] text-on-surface-variant mt-2 flex items-center gap-1"><span className="material-symbols-outlined text-[14px]">info</span>Stored on this device only (demo). It is not sent to any server.</p>
        </Card>

        <Card>
          <div className="flex flex-col gap-3">
            <SelectField id="rec-member" label="Whose record is this?" icon="person" value={memberId} onChange={setMemberId} error={errors.member}
              options={writable.map((m) => ({ value: m.id, label: memberLabel(m, profile.name) }))} />
            <SelectField id="rec-category" label="Type" icon="folder" value={category} onChange={setCategory}
              options={Object.entries(RECORD_CATEGORIES).map(([v, c]) => ({ value: v, label: c.label.replace(/s$/, '') }))} />
            {category === 'other' && (
              <SelectField id="rec-kind" label="What kind of document?" icon="description" value={kind} onChange={setKind}
                options={Object.entries(OTHER_KINDS).map(([v, l]) => ({ value: v, label: l }))} />
            )}
            <FormField id="rec-title" label="Title" icon="title" value={title} onChange={setTitle} error={errors.title} maxLength={100} />
            <FormField id="rec-date" label="Date on the document" icon="event" type="date" value={date} onChange={setDate} error={errors.date} />
          </div>
        </Card>
        <PrimaryButton type="submit" loading={busy} loadingText="Uploading…">Save record</PrimaryButton>
      </form>
    </PageShell>
  );
};
