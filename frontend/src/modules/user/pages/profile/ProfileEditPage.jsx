import React, { useState } from 'react';
import { useAuth, usePatient, useUi } from '../../context/contexts';
import { refreshUserData } from '../../hooks/queries';
import { profileApi, errorMessage } from '../../services/api';
import { BLOOD_GROUPS, GENDERS, LANGUAGES } from '../../constants/config';
import { USER_PATHS } from '../../paths';
import { isValidDob } from '../../utils/age';
import { toChallenge, maskedPhone } from '../../utils/otp';
import { Card, PageShell, PrimaryButton, TextButton } from '../../components/common/PageShell';
import { FormAlert, FormField, SelectField } from '../../components/auth/FormField';
import { OtpPanel } from '../../components/auth/OtpPanel';
import { AddressesSection } from './AddressesSection';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const todayIso = () => new Date().toISOString().slice(0, 10);

/** Change the mobile number: enter the new number, then confirm with a code sent to it. */
const PhoneChange = () => {
  const { user, updateUser } = useAuth();
  const { showToast } = useUi();
  const [step, setStep] = useState('idle'); // idle | number | code
  const [phoneInput, setPhoneInput] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(null);

  const sendCode = async (e) => {
    e.preventDefault();
    const phone = phoneInput.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setBusy(true);
    try {
      setSent({ phone, challenge: toChallenge(await profileApi.requestPhoneOtp(phone)) });
      setStep('code');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const verify = async (otp) => {
    updateUser(await profileApi.verifyPhone({ phone: sent.phone, otp }));
    refreshUserData(user.id, 'profile');
    setStep('idle');
    setPhoneInput('');
    showToast('Mobile number updated');
  };

  return (
    <Card title="Mobile number" action={step === 'idle' && <TextButton onClick={() => setStep('number')}>Change</TextButton>}>
      <p className="text-[14px] text-on-surface">{user.phone}</p>
      <p className="text-[12px] text-on-surface-variant mt-0.5">Changing your number needs a code sent to the new number.</p>
      {step === 'number' && (
        <form onSubmit={sendCode} noValidate className="flex flex-col gap-3 mt-3">
          <FormField id="newPhone" label="New mobile number" icon="call" type="tel" prefix="+91" value={phoneInput} onChange={(v) => { setPhoneInput(v.replace(/[^\d ]/g, '')); setError(''); }} error={error} inputMode="numeric" maxLength={11} placeholder="98765 43210" autoFocus />
          <div className="flex gap-2">
            <PrimaryButton type="submit" loading={busy} loadingText="Sending...">Send code</PrimaryButton>
            <PrimaryButton variant="secondary" onClick={() => setStep('idle')}>Cancel</PrimaryButton>
          </div>
        </form>
      )}
      {step === 'code' && sent && (
        <div className="mt-3 flex flex-col gap-2">
          <OtpPanel phone={sent.phone} challenge={sent.challenge} onResend={() => profileApi.requestPhoneOtp(sent.phone)} onSubmit={verify} submitLabel={`Confirm ${maskedPhone(sent.phone)}`} />
          <TextButton onClick={() => setStep('idle')}>Cancel</TextButton>
        </div>
      )}
    </Card>
  );
};

/** /user/profile/edit */
export const ProfileEditPage = () => {
  const { user, updateUser } = useAuth();
  const { profile } = usePatient();
  const { showToast } = useUi();

  const [form, setForm] = useState({
    name: profile.name || '',
    dob: profile.dob || '',
    gender: profile.gender || '',
    bloodGroup: profile.bloodGroup || '',
    email: profile.email || '',
    language: profile.language || 'English',
    abhaNumber: user.abhaNumber || '',
    insuranceProvider: profile.insurance?.provider || '',
    insurancePolicy: profile.insurance?.policyNumber || ''
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const setField = (field) => (value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
    setFormError('');
  };

  const validate = () => {
    const next = {};
    const name = form.name.trim();
    if (name.length < 2) next.name = 'Enter your full name.';
    else if (!/^[\p{L} .'-]+$/u.test(name)) next.name = 'Name can only contain letters, spaces, . \' and -';
    if (!isValidDob(form.dob)) next.dob = 'Enter a valid date of birth.';
    if (form.email.trim() && !EMAIL_RE.test(form.email.trim())) next.email = 'Enter a valid email address.';
    const hasProvider = form.insuranceProvider.trim();
    const hasPolicy = form.insurancePolicy.trim();
    if (hasProvider && !hasPolicy) next.insurancePolicy = 'Enter the policy number.';
    if (hasPolicy && !hasProvider) next.insuranceProvider = 'Enter the insurance provider.';
    return next;
  };

  const save = async (e) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length) {
      document.getElementById(Object.keys(next)[0])?.focus();
      return;
    }
    setBusy(true);
    setFormError('');
    try {
      const updated = await profileApi.update({
        name: form.name,
        dob: form.dob,
        gender: form.gender || null,
        bloodGroup: form.bloodGroup || null,
        email: form.email.trim() || null,
        language: form.language,
        abhaNumber: form.abhaNumber.trim() || null,
        insurance: form.insuranceProvider.trim()
          ? { provider: form.insuranceProvider, policyNumber: form.insurancePolicy }
          : null
      });
      updateUser(updated);
      ['profile', 'profileActivity', 'family'].forEach((n) => refreshUserData(user.id, n));
      showToast('Profile saved');
    } catch (err) {
      const fieldMap = { insuranceProvider: 'insuranceProvider', insurancePolicy: 'insurancePolicy' };
      if (err?.field && (err.field in form || fieldMap[err.field])) setErrors({ [err.field]: err.message });
      else setFormError(errorMessage(err, 'Could not save your profile. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageShell title="Edit profile" subtitle="Your details are used for bookings and shown to providers you book with." back={{ to: USER_PATHS.profile, label: 'My profile' }}>
      <div className="flex flex-col gap-4">
        <form onSubmit={save} noValidate className="flex flex-col gap-4">
          <Card title="Personal details">
            <div className="flex flex-col gap-4">
              <FormAlert message={formError} />
              <FormField id="name" label="Full name" icon="badge" value={form.name} onChange={setField('name')} error={errors.name} maxLength={60} autoComplete="name" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField id="dob" label="Date of birth" icon="cake" type="date" value={form.dob} onChange={setField('dob')} error={errors.dob} max={todayIso()} />
                <SelectField id="gender" label="Gender" icon="wc" value={form.gender} onChange={setField('gender')} options={GENDERS} placeholder="Not specified" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <SelectField id="bloodGroup" label="Blood group (optional)" icon="bloodtype" value={form.bloodGroup} onChange={setField('bloodGroup')} options={BLOOD_GROUPS} placeholder="Not specified" />
                <SelectField id="language" label="Preferred language" icon="translate" value={form.language} onChange={setField('language')} options={LANGUAGES} placeholder="English" hint="App text is English only for now." />
              </div>
              <FormField id="email" label="Email (optional)" icon="mail" type="email" value={form.email} onChange={setField('email')} error={errors.email} autoComplete="email" inputMode="email" />
            </div>
          </Card>

          <Card title="ABHA (optional)">
            <div className="flex flex-col gap-4">
              <p className="text-[12px] text-on-surface-variant">Entered by you – not verified. Linking with the official ABDM service is not available yet (it needs official ABDM integration). Leave empty to remove it.</p>
              <FormField id="abhaNumber" label="ABHA number or address" icon="badge" value={form.abhaNumber} onChange={setField('abhaNumber')} error={errors.abhaNumber} maxLength={40} hint="14 digits, or an address like name@abdm" />
            </div>
          </Card>

          <Card title="Insurance">
            <div className="flex flex-col gap-4">
              <p className="text-[12px] text-on-surface-variant">Entered by you – not verified with the insurer. Leave both empty to remove it.</p>
              <FormField id="insuranceProvider" label="Insurance provider" icon="health_and_safety" value={form.insuranceProvider} onChange={setField('insuranceProvider')} error={errors.insuranceProvider} maxLength={80} />
              <FormField id="insurancePolicy" label="Policy number" icon="confirmation_number" value={form.insurancePolicy} onChange={setField('insurancePolicy')} error={errors.insurancePolicy} maxLength={40} />
            </div>
          </Card>

          <div>
            <PrimaryButton type="submit" loading={busy}>Save changes</PrimaryButton>
          </div>
        </form>

        <PhoneChange />
        <AddressesSection />
      </div>
    </PageShell>
  );
};
