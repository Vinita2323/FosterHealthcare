import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth, usePatient, useUi } from '../../context/contexts';
import { refreshUserData } from '../../hooks/queries';
import { familyApi, errorMessage } from '../../services/api';
import { FAMILY_RELATIONS, GENDERS } from '../../constants/config';
import { USER_PATHS } from '../../paths';
import { isValidDob } from '../../utils/age';
import { accessSummary, isViewOnly, memberAge, memberLabel } from '../../utils/family';
import { Card, PageShell, PrimaryButton, TextButton } from '../../components/common/PageShell';
import { FormAlert, FormField, SelectField } from '../../components/auth/FormField';

const todayIso = () => new Date().toISOString().slice(0, 10);
const formatWhen = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—');

const Row = ({ label, children }) => (
  <div className="flex justify-between gap-4 py-1.5 text-[13px]">
    <dt className="text-on-surface-variant">{label}</dt>
    <dd className="text-on-surface font-medium text-right">{children}</dd>
  </div>
);

/** /user/family/:memberId — details, who can view and manage, edit and remove. */
export const FamilyMemberPage = () => {
  const { memberId } = useParams();
  const { user } = useAuth();
  const { profile, family, selectedPatient, setSelectedPatient } = usePatient();
  const { showToast } = useUi();
  const navigate = useNavigate();
  const member = family.find((m) => m.id === memberId);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  if (!member) {
    return (
      <PageShell title="Family member" back={{ to: USER_PATHS.family, label: 'Family members' }}>
        <div className="py-12 px-6 text-center bg-surface-container-lowest rounded-2xl border border-surface-container">
          <span className="material-symbols-outlined text-[36px] text-outline">person_off</span>
          <p className="text-[15px] font-semibold text-on-surface mt-2">Member not found</p>
          <Link to={USER_PATHS.family} className="inline-flex mt-4 h-10 px-5 items-center rounded-xl bg-primary text-on-primary text-sm font-semibold">
            Back to family
          </Link>
        </div>
      </PageShell>
    );
  }

  const isSelf = member.relation === 'Self';
  const access = accessSummary(member);
  const adult = (memberAge(member) ?? 0) >= 18;
  const active = selectedPatient.id === member.id;

  const startEdit = () => {
    setForm({ name: member.name, relation: member.relation, dob: member.dob || '', gender: member.gender || '', manageMode: member.manageMode || 'managed' });
    setErrors({});
    setFormError('');
    setEditing(true);
  };

  const setField = (field) => (value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const save = async (e) => {
    e.preventDefault();
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter their full name.';
    if (!isValidDob(form.dob)) next.dob = 'Enter a valid date of birth.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await familyApi.update(member.id, { ...form, gender: form.gender || null });
      refreshUserData(user.id, 'family');
      setEditing(false);
      showToast('Saved');
    } catch (err) {
      if (err?.field) setErrors({ [err.field]: err.message });
      else setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await familyApi.remove(member.id);
      refreshUserData(user.id, 'family');
      showToast(`${member.name} removed`);
      navigate(USER_PATHS.family, { replace: true });
    } catch (err) {
      showToast(errorMessage(err), 'error');
      setBusy(false);
    }
  };

  return (
    <PageShell title={memberLabel(member, profile.name)} subtitle={member.relation} back={{ to: USER_PATHS.family, label: 'Family members' }}>
      <div className="flex flex-col gap-4">
        <Card
          title="Details"
          action={
            isSelf ? (
              <Link to={USER_PATHS.profileEdit} className="text-[13px] font-semibold text-primary hover:underline">Edit in My profile</Link>
            ) : (
              !editing && <TextButton icon="edit" onClick={startEdit}>Edit</TextButton>
            )
          }
        >
          {editing ? (
            <form onSubmit={save} noValidate className="flex flex-col gap-4">
              <FormAlert message={formError} />
              <FormField id="name" label="Full name" icon="badge" value={form.name} onChange={setField('name')} error={errors.name} maxLength={60} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <SelectField id="relation" label="Relation" icon="group" value={form.relation} onChange={setField('relation')} options={FAMILY_RELATIONS} />
                <SelectField id="gender" label="Gender" icon="wc" value={form.gender} onChange={setField('gender')} options={GENDERS} placeholder="Not specified" />
              </div>
              <FormField id="dob" label="Date of birth" icon="cake" type="date" value={form.dob} onChange={setField('dob')} error={errors.dob} max={todayIso()} />
              <div className="flex gap-2">
                <PrimaryButton type="submit" loading={busy}>Save</PrimaryButton>
                <PrimaryButton variant="secondary" onClick={() => setEditing(false)}>Cancel</PrimaryButton>
              </div>
            </form>
          ) : (
            <dl className="divide-y divide-surface-container">
              <Row label="Name">{isSelf ? profile.name : member.name}</Row>
              <Row label="Relation">{member.relation}</Row>
              <Row label="Age">{memberAge(member) != null ? `${memberAge(member)} years` : '—'}</Row>
              <Row label="Gender">{member.gender || '—'}</Row>
            </dl>
          )}
        </Card>

        <Card title="Who can view and manage">
          <dl className="divide-y divide-surface-container">
            <Row label="Can view">{access.view}</Row>
            <Row label="Can manage">{access.manage}</Row>
          </dl>
          {!isSelf && adult && !editing && (
            <div className="mt-3 pt-3 border-t border-surface-container flex flex-col gap-2">
              <p className="text-[12px] text-on-surface-variant">
                {member.manageMode === 'self'
                  ? 'This adult manages their own account. You can view their information but not book for them.'
                  : 'You manage this profile on their behalf.'}
              </p>
              <div>
                <TextButton
                  onClick={async () => {
                    try {
                      await familyApi.update(member.id, { manageMode: member.manageMode === 'self' ? 'managed' : 'self' });
                      refreshUserData(user.id, 'family');
                      showToast('Updated');
                    } catch (err) {
                      showToast(errorMessage(err), 'error');
                    }
                  }}
                >
                  {member.manageMode === 'self' ? 'I manage this profile on their behalf' : 'Mark as managing their own account'}
                </TextButton>
              </div>
            </div>
          )}
        </Card>

        {!isSelf && member.declarationAt && (
          <Card title="Authority declaration">
            <p className="text-[13px] text-on-surface-variant">“{member.declarationText}”</p>
            <p className="text-[12px] text-on-surface-variant mt-1.5">Confirmed on {formatWhen(member.declarationAt)}</p>
          </Card>
        )}

        <div className="flex flex-wrap gap-2">
          <PrimaryButton
            variant={active ? 'secondary' : 'primary'}
            disabled={active}
            onClick={() => {
              setSelectedPatient(member);
              showToast(isViewOnly(member) ? `Viewing ${member.name} (view only)` : `Booking for ${isSelf ? 'yourself' : member.name}`, 'info');
            }}
          >
            {active ? 'Currently active' : 'Use for bookings'}
          </PrimaryButton>
          {!isSelf && !confirmRemove && (
            <PrimaryButton variant="secondary" onClick={() => setConfirmRemove(true)}>Remove</PrimaryButton>
          )}
        </div>

        {confirmRemove && (
          <Card className="border-error/30">
            <p className="text-[14px] font-semibold text-on-surface">Remove {member.name}?</p>
            <p className="text-[13px] text-on-surface-variant mt-1">Existing bookings and orders for them stay in your history. You can add them again later.</p>
            <div className="flex gap-2 mt-3">
              <PrimaryButton variant="danger" loading={busy} loadingText="Removing..." onClick={remove}>Yes, remove</PrimaryButton>
              <PrimaryButton variant="secondary" onClick={() => setConfirmRemove(false)}>Keep</PrimaryButton>
            </div>
          </Card>
        )}
      </div>
    </PageShell>
  );
};
