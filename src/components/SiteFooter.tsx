import { ArrowRight } from 'lucide-react';
import { FOOTER_LINK_GROUPS, INFO_PAGES } from '../lib/infoPages';
import { playToggleClick } from '../lib/sound';
import type { InfoPageId } from '../types/booth';
import { Reveal } from './Reveal';

interface SiteFooterProps {
  activePage?: InfoPageId | null;
  onOpenInfoPage: (page: InfoPageId) => void;
  onEnterBooth?: () => void;
  onGoHome?: () => void;
}

/**
 * Shared darkroom editorial footer featuring a clean 3-column studio directory
 * (Guide · Studio · Legal) above the signature monolithic KOMA Booth wordmark.
 */
export function SiteFooter({
  activePage = null,
  onOpenInfoPage,
  onEnterBooth,
  onGoHome,
}: SiteFooterProps) {
  return (
    <footer className="overflow-hidden border-t border-[#181715] bg-[#161513] text-[#F4F1EA]">
      <Reveal className="mx-auto w-full max-w-5xl px-6 pt-12 pb-6 sm:pt-16 sm:pb-8 lg:px-8">
        {/* Top Studio Colophon + Balanced 6-Link Directory */}
        <div className="grid grid-cols-1 gap-9 border-b border-[#F4F1EA]/12 pb-10 sm:gap-10 lg:grid-cols-12 lg:pb-12">
          <div className="lg:col-span-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8E8980]">
              Editorial Analog Kiosk
            </p>
            <p className="mt-2.5 max-w-sm text-sm leading-relaxed text-[#C4BEB4]">
              Browser-native self-portrait studio. Every frame, filter, and
              export is developed locally on your device—zero accounts, zero
              cloud uploads.
            </p>
            {onEnterBooth && (
              <button
                type="button"
                onClick={() => {
                  playToggleClick(false);
                  onEnterBooth();
                }}
                className="group tactile-btn mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#F4F1EA]/25 bg-transparent px-4 text-xs font-medium text-[#F4F1EA] transition-colors hover:border-[#F4F1EA] hover:bg-[#F4F1EA] hover:text-[#181715] cursor-pointer"
              >
                <span>Open the Booth</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            )}
          </div>

          <nav
            aria-label="Footer navigation"
            className="grid grid-cols-2 gap-x-6 gap-y-7 sm:grid-cols-3 lg:col-span-7 lg:pl-8"
          >
            {FOOTER_LINK_GROUPS.map((group) => (
              <div key={group.id}>
                <h3 className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#8E8980]">
                  {group.heading}
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {group.pages.map((pageId) => {
                    const meta = INFO_PAGES[pageId];
                    const isActive = activePage === pageId;
                    return (
                      <li key={pageId}>
                        <a
                          href={meta.hash}
                          onClick={(e) => {
                            e.preventDefault();
                            playToggleClick(false);
                            onOpenInfoPage(pageId);
                          }}
                          aria-current={isActive ? 'page' : undefined}
                          className={`inline-flex items-center gap-2 text-sm transition-colors cursor-pointer ${
                            isActive
                              ? 'font-medium text-[#F4F1EA]'
                              : 'text-[#C4BEB4] hover:text-[#F4F1EA]'
                          }`}
                        >
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full bg-[#D9381E]"
                            />
                          )}
                          <span>{meta.label}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* Signature Monolithic Serif Wordmark */}
        <div className="pt-8 sm:pt-10">
          {onGoHome ? (
            <button
              type="button"
              onClick={onGoHome}
              aria-label="Return to KOMA Booth home"
              className="block w-full cursor-pointer transition-opacity hover:opacity-90"
            >
              <svg
                viewBox="0 0 980 204"
                role="img"
                aria-label="KOMA Booth"
                className="block h-auto w-full select-none"
              >
                <text
                  x="490"
                  y="170"
                  textAnchor="middle"
                  fill="#F4F1EA"
                  fontFamily="'Instrument Serif', Georgia, serif"
                  fontSize="200"
                  letterSpacing="1"
                >
                  KOMA <tspan fontStyle="italic">Booth</tspan>
                </text>
              </svg>
            </button>
          ) : (
            <svg
              viewBox="0 0 980 204"
              role="img"
              aria-label="KOMA Booth"
              className="block h-auto w-full select-none"
            >
              <text
                x="490"
                y="170"
                textAnchor="middle"
                fill="#F4F1EA"
                fontFamily="'Instrument Serif', Georgia, serif"
                fontSize="200"
                letterSpacing="1"
              >
                KOMA <tspan fontStyle="italic">Booth</tspan>
              </text>
            </svg>
          )}
        </div>

        {/* Bottom Copyright & Privacy Colophon */}
        <div className="mt-6 flex flex-col gap-2 border-t border-[#F4F1EA]/12 pt-4 sm:mt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[11px] tracking-[0.12em] text-[#8E8980]">
            © {new Date().getFullYear()} KOMA BOOTH
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8E8980]">
            Browser-Native · Zero Cloud Uploads · Webcam &amp; Mobile
          </p>
        </div>
      </Reveal>
    </footer>
  );
}
