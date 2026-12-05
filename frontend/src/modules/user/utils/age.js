/** Age in whole years from a 'YYYY-MM-DD' date of birth, or null when it is missing or invalid. */
export const ageFromDob = (dob, today = new Date()) => {
  if (typeof dob !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const [y, m, d] = dob.split('-').map(Number);
  let age = today.getFullYear() - y;
  if (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)) age -= 1;
  return age >= 0 ? age : null;
};

/** True for a real calendar date in the past that is at most 120 years ago. */
export const isValidDob = (dob, today = new Date()) => {
  if (typeof dob !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return false;
  const [y, m, d] = dob.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return false;
  if (date > today) return false;
  return ageFromDob(dob, today) <= 120;
};
