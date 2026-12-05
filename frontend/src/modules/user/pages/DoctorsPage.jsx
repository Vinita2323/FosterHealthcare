import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useUi } from '../context/contexts';
import { useDoctors, useSpecialties } from '../hooks/queries';
import { ErrorState, LoadingState } from '../components/feedback/StatusViews';
import { SampleDataNotice } from '../components/common/SampleDataNotice';

const SORTS = {
  rating: { label: 'Top rated', fn: (a, b) => b.rating - a.rating },
  fee: { label: 'Lowest fee', fn: (a, b) => a.fee - b.fee },
  experience: { label: 'Most experienced', fn: (a, b) => b.experienceYears - a.experienceYears }
};

const AVAILABILITY = [
  { id: 'today', label: 'Today', icon: 'bolt', test: (d) => d.availableToday },
  { id: 'video', label: 'Video', icon: 'videocam', test: (d) => d.modes.includes('video') },
  { id: 'clinic', label: 'In-clinic', icon: 'apartment', test: (d) => d.modes.includes('clinic') }
];

/** "Today at 5:00 PM (Video Consultation)" -> "Today, 5:00 PM" */
const shortSlot = (slot) => slot.replace(/\s*\(.*\)\s*$/, '').replace(' at ', ', ');

const inr = (value) => `₹${value.toLocaleString('en-IN')}`;

const chipClass = (active) =>
  `shrink-0 h-8 px-3 rounded-full text-[13px] whitespace-nowrap flex items-center gap-1 transition-colors ${
    active
      ? 'bg-primary text-on-primary font-semibold'
      : 'bg-surface-container-lowest text-on-surface-variant font-medium border border-[#dce4e8] hover:bg-surface-container'
  }`;

export const DoctorsPage = () => {
  const { openDoctorBooking, showToast } = useUi();
  const doctorsQuery = useDoctors();
  const specialtiesQuery = useSpecialties();
  const doctorsData = doctorsQuery.data;
  const doctorSpecialties = specialtiesQuery.data ?? [{ id: 'all', label: 'All', icon: 'medical_services' }];
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');
  const [availability, setAvailability] = useState(null); // 'today' | 'video' | 'clinic' | null
  const [sortBy, setSortBy] = useState('rating');
  const [favorites, setFavorites] = useState({});

  // Selected specialty lives in the URL (?specialty=cardio) so it can be linked and survives refresh.
  const specialty = doctorSpecialties.some((s) => s.id === searchParams.get('specialty'))
    ? searchParams.get('specialty')
    : 'all';

  const setSpecialty = (id) => {
    const next = new URLSearchParams(searchParams);
    if (id === 'all') next.delete('specialty');
    else next.set('specialty', id);
    setSearchParams(next, { replace: true });
  };

  const toggleFav = (doc) => {
    const next = !favorites[doc.id];
    setFavorites((prev) => ({ ...prev, [doc.id]: next }));
    showToast(next ? `${doc.name} saved` : `${doc.name} removed from saved`);
  };

  const doctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const avail = AVAILABILITY.find((a) => a.id === availability);
    return (doctorsData ?? [])
      .filter((d) => specialty === 'all' || d.specialtyId === specialty)
      .filter((d) => !avail || avail.test(d))
      .filter(
        (d) =>
          !q ||
          [d.name, d.specialty, d.hospital, d.qualifications, ...d.languages].some((f) => f.toLowerCase().includes(q))
      )
      .sort(SORTS[sortBy].fn);
  }, [doctorsData, specialty, availability, searchQuery, sortBy]);

  const hasFilters = specialty !== 'all' || availability || searchQuery.trim();
  const resetFilters = () => {
    setSpecialty('all');
    setAvailability(null);
    setSearchQuery('');
  };

  return (
    <div className="flex flex-col w-full px-4 pt-4 pb-28 lg:px-0 lg:pt-8 lg:pb-0">
      {/* Desktop heading (mobile header already shows "Find Doctors") */}
      <div className="hidden lg:block mb-6">
        <h1 className="text-[34px] leading-tight font-bold text-on-surface">Find Doctors</h1>
        <p className="text-[15px] text-on-surface-variant mt-1">Specialists for video or in-clinic consultations</p>
      </div>

      <SampleDataNotice className="mb-3">
        These doctors are sample data for demonstration — not real practitioners. Bookings are not sent to anyone.
      </SampleDataNotice>

      {/* Search */}
      <div className="flex items-center h-12 lg:h-14 bg-surface-container-lowest rounded-xl border border-[#dce4e8] px-3.5 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 transition-all">
        <span className="material-symbols-outlined text-[#8a979c] text-[21px] shrink-0 mr-2.5">search</span>
        <input
          aria-label="Search doctors"
          className="flex-1 min-w-0 bg-transparent text-[15px] text-on-surface placeholder:text-[#9aa6ab] focus:outline-none"
          placeholder="Search doctor, specialty, hospital"
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        {searchQuery && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setSearchQuery('')}
            className="w-8 h-8 rounded-full flex items-center justify-center text-outline hover:bg-surface-container shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        )}
      </div>

      {/* Specialty chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 mt-3 lg:mx-0 lg:px-0 lg:flex-wrap lg:overflow-visible" aria-label="Specialty">
        {doctorSpecialties.map((spec) => (
          <button
            key={spec.id}
            type="button"
            aria-pressed={specialty === spec.id}
            onClick={() => setSpecialty(spec.id)}
            className={chipClass(specialty === spec.id)}
          >
            {spec.label}
          </button>
        ))}
      </div>

      {/* Availability + sort */}
      <div className="flex items-center gap-2 mt-2">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar flex-1 min-w-0" aria-label="Availability">
          {AVAILABILITY.map((a) => {
            const active = availability === a.id;
            return (
              <button
                key={a.id}
                type="button"
                aria-pressed={active}
                onClick={() => setAvailability(active ? null : a.id)}
                className={chipClass(active)}
              >
                <span className="material-symbols-outlined text-[15px]">{a.icon}</span>
                {a.label}
              </button>
            );
          })}
        </div>
        <label className="relative shrink-0">
          <span className="sr-only">Sort doctors</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-8 pl-2.5 pr-7 rounded-full appearance-none bg-surface-container-lowest border border-[#dce4e8] text-[13px] font-medium text-on-surface focus:outline-none focus:border-primary"
          >
            {Object.entries(SORTS).map(([id, s]) => (
              <option key={id} value={id}>
                {s.label}
              </option>
            ))}
          </select>
          <span className="material-symbols-outlined text-[16px] text-on-surface-variant absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
            expand_more
          </span>
        </label>
      </div>

      {/* Result count */}
      <div className="flex items-center justify-between mt-4 mb-2">
        <p className="text-[13px] text-on-surface-variant">
          <span className="font-semibold text-on-surface">{doctors.length}</span> {doctors.length === 1 ? 'doctor' : 'doctors'} found
        </p>
        {hasFilters && (
          <button type="button" onClick={resetFilters} className="text-[13px] font-semibold text-primary hover:underline">
            Clear filters
          </button>
        )}
      </div>

      {/* Doctor list */}
      {doctorsQuery.error && !doctorsData ? (
        <ErrorState error={doctorsQuery.error} onRetry={doctorsQuery.reload} title="Couldn't load doctors" />
      ) : doctorsQuery.isLoading ? (
        <LoadingState label="Loading doctors…" />
      ) : doctors.length === 0 ? (
        <div className="py-10 px-6 text-center bg-surface-container-lowest rounded-2xl border border-surface-container">
          <span className="material-symbols-outlined text-[32px] text-outline">person_search</span>
          <p className="text-[15px] font-semibold text-on-surface mt-1">No doctors match these filters</p>
          <button type="button" onClick={resetFilters} className="mt-3 text-sm font-semibold text-primary hover:underline">
            Show all doctors
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 lg:gap-4">
          {doctors.map((doc) => {
            const isFav = !!favorites[doc.id];
            return (
              <li key={doc.id} className="bg-surface-container-lowest rounded-2xl border border-surface-container p-3.5 flex flex-col gap-3">
                {/* Doctor */}
                <div className="flex gap-3">
                  <div className="relative shrink-0">
                    <img className="w-14 h-14 rounded-xl object-cover bg-surface-container" src={doc.avatar} alt="" />
                    {doc.verified && !doc.isSampleData && (
                      <span
                        title="Verified doctor"
                        className="material-symbols-outlined absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-primary text-on-primary flex items-center justify-center text-[12px] ring-2 ring-surface-container-lowest"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        verified
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-1">
                      <h3 className="flex-1 min-w-0 text-[15px] font-bold text-on-surface truncate">{doc.name}</h3>
                      <button
                        type="button"
                        aria-pressed={isFav}
                        aria-label={isFav ? `Remove ${doc.name} from saved` : `Save ${doc.name}`}
                        onClick={() => toggleFav(doc)}
                        className={`-mt-1 -mr-1 w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          isFav ? 'text-error' : 'text-outline hover:text-error'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[20px]" style={isFav ? { fontVariationSettings: "'FILL' 1" } : undefined}>
                          favorite
                        </span>
                      </button>
                    </div>
                    <p className="text-[13px] text-on-surface-variant truncate">
                      {doc.specialty} · {doc.experienceYears} yrs exp
                    </p>
                    <p className="text-[12px] text-on-surface-variant truncate flex items-center gap-1 mt-0.5">
                      <span className="material-symbols-outlined text-[14px] text-amber-500" style={{ fontVariationSettings: "'FILL' 1" }}>
                        star
                      </span>
                      <span className="font-semibold text-on-surface">{doc.rating}</span>
                      <span>({doc.reviewsCount.toLocaleString('en-IN')})</span>
                      <span className="truncate">· {doc.hospital}</span>
                    </p>
                  </div>
                </div>

                {/* Slot + fee */}
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface-container-low">
                  <div className="min-w-0 flex items-center gap-1.5 text-[12px]">
                    {doc.availableToday && <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />}
                    <span className="font-semibold text-on-surface truncate">{shortSlot(doc.nextSlot)}</span>
                    <span className="flex items-center gap-0.5 text-on-surface-variant shrink-0">
                      {doc.modes.includes('video') && (
                        <span className="material-symbols-outlined text-[15px]" title="Video consultation">videocam</span>
                      )}
                      {doc.modes.includes('clinic') && (
                        <span className="material-symbols-outlined text-[15px]" title="In-clinic visit">apartment</span>
                      )}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1 shrink-0">
                    {doc.originalFee && <span className="text-[11px] line-through text-outline">{inr(doc.originalFee)}</span>}
                    <span className="text-[15px] font-bold text-on-surface">{inr(doc.fee)}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="grid grid-cols-[auto_1fr] gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      showToast(`${doc.name} · ${doc.qualifications} · Speaks ${doc.languages.join(', ')}`)
                    }
                    className="h-10 px-4 rounded-xl bg-surface-container text-on-surface text-[13px] font-semibold whitespace-nowrap hover:bg-surface-container-high transition-colors"
                  >
                    Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => openDoctorBooking(doc)}
                    className="h-10 px-4 rounded-xl bg-primary text-on-primary text-[13px] font-semibold whitespace-nowrap hover:bg-[#005a54] transition-colors"
                  >
                    Book appointment
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
