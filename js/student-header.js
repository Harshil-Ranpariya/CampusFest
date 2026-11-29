// Automatically synchronize active navigation item based on current client-side page
(function () {
  function syncActiveNav() {
    const path = (window.location.pathname || '').split('/').pop().toLowerCase() || 'student-dashboard.html';
    const routeToNavHref = {
      'student-dashboard.html': 'student-dashboard.html',
      'events.html': 'events.html',
      'event-detail.html': 'events.html',
      'my-registration.html': 'my-registration.html',
      'student-about.html': 'student-about.html',
      'notifications.html': 'notifications.html'
    };

    const targetHref = routeToNavHref[path] || null;
    const navLinks = document.querySelectorAll('.site-header .header-nav-links .nav-link');

    navLinks.forEach((link) => {
      const href = (link.getAttribute('href') || '').split('/').pop().toLowerCase();
      if (targetHref && href === targetHref) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncActiveNav);
  } else {
    syncActiveNav();
  }
})();
