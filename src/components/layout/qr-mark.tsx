export function QrMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fillRule="evenodd"
        d="M0 0h10v10H0V0Zm2 2v6h6V2H2Zm20-2h10v10H22V0Zm2 2v6h6V2h-6ZM0 22h10v10H0V22Zm2 2v6h6v-6H2Z"
      />
      <path d="M13 2h3v3h-3zM17 2h2v2h-2zM13 7h2v2h-2zM17 7h3v3h-3zM22 13h3v3h-3zM27 13h2v2h-2zM29 17h2v2h-2zM22 18h2v2h-2zM26 19h3v3h-3zM2 13h3v3H2zM7 13h2v2H7zM8 17h2v2H8zM13 13h3v3h-3zM18 13h2v2h-2zM17 17h3v3h-3zM13 19h2v2h-2zM13 23h3v3h-3zM18 23h2v2h-2zM23 23h3v3h-3zM28 23h2v2h-2zM18 28h3v2h-3zM23 28h2v2h-2zM28 27h2v3h-2z" />
    </svg>
  );
}
