import React from 'react';
import { getInitials } from '../../utils/initials';

/** Photo avatar, or the user's initials when there is no photo. */
export const UserAvatar = ({ user, className = 'w-8 h-8 text-xs' }) =>
  user.avatar ? (
    <img alt={user.name} className={`${className} rounded-full object-cover`} src={user.avatar} />
  ) : (
    <span
      aria-label={user.name}
      className={`${className} rounded-full bg-gradient-to-br from-primary to-primary-container text-white font-bold flex items-center justify-center`}
    >
      {getInitials(user.name)}
    </span>
  );
