import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useDoctor } from '../context/DoctorContext';
import { DOCTOR_PATHS } from '../paths';
import { Avatar, Badge, Btn, Card, Chip, Field, Icon, Input, MODES, Modal, Notice, PageHead, STATUS, Textarea } from '../components/ui';

const LANGS = ['English', 'Hindi', 'Marathi', 'Gujarati', 'Tamil', 'Telugu', 'Bengali', 'Malayalam', 'Urdu'];
const MATERIAL = { qualifications: 'Qualifications', specialty: 'Specialisation', regNo: 'Registration number', council: 'Medical council' };

export const ProfilePage = () => {
  const { doctor, approved, saveProfile, logout, resetDemo, say } = useDoctor();
  const nav = useNavigate();
  const [edit, setEdit] = useState(false);
  const [p, setP] = useState(doctor.profile);
  const [confirm, setConfirm] = useState(false);
  const st = STATUS[doctor.status];
  const changed = Object.keys(MATERIAL).filter((k) => String(p[k] ?? '') !== String(doctor.profile[k] ?? ''));
  const set = (k, v) => setP({ ...p, [k]: v });
  const toggle = (k, v) => set(k, p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v]);

  const save = () => {
    if (!p.modes.length || !p.languages.length) return say('Pick at least one language and one consultation mode.', 'err');
    if (changed.length && approved) return setConfirm(true);
    commit();
  };
  const commit = () => { const r = saveProfile(p); setConfirm(false); setEdit(false); say(r.rereview ? 'Saved. Your profile is back in review.' : 'Profile saved'); };

  return (
    <div className="max-w-3xl">
      <PageHead title="Profile" action={!edit ? <Btn variant="soft" icon="edit" onClick={() => { setP(doctor.profile); setEdit(true); }}>Edit</Btn> : null} />
      <Card>
        <div className="flex items-center gap-3">
          <Avatar name={doctor.name || 'Doctor'} size={56} />
          <div className="min-w-0 flex-1"><p className="text-[16px] font-bold text-slate-900 truncate">{doctor.name}</p><p className="text-[12.5px] text-slate-500 truncate">{doctor.profile.qualifications}{doctor.profile.specialty ? ` · ${doctor.profile.specialty}` : ''}</p></div>
          <Badge tone={st.tone} icon={st.icon}>{approved ? 'Verified' : st.label}</Badge>
        </div>
        {!approved && <p className="mt-2.5 text-[12.5px] text-slate-500">Your registration has not been verified yet. <Link to={DOCTOR_PATHS.status} className="font-semibold text-brand-600 hover:underline">View status</Link></p>}
      </Card>

      {!edit ? (
        <div className="mt-4 grid gap-4">
          <Card title="Professional details">
            <dl className="grid sm:grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
              {[['Specialisation', doctor.profile.specialty], ['Experience', `${doctor.profile.experience} years`], ['Registration', `${doctor.profile.regNo} · ${doctor.profile.council}`], ['Clinic / hospital', doctor.profile.hospital], ['Languages', doctor.profile.languages.join(', ')], ['Consultation fee', `₹${doctor.profile.fee}`]].map(([k, v]) => (
                <div key={k} className="min-w-0"><dt className="text-[12px] font-medium text-slate-500">{k}</dt><dd className="text-slate-800 break-words">{v || '—'}</dd></div>))}
              <div><dt className="text-[12px] font-medium text-slate-500">Modes</dt><dd className="flex gap-1.5 mt-0.5 flex-wrap">{doctor.profile.modes.map((m) => <Badge key={m} tone="indigo" icon={MODES[m][1]}>{MODES[m][0]}</Badge>)}</dd></div>
            </dl>
            {doctor.profile.bio && <p className="mt-4 text-[13px] text-slate-600 leading-relaxed border-t border-slate-100 pt-3">{doctor.profile.bio}</p>}
          </Card>
          <Card title="Account">
            <div className="grid sm:grid-cols-2 gap-2">
              <Btn variant="ghost" icon="logout" onClick={() => { logout(); nav(DOCTOR_PATHS.login); }}>Log out</Btn>
              <Btn variant="dangerSoft" icon="restart_alt" onClick={() => { resetDemo(); nav(DOCTOR_PATHS.login); }}>Reset demo data</Btn>
            </div>
          </Card>
        </div>
      ) : (
        <div className="mt-4 grid gap-4">
          <Notice tone="amber" icon="policy" title="Credentials trigger a re-review">Changing {Object.values(MATERIAL).join(', ').toLowerCase()} sends your profile back for checking and pauses consultations until it is approved again.</Notice>
          <Card>
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2"><Field label="Qualifications" hint="Re-review if changed"><Input value={p.qualifications} onChange={(e) => set('qualifications', e.target.value)} /></Field></div>
              <Field label="Specialisation" hint="Re-review if changed"><Input value={p.specialty} onChange={(e) => set('specialty', e.target.value)} /></Field>
              <Field label="Years of experience"><Input type="number" min="0" value={p.experience} onChange={(e) => set('experience', e.target.value)} /></Field>
              <Field label="Registration number" hint="Re-review if changed"><Input value={p.regNo} onChange={(e) => set('regNo', e.target.value)} /></Field>
              <Field label="Medical council" hint="Re-review if changed"><Input value={p.council} onChange={(e) => set('council', e.target.value)} /></Field>
              <Field label="Clinic / hospital"><Input value={p.hospital} onChange={(e) => set('hospital', e.target.value)} /></Field>
              <Field label="Consultation fee (₹)"><Input type="number" min="0" value={p.fee} onChange={(e) => set('fee', e.target.value)} /></Field>
              <div className="sm:col-span-2"><Field label="Bio"><Textarea value={p.bio} maxLength={300} onChange={(e) => set('bio', e.target.value)} /></Field></div>
              <div><p className="text-[12px] font-semibold text-slate-600 mb-1">Consultation modes</p><div className="flex gap-1.5 flex-wrap">{Object.entries(MODES).map(([k, [l]]) => <Chip key={k} on={p.modes.includes(k)} onClick={() => toggle('modes', k)}>{l}</Chip>)}</div></div>
              <div className="sm:col-span-2"><p className="text-[12px] font-semibold text-slate-600 mb-1">Languages</p><div className="flex gap-1.5 flex-wrap">{LANGS.map((l) => <Chip key={l} on={p.languages.includes(l)} onClick={() => toggle('languages', l)}>{l}</Chip>)}</div></div>
            </div>
          </Card>
          <div className="flex gap-2"><Btn variant="ghost" className="flex-1" onClick={() => setEdit(false)}>Cancel</Btn><Btn className="flex-[2]" icon="save" onClick={save}>Save changes</Btn></div>
        </div>
      )}
      <Modal open={confirm} onClose={() => setConfirm(false)} onConfirm={commit} title="Send profile for re-review?" confirmText="Save & send" danger>
        You changed: <b>{changed.map((k) => MATERIAL[k]).join(', ')}</b>. Consultations, slots and prescribing will be paused until it is approved again.
      </Modal>
    </div>
  );
};
