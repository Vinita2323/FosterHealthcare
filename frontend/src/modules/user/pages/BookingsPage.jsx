import React, { useState } from 'react';
import { useUi } from '../context/contexts';
import { useAppointments, useLabBookings } from '../hooks/queries';
import { useMemberFilter } from '../hooks/useMemberFilter';
import { MemberFilter } from '../components/common/MemberSwitcher';
import { statusLabel } from '../constants/statuses';
import { ErrorState, LoadingState } from '../components/feedback/StatusViews';

/** Small icon + text line used for booking details. */
const Detail = ({ icon, children, className = '' }) => (
  <div className={`flex items-center gap-1.5 min-w-0 text-[13px] text-on-surface-variant ${className}`}>
    <span className="material-symbols-outlined text-[16px] text-outline shrink-0">{icon}</span>
    <span className="truncate">{children}</span>
  </div>
);

const patientLabel = (patient) => (patient.relation === 'Self' ? 'You' : patient.name);

const EmptyState = ({ icon, text, actionLabel, onAction }) => (
  <div className="md:col-span-2 py-12 px-6 text-center bg-surface-container-lowest rounded-2xl border border-surface-container">
    <span className="material-symbols-outlined text-[36px] text-outline">{icon}</span>
    <p className="text-[15px] font-semibold text-on-surface mt-2">{text}</p>
    <button
      type="button"
      onClick={onAction}
      className="mt-4 h-10 px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-[#005a54] transition-colors"
    >
      {actionLabel}
    </button>
  </div>
);

export const BookingsPage = () => {
  const { joinVideoRoom, goTo, showToast } = useUi();
  const appointmentsQuery = useAppointments();
  const labBookingsQuery = useLabBookings();
  const [memberFilter, setMemberFilter, filterByMember] = useMemberFilter();
  const appointments = filterByMember(appointmentsQuery.data ?? []);
  const labBookings = filterByMember(labBookingsQuery.data ?? []);
  const [selectedSubTab, setSelectedSubTab] = useState('doctors'); // 'doctors' | 'labs'
  const activeQuery = selectedSubTab === 'doctors' ? appointmentsQuery : labBookingsQuery;

  const tabs = [
    { id: 'doctors', label: 'Doctors', icon: 'stethoscope', count: appointments.length },
    { id: 'labs', label: 'Lab Tests', icon: 'biotech', count: labBookings.length }
  ];

  return (
    <div className="flex flex-col w-full px-4 pt-4 pb-28 lg:px-0 lg:pt-8 lg:pb-0">
      {/* Page heading — desktop only (the mobile header already shows "My Bookings") */}
      <div className="hidden lg:block mb-6">
        <h1 className="text-[34px] leading-tight font-bold text-on-surface">My Bookings</h1>
        <p className="text-[15px] text-on-surface-variant mt-1">Track your consultations and lab tests</p>
      </div>

      <div className="mb-3">
        <MemberFilter value={memberFilter} onChange={setMemberFilter} />
      </div>

      {/* Doctors / Lab Tests switch */}
      <div role="tablist" aria-label="Booking type" className="grid grid-cols-2 p-1 rounded-xl bg-surface-container md:max-w-sm">
        {tabs.map((tab) => {
          const active = selectedSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedSubTab(tab.id)}
              className={`h-10 rounded-lg text-sm whitespace-nowrap flex items-center justify-center gap-1.5 transition-all ${
                active ? 'bg-surface-container-lowest text-primary font-bold shadow-sm' : 'text-on-surface-variant font-semibold hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
              {tab.label}
              <span
                className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] leading-5 font-bold ${
                  active ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface-variant'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Booking cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 lg:gap-5 mt-4 lg:mt-6 items-start">
        {activeQuery.error && !activeQuery.data ? (
          <ErrorState error={activeQuery.error} onRetry={activeQuery.reload} title="Couldn't load your bookings" />
        ) : activeQuery.isLoading ? (
          <LoadingState label="Loading your bookings…" />
        ) : selectedSubTab === 'doctors' ? (
          appointments.length === 0 ? (
            <EmptyState
              icon="event_busy"
              text="No consultations booked"
              actionLabel="Find a Doctor"
              onAction={() => goTo('doctors')}
            />
          ) : (
            appointments.map((apt) => {
              const isVideo = apt.mode === 'video';
              return (
                <article
                  key={apt.id}
                  className="bg-surface-container-lowest rounded-2xl p-4 border border-surface-container shadow-sm flex flex-col gap-3"
                >
                  {/* Doctor */}
                  <div className="flex items-center gap-3">
                    <img src={apt.doctor.avatar} alt="" className="w-12 h-12 rounded-xl object-cover shrink-0" />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-[16px] font-bold text-on-surface truncate">{apt.doctor.name}</h3>
                      <p className="text-[13px] text-on-surface-variant truncate">
                        {apt.doctor.specialty} · {apt.doctor.hospital}
                      </p>
                    </div>
                  </div>

                  {/* Status */}
                  <div className="flex items-center gap-2 self-start max-w-full px-2.5 py-1 rounded-lg bg-primary-fixed/60 text-on-primary-fixed text-[12px] font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 animate-pulse" />
                    <span className="truncate">{statusLabel('appointment', apt.status)}</span>
                  </div>

                  {/* Details */}
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                    <Detail icon="schedule">{apt.scheduledTime}</Detail>
                    <Detail icon={isVideo ? 'videocam' : 'apartment'}>{isVideo ? 'Video call' : 'Clinic visit'}</Detail>
                    <Detail icon="person">Patient: {patientLabel(apt.patient)}</Detail>
                    <Detail icon="payments">
                      ₹{apt.fee} · {apt.paymentStatus ? statusLabel('payment', apt.paymentStatus) : 'not paid (test mode)'}
                    </Detail>
                  </div>

                  {/* Actions */}
                  <div className={`grid gap-2 pt-1 ${isVideo ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    <button
                      type="button"
                      onClick={() => showToast('Consultation summaries will be available in a later update', 'info')}
                      className="h-10 rounded-xl bg-surface-container text-on-surface text-sm font-semibold whitespace-nowrap hover:bg-surface-container-high transition-colors"
                    >
                      View summary
                    </button>
                    {isVideo && (
                      <button
                        type="button"
                        onClick={() => joinVideoRoom(apt)}
                        className="h-10 rounded-xl bg-primary text-on-primary text-sm font-semibold whitespace-nowrap flex items-center justify-center gap-1.5 hover:bg-[#005a54] transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]">videocam</span>
                        Join call
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )
        ) : labBookings.length === 0 ? (
          <EmptyState
            icon="science"
            text="No lab tests booked"
            actionLabel="Book a Lab Test"
            onAction={() => goTo('labs')}
          />
        ) : (
          labBookings.map((b) => (
            <article
              key={b.id}
              className="bg-surface-container-lowest rounded-2xl p-4 border border-surface-container shadow-sm flex flex-col gap-3"
            >
              {/* Test */}
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-primary shrink-0">
                  <span className="material-symbols-outlined text-[24px]">biotech</span>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[16px] font-bold text-on-surface leading-snug line-clamp-2">{b.testTitle}</h3>
                  <p className="text-[13px] text-on-surface-variant">₹{b.price} · {b.mode}</p>
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center gap-2 self-start max-w-full px-2.5 py-1 rounded-lg bg-surface-container text-primary text-[12px] font-semibold">
                <span className="material-symbols-outlined text-[14px] shrink-0">home_health</span>
                <span className="truncate">{statusLabel('lab', b.status)}</span>
              </div>

              {/* Details */}
              <div className="flex flex-col gap-1.5">
                <Detail icon="schedule">{b.dateSlot}</Detail>
                <Detail icon="person">Patient: {patientLabel(b.patient)}</Detail>
                {b.address && <Detail icon="location_on">{b.address}</Detail>}
              </div>

              {/* Actions */}
              <button
                type="button"
                onClick={() => showToast('Sample collection tracking will be available in a later update', 'info')}
                className="h-10 mt-1 rounded-xl bg-surface-container text-on-surface text-sm font-semibold whitespace-nowrap flex items-center justify-center gap-1.5 hover:bg-surface-container-high transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">local_shipping</span>
                Track sample pickup
              </button>
            </article>
          ))
        )}
      </div>
    </div>
  );
};
