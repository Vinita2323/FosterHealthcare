import React, { useState } from 'react';
import { Link } from 'react-router';
import { useAuth, usePatient, useUi } from '../../context/contexts';
import { refreshUserData, useAccountStatus } from '../../hooks/queries';
import { privacyApi, profileApi, errorMessage } from '../../services/api';
import { LANGUAGES } from '../../constants/config';
import { USER_PATHS } from '../../paths';
import { Card, PageShell, PrimaryButton, TextButton } from '../../components/common/PageShell';
import { SelectField } from '../../components/auth/FormField';

const LinkRow = ({ to, icon, title, hint }) => (
  <Link to={to} className="flex items-center gap-3 px-3 py-3 hover:bg-surface-container-low transition-colors">
    <span className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
      <span className="material-symbols-outlined text-[20px]">{icon}</span>
    </span>
    <span className="flex-1 min-w-0">
      <span className="block text-[14px] font-semibold text-on-surface">{title}</span>
      <span className="block text-[12px] text-on-surface-variant">{hint}</span>
    </span>
    <span className="material-symbols-outlined text-[20px] text-outline-variant">chevron_right</span>
  </Link>
);

/** /user/settings */
export const SettingsPage = () => {
  const { user, logout, updateUser } = useAuth();
  const { profile } = usePatient();
  const { showToast } = useUi();
  const { data: account, reload } = useAccountStatus();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const changeLanguage = async (language) => {
    try {
      updateUser(await profileApi.update({ language: language || 'English' }));
      refreshUserData(user.id, 'profile');
      showToast('Language preference saved');
    } catch (err) {
      showToast(errorMessage(err), 'error');
    }
  };

  const deletion = async (fn, message) => {
    setBusy(true);
    try {
      await fn();
      reload();
      setConfirmDelete(false);
      showToast(message, 'info');
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const requestedAt = account?.deletionRequestedAt;

  return (
    <PageShell title="Settings" subtitle="Language, notifications and privacy." back={{ to: USER_PATHS.profile, label: 'My profile' }}>
      <div className="flex flex-col gap-4">
        <Card title="Language">
          <SelectField id="language" label="Preferred language" icon="translate" value={profile.language || 'English'} onChange={changeLanguage} options={LANGUAGES} placeholder="English" hint="Your choice is saved. App text is English only for now." />
        </Card>

        <ul className="bg-surface-container-lowest rounded-2xl border border-surface-container divide-y divide-surface-container overflow-hidden">
          <li><LinkRow to={USER_PATHS.settingsNotifications} icon="notifications" title="Notifications" hint="Choose what you hear about and how" /></li>
          <li><LinkRow to={USER_PATHS.settingsPrivacy} icon="shield_lock" title="Privacy & consents" hint="What you agreed to, and who can see your records" /></li>
          <li><LinkRow to={USER_PATHS.emergencyContacts} icon="contact_phone" title="Emergency contacts" hint="People shown first on the SOS screen" /></li>
          <li><LinkRow to={USER_PATHS.family} icon="family_restroom" title="Family members" hint="Manage who you book for" /></li>
        </ul>

        <Card title="Delete account">
          {requestedAt ? (
            <>
              <p className="text-[13px] text-on-surface">
                Deletion requested on {new Date(requestedAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}. Nothing has been deleted yet in this prototype.
              </p>
              <div className="mt-2">
                <TextButton onClick={() => deletion(privacyApi.cancelDeletion, 'Deletion request cancelled')}>Cancel the request</TextButton>
              </div>
            </>
          ) : confirmDelete ? (
            <>
              <p className="text-[13px] text-on-surface-variant">
                This sends a request to delete your account and the health information stored with it. Some records may have to be kept for legal reasons. You can cancel until the request is processed.
              </p>
              <div className="flex gap-2 mt-3">
                <PrimaryButton variant="danger" loading={busy} loadingText="Sending..." onClick={() => deletion(privacyApi.requestDeletion, 'Deletion request sent')}>Request deletion</PrimaryButton>
                <PrimaryButton variant="secondary" onClick={() => setConfirmDelete(false)}>Keep my account</PrimaryButton>
              </div>
            </>
          ) : (
            <>
              <p className="text-[13px] text-on-surface-variant">Ask us to delete your account and stored health information.</p>
              <div className="mt-2">
                <TextButton danger onClick={() => setConfirmDelete(true)}>Request account deletion</TextButton>
              </div>
            </>
          )}
        </Card>

        <div>
          <PrimaryButton variant="secondary" onClick={logout}>
            <span className="material-symbols-outlined text-[18px]">logout</span>
            Log out
          </PrimaryButton>
        </div>
      </div>
    </PageShell>
  );
};
