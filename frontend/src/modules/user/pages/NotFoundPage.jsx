import React from 'react';
import { Link } from 'react-router';
import { USER_PATHS } from '../paths';

export const NotFoundPage = () => (
  <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-24 pb-36 lg:pb-24">
    <div className="w-16 h-16 rounded-2xl bg-surface-container flex items-center justify-center text-primary mb-4">
      <span className="material-symbols-outlined text-[32px]">explore_off</span>
    </div>
    <h1 className="text-2xl font-bold text-on-surface">Page not found</h1>
    <p className="text-sm text-on-surface-variant mt-1 max-w-xs">
      The page you&apos;re looking for doesn&apos;t exist or has moved.
    </p>
    <Link
      to={USER_PATHS.home}
      className="mt-6 h-11 px-6 rounded-xl bg-primary text-on-primary text-sm font-semibold flex items-center gap-1.5 hover:bg-[#005a54] transition-colors"
    >
      <span className="material-symbols-outlined text-[18px]">home</span>
      Go to Home
    </Link>
  </div>
);
