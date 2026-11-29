// DOM Initialization
document.addEventListener('DOMContentLoaded', () => {
  setupProfileDropdown();
  setupLogout();
  const student = checkStudentAuth();
  if (student) {
    loadStudentMetrics(student);
    loadRecentRegistrations(student);
    loadNotificationBadge();
  }
});

// Auth Check
function checkStudentAuth() {
  const isLoggedOut = sessionStorage.getItem('campusfest_logged_out') === 'true';
  const userRaw = localStorage.getItem('campusfest_current_user') || sessionStorage.getItem('campusfest_current_user');
  let student = null;

  if (userRaw && !isLoggedOut) {
    try {
      student = JSON.parse(userRaw);
    } catch (e) {
      console.error(e);
    }
  }

  if (isLoggedOut || (userRaw && (!student || student.role !== 'student'))) {
    window.location.href = 'login.html';
    return null;
  }

  if (!student) {
    student = {
      id: 'usr-student-1',
      name: 'Alex Mercer',
      email: 'alex.mercer@marwadiuniversity.ac.in',
      password: 'password123',
      role: 'student',
      department: 'Computer Science',
      semester: '5th Semester',
      enrollmentNo: 'CS2021045',
      phone: '+91 9876543210'
    };
    localStorage.setItem('campusfest_current_user', JSON.stringify(student));
  }

  const displayName = student.name || student.fullName || (student.email ? student.email.split('@')[0] : 'Student');

  const welcomeHeading = document.getElementById('welcomeHeading');
  if (welcomeHeading) {
    welcomeHeading.textContent = `Welcome back, ${displayName}!`;
  }

  const navStudentName = document.getElementById('navStudentName');
  if (navStudentName) {
    navStudentName.textContent = displayName;
  }

  return student;
}

function getStudentRegistrations(allRegistrations, student) {
  const email = (student.email || '').trim().toLowerCase();
  const enrollmentNo = (student.enrollmentNo || '').trim().toLowerCase();

  return allRegistrations.filter(r => {
    const regEmail = (r.studentEmail || '').trim().toLowerCase();
    if (email && regEmail) {
      return regEmail === email;
    }
    const regEnroll = (r.enrollmentNo || '').trim().toLowerCase();
    return Boolean(enrollmentNo && regEnroll && regEnroll === enrollmentNo);
  });
}

function findMatchedEvent(reg, allEvents) {
  return allEvents.find(e => e.id === reg.eventId || (reg.eventName && e.name === reg.eventName));
}

function isRegistrationCompleted(reg, matchedEvt) {
  const status = (reg.status || '').trim().toLowerCase();
  if (status === 'completed') {
    return true;
  }
  const dateStr = (matchedEvt && matchedEvt.date) || reg.date;
  if (!dateStr) return false;
  const parsedTime = Date.parse(dateStr);
  if (Number.isNaN(parsedTime)) return false;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  return parsedTime < todayStart.getTime();
}

function loadStudentMetrics(student) {
  const regRaw = localStorage.getItem('campusfest_registrations');
  const evtRaw = localStorage.getItem('campusfest_events');
  let allRegistrations = [];
  let allEvents = [];

  try {
    allRegistrations = regRaw ? JSON.parse(regRaw) : [];
  } catch (e) {
    allRegistrations = [];
  }
  try {
    allEvents = evtRaw ? JSON.parse(evtRaw) : [];
  } catch (e) {
    allEvents = [];
  }

  const studentRegs = getStudentRegistrations(allRegistrations, student)
    .filter(r => (r.status || '').trim().toLowerCase() !== 'cancelled');

  const totalRegistered = studentRegs.length;
  const completed = studentRegs.filter(r => isRegistrationCompleted(r, findMatchedEvent(r, allEvents))).length;
  const upcoming = totalRegistered - completed;

  const totalEl = document.getElementById('metricTotalRegistered');
  const upcomingEl = document.getElementById('metricUpcomingEvents');
  const completedEl = document.getElementById('metricCompletedEvents');

  if (totalEl) totalEl.textContent = totalRegistered;
  if (upcomingEl) upcomingEl.textContent = upcoming;
  if (completedEl) completedEl.textContent = completed;
}

function loadRecentRegistrations(student) {
  const container = document.getElementById('recentRegList');
  if (!container) return;

  const regRaw = localStorage.getItem('campusfest_registrations');
  const evtRaw = localStorage.getItem('campusfest_events');
  let allRegs = [];
  let allEvents = [];

  try {
    allRegs = regRaw ? JSON.parse(regRaw) : [];
  } catch (e) {
    allRegs = [];
  }
  try {
    allEvents = evtRaw ? JSON.parse(evtRaw) : [];
  } catch (e) {
    allEvents = [];
  }

  const studentRegs = getStudentRegistrations(allRegs, student)
    .filter(r => (r.status || '').trim().toLowerCase() !== 'cancelled');

  if (studentRegs.length === 0) {
    container.innerHTML = `
      <div class="reg-empty-state">
        You have not registered for any events yet. <a href="events.html" class="reg-empty-link">Browse Events</a>
      </div>
    `;
    return;
  }

  const recent = studentRegs.slice(-3).reverse();

  container.innerHTML = recent.map(reg => {
    const matchedEvt = findMatchedEvent(reg, allEvents);
    const imgUrl = (matchedEvt && matchedEvt.image) ? matchedEvt.image : (reg.image || 'assets/images/tech-symposium.jpg');
    const eventTitle = reg.eventName || (matchedEvt && matchedEvt.name) || 'Campus Event';
    const eventDate = reg.date || (matchedEvt && matchedEvt.date) || 'Upcoming';
    const eventVenue = reg.venue || (matchedEvt && matchedEvt.venue) || 'Campus';

    return `
      <div class="reg-item-row">
        <div class="reg-item-media">
          <img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(eventTitle)}">
        </div>
        <div class="reg-item-info">
          <h4 class="reg-item-title">${escapeHtml(eventTitle)}</h4>
          <div class="reg-item-meta">
            <span class="reg-item-meta-item"><i class="bi bi-calendar3"></i> ${escapeHtml(eventDate)}</span>
            <span class="reg-item-meta-dot" aria-hidden="true">&bull;</span>
            <span class="reg-item-meta-item"><i class="bi bi-geo-alt"></i> ${escapeHtml(eventVenue)}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function loadNotificationBadge() {
  const notifRaw = localStorage.getItem('campusfest_notifications');
  if (!notifRaw) return;

  try {
    const notifs = JSON.parse(notifRaw);
    const unreadCount = notifs.filter(n => !n.read).length;
    const badge = document.getElementById('notifBadge');
    if (badge) {
      if (unreadCount > 0) {
        badge.textContent = unreadCount;
        badge.style.display = 'inline-block';
      } else {
        badge.style.display = 'none';
      }
    }
  } catch (e) {
    console.error(e);
  }
}

// Profile Menu
window.toggleStudentProfileMenu = function(btn, event) {
  if (event) {
    if (typeof event.preventDefault === 'function') event.preventDefault();
    if (typeof event.stopPropagation === 'function') event.stopPropagation();
  }
  const trigger = (btn && typeof btn.closest === 'function') ? btn : (event ? (event.currentTarget || event.target) : null);
  const parent = trigger ? trigger.closest('.header-profile-dropdown') : document.querySelector('.header-profile-dropdown');
  if (!parent) return;
  const menu = parent.querySelector('.student-profile-menu');
  if (!menu) return;

  const isCurrentlyOpen = menu.classList.contains('show');

  document.querySelectorAll('.student-profile-menu.show').forEach(m => {
    m.classList.remove('show');
    const toggleBtn = m.closest('.header-profile-dropdown')?.querySelector('.header-profile-btn');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.classList.remove('show');
    }
  });

  if (!isCurrentlyOpen) {
    menu.classList.add('show');
    const toggleBtn = parent.querySelector('.header-profile-btn');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', 'true');
      toggleBtn.classList.add('show');
    }
  }
};

function setupProfileDropdown() {
  document.querySelectorAll('.header-profile-btn').forEach(btn => {
    btn.onclick = function(e) {
      window.toggleStudentProfileMenu(btn, e);
    };
  });

  document.querySelectorAll('.student-profile-menu .profile-dropdown-item').forEach(item => {
    item.addEventListener('click', () => {
      document.querySelectorAll('.student-profile-menu.show').forEach(menu => {
        menu.classList.remove('show');
        const btn = menu.closest('.header-profile-dropdown')?.querySelector('.header-profile-btn');
        if (btn) {
          btn.setAttribute('aria-expanded', 'false');
          btn.classList.remove('show');
        }
      });
    });
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.header-profile-dropdown')) {
      document.querySelectorAll('.student-profile-menu.show').forEach(menu => {
        menu.classList.remove('show');
        const btn = menu.closest('.header-profile-dropdown')?.querySelector('.header-profile-btn');
        if (btn) {
          btn.setAttribute('aria-expanded', 'false');
          btn.classList.remove('show');
        }
      });
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.student-profile-menu.show').forEach(menu => {
        menu.classList.remove('show');
        const btn = menu.closest('.header-profile-dropdown')?.querySelector('.header-profile-btn');
        if (btn) {
          btn.setAttribute('aria-expanded', 'false');
          btn.classList.remove('show');
        }
      });
    }
  });
}

// Logout Handler
function setupLogout() {
  const logoutBtns = document.querySelectorAll('.student-logout-btn, #studentLogoutBtn, .studentLogoutBtn');
  logoutBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      sessionStorage.setItem('campusfest_logged_out', 'true');
      localStorage.removeItem('campusfest_current_user');
      sessionStorage.removeItem('campusfest_current_user');
      window.location.href = 'login.html';
    });
  });
}

// Helper Utilities
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
