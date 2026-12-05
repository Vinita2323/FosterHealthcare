import React, { useState } from 'react';
import { Link } from 'react-router';
import { useAuth, usePatient, useUi } from '../../context/contexts';
import { refreshUserData } from '../../hooks/queries';
import { familyApi, errorMessage } from '../../services/api';
import { FAMILY_RELATIONS, GENDERS } from '../../constants/config';
import { USER_PATHS, familyMemberPath } from '../../paths';
import { ageFromDob, isValidDob } from '../../utils/age';
import { isViewOnly, memberDetails, memberLabel } from '../../utils/family';
import { getInitials } from '../../../../utils/initials';
import { Card, PageShell, PrimaryButton } from '../../components/common/PageShell';
import { CheckField, FormAlert, FormField, SelectField } from '../../components/auth/FormField';

const DECLARATION =
  'I am the parent or legal guardian, or I have this person’s permission, to manage their health information.';
const EMPTY = { name: '', relation: '', dob: '', gender: '', manageMode: 'managed', declaration: false };
const todayIso = () => new Date().toISOString().slice(0, 10);

/** The declaration is shown first; the rest of the form follows. */
const AddMemberForm = ({ onDone }) => {
  const { user } = useAuth();
  const { showToast } = useUi();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const setField = (field) => (value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
    setFormError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.declaration) next.declaration = 'Please confirm this before adding someone.';
    if (form.name.trim().length < 2) next.name = 'Enter their full name.';
    if (!form.relation) next.relation = 'Choose the relation.';
    if (!isValidDob(form.dob)) next.dob = 'Enter a valid date of birth.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await familyApi.create({ ...form, gender: form.gender || null });
      refreshUserData(user.id, 'family');
      showToast(`${form.name.trim().split(' ')[0]} added`);
      onDone();
    } catch (err) {
      if (err?.field) setErrors({ [err.field]: err.message });
      else setFormError(errorMessage(err));
      setBusy(false);
    }
  };

  const adult = isValidDob(form.dob) && ageFromDob(form.dob) >= 18;

  return (
    <Card title="Add a family member">
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <FormAlert message={formError} />
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
          <CheckField id="declaration" checked={form.declaration} onChange={setField('declaration')} error={errors.declaration}>
            <strong className="text-on-surface">Declaration.</strong> {DECLARATION}
          </CheckField>
        </div>
        <FormField id="name" label="Full name" icon="badge" value={form.name} onChange={setField('name')} error={errors.name} maxLength={60} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SelectField id="relation" label="Relation" icon="group" value={form.relation} onChange={setField('relation')} options={FAMILY_RELATIONS} error={errors.relation} />
          <SelectField id="gender" label="Gender (optional)" icon="wc" value={form.gender} onChange={setField('gender')} options={GENDERS} placeholder="Not specified" />
        </div>
        <FormField id="dob" label="Date of birth" icon="cake" type="date" value={form.dob} onChange={setField('dob')} error={errors.dob} max={todayIso()} />
        {adult && (
          <fieldset className="flex flex-col gap-2">
            <legend className="text-[13px] font-semibold text-on-surface-variant mb-1">Who manages this profile?</legend>
            {[
              ['managed', 'I manage on their behalf', 'You can book and order for them.'],
              ['self', 'They manage their own account', 'You can only view their information.']
            ].map(([value, title, hint]) => (
              <label key={value} className="flex items-start gap-2.5 cursor-pointer">
                <input type="radio" name="manageMode" checked={form.manageMode === value} onChange={() => setField('manageMode')(value)} className="mt-1 accent-[#006861]" />
                <span className="text-sm">
                  <span className="font-semibold text-on-surface block">{title}</span>
                  <span className="text-xs text-on-surface-variant">{hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
        )}
        <div className="flex gap-2">
          <PrimaryButton type="submit" loading={busy} loadingText="Adding...">Add member</PrimaryButton>
          <PrimaryButton variant="secondary" onClick={onDone}>Cancel</PrimaryButton>
        </div>
      </form>
    </Card>
  );
};

/** /user/family */
export const FamilyPage = () => {
  const { profile, family, selectedPatient, setSelectedPatient } = usePatient();
  const { showToast } = useUi();
  const [adding, setAdding] = useState(false);

  return (
    <PageShell title="Family members" subtitle="Book and order for the people you look after." back={{ to: USER_PATHS.profile, label: 'My profile' }}>
      <div className="flex flex-col gap-4">
        <ul className="bg-surface-container-lowest rounded-2xl border border-surface-container divide-y divide-surface-container overflow-hidden">
          {family.map((m) => {
            const active = selectedPatient.id === m.id;
            return (
              <li key={m.id} className="flex items-center">
                <Link to={familyMemberPath(m.id)} className="flex-1 min-w-0 px-3 py-3 flex items-center gap-3 hover:bg-surface-container-low transition-colors">
                  <span className="w-9 h-9 rounded-full bg-surface-container text-[12px] font-bold text-on-surface flex items-center justify-center shrink-0">
                    {getInitials(m.relation === 'Self' ? profile.name : m.name)}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[14px] font-semibold text-on-surface truncate">{memberLabel(m, profile.name)}</span>
                    <span className="block text-[12px] text-on-surface-variant">
                      {memberDetails(m)}
                      {isViewOnly(m) ? ' · View only' : ''}
                    </span>
                  </span>
                </Link>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedPatient(m);
                    showToast(isViewOnly(m) ? `Viewing ${m.name} (view only)` : `Booking for ${m.relation === 'Self' ? 'yourself' : m.name}`, 'info');
                  }}
                  className={`mr-3 h-8 px-3 rounded-full text-[12px] font-semibold shrink-0 ${active ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface hover:bg-surface-container-high'}`}
                >
                  {active ? 'Active' : 'Use'}
                </button>
              </li>
            );
          })}
        </ul>

        {adding ? (
          <AddMemberForm onDone={() => setAdding(false)} />
        ) : (
          <div>
            <PrimaryButton onClick={() => setAdding(true)}>
              <span className="material-symbols-outlined text-[18px]">person_add</span>
              Add family member
            </PrimaryButton>
          </div>
        )}
        <p className="text-[12px] text-on-surface-variant px-1">
          Bookings, lab tests and orders are saved under the person they are for, and each list can be filtered by member.
        </p>
      </div>
    </PageShell>
  );
};
