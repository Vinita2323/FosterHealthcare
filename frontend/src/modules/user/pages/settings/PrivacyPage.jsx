import React, { useState } from 'react';
import { Link } from 'react-router';
import { useAuth, useUi } from '../../context/contexts';
import { refreshUserData, useConsents } from '../../hooks/queries';
import { privacyApi, errorMessage } from '../../services/api';
import { CONSENTS } from '../../constants/config';
import { USER_PATHS } from '../../paths';
import { Card, PageShell, TextButton } from '../../components/common/PageShell';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';

const formatWhen = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : null);

/** /user/settings/privacy — what you agreed to (with date and version), and who can see your records. */
export const PrivacyPage = () => {
  const { user } = useAuth();
  const { showToast } = useUi();
  const { data: consents, error, isLoading, reload } = useConsents();
  const [busyType, setBusyType] = useState(null);

  const change = async (type, granted) => {
    setBusyType(type);
    try {
      await privacyApi.setConsent(type, granted);
      refreshUserData(user.id, 'consents');
      showToast(granted ? 'Consent given' : 'Consent withdrawn', 'info');
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setBusyType(null);
    }
  };

  return (
    <PageShell title="Privacy & consents" subtitle="What you agreed to, and when." back={{ to: USER_PATHS.settings, label: 'Settings' }}>
      <div className="flex flex-col gap-4">
        {isLoading ? (
          <LoadingState label="Loading your consents…" />
        ) : error && !consents ? (
          <ErrorState error={error} onRetry={reload} title="Couldn't load your consents" />
        ) : (
          <ul className="flex flex-col gap-3">
            {consents.map((c) => {
              const info = CONSENTS.find((x) => x.type === c.type);
              const when = formatWhen(c.at);
              return (
                <li key={c.type}>
                  <Card>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-[15px] font-bold text-on-surface">{info.title}</h2>
                        <p className="text-[13px] text-on-surface-variant mt-0.5">{info.text}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded-md text-[12px] font-semibold shrink-0 ${c.granted ? 'bg-emerald-50 text-emerald-700' : 'bg-surface-container text-on-surface-variant'}`}>
                        {c.granted ? 'Agreed' : 'Not agreed'}
                      </span>
                    </div>
                    <p className="text-[12px] text-on-surface-variant mt-2">
                      {when ? `${c.granted ? 'Agreed' : 'Last changed'} on ${when} · version ${c.version}` : 'Never agreed'}
                    </p>
                    <div className="mt-2">
                      {info.required ? (
                        <p className="text-[12px] text-on-surface-variant">Required to use the app. To remove it, request account deletion in Settings.</p>
                      ) : (
                        <TextButton disabled={busyType === c.type} onClick={() => change(c.type, !c.granted)}>
                          {c.granted ? 'Withdraw consent' : 'Give consent'}
                        </TextButton>
                      )}
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}

        <Card title="Records shared with providers">
          <p className="text-[13px] text-on-surface-variant">
            You have not shared any records. When record sharing is available, every active share will be listed here and you will be able to revoke it.
          </p>
        </Card>

        <p className="text-[12px] text-on-surface-variant px-1">
          You can download everything we hold about you, or ask us to delete it, in <Link to={USER_PATHS.settings} className="font-semibold text-primary hover:underline">Settings</Link>.
        </p>
      </div>
    </PageShell>
  );
};
