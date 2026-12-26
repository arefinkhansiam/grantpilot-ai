import React from "react";

export function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="7" fill="#0F172A" />
      <path
        d="M8 10.5C8 9.67157 8.67157 9 9.5 9H17.5C18.3284 9 19 9.67157 19 10.5V12H11V20H16V16.5H13.5V14H19.5C20.3284 14 21 14.6716 21 15.5V21.5C21 22.3284 20.3284 23 19.5 23H9.5C8.67157 23 8 22.3284 8 21.5V10.5Z"
        fill="#F8FAFC"
      />
      <circle cx="22.5" cy="10.5" r="3" fill="#14B8A6" />
    </svg>
  );
}
