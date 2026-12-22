import {
  ArrowLeft,
  Camera,
  Check,
  Copy,
  Link2,
  Loader2,
  LogOut,
  Share2,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { DuoSessionController } from '../hooks/useDuoSession';
import { useModalPresence } from '../hooks/useModalPresence';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';
import {
  buildInviteUrl,
  formatRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
} from '../lib/duoProtocol';
import type { AppState } from '../types/booth';
import { SlidingPill } from './SlidingIndicator';

interface DuoBoothModalProps {
  open: boolean;
  initialJoinCode?: string | null;
  duo: DuoSessionController;
  appState: AppState;
  muted: boolean;
  /** When true, the modal is the required pairing gate before entering the booth */
  gateMode?: boolean;
  onGateBack?: () => void;
  onEnterBoothWhileWaiting?: () => void;
  onClose: () => void;
  onEnterCapture: () => void;
}

export function DuoBoothModal({
  open,
  initialJoinCode = null,
  duo,
  appState,
  gateMode = false,
  onGateBack,
  onEnterBoothWhileWaiting,
  onClose,
  onEnterCapture,
}: DuoBoothModalProps) {
  const [tab, setTab] = useState<'create' | 'join'>(() =>
    initialJoinCode ? 'join' : 'create',
  );
  const [joinInput, setJoinInput] = useState(() =>
    initialJoinCode ? formatRoomCode(initialJoinCode) : '',
  );
  const [copiedKind, setCopiedKind] = useState<'link' | 'code' | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const joinInputRef = useRef<HTMLInputElement | null>(null);
  const { mounted, phase } = useModalPresence(open);

  useEffect(() => {
    if (!duo.errorMessage || tab !== 'join') return;
    const el = joinInputRef.current;
    if (!el) return;
    el.classList.remove('is-shaking');
    void el.offsetWidth;
    el.classList.add('is-shaking');
    const timer = window.setTimeout(() => el.classList.remove('is-shaking'), 300);
    return () => window.clearTimeout(timer);
  }, [duo.errorMessage, tab]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const tabTrackRef = useRef<HTMLDivElement | null>(null);
  const tabPillRect = useSlidingIndicator(
    tabTrackRef,
    tab,
    open && !duo.isConnected ? 1 : 0,
  );

  useEffect(() => {
    if (!open) return;
    if (initialJoinCode && duo.role === 'solo') {
      setTab('join');
      setJoinInput(formatRoomCode(initialJoinCode));
    } else if (duo.role === 'host') {
      setTab('create');
    } else if (duo.role === 'guest') {
      setTab('join');
    }
  }, [duo.role, initialJoinCode, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, open]);

  if (!mounted) return null;

  const modalStateClass =
    phase === 'open' ? 'is-open' : phase === 'closing' ? 'is-closing' : '';

  const inviteUrl =
    duo.roomCode && typeof window !== 'undefined'
      ? buildInviteUrl(
          duo.roomCode,
          window.location.origin,
          window.location.pathname,
        )
      : '';

  const canShareLink =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async (kind: 'link' | 'code') => {
    if (!duo.roomCode) return;
    const text = kind === 'link' ? inviteUrl : duo.roomCode;
    const scheduleReset = () => {
      setCopiedKind(kind);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        setCopiedKind(null);
      }, 1800);
    };
    try {
      await navigator.clipboard.writeText(text);
      scheduleReset();
    } catch {
      const input = document.createElement('input');
      input.value = text;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      scheduleReset();
    }
  };

  const handleNativeShare = async () => {
    if (!inviteUrl || !canShareLink) return;
    try {
      await navigator.share({
        title: 'Join my KOMA Duo Booth',
        text: `Take a live split-frame photostrip with me! Room code: ${formatRoomCode(duo.roomCode ?? '')}`,
        url: inviteUrl,
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await duo.joinRoom(joinInput);
    if (ok && !gateMode) {
      onEnterCapture();
    }
  };

  const normalizedJoin = normalizeRoomCode(joinInput);
  const joinCodeValid = isValidRoomCode(normalizedJoin);
  const isBusy = duo.status === 'creating' || duo.status === 'connecting';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="duo-modal-title"
      className={`t-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#161513]/55 px-4 py-6 backdrop-blur-[2px] ${modalStateClass}`}
      onClick={(e) => {
        if (e.target === e.currentTarget && !(gateMode && duo.status === 'waiting')) {
          onClose();
        }
      }}
    >
      <div
        className={`t-modal w-full max-w-[440px] overflow-hidden rounded-[24px] border border-[#181715]/14 bg-[#F4F1EA] text-[#181715] shadow-[0_4px_12px_rgba(22,21,19,0.16),0_28px_60px_-16px_rgba(22,21,19,0.42)] ${modalStateClass}`}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#181715]/10 px-5 pt-5 pb-4">
          <div className="min-w-0">
            {gateMode && onGateBack && (
              <button
                type="button"
                onClick={() => {
                  onGateBack();
                }}
                className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#57534C] transition-[transform,colors] duration-150 hover:text-[#181715] active:scale-[0.97] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Solo or Duo</span>
              </button>
            )}
            <h2
              id="duo-modal-title"
              className="font-editorial text-[30px] leading-none text-[#181715]"
            >
              Duo Booth
            </h2>
            {gateMode && (
              <p className="mt-1.5 text-xs leading-relaxed text-[#57534C]">
                Generate a room or join a friend first — then step into the booth together.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
            }}
            aria-label="Close Duo Booth modal"
            className="relative inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/12 bg-[#EAE5DA] text-[#181715] transition-[transform,colors] duration-150 after:absolute after:-inset-2 after:content-[''] hover:border-[#181715]/45 active:scale-[0.97] cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          {/* Active Connected State */}
          {duo.isConnected && duo.roomCode ? (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-medium text-[#57534C]">
                    Room code
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#181715]">
                    <Check className="h-3.5 w-3.5 text-[#3E6E3B]" strokeWidth={1.75} />
                    <span>Connected</span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-[14px] border border-[#181715]/12 bg-[#FAF9F6] px-4 py-3">
                  <span className="font-mono text-[26px] font-semibold tracking-[0.16em] text-[#181715] tabular-nums">
                    {formatRoomCode(duo.roomCode)}
                  </span>

                  <button
                    type="button"
                    onClick={() => void handleCopy('link')}
                    className="tactile-btn inline-flex min-h-[34px] flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/12 bg-[#EAE5DA] px-3.5 text-xs font-medium text-[#181715] hover:border-[#181715]/45 cursor-pointer"
                  >
                    <span className="grid grid-cols-1 grid-rows-1 place-items-center">
                      <span
                        className={`icon-swap-layer col-start-1 row-start-1 inline-flex items-center gap-1.5 ${
                          copiedKind === 'link' ? 'is-active' : 'is-inactive'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5 text-[#3E6E3B]" strokeWidth={1.75} />
                        <span>Copied</span>
                      </span>
                      <span
                        className={`icon-swap-layer col-start-1 row-start-1 inline-flex items-center gap-1.5 ${
                          copiedKind !== 'link' ? 'is-active' : 'is-inactive'
                        }`}
                      >
                        <Link2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Copy link</span>
                      </span>
                    </span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {appState !== 'capture' && (
                  <button
                    type="button"
                    onClick={() => {
                      onEnterCapture();
                      onClose();
                    }}
                    className="tactile-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#181715] bg-[#181715] px-5 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
                  >
                    <Camera className="h-4 w-4" strokeWidth={1.75} />
                    <span>Start shooting</span>
                  </button>
                )}
                <div className="border-t border-[#181715]/10 pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      duo.leaveRoom();
                    }}
                    className="tactile-btn inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full border border-[#D9381E]/30 bg-[#FAF9F6] px-4 text-xs font-medium text-[#B52D18] hover:border-[#D9381E] hover:bg-[#D9381E] hover:text-[#FAF9F6] cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Leave room</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Create / Join Mode Switcher (Smooth Sliding Pill) */}
              <div
                ref={tabTrackRef}
                role="tablist"
                aria-label="Duo room mode"
                className="relative grid grid-cols-2 rounded-full border border-[#181715]/10 bg-[#EAE5DA] p-1"
              >
                <SlidingPill rect={tabPillRect} className="bg-[#181715]" />
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'create'}
                  data-pill-key="create"
                  onClick={() => {
                    setTab('create');
                  }}
                  className={`relative z-10 min-h-[36px] rounded-full text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
                    tab === 'create'
                      ? 'text-[#F4F1EA]'
                      : 'text-[#57534C] hover:text-[#181715]'
                  }`}
                >
                  Create room
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'join'}
                  data-pill-key="join"
                  onClick={() => {
                    setTab('join');
                  }}
                  className={`relative z-10 min-h-[36px] rounded-full text-xs font-medium transition-[transform,colors] duration-150 active:scale-[0.97] cursor-pointer ${
                    tab === 'join'
                      ? 'text-[#F4F1EA]'
                      : 'text-[#57534C] hover:text-[#181715]'
                  }`}
                >
                  Join with code
                </button>
              </div>

              {tab === 'create' ? (
                <div className="space-y-4">
                  {duo.role === 'host' && duo.roomCode ? (
                    <div className="space-y-3.5">
                      <div className="space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-medium text-[#57534C]">
                            Your invite code
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#181715]">
                            {duo.status === 'creating' ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#57534C]" strokeWidth={1.75} />
                                <span>Opening room…</span>
                              </>
                            ) : duo.status === 'waiting' ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#57534C]" strokeWidth={1.75} />
                                <span>Waiting for friend…</span>
                              </>
                            ) : (
                              <span className="text-[#57534C]">Disconnected</span>
                            )}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3 rounded-[14px] border border-[#181715]/12 bg-[#FAF9F6] px-4 py-3.5">
                          <span className="font-mono text-[26px] font-semibold tracking-[0.16em] text-[#181715] tabular-nums">
                            {formatRoomCode(duo.roomCode)}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopy('code')}
                            className="tactile-btn inline-flex min-h-[34px] flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/12 bg-[#EAE5DA] px-3.5 text-xs font-medium text-[#181715] hover:border-[#181715]/45 cursor-pointer"
                          >
                            <span className="grid grid-cols-1 grid-rows-1 place-items-center">
                              <span
                                className={`icon-swap-layer col-start-1 row-start-1 inline-flex items-center gap-1.5 ${
                                  copiedKind === 'code' ? 'is-active' : 'is-inactive'
                                }`}
                              >
                                <Check className="h-3.5 w-3.5 text-[#3E6E3B]" strokeWidth={1.75} />
                                <span>Copied</span>
                              </span>
                              <span
                                className={`icon-swap-layer col-start-1 row-start-1 inline-flex items-center gap-1.5 ${
                                  copiedKind !== 'code' ? 'is-active' : 'is-inactive'
                                }`}
                              >
                                <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                                <span>Copy code</span>
                              </span>
                            </span>
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopy('link')}
                          className="tactile-btn inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-[#181715] bg-[#181715] px-5 text-[13px] font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
                        >
                          <span className="grid grid-cols-1 grid-rows-1 place-items-center">
                            <span
                              className={`icon-swap-layer col-start-1 row-start-1 inline-flex items-center gap-2 ${
                                copiedKind === 'link' ? 'is-active' : 'is-inactive'
                              }`}
                            >
                              <Check className="h-4 w-4 text-[#6FA46B]" strokeWidth={1.75} />
                              <span>Invite link copied</span>
                            </span>
                            <span
                              className={`icon-swap-layer col-start-1 row-start-1 inline-flex items-center gap-2 ${
                                copiedKind !== 'link' ? 'is-active' : 'is-inactive'
                              }`}
                            >
                              <Link2 className="h-4 w-4" strokeWidth={1.75} />
                              <span>Copy invite link</span>
                            </span>
                          </span>
                        </button>

                        {canShareLink && (
                          <button
                            type="button"
                            onClick={() => void handleNativeShare()}
                            aria-label="Share invite link"
                            className="tactile-btn inline-flex h-[44px] w-[44px] flex-shrink-0 items-center justify-center rounded-full border border-[#181715]/12 bg-[#FAF9F6] text-[#181715] hover:border-[#181715]/45 cursor-pointer"
                          >
                            <Share2 className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-3 border-t border-[#181715]/10 pt-3">
                        <button
                          type="button"
                          onClick={() => {
                            if (gateMode && onEnterBoothWhileWaiting) {
                              onEnterBoothWhileWaiting();
                              return;
                            }
                            onEnterCapture();
                            onClose();
                          }}
                          className="py-1 text-xs font-medium text-[#181715] underline decoration-[#181715]/40 decoration-[1px] underline-offset-[0.22em] transition-[transform,opacity] duration-150 hover:decoration-[#181715] hover:opacity-75 active:scale-[0.97] cursor-pointer"
                        >
                          {gateMode
                            ? 'Enter booth while waiting'
                            : 'Preview camera while waiting'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            duo.leaveRoom();
                          }}
                          className="py-1 text-xs font-medium text-[#57534C] transition-[transform,colors] duration-150 hover:text-[#D9381E] active:scale-[0.97] cursor-pointer"
                        >
                          Cancel room
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      <p className="text-[13px] leading-relaxed text-[#57534C]">
                        Generate a one-time invite link or 6-character code so a
                        friend on another phone or laptop can join you. You’ll
                        take turns filling the same photocard.
                      </p>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          void duo.createRoom();
                        }}
                        className="tactile-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#181715] bg-[#181715] px-5 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer disabled:opacity-50"
                      >
                        {isBusy ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                            <span>Opening room…</span>
                          </>
                        ) : (
                          <>
                            <Users className="h-4 w-4" strokeWidth={1.75} />
                            <span>Generate room code &amp; link</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={(e) => void handleJoinSubmit(e)} className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="duo-room-code-input"
                      className="mb-1.5 block text-xs font-medium text-[#57534C]"
                    >
                      Enter 6-character room code
                    </label>
                    <input
                      ref={joinInputRef}
                      id="duo-room-code-input"
                      type="text"
                      value={joinInput}
                      onChange={(e) =>
                        setJoinInput(formatRoomCode(e.target.value))
                      }
                      placeholder="7X4-K9M"
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      maxLength={7}
                      className={`t-shake-input w-full rounded-[14px] border bg-[#FAF9F6] px-4 py-3 text-center font-mono text-2xl font-semibold tracking-[0.18em] text-[#181715] uppercase tabular-nums placeholder:text-[#57534C]/35 focus:outline-none ${
                        duo.errorMessage
                          ? 'border-[#D9381E] focus:border-[#D9381E]'
                          : 'border-[#181715]/14 focus:border-[#181715]'
                      }`}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!joinCodeValid || isBusy}
                    className="tactile-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#181715] bg-[#181715] px-5 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer disabled:opacity-45"
                  >
                    {duo.status === 'connecting' ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                        <span>Connecting to booth…</span>
                      </>
                    ) : (
                      <>
                        <Camera className="h-4 w-4" strokeWidth={1.75} />
                        <span>Join Duo Booth</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </>
          )}

          {/* Error Banner */}
          {duo.errorMessage && (
            <div className="rounded-[14px] border border-[#D9381E]/30 bg-[#D9381E]/8 px-3.5 py-2.5 text-xs leading-relaxed text-[#B52D18]">
              {duo.errorMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
