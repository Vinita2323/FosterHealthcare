import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useDoctor } from '../../hooks/queries';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { Card, PageShell } from '../../components/common/PageShell';
import { SampleDataNotice } from '../../components/common/SampleDataNotice';
import { DoctorAvatar, DoctorBadges, FeeText } from '../../components/doctors/DoctorParts';
import { SlotPicker } from '../../components/doctors/SlotPicker';
import { CONSULT_MODES } from '../../constants/config';
import { USER_PATHS, bookDoctorPath } from '../../paths';
import { inr } from '../../utils/orders';

const Fact = ({ label, children }) => (
  <div className="min-w-0">
    <dt className="text-[11px] uppercase tracking-wide text-on-surface-variant font-semibold">{label}</dt>
    <dd className="text-[14px] text-on-surface mt-0.5 break-words">{children}</dd>
  </div>
);

export const DoctorProfilePage = () => {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const { data: doctor, error, isLoading, reload } = useDoctor(doctorId);
  const [slot, setSlot] = useState(null);
  const [mode, setMode] = useState('');
  const [explain, setExplain] = useState(false);

  if (error && !doctor) {
    return (
      <PageShell title="Doctor" back={{ to: USER_PATHS.doctors, label: 'All doctors' }}>
        <ErrorState error={error} onRetry={reload} title="We couldn't find this doctor" />
      </PageShell>
    );
  }
  if (isLoading || !doctor) return <LoadingState label="Loading doctor…" />;

  const chosenMode = mode || doctor.modes[0];
  const ready = slot?.date && slot?.time;
  const goBook = () => ready && navigate(bookDoctorPath(doctor.id, `?mode=${chosenMode}&date=${slot.date}&time=${encodeURIComponent(slot.time)}`));

  return (
    <PageShell title={doctor.name} back={{ to: USER_PATHS.doctors, label: 'All doctors' }} wide>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-4 lg:gap-6 items-start w-full min-w-0">
        <div className="flex flex-col gap-4 min-w-0">
          <Card>
            <div className="flex gap-3 sm:gap-4">
              <DoctorAvatar doctor={doctor} size={72} />
              <div className="min-w-0 flex-1">
                <h2 className="text-[17px] sm:text-[20px] font-bold text-on-surface break-words">{doctor.name}</h2>
                <p className="text-[14px] text-on-surface-variant">{doctor.qualifications}</p>
                <p className="text-[14px] text-on-surface-variant">{doctor.specialty} · {doctor.experienceYears} years of experience</p>
                <div className="mt-2"><DoctorBadges doctor={doctor} /></div>
              </div>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 mt-4 pt-4 border-t border-surface-container">
              <Fact label="Affiliation">{doctor.hospital}{doctor.area ? `, ${doctor.area}` : ''}{doctor.city ? `, ${doctor.city}` : ''}</Fact>
              <Fact label="Languages">{doctor.languages?.join(', ') || 'Not provided'}</Fact>
              <Fact label="Consultation types">{doctor.modes.map((m) => CONSULT_MODES[m].short).join(' · ')}</Fact>
              <Fact label="Fee"><FeeText doctor={doctor} />{doctor.originalFee ? <span className="text-on-surface-variant line-through ml-2 text-[12px]">{inr(doctor.originalFee)}</span> : null}</Fact>
              <Fact label="Registration number">
                {doctor.registrationNumber ? `${doctor.registrationNumber}${doctor.registrationCouncil ? ` (${doctor.registrationCouncil})` : ''}` : 'Not provided (sample profile)'}
              </Fact>
              <Fact label="Rating">{doctor.rating ? `★ ${doctor.rating} from ${doctor.reviewsCount} reviews` : 'No ratings yet'}</Fact>
            </dl>
            <button type="button" aria-expanded={explain} onClick={() => setExplain(!explain)} className="mt-3 text-[13px] font-semibold text-primary hover:underline flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">help</span>What does verified mean?
            </button>
            {explain && (
              <p className="mt-2 text-[13px] text-on-surface-variant bg-surface-container-low rounded-xl p-3">
                A "Verified" badge means our team has checked this doctor's registration number with their medical council.
                {doctor.verificationStatus === 'verified' ? ' This doctor has been checked.' : ' This is a sample profile that has not been checked, so it carries no badge.'}
              </p>
            )}
          </Card>

          {doctor.sponsored && (
            <Card title="Free consultation">
              <p className="text-[14px] text-on-surface">Free – sponsored by {doctor.sponsored.programme}.</p>
              <p className="text-[13px] text-on-surface-variant mt-1">{doctor.sponsored.conditions}</p>
            </Card>
          )}

          <Card title="About">
            <p className="text-[14px] text-on-surface-variant leading-relaxed">{doctor.about || 'This doctor has not added an introduction yet.'}</p>
          </Card>

          <Card title="Reviews">
            {doctor.reviewsCount > 0 && doctor.reviews?.length ? (
              <ul className="flex flex-col gap-3">
                {doctor.reviews.map((r) => <li key={r.id} className="text-[14px]">{r.text}</li>)}
              </ul>
            ) : (
              <p className="text-[14px] text-on-surface-variant">Individual patient reviews are not available yet. Real reviews will appear here after real consultations.</p>
            )}
          </Card>
          <SampleDataNotice />
        </div>

        <aside className="lg:sticky lg:top-24 flex flex-col gap-3 min-w-0">
          <Card title="Book an appointment">
            {doctor.modes.length > 1 && (
              <div role="radiogroup" aria-label="Consultation type" className="flex gap-2 mb-3">
                {doctor.modes.map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={chosenMode === m}
                    onClick={() => setMode(m)}
                    className={`flex-1 h-10 rounded-xl text-[13px] font-semibold flex items-center justify-center gap-1 border ${chosenMode === m ? 'bg-primary text-on-primary border-primary' : 'border-outline-variant bg-surface-container-lowest'}`}
                  >
                    <span className="material-symbols-outlined text-[16px]">{CONSULT_MODES[m].icon}</span>{CONSULT_MODES[m].short}
                  </button>
                ))}
              </div>
            )}
            <SlotPicker doctorId={doctor.id} value={slot} onChange={setSlot} />
            <button
              type="button"
              disabled={!ready}
              onClick={goBook}
              className="mt-4 w-full h-11 rounded-xl bg-primary text-on-primary text-sm font-semibold disabled:opacity-50 hover:bg-[#005a54]"
            >
              {ready ? `Continue · ${slot.time}` : 'Choose a time to continue'}
            </button>
            <p className="text-[12px] text-on-surface-variant mt-2 text-center">
              {doctor.fee === 0 ? 'No payment needed.' : `You pay ${inr(doctor.fee)} (test payment – no real money).`}
            </p>
          </Card>
          <Link to={USER_PATHS.doctors} className="text-center text-[13px] font-semibold text-primary hover:underline lg:hidden">Back to all doctors</Link>
        </aside>
      </div>
    </PageShell>
  );
};
