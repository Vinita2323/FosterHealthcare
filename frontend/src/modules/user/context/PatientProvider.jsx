import React, { useState } from 'react';
import { useAuth, PatientContext } from './contexts';
import { useFamily, useProfile } from '../hooks/queries';

/**
 * The signed-in user's profile and family, plus which family member new bookings are for.
 * `profile` merges the account (name, email, phone) with the stored health profile.
 */
export const PatientProvider = ({ children }) => {
  const { user } = useAuth();
  const profileQuery = useProfile();
  const familyQuery = useFamily();

  // Remember the chosen member per account, so switching accounts never keeps the old choice.
  const [selection, setSelection] = useState({ userId: null, memberId: null });

  const family = familyQuery.data ?? [];
  const chosenId = selection.userId === user?.id ? selection.memberId : null;
  const selectedPatient = family.find((m) => m.id === chosenId) ?? family[0] ?? null;

  const value = {
    profile: user && profileQuery.data ? { ...profileQuery.data, ...user } : null,
    family,
    selectedPatient,
    setSelectedPatient: (member) => setSelection({ userId: user?.id ?? null, memberId: member?.id ?? null }),
    isLoading: !!user && (profileQuery.isLoading || familyQuery.isLoading),
    error: profileQuery.error || familyQuery.error,
    reload: () => {
      profileQuery.reload();
      familyQuery.reload();
    }
  };

  return <PatientContext.Provider value={value}>{children}</PatientContext.Provider>;
};
