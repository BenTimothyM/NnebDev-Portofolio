(function () {
  try {
    var saved = localStorage.getItem('theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = saved === 'dark' || (!saved && prefersDark);
    if (isDark) {
      document.documentElement.classList.add('dark');
    }
    var favicon = document.getElementById('app-favicon');
    if (favicon) {
      favicon.setAttribute('href', isDark ? '/favicon-dark.svg' : '/favicon-light.svg');
    }
  } catch (e) {}
})();
