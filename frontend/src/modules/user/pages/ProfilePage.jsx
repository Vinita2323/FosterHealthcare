import React, { useState } from 'react';
import { useAuth, usePatient, useUi } from '../context/contexts';
import { useOrders, useProfileActivity } from '../hooks/queries';
import { UserAvatar } from '../../../components/common/UserAvatar';
import { useBodyScrollLock } from '../../../hooks/useBodyScrollLock';
import { getInitials } from '../../../utils/initials';
import { Link } from 'react-router';
import { USER_PATHS } from '../paths';
import { isViewOnly, memberDetails } from '../utils/family';
import { formatOrderDay } from '../utils/orders';
import { SampleTag } from '../components/common/SampleDataNotice';

const ABHA_INFO_URL = 'https://abha.abdm.gov.in/';

export const ProfilePage = () => {
  const { openEmergency, showToast } = useUi();
  const { logout } = useAuth();
  const { profile: user, family, selectedPatient, setSelectedPatient } = usePatient();
  const { data: orders = [] } = useOrders();
  const { data: activity = [] } = useProfileActivity();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  useBodyScrollLock(showLogoutConfirm);

  const vitals = user.vitals
    ? [
        { label: 'Heart rate', value: `${user.vitals.restingBpm}`, unit: 'bpm', icon: 'favorite', tone: 'text-red-500 bg-red-500/10', fill: true },
        { label: 'Blood pressure', value: user.vitals.bp.replace(' mmHg', ''), unit: 'mmHg', icon: 'monitor_heart', tone: 'text-sky-600 bg-sky-500/10' },
        { label: 'SpO₂', value: user.vitals.spo2, unit: '', icon: 'air', tone: 'text-emerald-600 bg-emerald-500/10' },
        { label: 'Sleep', value: user.vitals.sleep, unit: '', icon: 'bedtime', tone: 'text-indigo-600 bg-indigo-500/10' }
      ]
    : [];

  const cardClass = 'bg-white rounded-lg border border-[#cfd8e3]';
  const sectionTitle = 'text-[14px] lg:text-base font-bold text-on-surface';

  return (
    <div className="flex flex-col w-full px-margin pt-3 pb-28 lg:px-0 lg:pt-8 lg:pb-0">
      {/* Desktop heading (mobile header already shows "My Profile") */}
      <div className="hidden lg:block mb-6">
        <h1 className="text-[28px] leading-tight font-bold text-on-surface">My Profile</h1>
        <p className="text-[14px] text-on-surface-variant mt-1">Your details, health ID and family members</p>
      </div>

      <div className="flex flex-col gap-2.5 lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start">
        {/* ---------- Left column ---------- */}
        <div className="flex flex-col gap-2.5 lg:col-span-5 lg:sticky lg:top-24">
          {/* User */}
          <section className={`${cardClass} p-2.5 flex items-center gap-3`}>
            <div className="relative shrink-0">
              <UserAvatar user={user} className="w-11 h-11 text-base ring-2 ring-[#cfe0f7]" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-[14px] font-bold text-on-surface truncate">{user.name}</h2>
              <p className="text-[11px] text-on-surface-variant truncate">{user.phone}</p>
              <p className="text-[11px] text-on-surface-variant truncate">{user.email}</p>
            </div>
            <Link
              to={USER_PATHS.profileEdit}
              aria-label="Edit profile"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#0a5fc0] hover:bg-[#eaf2fd] shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]">edit</span>
            </Link>
          </section>

          {/* ABHA health ID — not connected to ABDM, so never shown as linked or verified */}
          <section className="rounded-lg bg-gradient-to-br from-[#0a3d7a] to-[#0a5fc0] text-white p-3 lg:p-4 relative overflow-hidden">
            <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-white/5 pointer-events-none" />
            <div className="relative flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="material-symbols-outlined text-[18px] text-[#bfe3ff]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  health_and_safety
                </span>
                <span className="text-[12px] font-semibold uppercase tracking-wide truncate">ABHA Health ID</span>
              </div>
              {user.isSampleData && user.abhaNumber && (
                <span className="px-1.5 py-0.5 rounded-md bg-white/15 text-[10px] font-semibold uppercase tracking-wide">Sample</span>
              )}
            </div>

            {user.abhaNumber ? (
              <div className="relative mt-2">
                <p className="text-[17px] font-mono font-bold tracking-wider">{user.abhaNumber}</p>
                <p className="text-[11px] text-white/75">Entered by you – not verified</p>
              </div>
            ) : (
              <div className="relative mt-2">
                <p className="text-[16px] font-bold">Not linked</p>
                <p className="text-[11px] text-white/75">You haven&apos;t added an ABHA number.</p>
              </div>
            )}

            <Link to={USER_PATHS.profileEdit} className="relative inline-flex mt-1.5 text-[12px] font-semibold text-[#bfe3ff] hover:underline">{user.abhaNumber ? 'Change ABHA entry' : 'Enter ABHA number or address'}</Link>
            <div className="relative flex items-center justify-between gap-2 mt-2 pt-2 border-t border-white/15 text-[10px]">
              <span className="text-white/80">Linking ABHA: coming soon</span>
              <a
                href={ABHA_INFO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-0.5 font-semibold text-[#bfe3ff] hover:underline shrink-0"
              >
                About ABHA
                <span className="material-symbols-outlined text-[14px]">open_in_new</span>
              </a>
            </div>
          </section>
        </div>

        {/* ---------- Right column ---------- */}
        <div className="flex flex-col gap-2.5 lg:col-span-7">
          {/* My orders — opens its own page */}
          <Link
            to={USER_PATHS.orders}
            className={`${cardClass} px-3 py-2 flex items-center gap-3 hover:border-[#0a5fc0] transition-colors`}
          >
            <span className="w-9 h-9 rounded-full bg-[#eaf2fd] text-[#0a5fc0] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">package_2</span>
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[14px] font-semibold text-on-surface">My orders</span>
              <span className="block text-[11px] text-on-surface-variant truncate">
                {orders.length === 0
                  ? 'No orders yet'
                  : `${orders.length} ${orders.length === 1 ? 'order' : 'orders'} · last on ${formatOrderDay(orders[0].placedAt)}`}
              </span>
            </span>
            <span className="material-symbols-outlined text-[20px] text-outline shrink-0">chevron_right</span>
          </Link>

          {/* Vitals — only shown when the profile has them */}
          {vitals.length > 0 && (
            <section>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <h2 className={`${sectionTitle} flex items-center gap-2`}>
                  Vitals {user.isSampleData && <SampleTag />}
                </h2>
                <span className="text-[11px] text-on-surface-variant truncate">Not a medical record</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 lg:gap-3">
                {vitals.map((v) => (
                  <div key={v.label} className={`${cardClass} p-1.5 lg:p-3 flex flex-col items-center text-center`}>
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center ${v.tone}`}>
                      <span
                        className="material-symbols-outlined text-[16px]"
                        style={v.fill ? { fontVariationSettings: "'FILL' 1" } : undefined}
                      >
                        {v.icon}
                      </span>
                    </span>
                    <p className="text-[13px] lg:text-[16px] font-bold text-on-surface mt-0.5 leading-tight whitespace-nowrap">{v.value}</p>
                    <p className="text-[10px] lg:text-[11px] text-on-surface-variant leading-tight">{v.unit || v.label}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Insurance — only shown when the profile has it */}
          {!user.insurance && (
            <Link to={USER_PATHS.profileEdit} className={`${cardClass} p-2.5 flex items-center gap-3 hover:border-[#0a5fc0] transition-colors`}>
              <span className="w-8 h-8 rounded-full bg-[#eaf6e8] text-[#2f8f2a] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">health_and_safety</span>
              </span>
              <span className="flex-1 text-[13px] font-semibold text-on-surface">Add insurance details</span>
              <span className="material-symbols-outlined text-[20px] text-outline shrink-0">chevron_right</span>
            </Link>
          )}
          {user.insurance && (
            <section className={`${cardClass} p-2.5 flex items-center gap-3`}>
              <span className="w-8 h-8 rounded-full bg-[#eaf6e8] text-[#2f8f2a] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">health_and_safety</span>
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-semibold text-on-surface truncate flex items-center gap-2">
                  {user.insurance.provider} {user.isSampleData && <SampleTag />}
                </p>
                <p className="text-[12px] text-on-surface-variant truncate">
                  {[user.insurance.coverAmount && `${user.insurance.coverAmount} cover`, user.insurance.policyNumber].filter(Boolean).join(' · ')}
                </p>
                <p className="text-[11px] text-on-surface-variant">
                  {user.insurance.enteredByUser ? 'Entered by you – not verified' : 'Not verified with the insurer'}
                </p>
              </div>
            </section>
          )}

          {/* Family */}
          <section>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <h2 className={sectionTitle}>Family members</h2>
              <Link to={USER_PATHS.family} className="text-[12px] font-semibold text-[#0a5fc0] flex items-center gap-0.5 hover:underline">
                Manage
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </Link>
            </div>
            <ul className={`${cardClass} divide-y divide-surface-container overflow-hidden`}>
              {family.map((mem) => {
                const active = selectedPatient.id === mem.id;
                const details = memberDetails(mem) + (isViewOnly(mem) ? ' · View only' : '');
                return (
                  <li key={mem.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedPatient(mem);
                        showToast(isViewOnly(mem) ? `Viewing ${mem.name} (view only)` : `Booking for ${mem.relation === 'Self' ? 'yourself' : mem.name}`);
                      }}
                      className={`w-full px-3 py-2 flex items-center gap-3 text-left transition-colors ${
                        active ? 'bg-[#f4f8fe]' : 'hover:bg-surface-container-low'
                      }`}
                    >
                      <span className="w-7 h-7 rounded-full bg-[#eaf2fd] text-[#0a5fc0] text-[10px] font-bold text-on-surface flex items-center justify-center shrink-0">
                        {getInitials(mem.relation === 'Self' ? user.name : mem.name)}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-[13px] font-medium text-on-surface truncate">
                          {mem.relation === 'Self' ? `${user.name} (You)` : mem.name}
                        </span>
                        <span className="block text-[11px] text-on-surface-variant">{details}</span>
                      </span>
                      {active ? (
                        <span className="material-symbols-outlined text-[18px] text-[#0a5fc0]" style={{ fontVariationSettings: "'FILL' 1" }}>
                          check_circle
                        </span>
                      ) : (
                        <span className="material-symbols-outlined text-[18px] text-outline-variant">radio_button_unchecked</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="text-[11px] text-on-surface-variant mt-1.5 px-1">
              The selected member is used for new bookings.
            </p>
          </section>


          {/* Profile activity — the last few changes made to your details */}
          {activity.length > 0 && (
            <details className={`${cardClass} px-3 py-2.5`}>
              <summary className="text-[13px] font-semibold text-on-surface cursor-pointer">Profile activity</summary>
              <ul className="mt-2 flex flex-col gap-2">
                {activity.slice(0, 8).map((a) => (
                  <li key={a.id} className="text-[12px] text-on-surface-variant">
                    <span className="font-semibold text-on-surface">{a.label}</span>: {a.from} → {a.to}
                    <span className="block text-[11px]">{new Date(a.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}

          {/* Account actions */}
          <ul className={`${cardClass} divide-y divide-surface-container overflow-hidden`}>
            {[
              { to: USER_PATHS.records, icon: 'folder_open', label: 'Health records' },
              { to: USER_PATHS.recordShares, icon: 'share', label: 'Shared access' },
              { to: USER_PATHS.payments, icon: 'receipt_long', label: 'Payments & receipts' },
              { to: USER_PATHS.notifications, icon: 'notifications', label: 'Notifications' },
              { to: USER_PATHS.emergencyContacts, icon: 'contact_phone', label: 'Emergency contacts' },
              { to: USER_PATHS.settings, icon: 'settings', label: 'Settings & privacy' }
            ].map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="w-full h-10 px-3 flex items-center gap-3 text-left hover:bg-surface-container-low transition-colors">
                  <span className="material-symbols-outlined text-[18px] text-[#0a5fc0]">{item.icon}</span>
                  <span className="flex-1 text-[13px] font-semibold text-on-surface">{item.label}</span>
                  <span className="material-symbols-outlined text-[18px] text-outline-variant">chevron_right</span>
                </Link>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={() => openEmergency()}
                className="w-full h-10 px-3 flex items-center gap-3 text-left hover:bg-error-container/40 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px] text-error" style={{ fontVariationSettings: "'FILL' 1" }}>
                  e911_emergency
                </span>
                <span className="flex-1 text-[13px] font-semibold text-error">Emergency SOS</span>
                <span className="material-symbols-outlined text-[18px] text-outline-variant">chevron_right</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(true)}
                className="w-full h-10 px-3 flex items-center gap-3 text-left hover:bg-surface-container-low transition-colors"
              >
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant">logout</span>
                <span className="flex-1 text-[13px] font-semibold text-on-surface">Log Out</span>
                <span className="material-symbols-outlined text-[18px] text-outline-variant">chevron_right</span>
              </button>
            </li>
          </ul>
        </div>
      </div>

      {showLogoutConfirm && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowLogoutConfirm(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-surface-container-lowest rounded-t-3xl sm:rounded-3xl p-6 pb-safe sm:pb-6 shadow-2xl flex flex-col items-center gap-3 text-center"
          >
            <div className="w-14 h-14 rounded-full bg-error-container text-error flex items-center justify-center">
              <span className="material-symbols-outlined text-[28px]">logout</span>
            </div>
            <h3 id="logout-title" className="font-headline-sm text-headline-sm font-bold text-on-surface">
              Log out of Foster Healthcare?
            </h3>
            <p className="text-sm text-on-surface-variant">
              You'll need to log in again to see your bookings, reports and health records.
            </p>
            <div className="w-full grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="h-11 rounded-full bg-surface-container text-on-surface font-semibold text-sm hover:bg-surface-container-high transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={logout}
                className="h-11 rounded-full bg-error text-on-error font-bold text-sm hover:opacity-90 transition-opacity"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
