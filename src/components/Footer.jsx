const FOOTER_LINKS = [
  { label: 'GitHub', href: 'https://github.com/naufalatha-id/klarread' },
  {
    label: 'SRS',
    href: 'https://github.com/naufalatha-id/klarread/blob/main/docs/SKPL-KlarRead.md',
  },
  {
    label: 'MIT License',
    href: 'https://github.com/naufalatha-id/klarread/blob/main/LICENSE',
  },
];

export default function Footer() {
  return (
    <footer className="bg-[#FFFFFF] border-t border-[#E2E4E8]">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="font-display font-bold text-sm tracking-[-0.02em] text-[#111214]">
              KlarRead.
            </span>
            <span aria-hidden="true" className="h-3.5 w-px bg-[#E2E4E8]" />
            <span className="text-[#5A5F66]">
              Inclusive AI Study Reader &amp; Focus Companion
            </span>
          </div>

          <nav
            aria-label="Footer links"
            className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#5A5F66]"
          >
            {FOOTER_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#0F766E] transition-colors duration-75 rounded-sm"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <p className="mt-2 text-[11px] text-[#5A5F66]">
          Browser-local storage · Educational study &amp; accessibility tool.
        </p>
      </div>
    </footer>
  );
}
