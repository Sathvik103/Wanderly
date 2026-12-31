import React from 'react';

/** The mountain goat from the logo, standing: the same swept horn, seen from the side. */
export default function Goat({ className = '' }) {
  return (
    <svg viewBox="0 0 64 62" className={className} aria-hidden="true" fill="none">
      <g stroke="#0F2138" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 38 24.5 47 22 59" />
        <path d="M37 38 35.5 59" />
      </g>
      <path d="M11 29 5.5 22.5 14 24Z" fill="#123B63" />
      <path d="M10 31C10 25 15 22.5 22 23.5 31 24.8 36 24 39.5 19.5L44 12.5C46 9.5 50.5 8.8 53 11L59.5 16.5C61 18 60.3 20 58.2 20.3L52.5 21.2C51 25 50.2 29 49 33.5 47.5 39.5 43.5 41.5 38 41.5L20 42.5C13 42.5 10 38 10 31Z" fill="#174D82" />
      <path d="M39.5 19.5 52.5 21.2C51 25 50.2 29 49 33.5L43 38Z" fill="#DCEEFF" />
      <path d="M53 21 54.5 28.5 49.8 23Z" fill="#fff" stroke="#174D82" strokeWidth="0.8" />
      <path d="M46.5 13.5 40 15.2 45.5 18Z" fill="#0F2138" />
      <path d="M49.5 10.8C48 0.5 34 -2.2 26 8.5 33.5 4 41.5 5.8 44.5 13.5Z" fill="#0F2138" />
      <circle cx="53" cy="14.6" r="1.15" fill="#fff" />
      <g stroke="#174D82" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14.5 36 18 47 15 59" />
        <path d="M42 37 44 59" />
      </g>
    </svg>
  );
}
