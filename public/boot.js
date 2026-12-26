/*
 * Runs before the first paint (a separate file because the site's security
 * policy blocks inline scripts). Sets the saved theme, so the page doesn't
 * flash the wrong colours, and marks that JavaScript works, so the plain text
 * written for search engines stays hidden while the app loads.
 * Keep the theme rule in step with src/contexts/ThemeContext.tsx.
 */
(function () {
  var root = document.documentElement;
  var saved = null;
  try {
    saved = localStorage.getItem('theme');
  } catch (e) {
    /* storage blocked */
  }
  var dark = saved === 'dark' || (saved !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  if (dark) root.classList.add('dark');
  root.classList.add('booting');
  // If the app never starts, show the plain text and its links instead of a spinner.
  setTimeout(function () {
    root.classList.remove('booting');
  }, 15000);
})();
