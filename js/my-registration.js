let currentStudent = null;
let allStudentRegistrations = [];
let activeFilter = 'all';
let pendingCancelId = null;

// DOM Initialization
document.addEventListener('DOMContentLoaded', () => {
  setupProfileDropdown();
  setupLogout();
  currentStudent = checkStudentAuth();
  loadRegistrations();
  setupFilterDropdown();
  setupCancelModal();
  loadNotificationBadge();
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

  const navStudentName = document.getElementById('navStudentName');
  if (navStudentName) navStudentName.textContent = student.name;
  return student;
}

function getStudentRegistrations(allRegs, student) {
  const email = (student.email || '').trim().toLowerCase();
  const enrollmentNo = (student.enrollmentNo || '').trim().toLowerCase();

  return allRegs.filter(r => {
    const regEmail = (r.studentEmail || '').trim().toLowerCase();
    if (email && regEmail) {
      return regEmail === email;
    }
    const regEnroll = (r.enrollmentNo || '').trim().toLowerCase();
    return Boolean(enrollmentNo && regEnroll && regEnroll === enrollmentNo);
  });
}

function getAllEvents() {
  const evtRaw = localStorage.getItem('campusfest_events');
  try {
    const parsed = evtRaw ? JSON.parse(evtRaw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function findMatchedEvent(reg, allEvents) {
  return allEvents.find(e => e.id === reg.eventId || (reg.eventName && e.name === reg.eventName));
}

function isRegistrationCompleted(reg, matchedEvt) {
  const status = (reg.status || '').trim().toLowerCase();
  if (status === 'completed') return true;
  const dateStr = (matchedEvt && matchedEvt.date) || reg.date;
  if (!dateStr) return false;
  const parsed = Date.parse(dateStr);
  if (Number.isNaN(parsed)) return false;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  return parsed < todayStart.getTime();
}

function loadRegistrations() {
  const regRaw = localStorage.getItem('campusfest_registrations');
  let regs = [];
  try {
    const parsed = regRaw ? JSON.parse(regRaw) : [];
    regs = Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    regs = [];
  }

  allStudentRegistrations = getStudentRegistrations(regs, currentStudent)
    .filter(r => (r.status || '').trim().toLowerCase() !== 'cancelled');

  renderRegistrationsTable();
}

function setupFilterDropdown() {
  const dropdownItems = document.querySelectorAll('.filter-opt');
  const labelEl = document.getElementById('currentFilterLabel');

  dropdownItems.forEach(item => {
    item.addEventListener('click', () => {
      dropdownItems.forEach(i => i.classList.remove('active'));
      item.classList.add('active');

      activeFilter = item.getAttribute('data-filter') || 'all';
      if (labelEl) {
        if (activeFilter === 'upcoming') {
          labelEl.textContent = 'Upcoming Events';
        } else if (activeFilter === 'completed') {
          labelEl.textContent = 'Completed Events';
        } else {
          labelEl.textContent = 'Filter';
        }
      }
      renderRegistrationsTable();
    });
  });
}

function renderRegistrationsTable() {
  const tbody = document.getElementById('registrationsTableBody');
  if (!tbody) return;

  const allEvents = getAllEvents();

  if (allStudentRegistrations.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" class="reg-empty-state">
          <i class="bi bi-calendar-x" style="font-size: 2rem; color: #64748b;"></i>
          <p class="mt-2 mb-1 fw-semibold text-dark">You haven't registered for any events yet.</p>
          <a href="events.html" class="reg-empty-link">Browse Events</a>
        </td>
      </tr>
    `;
    return;
  }

  const filtered = allStudentRegistrations
    .filter(r => {
      if (activeFilter === 'all') return true;
      const completed = isRegistrationCompleted(r, findMatchedEvent(r, allEvents));
      if (activeFilter === 'completed') return completed;
      if (activeFilter === 'upcoming') return !completed;
      return r.status && r.status.toLowerCase() === activeFilter.toLowerCase();
    })
    .slice()
    .sort((a, b) => {
      const evtA = findMatchedEvent(a, allEvents);
      const evtB = findMatchedEvent(b, allEvents);
      const timeA = Date.parse((evtA && evtA.date) || a.date || '');
      const timeB = Date.parse((evtB && evtB.date) || b.date || '');
      if (Number.isNaN(timeA) && Number.isNaN(timeB)) return 0;
      if (Number.isNaN(timeA)) return 1;
      if (Number.isNaN(timeB)) return -1;
      return timeA - timeB;
    });

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" class="reg-empty-state">
          <i class="bi bi-inbox" style="font-size: 2rem; color: #64748b;"></i>
          <p class="mt-2 mb-0">No event registrations found for this filter.</p>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map(r => {
    const matchedEvt = findMatchedEvent(r, allEvents);
    const eventName = r.eventName || (matchedEvt && matchedEvt.name) || 'Campus Event';
    const eventDate = r.date || (matchedEvt && matchedEvt.date) || 'TBA';
    const eventTime = r.time || (matchedEvt && matchedEvt.time) || 'All Day';
    const eventVenue = r.venue || (matchedEvt && matchedEvt.venue) || 'Campus Venue';
    const registeredOn = r.registeredOn || 'Recently';

    return `
      <tr>
        <td class="event-cell-name">
          <span>${escapeHtml(eventName)}</span>
        </td>
        <td class="date-time-cell">
          <div class="date-text"><i class="bi bi-calendar3"></i><span>${escapeHtml(eventDate)}</span></div>
          <div class="time-text"><i class="bi bi-clock"></i><span>${escapeHtml(eventTime)}</span></div>
        </td>
        <td>
          <span>${escapeHtml(eventVenue)}</span>
        </td>
        <td>
          <span>${escapeHtml(registeredOn)}</span>
        </td>
      </tr>
    `;
  }).join('');
}

window.openCancelModal = function(regId, eventName) {
  pendingCancelId = regId;
  const nameEl = document.getElementById('modalEventName');
  if (nameEl) nameEl.textContent = eventName;

  const modalEl = document.getElementById('cancelConfirmModal');
  if (modalEl && window.bootstrap) {
    const modal = new bootstrap.Modal(modalEl);
    modal.show();
  }
};

function setupCancelModal() {
  const confirmBtn = document.getElementById('confirmCancelBtn');
  if (!confirmBtn) return;

  confirmBtn.addEventListener('click', () => {
    if (!pendingCancelId) return;

    const regRaw = localStorage.getItem('campusfest_registrations');
    if (!regRaw) return;

    let regs = JSON.parse(regRaw);
    const targetIdx = regs.findIndex(r => r.id === pendingCancelId);

    if (targetIdx !== -1) {
      const removed = regs[targetIdx];
      regs.splice(targetIdx, 1);
      localStorage.setItem('campusfest_registrations', JSON.stringify(regs));

      const evtRaw = localStorage.getItem('campusfest_events');
      if (evtRaw && removed.eventId) {
        let events = JSON.parse(evtRaw);
        const evt = events.find(e => e.id === removed.eventId);
        if (evt && typeof evt.seatsLeft === 'number') {
          evt.seatsLeft += 1;
          localStorage.setItem('campusfest_events', JSON.stringify(events));
        }
      }

      const notifRaw = localStorage.getItem('campusfest_notifications');
      let notifs = notifRaw ? JSON.parse(notifRaw) : [];
      notifs.unshift({
        id: 'notif-' + Date.now(),
        title: `Registration Cancelled: ${removed.eventName}`,
        message: `Your registration for ${removed.eventName} has been cancelled successfully.`,
        time: 'Just now',
        type: 'info',
        read: false
      });
      localStorage.setItem('campusfest_notifications', JSON.stringify(notifs));

      const modalEl = document.getElementById('cancelConfirmModal');
      const modalInstance = bootstrap.Modal.getInstance(modalEl);
      if (modalInstance) modalInstance.hide();

      const alertBox = document.getElementById('cancelAlert');
      if (alertBox) {
        alertBox.textContent = `Registration for "${removed.eventName}" has been cancelled.`;
        alertBox.classList.remove('d-none');
        setTimeout(() => alertBox.classList.add('d-none'), 4000);
      }

      loadRegistrations();
      loadNotificationBadge();
    }
  });
}

function loadNotificationBadge() {
  const notifRaw = localStorage.getItem('campusfest_notifications');
  if (!notifRaw) return;
  try {
    const notifs = JSON.parse(notifRaw);
    const unread = notifs.filter(n => !n.read).length;
    const badge = document.getElementById('notifBadge');
    if (badge && unread > 0) {
      badge.textContent = unread;
      badge.style.display = 'inline-block';
    }
  } catch (e) {}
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
