
import React from 'react';

export const PhoneIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path fillRule="evenodd" d="M1.5 4.5a3 3 0 013-3h1.372c.86 0 1.61.586 1.819 1.42l1.105 4.423a1.875 1.875 0 01-.694 1.955l-1.293.97c-.135.101-.164.298-.101.452a9 9 0 004.5 4.5c.153.063.35-.034.451-.101l.97-1.293a1.875 1.875 0 011.955-.694l4.423 1.105c.834.209 1.42.959 1.42 1.82V19.5a3 3 0 01-3 3h-2.25C8.552 22.5 1.5 15.448 1.5 6.75V4.5z" clipRule="evenodd" />
  </svg>
);

export const MicOnIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M8.25 4.5a3.75 3.75 0 017.5 0v8.25a3.75 3.75 0 01-7.5 0V4.5z" />
    <path d="M6 10.5a.75.75 0 01.75.75v1.5a4.5 4.5 0 009 0v-1.5a.75.75 0 011.5 0v1.5a6 6 0 11-12 0v-1.5A.75.75 0 016 10.5zM12 21a.75.75 0 01-.75-.75v-2.25a.75.75 0 011.5 0v2.25A.75.75 0 0112 21z" />
  </svg>
);

export const MicOffIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M13.5 4.06c0-1.336-1.076-2.412-2.4-2.412S8.7 2.724 8.7 4.06v.432a.75.75 0 01-1.5 0V4.06c0-2.158 1.742-3.912 3.9-3.912s3.9 1.754 3.9 3.912v.432a.75.75 0 01-1.5 0V4.06z" />
    <path fillRule="evenodd" d="M4.104 8.393a.75.75 0 011.058-.23l1.737 1.042a4.5 4.5 0 005.428 5.428l1.042 1.737a.75.75 0 01-.23 1.058A5.982 5.982 0 0112 18a6 6 0 01-5.968-5.548.75.75 0 01.603-.895l2.13-.426a.75.75 0 01.896.604A4.5 4.5 0 0012 16.5a4.5 4.5 0 00-4.43-4.102l-.426 2.13a.75.75 0 01-.895.603A5.98 5.98 0 014.104 8.393zm9.052 1.127a.75.75 0 011.06 0l2.348 2.347a.75.75 0 010 1.06l-2.348 2.347a.75.75 0 11-1.06-1.06l1.818-1.818-1.818-1.818a.75.75 0 010-1.06z" clipRule="evenodd" />
    <path d="M12 21a.75.75 0 01-.75-.75v-2.25a.75.75 0 011.5 0v2.25A.75.75 0 0112 21z" />
  </svg>
);
