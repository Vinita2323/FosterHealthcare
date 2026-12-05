import React, { useState, useRef } from 'react';
import { useAuth, usePatient, useUi } from '../context/contexts';
import { refreshUserData, useAddresses, useLabCatalogue } from '../hooks/queries';
import { labsApi, newIdempotencyKey, errorMessage } from '../services/api';
import { ErrorState, LoadingState } from '../components/feedback/StatusViews';
import { SampleDataNotice } from '../components/common/SampleDataNotice';
import { AddressField } from '../components/common/AddressField';

/** "Tomorrow, 07:00 AM - 08:00 AM" -> "Tomorrow, 7:00 – 8:00 AM" */
const shortSlot = (slot) =>
  slot
    .replace(/\b0(\d:)/g, '$1')
    .replace(/(\d:\d\d) (AM|PM) - (\d+:\d\d) \2/, '$1 – $3 $2')
    .replace(' - ', ' – ');

const inr = (value) => `₹${value.toLocaleString('en-IN')}`;

/** Loads the lab catalogue, then shows the page. */
export const LabTestsPage = () => {
  const { data, error, isLoading, reload } = useLabCatalogue();
  if (error && !data) {
    return (
      <div className="px-4 pt-4 pb-28 lg:px-0 lg:pt-8 lg:pb-0">
        <ErrorState error={error} onRetry={reload} title="Couldn't load lab tests" />
      </div>
    );
  }
  if (isLoading || !data) return <LoadingState label="Loading lab tests…" />;
  return <LabTestsContent catalogue={data} />;
};

const LabTestsContent = ({ catalogue }) => {
  const { setIsPrescriptionModalOpen, showToast } = useUi();
  const { user } = useAuth();
  const { profile, family, selectedPatient, setSelectedPatient } = usePatient();
  const { data: savedAddresses = [] } = useAddresses();
  const { package: labFeaturedPackage, tests: individualLabTests, categories: labCategories } = catalogue;

  const [selectedCategory, setSelectedCategory] = useState('full_body');
  const [collectionMode, setCollectionMode] = useState('home'); // 'home' | 'lab'
  const [preferredSlot, setPreferredSlot] = useState('Tomorrow, 07:00 AM - 08:00 AM');
  const [showPatientMenu, setShowPatientMenu] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState(profile.address || '');
  const [bookingInProgress, setBookingInProgress] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [selectedTests, setSelectedTests] = useState({});
  const [showAllIncluded, setShowAllIncluded] = useState(false);

  const logisticsCardRef = useRef(null);
  // One key per booking attempt, so a double tap can't create two bookings.
  const idempotencyKey = useRef(null);
  const resetAttempt = () => {
    idempotencyKey.current = null;
    setBookingError('');
  };

  const toggleTest = (test) => {
    const next = !selectedTests[test.id];
    setSelectedTests((prev) => ({ ...prev, [test.id]: next }));
    showToast(next ? `Added ${test.name}` : `Removed ${test.name}`);
  };

  const scrollToCheckout = () => {
    if (logisticsCardRef.current) {
      logisticsCardRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleBookPackage = async () => {
    if (collectionMode === 'home' && !selectedAddress) {
      setBookingError('Add the address where the sample should be collected.');
      return;
    }
    setBookingInProgress(true);
    setBookingError('');
    idempotencyKey.current ??= newIdempotencyKey();
    try {
      const booking = await labsApi.createBooking({
        packageId: labFeaturedPackage.id,
        memberId: selectedPatient.id,
        dateSlot: preferredSlot,
        mode: collectionMode,
        address: collectionMode === 'home' ? selectedAddress : null,
        idempotencyKey: idempotencyKey.current
      });
      idempotencyKey.current = null;
      refreshUserData(user.id, 'labBookings');
      showToast(`Lab test booked for ${booking.patient.relation === 'Self' ? 'you' : booking.patient.name}`);
    } catch (err) {
      setBookingError(errorMessage(err, 'Could not book this test. Please try again.'));
    } finally {
      setBookingInProgress(false);
    }
  };

  const pkg = labFeaturedPackage;
  const visibleIncludedTests = showAllIncluded ? pkg.testsIncluded : pkg.testsIncluded.slice(0, 4);
  const hiddenCount = pkg.testsIncluded.length - visibleIncludedTests.length;
  const patientName = selectedPatient.relation === 'Self' ? `${user.name} (You)` : selectedPatient.name;

  return (
    <div className="flex flex-col w-full px-4 pt-4 pb-28 lg:px-0 lg:pt-8 lg:pb-0">
      {/* Desktop heading (mobile header already identifies the page) */}
      <div className="hidden lg:block mb-6">
        <h1 className="text-[34px] leading-tight font-bold text-on-surface">Lab Tests</h1>
        <p className="text-[15px] text-on-surface-variant mt-1">Book tests with home sample collection or a lab visit</p>
      </div>

      <SampleDataNotice className="mb-3">
        These tests, prices and labs are sample data for demonstration. Bookings are not sent to any lab.
      </SampleDataNotice>

      {/* Search + trust line */}
      <div className="flex items-center h-12 lg:h-14 bg-surface-container-lowest rounded-xl border border-[#dce4e8] pl-3.5 pr-1.5 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 transition-all">
        <span className="material-symbols-outlined text-[#8a979c] text-[21px] shrink-0 mr-2.5">search</span>
        <input
          aria-label="Search lab tests"
          className="flex-1 min-w-0 bg-transparent text-[15px] text-on-surface placeholder:text-[#9aa6ab] focus:outline-none"
          placeholder="Search tests & packages"
          type="text"
        />
        <button
          type="button"
          aria-label="Upload prescription"
          onClick={() => setIsPrescriptionModalOpen(true)}
          className="h-9 w-9 sm:w-auto sm:px-3 rounded-lg bg-surface-container text-primary flex items-center justify-center gap-1.5 hover:bg-surface-container-high transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[19px]">upload_file</span>
          <span className="hidden sm:inline text-[13px] font-semibold">Upload Rx</span>
        </button>
      </div>

      {/* Category chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 mt-3 lg:mx-0 lg:px-0 lg:flex-wrap lg:overflow-visible" aria-label="Categories">
        {labCategories.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedCategory(cat.id)}
              className={`shrink-0 h-8 px-3 rounded-full text-[13px] whitespace-nowrap flex items-center gap-1.5 transition-all ${
                isSelected
                  ? 'bg-primary text-on-primary font-semibold'
                  : 'bg-surface-container-lowest text-on-surface-variant font-medium border border-[#dce4e8] hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">{cat.icon}</span>
              {cat.label}
            </button>
          );
        })}
      </div>

      <div className="lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start mt-4 lg:mt-8">
        {/* ---------- Left: package + tests ---------- */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-5">
          {/* Featured package */}
          <section className="bg-surface-container-lowest rounded-2xl border border-surface-container p-3.5 lg:p-6">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2 py-0.5 rounded-md bg-primary-fixed/70 text-on-primary-fixed text-[11px] font-bold uppercase tracking-wide">
                Best seller
              </span>
              <span className="px-2 py-0.5 rounded-md bg-error-container text-on-error-container text-[11px] font-bold">
                {pkg.discount}
              </span>
            </div>
            <h2 className="text-[16px] lg:text-xl font-bold text-on-surface leading-snug">{pkg.title}</h2>
            <p className="text-[12px] lg:text-[13px] text-on-surface-variant mt-0.5">
              {pkg.parametersCount} parameters · {pkg.turnaround} · {pkg.fasting.replace(' overnight', '')} fasting
            </p>

            <p className="text-[12px] lg:text-[13px] text-on-surface-variant mt-2 leading-relaxed">
              <span className="font-semibold text-on-surface">Includes </span>
              {visibleIncludedTests.join(', ')}
              {(hiddenCount > 0 || showAllIncluded) && (
                <button
                  type="button"
                  onClick={() => setShowAllIncluded((v) => !v)}
                  className="ml-1 font-semibold text-primary hover:underline"
                >
                  {showAllIncluded ? 'Show less' : `+${hiddenCount} more`}
                </button>
              )}
            </p>

            <div className="flex items-center justify-between gap-3 mt-3 pt-3 border-t border-surface-container">
              <div className="min-w-0 leading-tight">
                <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                  <span className="text-[20px] font-bold text-on-surface">{inr(pkg.price)}</span>
                  <span className="text-[12px] line-through text-outline">{inr(pkg.originalPrice)}</span>
                </div>
                <p className="text-[12px] font-medium text-primary truncate">Free home pickup</p>
              </div>
              <button
                type="button"
                onClick={scrollToCheckout}
                className="shrink-0 h-9 px-4 rounded-lg bg-primary text-on-primary text-[13px] font-semibold whitespace-nowrap hover:bg-[#005a54] transition-colors lg:hidden"
              >
                Book now
              </button>
            </div>
          </section>

          {/* Popular individual tests */}
          <section>
            <div className="flex items-baseline justify-between gap-3 mb-2">
              <h2 className="text-[16px] lg:text-xl font-bold text-on-surface">Popular tests</h2>
              <span className="text-[12px] text-on-surface-variant">{individualLabTests.length} tests</span>
            </div>
            <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2">
              {individualLabTests.map((test) => {
                const isAdded = !!selectedTests[test.id];
                return (
                  <li
                    key={test.id}
                    className="bg-surface-container-lowest rounded-xl border border-surface-container px-3 py-2.5 flex items-center gap-2.5"
                  >
                    <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary shrink-0">
                      <span className="material-symbols-outlined text-[20px]">{test.icon}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-[14px] font-semibold text-on-surface truncate">{test.name}</h3>
                      <p className="text-[12px] text-on-surface-variant truncate">
                        {inr(test.price)} · {test.requirement}
                      </p>
                    </div>
                    <div className="shrink-0">
                      <button
                        type="button"
                        aria-pressed={isAdded}
                        aria-label={`${isAdded ? 'Remove' : 'Add'} ${test.name}`}
                        onClick={() => toggleTest(test)}
                        className={`h-8 px-3 rounded-lg text-[12px] font-semibold flex items-center gap-0.5 transition-colors ${
                          isAdded
                            ? 'bg-primary text-on-primary'
                            : 'border border-primary text-primary hover:bg-primary hover:text-on-primary'
                        }`}
                      >
                        {isAdded && <span className="material-symbols-outlined text-[14px]">check</span>}
                        {isAdded ? 'Added' : 'Add'}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {/* ---------- Right: booking card ---------- */}
        <div ref={logisticsCardRef} className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 mt-5 lg:mt-0 scroll-mt-20">
          <section className="bg-surface-container-lowest rounded-2xl border border-surface-container shadow-sm p-3.5 lg:p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-[16px] font-bold text-on-surface">Book your test</h2>
              <span className="text-[12px] text-on-surface-variant whitespace-nowrap">1 package</span>
            </div>

            {/* Home pickup / Visit lab */}
            <div role="radiogroup" aria-label="Sample collection" className="grid grid-cols-2 gap-1 p-1 mt-2.5 rounded-xl bg-surface-container">
              {[
                { id: 'home', label: 'Home pickup', icon: 'home' },
                { id: 'lab', label: 'Visit lab', icon: 'domain' }
              ].map((opt) => {
                const active = collectionMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      resetAttempt();
                      setCollectionMode(opt.id);
                    }}
                    className={`h-8 rounded-lg text-[13px] whitespace-nowrap flex items-center justify-center gap-1.5 transition-all ${
                      active ? 'bg-surface-container-lowest text-primary font-semibold shadow-sm' : 'text-on-surface-variant font-medium'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[17px]">{opt.icon}</span>
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Details list */}
            <div className="mt-1 divide-y divide-surface-container">
              {collectionMode === 'home' && (
                <div className="py-2.5">
                  <AddressField
                    label="Sample collection address"
                    value={selectedAddress}
                    saved={savedAddresses}
                    onChange={(value) => {
                      resetAttempt();
                      setSelectedAddress(value);
                    }}
                  />
                </div>
              )}

              <div className="flex items-center gap-2.5 py-2.5">
                <span className="material-symbols-outlined text-[19px] text-outline shrink-0" title="Time slot">schedule</span>
                <p className="flex-1 min-w-0 text-[13px] font-medium text-on-surface truncate">{shortSlot(preferredSlot)}</p>
                <button
                  type="button"
                  onClick={() => {
                    resetAttempt();
                    setPreferredSlot((prev) =>
                      prev.includes('07:00') ? 'Tomorrow, 08:30 AM - 09:30 AM' : 'Tomorrow, 07:00 AM - 08:00 AM'
                    );
                  }}
                  className="text-[13px] font-semibold text-primary hover:underline shrink-0"
                >
                  Change
                </button>
              </div>

              <div className="py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[19px] text-outline shrink-0" title="Patient">person</span>
                  <p className="flex-1 min-w-0 text-[13px] font-medium text-on-surface truncate">{patientName}</p>
                  <button
                    type="button"
                    aria-expanded={showPatientMenu}
                    onClick={() => setShowPatientMenu(!showPatientMenu)}
                    className="text-[13px] font-semibold text-primary hover:underline shrink-0"
                  >
                    {showPatientMenu ? 'Close' : 'Change'}
                  </button>
                </div>

                {showPatientMenu && (
                  <div className="mt-2 flex flex-col gap-1 p-1 rounded-xl bg-surface-container-low">
                    {family.map((mem) => (
                      <button
                        key={mem.id}
                        type="button"
                        onClick={() => {
                          resetAttempt();
                          setSelectedPatient(mem);
                          setShowPatientMenu(false);
                        }}
                        className={`px-3 py-2 rounded-lg text-left text-[13px] flex items-center justify-between ${
                          selectedPatient.id === mem.id
                            ? 'bg-surface-container-lowest text-primary font-semibold shadow-sm'
                            : 'text-on-surface hover:bg-surface-container'
                        }`}
                      >
                        <span className="truncate">
                          {mem.relation === 'Self' ? `${user.name} (You)` : mem.name}
                          {mem.age != null && ` · ${mem.age}y`}
                        </span>
                        {selectedPatient.id === mem.id && <span className="material-symbols-outlined text-[16px]">check</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Pay */}
            <button
              type="button"
              disabled={bookingInProgress}
              onClick={handleBookPackage}
              className="w-full h-11 mt-1 rounded-xl bg-primary text-on-primary text-[15px] font-semibold flex items-center justify-center gap-2 whitespace-nowrap hover:bg-[#005a54] transition-colors disabled:opacity-80"
            >
              {bookingInProgress ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
                  Confirming...
                </>
              ) : (
                <>Confirm booking · {inr(pkg.price)}</>
              )}
            </button>
            {bookingError && (
              <p role="alert" className="text-[13px] text-error font-medium mt-2">
                {bookingError}
              </p>
            )}
            <p className="text-[11px] text-center text-on-surface-variant mt-2">
              Test mode: no payment is taken and the booking is not sent to a lab.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
