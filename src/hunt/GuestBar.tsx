import { ShieldCheck, UserRound } from 'lucide-react';
import './map/map.css';

/** Tells a guest where their progress is kept, with a way to move it to an account. */
export default function GuestBar({ onSignIn }: { onSignIn: () => void }) {
  return (
    <div className="hb-guest">
      <p>
        <UserRound className="w-4 h-4" aria-hidden="true" />
        <span>You’re a guest, so your progress is saved in this browser only.</span>
      </p>
      <button type="button" className="btn btn--ghost btn--sm" onClick={onSignIn}>
        <ShieldCheck className="w-4 h-4" aria-hidden="true" /> Save it to an account
      </button>
    </div>
  );
}
