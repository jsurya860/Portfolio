import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LogOut } from 'lucide-react';
import { signOut } from '../lib/huntApi';
import './map/map.css';

/** A sign-out control that asks first, in a small dialog. */
export default function SignOutButton({ className, children }: { className?: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) cancel.current?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };
  const confirm = async () => {
    setBusy(true);
    await signOut();
    setBusy(false);
    setOpen(false);
  };

  return (
    <>
      <button ref={trigger} type="button" className={className} onClick={() => setOpen(true)} aria-haspopup="dialog">
        {children ?? <><LogOut className="w-3.5 h-3.5" aria-hidden="true" /> Sign out</>}
      </button>
      {open && (
        <div
          className="hb-modal"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="hb-signout-title"
          aria-describedby="hb-signout-text"
          onKeyDown={(e) => e.key === 'Escape' && !busy && close()}
          onClick={(e) => e.target === e.currentTarget && !busy && close()}
        >
          <div className="hb-modal__card hb-confirm">
            <h2 id="hb-signout-title" className="hm-panel__title">Sign out?</h2>
            <p id="hb-signout-text" className="hb-player__text">
              Your journey, points, streak and exam results are saved to your account. Sign in again with the same email to pick up where you left off.
            </p>
            <div className="hb-confirm__actions">
              <button ref={cancel} type="button" className="btn btn--ghost btn--sm" onClick={close} disabled={busy}>Stay signed in</button>
              <button type="button" className="btn btn--primary btn--sm" onClick={confirm} disabled={busy}>
                <LogOut className="w-4 h-4" aria-hidden="true" /> {busy ? 'Signing out…' : 'Sign out'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
