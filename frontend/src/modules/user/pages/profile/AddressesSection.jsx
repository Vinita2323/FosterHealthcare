import React, { useState } from 'react';
import { useAuth, useUi } from '../../context/contexts';
import { refreshUserData, useAddresses } from '../../hooks/queries';
import { addressesApi, errorMessage } from '../../services/api';
import { ADDRESS_LABELS } from '../../constants/config';
import { Card, PrimaryButton, TextButton } from '../../components/common/PageShell';
import { FormAlert, FormField, SelectField } from '../../components/auth/FormField';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';

const EMPTY = { label: 'Home', line: '', pincode: '' };

/** Saved addresses: add, edit, delete and choose the default. */
export const AddressesSection = () => {
  const { user } = useAuth();
  const { showToast } = useUi();
  const { data: addresses, error, isLoading, reload } = useAddresses();
  const [editing, setEditing] = useState(null); // null | 'new' | address id
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = () => {
    refreshUserData(user.id, 'addresses');
    refreshUserData(user.id, 'profile');
  };

  const start = (address) => {
    setEditing(address ? address.id : 'new');
    setForm(address ? { label: address.label, line: address.line, pincode: address.pincode } : EMPTY);
    setErrors({});
    setFormError('');
  };

  const save = async (e) => {
    e.preventDefault();
    const next = {};
    if (form.line.trim().length < 8) next.line = 'Enter the house/flat, street and area.';
    if (!/^\d{6}$/.test(form.pincode)) next.pincode = 'Enter a 6-digit pincode.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setFormError('');
    try {
      if (editing === 'new') await addressesApi.create(form);
      else await addressesApi.update(editing, form);
      refresh();
      setEditing(null);
      showToast('Address saved');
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
      showToast(message);
    } catch (err) {
      showToast(errorMessage(err), 'error');
    }
  };

  return (
    <Card title="Saved addresses" action={!editing && (addresses?.length ?? 0) < 10 && <TextButton icon="add" onClick={() => start(null)}>Add address</TextButton>}>
      {isLoading ? (
        <LoadingState label="Loading addresses…" />
      ) : error && !addresses ? (
        <ErrorState error={error} onRetry={reload} title="Couldn't load addresses" />
      ) : (
        <>
          {addresses.length === 0 && !editing && (
            <p className="text-[13px] text-on-surface-variant">No saved addresses yet. Add one to use it for orders and lab collection.</p>
          )}
          <ul className="flex flex-col gap-2">
            {addresses.map((a) => (
              <li key={a.id} className="rounded-xl border border-surface-container p-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[13px] font-bold text-on-surface">{a.label}</span>
                  {a.isDefault && <span className="px-1.5 py-0.5 rounded-md bg-primary/10 text-primary text-[11px] font-semibold">Default</span>}
                </div>
                <p className="text-[13px] text-on-surface-variant mt-0.5">{a.text}</p>
                <div className="flex gap-4 mt-2">
                  <TextButton onClick={() => start(a)}>Edit</TextButton>
                  {!a.isDefault && <TextButton onClick={() => act(() => addressesApi.update(a.id, { isDefault: true }), 'Default address updated')}>Make default</TextButton>}
                  <TextButton danger onClick={() => act(() => addressesApi.remove(a.id), 'Address deleted')}>Delete</TextButton>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {editing && (
        <form onSubmit={save} noValidate className="flex flex-col gap-3 mt-3 pt-3 border-t border-surface-container">
          <h3 className="text-[14px] font-bold text-on-surface">{editing === 'new' ? 'New address' : 'Edit address'}</h3>
          <FormAlert message={formError} />
          <SelectField id="addrLabel" label="Label" icon="label" value={form.label} onChange={(v) => setForm((f) => ({ ...f, label: v || 'Home' }))} options={ADDRESS_LABELS} />
          <FormField id="line" label="House/flat, street, area, city" icon="home" value={form.line} onChange={(v) => { setForm((f) => ({ ...f, line: v })); setErrors((x) => ({ ...x, line: undefined })); }} error={errors.line} maxLength={200} placeholder="Flat 402, Green Glen Layout, Bellandur, Bengaluru" />
          <FormField id="pincode" label="Pincode" icon="pin_drop" value={form.pincode} onChange={(v) => { setForm((f) => ({ ...f, pincode: v.replace(/\D/g, '').slice(0, 6) })); setErrors((x) => ({ ...x, pincode: undefined })); }} error={errors.pincode} inputMode="numeric" maxLength={6} placeholder="560103" />
          <div className="flex gap-2">
            <PrimaryButton type="submit" loading={busy}>Save address</PrimaryButton>
            <PrimaryButton variant="secondary" onClick={() => setEditing(null)}>Cancel</PrimaryButton>
          </div>
        </form>
      )}
    </Card>
  );
};
