import React, { useId } from 'react';
import { nightsBetween, shortDate } from './scenes';

/** The dates as a cancellation mark: nights in the middle, both days around the rim. */
export default function Postmark({ start, end }) {
  const id = useId();
  const nights = nightsBetween(start, end);
  if (!start || !end) return null;
  return (
    <span key={`${start}${end}`} className="ct-postmark">
      <svg viewBox="0 0 120 120" className="h-full w-full">
        <defs>
          <path id={`${id}top`} d="M18.5 60a41.5 41.5 0 0 1 83 0" />
          <path id={`${id}low`} d="M10.5 60a49.5 49.5 0 0 0 99 0" />
        </defs>
        <circle cx="60" cy="60" r="59" fill="#F5F9FE" />
        <g fill="none" stroke="#123B63">
          <circle cx="60" cy="60" r="55" strokeWidth="2.5" />
          <circle cx="60" cy="60" r="35" strokeWidth="1.5" />
        </g>
        <g fill="#123B63" fontSize="12.5" fontWeight="700" textAnchor="middle" letterSpacing="0.8">
          <text><textPath href={`#${id}top`} startOffset="50%">{shortDate(start)}</textPath></text>
          <text><textPath href={`#${id}low`} startOffset="50%">{shortDate(end, true)}</textPath></text>
          <text x="60" y={nights ? 66 : 65} fontSize={nights ? 31 : 17} letterSpacing="-0.5">{nights || 'Day'}</text>
          <text x="60" y="81" fontSize="12.5" letterSpacing="0">{nights === 0 ? 'trip' : nights === 1 ? 'night' : 'nights'}</text>
        </g>
      </svg>
    </span>
  );
}
