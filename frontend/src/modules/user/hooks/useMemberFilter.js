import { useState } from 'react';
import { usePatient } from '../context/contexts';

/**
 * Member filter for lists. Defaults to the member currently being used; 'all' shows everyone.
 * Returns [value, setValue, filterList] where filterList keeps only items for that member.
 */
export const useMemberFilter = () => {
  const { selectedPatient } = usePatient();
  const [choice, setChoice] = useState(null);
  const value = choice ?? selectedPatient?.id ?? 'all';
  const filterList = (items) => (value === 'all' ? items : items.filter((item) => item.memberId === value));
  return [value, setChoice, filterList];
};
