import React, { useState } from 'react';
import { useAuth, useUi } from '../../context/contexts';
import { refreshUserData, useEmergencyContacts } from '../../hooks/queries';
import { emergencyContactsApi, errorMessage } from '../../services/api';
import { MAX_EMERGENCY_CONTACTS } from '../../constants/config';
import { USER_PATHS } from '../../paths';
import { Card, PageShell, PrimaryButton, TextButton } from '../../components/common/PageShell';
import { FormAlert, FormField, SelectField } from '../../components/auth/FormField';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';

const RELATIONS = ['Spouse', 'Parent', 'Child', 'Sibling', 'Friend', 'Neighbour', 'Other'];
const EMPTY = { name: '', relation: '', phone: '' };

/** /user/profile/emergency-contacts — people the SOS screen shows first. Kept apart from the profile card. */
export const EmergencyContactsPage = () => {
  const { user } = useAuth();
  const { showToast } = useUi();
  const { data: contacts, error, isLoading, reload } = useEmergencyContacts();
  const [editing, setEditing] = useState(null); // null | 'new' | contact id
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = () => {
    refreshUserData(user.id, 'emergencyContacts');
    refreshUserData(user.id, 'profile');
  };

  const start = (contact) => {
    setEditing(contact ? contact.id : 'new');
    setForm(contact ? { name: contact.name, relation: contact.relation, phone: contact.phone || '' } : EMPTY);
    setErrors({});
    setFormError('');
  };

  const save = async (e) => {
    e.preventDefault();
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter the name.';
    if (!form.relation) next.relation = 'Choose the relation.';
    if (!/^[6-9]\d{9}$/.test(form.phone.replace(/\D/g, ''))) next.phone = 'Enter a valid 10-digit mobile number.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setFormError('');
    const body = { name: form.name, relation: form.relation, phone: form.phone.replace(/\D/g, '') };
    try {
      if (editing === 'new') await emergencyContactsApi.create(body);
      else await emergencyContactsApi.update(editing, body);
      refresh();
      setEditing(null);
      showToast('Emergency contact saved');
    } catch (err) {
      if (err?.field) setErrors({ [err.field]: err.message });
      else setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const act = async (fn, message) => {
    try {
      await fn();
      refresh();
      if (message) showToast(message);
    } catch (err) {
      showToast(errorMessage(err), 'error');
    }
  };

  const setField = (field) => (value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const full = (contacts?.length ?? 0) >= MAX_EMERGENCY_CONTACTS;

  return (
    <PageShell title="Emergency contacts" subtitle="Shown first on the SOS screen so you can call them quickly." back={{ to: USER_PATHS.profile, label: 'My profile' }}>
      <Card
        title={`Your contacts (${contacts?.length ?? 0}/${MAX_EMERGENCY_CONTACTS})`}
        action={!editing && !full && contacts && <TextButton icon="add" onClick={() => start(null)}>Add contact</TextButton>}
      >
        {isLoading ? (
          <LoadingState label="Loading contacts…" />
        ) : error && !contacts ? (
          <ErrorState error={error} onRetry={reload} title="Couldn't load contacts" />
        ) : (
          <>
            {contacts.length === 0 && !editing && (
              <p className="text-[13px] text-on-surface-variant">No emergency contacts yet. Add someone who should be called first in an emergency.</p>
            )}
            {full && !editing && <p className="text-[12px] text-on-surface-variant mb-2">You&apos;ve reached the limit. Delete a contact to add another.</p>}
            <ol className="flex flex-col gap-2">
              {contacts.map((c, index) => (
                <li key={c.id} className="rounded-xl border border-surface-container p-3 flex items-start gap-3">
                  <span className="w-7 h-7 rounded-full bg-primary/10 text-primary text-[13px] font-bold flex items-center justify-center shrink-0" aria-label={`Priority ${index + 1}`}>
                    {index + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-semibold text-on-surface truncate">{c.name}</p>
                    <p className="text-[12px] text-on-surface-variant">
                      {c.relation} · {c.phone ? `+91 ${c.phone}` : 'No number saved'}
                    </p>
                    <div className="flex gap-4 mt-1.5">
                      <TextButton onClick={() => start(c)}>{c.phone ? 'Edit' : 'Add number'}</TextButton>
                      <TextButton danger onClick={() => act(() => emergencyContactsApi.remove(c.id), 'Contact removed')}>Delete</TextButton>
                    </div>
                  </div>
                  <div className="flex flex-col shrink-0">
                    <button type="button" aria-label={`Move ${c.name} up`} disabled={index === 0} onClick={() => act(() => emergencyContactsApi.update(c.id, { priority: index }))} className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container disabled:opacity-30">
                      <span className="material-symbols-outlined text-[18px]">arrow_upward</span>
                    </button>
                    <button type="button" aria-label={`Move ${c.name} down`} disabled={index === contacts.length - 1} onClick={() => act(() => emergencyContactsApi.update(c.id, { priority: index + 2 }))} className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container disabled:opacity-30">
                      <span className="material-symbols-outlined text-[18px]">arrow_downward</span>
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}

        {editing && (
          <form onSubmit={save} noValidate className="flex flex-col gap-3 mt-3 pt-3 border-t border-surface-container">
            <h3 className="text-[14px] font-bold text-on-surface">{editing === 'new' ? 'New contact' : 'Edit contact'}</h3>
            <FormAlert message={formError} />
            <FormField id="name" label="Name" icon="person" value={form.name} onChange={setField('name')} error={errors.name} maxLength={60} autoFocus />
            <SelectField id="relation" label="Relation" icon="group" value={form.relation} onChange={setField('relation')} options={RELATIONS} error={errors.relation} />
            <FormField id="phone" label="Mobile number" icon="call" type="tel" prefix="+91" value={form.phone} onChange={(v) => setField('phone')(v.replace(/[^\d ]/g, ''))} error={errors.phone} inputMode="numeric" maxLength={11} placeholder="98765 43210" />
            <div className="flex gap-2">
              <PrimaryButton type="submit" loading={busy}>Save contact</PrimaryButton>
              <PrimaryButton variant="secondary" onClick={() => setEditing(null)}>Cancel</PrimaryButton>
            </div>
          </form>
        )}
      </Card>
      <p className="text-[12px] text-on-surface-variant mt-3 px-1">
        Contacts appear on the Emergency screen for quick calls. You can also choose to send them an alert, and nothing is sent unless you press Send.
      </p>
    </PageShell>
  );
};
