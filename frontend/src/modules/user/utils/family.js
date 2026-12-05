import { ageFromDob } from './age';

/** "Self" is shown with the account holder's own name. */
export const memberLabel = (member, accountName) =>
  member.relation === 'Self' ? `${accountName} (You)` : member.name;

/** Short name for chips and headings: "You" for the account holder, else the first name. */
export const shortName = (member, accountName) =>
  member.relation === 'Self' ? (accountName || 'You').split(' ')[0] : (member.name || '').split(' ')[0];

/** True for an adult who manages their own account: the account holder can only view. */
export const isViewOnly = (member) => member.relation !== 'Self' && member.manageMode === 'self';

export const memberAge = (member) => (member.dob ? ageFromDob(member.dob) : member.age ?? null);

export const memberDetails = (member) =>
  [member.relation, memberAge(member) != null && `${memberAge(member)} yrs`, member.gender].filter(Boolean).join(' · ');

/** Who can see and manage a member's information (shown on the family pages). */
export const accessSummary = (member) => {
  if (member.relation === 'Self') return { view: 'Only you', manage: 'Only you' };
  if (member.manageMode === 'self') return { view: 'You (view only) and the person', manage: 'The person themselves' };
  return { view: 'Only you', manage: 'You, on their behalf' };
};
