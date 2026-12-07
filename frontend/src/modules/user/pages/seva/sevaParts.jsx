import React from 'react';
import { AVAILABILITY, availabilityText } from './sevaConfig';

export const AvailabilityBadge = ({ p }) => (
  <span className={`px-2 py-0.5 rounded-md text-[12px] font-semibold ${AVAILABILITY[p.availability].cls}`}>{availabilityText(p)}</span>
);
