import {
  ArrowLeft,
  Camera,
  Check,
  Copy,
  Link2,
  Loader2,
  LogOut,
  Share2,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { DuoSessionController } from '../hooks/useDuoSession';
import {
  buildInviteUrl,
  formatRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
} from '../lib/duoProtocol';
import { playToggleClick } from '../lib/sound';
import type { AppState } from '../types/booth';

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
  muted,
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

  if (!open) return null;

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
    try {
      await navigator.clipboard.writeText(text);
      playToggleClick(muted);
      setCopiedKind(kind);
      window.setTimeout(() => setCopiedKind(null), 1800);
    } catch {
      // Fallback copy via temporary input
      const input = document.createElement('input');
      input.value = text;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopiedKind(kind);
      window.setTimeout(() => setCopiedKind(null), 1800);
    }
  };

  const handleNativeShare = async () => {
    if (!inviteUrl || !canShareLink) return;
    playToggleClick(muted);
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
    playToggleClick(muted);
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#161513]/55 px-4 py-6 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !(gateMode && duo.status === 'waiting')) {
          onClose();
        }
      }}
    >
      <div className="animate-panel-swap w-full max-w-[440px] overflow-hidden rounded-[22px] border border-[#181715] bg-[#F4F1EA] text-[#181715]">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#D6D0C4] px-5 pt-5 pb-4">
          <div>
            {gateMode && onGateBack ? (
              <button
                type="button"
                onClick={() => {
                  playToggleClick(muted);
                  onGateBack();
                }}
                className="mb-1.5 inline-flex items-center gap-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#57534C] transition-colors hover:text-[#181715] cursor-pointer"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>Solo or Duo</span>
              </button>
            ) : (
              <div className="mb-1 inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#57534C]">
                <Users className="h-3.5 w-3.5 text-[#D9381E]" />
                <span>Cross-Device Booth</span>
              </div>
            )}
            <h2
              id="duo-modal-title"
              className="font-editorial text-[30px] leading-none text-[#181715]"
            >
              Duo <span className="italic">Booth</span>
            </h2>
            {gateMode && (
              <p className="mt-1.5 text-xs text-[#57534C]">
                Generate a room or join a friend first — then step into the booth together.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              playToggleClick(muted);
              onClose();
            }}
            aria-label="Close Duo Booth modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#EAE5DA] text-[#181715] transition-colors hover:border-[#181715] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-5 py-5">
          {/* Active Connected Banner */}
          {duo.isConnected && duo.roomCode ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#181715]/15 bg-[#EAE5DA] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#181715]">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                    <span>Connected · Live P2P</span>
                  </span>
                  <span className="rounded-full border border-[#D6D0C4] bg-[#F4F1EA] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#57534C]">
                    {duo.role === 'host' ? 'Host' : 'Guest'}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-3">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#57534C]">
                      Room Code
                    </div>
                    <div className="mt-0.5 font-mono text-2xl font-semibold tracking-[0.14em] text-[#181715] tabular-nums">
                      {formatRoomCode(duo.roomCode)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy('link')}
                    className="tactile-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#D6D0C4] bg-[#F4F1EA] px-3 text-xs font-medium text-[#181715] hover:border-[#181715] cursor-pointer"
                  >
                    {copiedKind === 'link' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="h-3.5 w-3.5" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#57534C]">
                  {duo.role === 'host'
                    ? 'You control the photocard theme, who appears in each frame, and the shutter. Both of you receive the full Live Photo strip in Print.'
                    : 'You are synced live with the host. Take turns filling the card — you can toggle your own Mirror, Camera, and Face AR Filter.'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {appState !== 'capture' && (
                  <button
                    type="button"
                    onClick={() => {
                      playToggleClick(muted);
                      onEnterCapture();
                      onClose();
                    }}
                    className="tactile-btn inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full border border-[#181715] bg-[#181715] px-4 text-xs font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
                  >
                    <Camera className="h-4 w-4" />
                    <span>Open Shoot Viewfinder</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    playToggleClick(muted);
                    duo.leaveRoom();
                  }}
                  className="tactile-btn inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-[#D9381E]/40 bg-[#FAF9F6] px-4 text-xs font-medium text-[#D9381E] hover:bg-[#D9381E] hover:text-[#FAF9F6] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Leave Room</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Create / Join Mode Switcher */}
              <div className="grid grid-cols-2 rounded-full border border-[#D6D0C4] bg-[#EAE5DA] p-1">
                <button
                  type="button"
                  onClick={() => {
                    playToggleClick(muted);
                    setTab('create');
                  }}
                  className={`min-h-[34px] rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    tab === 'create'
                      ? 'bg-[#181715] text-[#F4F1EA]'
                      : 'text-[#57534C] hover:text-[#181715]'
                  }`}
                >
                  Create Room
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playToggleClick(muted);
                    setTab('join');
                  }}
                  className={`min-h-[34px] rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    tab === 'join'
                      ? 'bg-[#181715] text-[#F4F1EA]'
                      : 'text-[#57534C] hover:text-[#181715]'
                  }`}
                >
                  Join with Code
                </button>
              </div>

              {tab === 'create' ? (
                <div className="space-y-3.5">
                  {duo.role === 'host' && duo.roomCode ? (
                    <div className="space-y-3 rounded-2xl border border-[#D6D0C4] bg-[#EAE5DA]/75 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#57534C]">
                          Your Invite Code
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#181715]">
                          {duo.status === 'creating' ? (
                            <>
                              <Loader2 className="h-3 w-3 animate-spin" />
                              <span>Opening room…</span>
                            </>
                          ) : duo.status === 'waiting' ? (
                            <>
                              <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
                              <span>Waiting for friend…</span>
                            </>
                          ) : (
                            <span>Disconnected</span>
                          )}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3 rounded-xl border border-[#D6D0C4] bg-[#FAF9F6] px-4 py-3">
                        <span className="font-mono text-[26px] font-semibold tracking-[0.16em] text-[#181715] tabular-nums">
                          {formatRoomCode(duo.roomCode)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleCopy('code')}
                          className="tactile-btn inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[#D6D0C4] bg-[#EAE5DA] px-2.5 text-[11px] font-medium text-[#181715] hover:border-[#181715] cursor-pointer"
                        >
                          {copiedKind === 'code' ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-700" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Code</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopy('link')}
                          className="tactile-btn inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-full border border-[#181715] bg-[#181715] px-4 text-xs font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
                        >
                          {copiedKind === 'link' ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>Invite Link Copied!</span>
                            </>
                          ) : (
                            <>
                              <Link2 className="h-3.5 w-3.5" />
                              <span>Copy Invite Link</span>
                            </>
                          )}
                        </button>

                        {canShareLink && (
                          <button
                            type="button"
                            onClick={() => void handleNativeShare()}
                            aria-label="Share invite link"
                            className="tactile-btn inline-flex h-[40px] w-[40px] flex-shrink-0 items-center justify-center rounded-full border border-[#D6D0C4] bg-[#FAF9F6] text-[#181715] hover:border-[#181715] cursor-pointer"
                          >
                            <Share2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            playToggleClick(muted);
                            if (gateMode && onEnterBoothWhileWaiting) {
                              onEnterBoothWhileWaiting();
                              return;
                            }
                            onEnterCapture();
                            onClose();
                          }}
                          className="text-xs font-medium text-[#181715] underline underline-offset-4 hover:opacity-70 cursor-pointer"
                        >
                          {gateMode
                            ? 'Enter booth while waiting'
                            : 'Preview camera while waiting'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playToggleClick(muted);
                            duo.leaveRoom();
                          }}
                          className="text-xs font-medium text-[#57534C] hover:text-[#D9381E] cursor-pointer"
                        >
                          Cancel room
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      <p className="text-[13px] leading-relaxed text-[#57534C]">
                        Generate a one-time invite link or 6-character code so a
                        friend on another phone or laptop can join you. You&apos;ll
                        take turns filling the same photocard.
                      </p>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          playToggleClick(muted);
                          void duo.createRoom();
                        }}
                        className="tactile-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#181715] bg-[#181715] px-5 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer disabled:opacity-50"
                      >
                        <Users className="h-4 w-4" />
                        <span>Generate Room Code &amp; Link</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={(e) => void handleJoinSubmit(e)} className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="duo-room-code-input"
                      className="mb-1.5 block font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#57534C]"
                    >
                      Enter 6-Character Room Code
                    </label>
                    <input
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
                      className="w-full rounded-xl border border-[#D6D0C4] bg-[#FAF9F6] px-4 py-3 text-center font-mono text-2xl font-semibold tracking-[0.18em] text-[#181715] uppercase placeholder:text-[#57534C]/35 focus:border-[#181715] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!joinCodeValid || isBusy}
                    className="tactile-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#181715] bg-[#181715] px-5 text-sm font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer disabled:opacity-45"
                  >
                    {duo.status === 'connecting' ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Connecting to Booth…</span>
                      </>
                    ) : (
                      <>
                        <Camera className="h-4 w-4" />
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
            <div className="rounded-xl border border-[#D9381E]/35 bg-[#D9381E]/8 px-3.5 py-2.5 text-xs leading-relaxed text-[#A82714]">
              {duo.errorMessage}
            </div>
          )}

          {/* Privacy Guarantee Footer */}
          <div className="flex items-center gap-2 border-t border-[#D6D0C4]/80 pt-3 text-[11px] text-[#57534C]">
            <ShieldCheck className="h-3.5 w-3.5 flex-shrink-0 text-[#181715]" />
            <span>
              Direct encrypted peer-to-peer WebRTC — video &amp; photos never touch
              our servers.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
