/**
 * Bugs planted on purpose in the Bug Hunt shop (src/playground/Shop.tsx).
 * A report finds a bug when both its area and its category match.
 * Each area + category pair must be unique.
 */

export const AREAS = {
  header: 'Header / cart badge',
  search: 'Search',
  'product-list': 'Product list & sorting',
  'cart-qty': 'Cart quantity',
  coupon: 'Coupon code',
  totals: 'Cart totals (VAT)',
  shipping: 'Shipping charge',
  'signup-email': 'Sign-up: email',
  'signup-password': 'Sign-up: password',
  'signup-phone': 'Sign-up: phone',
  'order-confirmation': 'Order confirmation',
  'order-tracking': 'Order tracking',
} as const;

export const CATEGORIES = {
  functional: 'Functional / logic',
  validation: 'Input validation',
  boundary: 'Boundary / off-by-one',
  ui: 'UI / wrong text or state',
  accessibility: 'Accessibility',
  api: 'API / integration',
  security: 'Security',
} as const;

export type Area = keyof typeof AREAS;
export type Category = keyof typeof CATEGORIES;

export interface PlantedBug {
  id: string;
  area: Area;
  category: Category;
  title: string;
  hint: string;
  explanation: string;
  lesson: string;
}

export const BUGS: PlantedBug[] = [
  {
    id: 'search-case',
    area: 'search',
    category: 'functional',
    title: 'Search is case-sensitive',
    hint: 'Search for a book you can see, but type it in lowercase.',
    explanation: '"Muna Madan" is found, "muna madan" returns nothing. The search compares text without normalising case.',
    lesson: 'Always test search with different cases, extra spaces and partial words.',
  },
  {
    id: 'sort-string',
    area: 'product-list',
    category: 'functional',
    title: 'Price sort orders prices as text',
    hint: 'Sort by price and read the prices from top to bottom.',
    explanation: 'Rs 1,200 appears before Rs 350 because prices are compared as strings ("1200" < "350"), not numbers.',
    lesson: 'Check sorting with values of different lengths: 9, 10, 100.',
  },
  {
    id: 'low-contrast',
    area: 'product-list',
    category: 'accessibility',
    title: '"In stock" text is nearly invisible',
    hint: 'Look closely at the small text on each product card.',
    explanation: 'The stock text is light grey on white, a contrast ratio of about 1.5:1. WCAG AA needs at least 4.5:1 for normal text.',
    lesson: 'Use a contrast checker on small, grey "secondary" text. It fails more often than anything else.',
  },
  {
    id: 'qty-negative',
    area: 'cart-qty',
    category: 'validation',
    title: 'Quantity accepts zero and negative numbers',
    hint: 'What is the smallest quantity you can order?',
    explanation: 'Typing -2 is accepted and makes the subtotal negative. The field never checks for values below 1.',
    lesson: 'Every numeric input needs its invalid partitions tested: zero, negative, decimal, empty.',
  },
  {
    id: 'qty-stock',
    area: 'cart-qty',
    category: 'boundary',
    title: 'You can order one more than is in stock',
    hint: 'A product says "Only 3 left". Try ordering exactly at and just above that.',
    explanation: 'The stock check uses qty > stock + 1, so stock + 1 is accepted. A classic off-by-one.',
    lesson: 'Boundary value analysis: test stock, stock + 1 and stock − 1.',
  },
  {
    id: 'coupon-stack',
    area: 'coupon',
    category: 'functional',
    title: 'The same coupon can be applied again and again',
    hint: 'Apply SAVE10. Then apply it again.',
    explanation: 'Each click on Apply adds another 10% discount. Apply it ten times and the order is free.',
    lesson: 'Repeat actions: double-click, apply twice, submit twice, go back and resubmit.',
  },
  {
    id: 'vat-before-discount',
    area: 'totals',
    category: 'functional',
    title: 'VAT is charged on the price before the discount',
    hint: 'Apply a coupon and check the VAT line with a calculator.',
    explanation: 'VAT (13%) should be calculated after the discount. Here it is calculated on the full subtotal, so customers overpay.',
    lesson: 'Recalculate money yourself. Order of operations in totals is a common source of defects.',
  },
  {
    id: 'shipping-boundary',
    area: 'shipping',
    category: 'boundary',
    title: 'Exactly Rs 2,000 still pays shipping',
    hint: 'The banner promises free shipping from Rs 2,000. Make the subtotal exactly 2,000.',
    explanation: 'The rule says "Rs 2,000 or more" but the code uses subtotal > 2000, so an order of exactly 2,000 is charged Rs 150.',
    lesson: 'When a requirement says "or more", test the exact boundary value.',
  },
  {
    id: 'badge-stale',
    area: 'header',
    category: 'ui',
    title: 'Cart badge doesn’t go down when you remove items',
    hint: 'Add two books, then remove one. Watch the header.',
    explanation: 'The badge only updates when you add to the cart, so after removing items it shows the wrong count.',
    lesson: 'After every action, check all the places the same data is shown, not just the one you changed.',
  },
  {
    id: 'email-no-domain',
    area: 'signup-email',
    category: 'validation',
    title: 'Email "sita@" is accepted',
    hint: 'Try an email address that is missing something after the @.',
    explanation: 'The check only looks for text followed by @. Addresses with no domain pass and orders can’t be confirmed by email.',
    lesson: 'Test email fields with: no @, no domain, no TLD, spaces, two @ signs.',
  },
  {
    id: 'password-length',
    area: 'signup-password',
    category: 'boundary',
    title: 'Password rule says 8 characters but 6 is accepted',
    hint: 'Read the password hint, then try a shorter password.',
    explanation: 'The hint says "at least 8 characters" but the code checks length >= 6. The requirement and the implementation disagree.',
    lesson: 'Test exactly at the documented boundary (7 and 8), not just "short" and "long".',
  },
  {
    id: 'phone-message',
    area: 'signup-phone',
    category: 'ui',
    title: 'Invalid phone shows an email error',
    hint: 'Enter a phone number that is too short and read the error message.',
    explanation: 'A bad phone number shows "Please enter a valid email address", so users fix the wrong field.',
    lesson: 'Read every error message. Wrong or copy-pasted messages are real defects.',
  },
  {
    id: 'order-total-mismatch',
    area: 'order-confirmation',
    category: 'api',
    title: 'Amount charged differs from the cart total',
    hint: 'Place an order with a coupon and compare both totals.',
    explanation: 'The (mock) order API recalculates the total but ignores the discount, so the customer is charged more than the cart showed.',
    lesson: 'Compare what the UI shows with what the API stores and returns. They are calculated in different places.',
  },
  {
    id: 'idor-tracking',
    area: 'order-tracking',
    category: 'security',
    title: 'Anyone can see other customers’ orders',
    hint: 'Your order has a number. Try the numbers just before it.',
    explanation: 'Order tracking returns any order by number, including other customers’ names, phones and addresses. The server never checks ownership (IDOR).',
    lesson: 'Change ids in URLs and forms. Broken access control is the top web security risk.',
  },
];

export function findBug(area: Area, category: Category): PlantedBug | undefined {
  return BUGS.find((b) => b.area === area && b.category === category);
}

export function score(found: number, falseReports: number, hints: number): number {
  return Math.max(0, found * 10 - falseReports * 2 - hints * 3);
}
