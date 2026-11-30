// Automatically synchronize active navigation item and responsive collapse behavior
(function () {
  function initStudentHeader() {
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
    const collapseEl = document.getElementById('studentNavCollapse');

    navLinks.forEach((link) => {
      const href = (link.getAttribute('href') || '').split('/').pop().toLowerCase();
      if (targetHref && href === targetHref) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
      }

      link.addEventListener('click', () => {
        if (collapseEl && collapseEl.classList.contains('show') && window.bootstrap && window.bootstrap.Collapse) {
          const instance = window.bootstrap.Collapse.getInstance(collapseEl) || new window.bootstrap.Collapse(collapseEl, { toggle: false });
          instance.hide();
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStudentHeader);
  } else {
    initStudentHeader();
  }
})();
