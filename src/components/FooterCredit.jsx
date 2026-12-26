export function FooterCredit({ className = '' }) {
  const year = new Date().getFullYear();

  return (
    <footer
      className={`header-glass border-t border-hairline px-6 py-5 text-[12px] tracking-[0.24px] text-muted ${className}`}
    >
      <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
        <span>Designed by Ben Timothy</span>
        <span className="text-ink">© copyright {year}, Ben Timothy.</span>
      </div>
    </footer>
  );
}
