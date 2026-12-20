import { lazy } from 'react';
import { Bug, Flag, Palette } from 'lucide-react';
import type { WorldDef } from '../types';
import { SPECS } from '../specs';
import { FUNCTIONAL_BUGS } from './functional/bugs';
import { UI_BUGS, UI_META } from './ui/bugs';
import { CTF_BUGS, CTF_META } from './ctf/bugs';

/** Every Bug Hunt world. Bug lists load with the page; each world's app loads only when played. */
export const WORLDS: WorldDef[] = [
  {
    id: 'ui',
    name: 'UI',
    Icon: Palette,
    ...UI_META,
    spec: SPECS.ui,
    bugs: UI_BUGS,
    Component: lazy(() => import('./ui/World')),
  },
  {
    id: 'functional',
    name: 'Functional',
    Icon: Bug,
    product: 'Pustak Ghar bookshop',
    tagline: 'Carts, coupons, checkout and orders',
    blurb: 'An online bookshop with search, a cart, coupons, VAT, shipping and order tracking. Test it like a customer would, then like a tester would.',
    accent: '#2563EB',
    startUrl: 'pustakghar.np',
    briefing: {
      easy: 'The shop just went live and customers are already complaining. Search, add to cart, use the coupon and try to check out.',
      intermediate: 'Marketing wants to launch a sale. Before they do, test the inputs: sorting, quantities and the sign-up form.',
      hard: 'Finance found the numbers don’t always add up. Check the money: boundaries, VAT and what happens when you click twice.',
      super: 'Orders are being placed, but the warehouse and the payment provider disagree with the shop. Follow an order end to end.',
    },
    spec: SPECS.functional,
    bugs: FUNCTIONAL_BUGS,
    Component: lazy(() => import('./functional/World')),
  },
  {
    id: 'ctf',
    name: 'Capture the Flag',
    Icon: Flag,
    flagMode: true,
    ...CTF_META,
    spec: SPECS.ctf,
    bugs: CTF_BUGS,
    Component: lazy(() => import('./ctf/World')),
  },
];

export function findWorld(id: string | null): WorldDef | undefined {
  return WORLDS.find((w) => w.id === id);
}
