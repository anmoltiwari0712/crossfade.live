import { useState } from 'react';
import { Coffee, Menu, X } from 'lucide-react';
import { LINKS } from '../data/content';
import { useStoreStats } from '../hooks/useStoreStats';

export default function Navbar({ onNavigateHome }) {
  const [open, setOpen] = useState(false);
  const stats = useStoreStats();

  const navItems = [
    { label: 'Difference', href: '#difference' },
    { label: 'Live Demo', href: '#experience' },
    { label: 'Presets', href: '#presets' },
    { label: 'Report Bug', href: '#report' },
    { label: 'Privacy', href: '#privacy' },
  ];

  function handleLinkClick(href) {
    setOpen(false);
    onNavigateHome?.(href);
  }

  return (
    <header className="sticky top-0 z-50 bg-black/95 backdrop-blur-md border-b border-white/10">
      {/* Top installs announcement bar */}
      <aside className="bg-gradient-to-r from-[#1ed760] via-[#57e389] to-[#1ed760] text-black text-xs font-bold py-1.5 px-4 text-center border-b border-black/10">
        <div className="max-w-6xl mx-auto flex items-center justify-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-black animate-pulse" />
            🔥 <strong>{stats.installs} listeners</strong> installed CrossFade in the {stats.period}!
          </span>
          {stats.impressions && (
            <>
              <span className="hidden sm:inline text-black/40">•</span>
              <span className="hidden sm:inline-flex items-center gap-1 text-black/90">
                👁️ <strong>{stats.impressions}</strong> Store impressions
              </span>
            </>
          )}
          <span className="hidden sm:inline text-black/40">•</span>
          <a
            href={LINKS.cws}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-black/60 hover:decoration-black font-extrabold inline-flex items-center gap-1"
          >
            Add to Chrome Free →
          </a>
        </div>
      </aside>

      <nav className="max-w-6xl mx-auto px-5 h-20 flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] md:gap-4" aria-label="Primary">
        <a
          href="#top"
          onClick={() => handleLinkClick('#top')}
          className="flex items-center gap-2.5 group justify-self-start"
        >
          <span className="w-9 h-9 rounded-full bg-white p-1 flex items-center justify-center transition-transform group-hover:scale-105">
            <img src="./icon128.png" alt="" className="w-full h-full rounded-full" />
          </span>
          <span className="text-xl font-extrabold tracking-tight text-white">CrossFade</span>
          <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#ffd2d7]/15 text-[#ffd2d7]">
            v3.0
          </span>
        </a>

        {/* Centered Desktop links */}
        <div className="hidden md:flex items-center justify-center gap-6 lg:gap-7 text-sm font-bold whitespace-nowrap">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => handleLinkClick(item.href)}
              className="text-white hover:text-[#1ed760] transition-colors"
            >
              {item.label}
            </a>
          ))}
        </div>

        {/* Right Desktop Actions */}
        <div className="hidden md:flex items-center justify-self-end gap-3 lg:gap-4 text-sm font-bold whitespace-nowrap">
          <a
            href={LINKS.portfolio}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#b3b3b3] hover:text-white transition-colors"
          >
            Developer
          </a>
          <a
            href={LINKS.buyMeACoffee}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#ffc862]/15 hover:bg-[#ffc862] border border-[#ffc862]/40 text-[#ffc862] hover:text-black font-bold transition-all hover:scale-105"
            title="Support CrossFade on Buy Me a Coffee"
          >
            <Coffee size={15} />
            <span>Buy me a coffee</span>
          </a>
          <a
            href={LINKS.cws}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 rounded-full bg-[#1ed760] hover:bg-[#3be477] text-black font-bold transition-transform hover:scale-105"
          >
            Add to Chrome
          </a>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="md:hidden p-2 text-white hover:text-[#ffd2d7]"
          aria-label="Toggle navigation menu"
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {/* Mobile drawer */}
      {open && (
        <div className="md:hidden bg-black border-t border-white/10 px-5 py-5 flex flex-col gap-4 text-base font-bold">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => handleLinkClick(item.href)}
              className="text-white hover:text-[#1ed760]"
            >
              {item.label}
            </a>
          ))}
          <a
            href={LINKS.portfolio}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="text-[#b3b3b3] hover:text-white"
          >
            Developer
          </a>
          <a
            href={LINKS.buyMeACoffee}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="mt-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#ffc862] hover:bg-[#ffd688] text-black font-bold"
          >
            <Coffee size={16} />
            <span>Buy Me a Coffee</span>
          </a>
          <a
            href={LINKS.cws}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="text-center px-5 py-3 rounded-full bg-[#1ed760] text-black font-bold"
          >
            Add to Chrome
          </a>
        </div>
      )}
    </header>
  );
}
