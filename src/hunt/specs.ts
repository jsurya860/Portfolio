import type { SpecSection, WorldId } from './types';

/*
 * The requirements each world is tested against: the "expected result".
 * Testers compare what the app does with what it should do. Each list covers
 * the whole product, not just the planted bugs, so it doesn't give answers away.
 */
export const SPECS: Record<WorldId, SpecSection[]> = {
  functional: [
    {
      area: 'Search and browse',
      items: [
        'Search finds books by title or author, whatever upper or lower case is typed.',
        '“Price: low to high” lists books from the cheapest to the most expensive.',
        'Each book shows how many copies are left. Out-of-stock books can’t be added.',
      ],
    },
    {
      area: 'Cart',
      items: [
        'The cart badge always shows how many items are in the cart.',
        'Quantity must be a whole number from 1 up to the number of copies in stock.',
        'Coupon SAVE10 takes 10% off the subtotal, once per order.',
        'VAT is 13% of the subtotal after any discount.',
        'Shipping costs Rs 150. Orders of Rs 2,000 or more ship free.',
      ],
    },
    {
      area: 'Checkout',
      items: [
        'Email must be a complete address, like name@example.com.',
        'Mobile number: 10 digits starting with 96, 97 or 98.',
        'Every error message names the field that is wrong.',
        'Password: at least 8 characters.',
        'One click on “Place order” creates exactly one order. The button is disabled while the order is processing.',
      ],
    },
    {
      area: 'After the order',
      items: [
        'The amount charged equals the cart total the customer saw.',
        'Stock goes down by the quantity ordered.',
        'A new order starts as “Processing”.',
        'Tracking someone else’s order shows only its status, never their items.',
      ],
    },
  ],
  ui: [
    {
      area: 'Content',
      items: [
        'All text is spelled correctly.',
        'Every image loads. If one fails, a designed fallback is shown, never a file name.',
        'Prices use one format everywhere: “Rs 250”.',
        'The footer shows © and the current year.',
      ],
    },
    {
      area: 'Components',
      items: [
        'Buttons show their whole label, on one line, at every screen width.',
        'Cards in the same row share the same alignment and padding.',
        'Icons match their action: a heart to save, a bin only to delete.',
        'All text meets WCAG AA contrast (at least 4.5:1 for body text).',
        'Every form field has a visible label that stays while you type.',
      ],
    },
    {
      area: 'States',
      items: [
        'On hover, a button changes visibly and its text stays readable.',
        'Everything you can Tab to shows a visible focus ring.',
        'Banners, tooltips and confirmations agree on rules and amounts.',
        'Dates use one format everywhere, e.g. “Sat, 3 Apr 2027”.',
        'Dark mode applies to every section of the site.',
      ],
    },
    {
      area: 'Responsive',
      items: [
        'The site works from 360 px wide to desktop with no sideways scrolling. On mobile the navigation collapses into a menu.',
        'Long names wrap inside their card.',
        'Nothing jumps while the page loads: space is reserved for content that arrives late.',
        'Toasts and pop-ups never cover a button the customer needs.',
        'Every pop-up can be closed with a visible ✕ or the Esc key, on every screen size.',
      ],
    },
  ],
  ctf: [
    {
      area: 'Rules of engagement',
      items: [
        'A flag looks like FLAG{…}. Submit the exact text, braces included.',
        'In scope: everything lalpatey.np sends you (pages, source, headers, cookies, files) and your own terminal.',
        'Flags can be hidden in what the site sends, what it stores in your browser, files on your machine, or what the server lets slip.',
        'Explain how you got each flag (the steps box) for bonus points.',
        'Everything is simulated inside this page. Nothing is sent anywhere.',
      ],
    },
  ],
  security: [],
  sqli: [],
};
