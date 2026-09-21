// Run before styles and React to avoid a flash of the wrong theme.
(() => {
  let saved
  try { saved = localStorage.getItem('theme') } catch { /* Storage may be unavailable. */ }
  const theme = saved === 'light' || saved === 'dark'
    ? saved
    : window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  document.documentElement.dataset.theme = theme
  document.documentElement.dataset.bsTheme = theme
  document.documentElement.style.colorScheme = theme
})()
