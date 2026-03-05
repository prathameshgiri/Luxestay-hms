/**
 * LuxeStay Hotel — User Portal JavaScript
 * © 2026 Poonam Ganachari
 */

const API_BASE = 'http://localhost:3000/api';

/* ════════════════════════════════════════════════════
   STATE
   ════════════════════════════════════════════════════ */
let currentUser = JSON.parse(localStorage.getItem('hotelUser')) || null;
let authToken = localStorage.getItem('hotelToken') || null;
let allRooms = [];
let autoSliderInt = null;
let pollingInt = null;
let currentSlide = 0;

/* ════════════════════════════════════════════════════
   INIT
   ════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
    setMinDates();
    initParticles();
    updateNavUI();
    loadHomeRooms();
    loadTestimonials();
    startAutoSlider();
    initNavbarScroll();
    initCharCounter();

    // Poll bookings every 15 seconds for real-time feel
    if (currentUser) startPolling();
});

/* ════════════════════════════════════════════════════
   CHAR COUNTER FOR CONTACT FORM
   ════════════════════════════════════════════════════ */
function initCharCounter() {
    const ta = document.getElementById('cMessage');
    const counter = document.getElementById('charCounter');
    if (!ta || !counter) return;
    const MAX = 500;
    ta.addEventListener('input', () => {
        const len = ta.value.length;
        counter.textContent = `${len} / ${MAX} characters`;
        counter.className = 'char-counter' + (len > MAX ? ' error' : len > MAX * 0.8 ? ' warn' : '');
        if (len > MAX) ta.value = ta.value.slice(0, MAX);
    });
}

/* ════ FAQ TOGGLE ════ */
function toggleFaq(btn) {
    const answer = btn.nextElementSibling;
    const isOpen = btn.classList.contains('open');
    // Close all
    document.querySelectorAll('.faq-q.open').forEach(b => {
        b.classList.remove('open');
        b.nextElementSibling.classList.remove('open');
    });
    if (!isOpen) {
        btn.classList.add('open');
        answer.classList.add('open');
    }
}

/* ════════════════════════════════════════════════════
   SECTION NAVIGATION
   ════════════════════════════════════════════════════ */
function showSection(name) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(l => {
        l.classList.toggle('active', l.dataset.section === name);
    });

    const target = document.getElementById(`section-${name}`);
    if (target) {
        target.classList.add('active');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Show / hide floating live-chat button
    const chatBtn = document.querySelector('.live-chat-btn');
    if (chatBtn) chatBtn.style.display = name === 'contact' ? 'flex' : 'none';

    // Load data for respective tabs
    if (name === 'rooms') loadAllRooms();
    if (name === 'dashboard') {
        if (!currentUser) { openModal('loginModal'); showSection('home'); return; }
        loadDashboard();
    }
    if (name === 'services') { }
    if (name === 'gallery') { }

    closeMobileMenu();
}

/* ════════════════════════════════════════════════════
   NAVBAR
   ════════════════════════════════════════════════════ */
function initNavbarScroll() {
    window.addEventListener('scroll', () => {
        document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 50);
    });
}
function toggleMobileMenu() {
    document.getElementById('navLinks').classList.toggle('open');
}
function closeMobileMenu() {
    document.getElementById('navLinks').classList.remove('open');
}

/* ════════════════════════════════════════════════════
   PARTICLES
   ════════════════════════════════════════════════════ */
function initParticles() {
    const container = document.getElementById('particles');
    if (!container) return;
    for (let i = 0; i < 18; i++) {
        const p = document.createElement('div');
        p.className = 'particle';
        const size = Math.random() * 6 + 3;
        p.style.cssText = `
      width: ${size}px; height: ${size}px;
      left: ${Math.random() * 100}%;
      animation-duration: ${Math.random() * 15 + 10}s;
      animation-delay: ${Math.random() * -15}s;
      opacity: ${Math.random() * 0.6 + 0.2};
    `;
        container.appendChild(p);
    }
}

/* ════════════════════════════════════════════════════
   DATE HELPERS
   ════════════════════════════════════════════════════ */
function setMinDates() {
    const today = new Date().toISOString().split('T')[0];
    ['qbCheckIn', 'bf-checkin'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.min = today;
    });
    ['qbCheckOut', 'bf-checkout'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.min = today;
    });
}
function formatDate(str) {
    if (!str) return '—';
    return new Date(str).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
function calcNights(checkIn, checkOut) {
    const a = new Date(checkIn), b = new Date(checkOut);
    return Math.ceil((b - a) / (1000 * 60 * 60 * 24));
}

/* ════════════════════════════════════════════════════
   API HELPER
   ════════════════════════════════════════════════════ */
async function api(endpoint, options = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

    const resp = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers: { ...headers, ...(options.headers || {}) }
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.message || 'Request failed');
    return data;
}

/* ════════════════════════════════════════════════════
   AUTH
   ════════════════════════════════════════════════════ */
async function login(e) {
    e.preventDefault();
    const btn = document.getElementById('loginBtn');
    btn.textContent = 'Signing In…'; btn.disabled = true;

    try {
        const data = await api('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                email: document.getElementById('loginEmail').value,
                password: document.getElementById('loginPassword').value,
                role: 'guest'
            })
        });

        authToken = data.token;
        currentUser = data.user;
        localStorage.setItem('hotelToken', authToken);
        localStorage.setItem('hotelUser', JSON.stringify(currentUser));

        closeModal('loginModal');
        updateNavUI();
        showToast('👋 Welcome back, ' + currentUser.name + '!', 'success');
        startPolling();
        showSection('dashboard');
    } catch (err) {
        showFeedback('loginMsg', err.message, 'error');
    } finally {
        btn.textContent = 'Sign In'; btn.disabled = false;
    }
}

async function register(e) {
    e.preventDefault();
    const btn = document.getElementById('registerBtn');
    btn.textContent = 'Creating Account…'; btn.disabled = true;

    try {
        const data = await api('/auth/register', {
            method: 'POST',
            body: JSON.stringify({
                name: document.getElementById('regName').value,
                email: document.getElementById('regEmail').value,
                phone: document.getElementById('regPhone').value,
                password: document.getElementById('regPassword').value
            })
        });

        authToken = data.token;
        currentUser = data.user;
        localStorage.setItem('hotelToken', authToken);
        localStorage.setItem('hotelUser', JSON.stringify(currentUser));

        closeModal('registerModal');
        updateNavUI();
        showToast('🎉 Welcome to LuxeStay, ' + currentUser.name + '!', 'success');
        startPolling();
        showSection('dashboard');
    } catch (err) {
        showFeedback('registerMsg', err.message, 'error');
    } finally {
        btn.textContent = 'Create Account'; btn.disabled = false;
    }
}

function logout() {
    clearInterval(pollingInt);
    authToken = null; currentUser = null;
    localStorage.removeItem('hotelToken');
    localStorage.removeItem('hotelUser');
    updateNavUI();
    showSection('home');
    showToast('👋 Logged out successfully', 'info');
}

function updateNavUI() {
    const actions = document.getElementById('navActions');
    if (currentUser) {
        actions.innerHTML = `
      <button class="btn-outline" onclick="showSection('dashboard')">👤 Dashboard</button>
      <button class="btn-gold" onclick="logout()">Logout</button>
    `;
    } else {
        actions.innerHTML = `
      <button class="btn-outline" onclick="openModal('loginModal')">Sign In</button>
      <button class="btn-gold"    onclick="openModal('registerModal')">Register</button>
    `;
    }
}

/* ════════════════════════════════════════════════════
   ROOMS
   ════════════════════════════════════════════════════ */
async function loadHomeRooms() {
    try {
        const data = await api('/rooms');
        allRooms = data.data;
        renderRoomCards(allRooms.slice(0, 4), 'homeRoomsGrid');
        populateRoomSelect();
    } catch (err) {
        console.error('Failed to load rooms:', err);
    }
}

async function loadAllRooms() {
    try {
        const data = await api('/rooms');
        allRooms = data.data;
        renderRoomCards(allRooms, 'allRoomsGrid');
    } catch (err) {
        document.getElementById('allRoomsGrid').innerHTML =
            '<p class="text-center" style="color:var(--text-sec);grid-column:1/-1">Failed to load rooms. Try refreshing.</p>';
    }
}

function renderRoomCards(rooms, containerId) {
    const grid = document.getElementById(containerId);
    if (!rooms.length) {
        grid.innerHTML = '<p style="color:var(--text-sec);grid-column:1/-1;text-align:center;padding:40px">No rooms match your filter.</p>';
        return;
    }
    grid.innerHTML = rooms.map(room => `
    <div class="room-card" data-id="${room.id}">
      <div class="room-card-img">
        <img src="${room.image}" alt="${room.type}" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&q=80'" />
        <span class="room-badge">Room ${room.number}</span>
        <span class="room-status-badge status-${room.status}">${room.status}</span>
      </div>
      <div class="room-card-body">
        <div class="room-card-header">
          <h3 class="room-type">${room.type}</h3>
          <div class="room-rating">⭐ ${room.rating} <span style="color:var(--text-light);font-weight:400">(${room.reviewCount})</span></div>
        </div>
        <p class="room-desc">${room.description}</p>
        <div class="room-meta">
          <span>🛏 ${room.bedType}</span>
          <span>📐 ${room.size}</span>
          <span>👥 Up to ${room.capacity}</span>
        </div>
        <div class="room-amenities">
          ${room.amenities.slice(0, 3).map(a => `<span class="amenity-tag">${a}</span>`).join('')}
          ${room.amenities.length > 3 ? `<span class="amenity-tag">+${room.amenities.length - 3} more</span>` : ''}
        </div>
        <div class="room-card-footer">
          <div class="room-price">₹${room.price.toLocaleString('en-IN')}<span>/night</span></div>
          <button class="btn-book" onclick="openRoomDetail('${room.id}')">View Details</button>
        </div>
      </div>
    </div>
  `).join('');

    // 3D tilt effect
    grid.querySelectorAll('.room-card').forEach(card => add3DTilt(card));
}

function filterRooms(type, btn) {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const filtered = type === 'all' ? allRooms : allRooms.filter(r => r.type === type);
    renderRoomCards(filtered, 'allRoomsGrid');
}

/* ═══ Room Detail Modal ═══ */
function openRoomDetail(id) {
    const room = allRooms.find(r => r.id === id);
    if (!room) return;

    document.getElementById('roomModalContent').innerHTML = `
    <img class="rdm-img" src="${room.image}" alt="${room.type}" onerror="this.src='https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&q=80'" />
    <button class="modal-close" onclick="closeModal('roomModal')">✕</button>
    <div class="rdm-body">
      <div class="rdm-header">
        <div>
          <h2 class="rdm-title">${room.type}</h2>
          <div class="room-rating" style="margin-top:6px">⭐ ${room.rating} &nbsp; <span style="color:var(--text-light)">${room.reviewCount} reviews</span></div>
        </div>
        <div>
          <div class="rdm-price">₹${room.price.toLocaleString('en-IN')}<small>/night</small></div>
        </div>
      </div>
      <div class="rdm-meta">
        <span>🛏 ${room.bedType}</span>
        <span>📐 ${room.size}</span>
        <span>👥 Up to ${room.capacity} guests</span>
        <span>🏢 Floor ${room.floor}</span>
        <span class="room-status-badge status-${room.status}" style="font-size:0.8rem">${room.status}</span>
      </div>
      <p class="rdm-desc">${room.description}</p>
      <div class="rdm-amenities">
        ${room.amenities.map(a => `<span class="amenity-tag">${a}</span>`).join('')}
      </div>
      ${room.status === 'available'
            ? `<button class="btn-gold full-btn" onclick="bookThisRoom('${room.id}')">Book This Room 🎉</button>`
            : `<button class="btn-gold full-btn" style="opacity:0.5;cursor:not-allowed" disabled>Not Available</button>`
        }
    </div>
  `;
    openModal('roomModal');
}

function bookThisRoom(roomId) {
    closeModal('roomModal');
    if (!currentUser) { openModal('loginModal'); return; }
    document.getElementById('bf-room').value = roomId;
    updateBookingPreview();
    showSection('dashboard');
    showDashTab('bookRoom', document.getElementById('tab-bookRoom'));
}

/* ════════════════════════════════════════════════════
   QUICK SEARCH
   ════════════════════════════════════════════════════ */
function quickSearch() {
    const checkIn = document.getElementById('qbCheckIn').value;
    const checkOut = document.getElementById('qbCheckOut').value;
    const guests = document.getElementById('qbGuests').value;

    if (checkIn && checkOut && new Date(checkIn) >= new Date(checkOut)) {
        showToast('Check-out must be after check-in', 'error'); return;
    }

    showSection('rooms');
    if (checkIn) document.getElementById('bf-checkin').value = checkIn;
    if (checkOut) document.getElementById('bf-checkout').value = checkOut;
    if (guests) document.getElementById('bf-guests').value = guests;
}

/* ════════════════════════════════════════════════════
   DASHBOARD
   ════════════════════════════════════════════════════ */
function loadDashboard() {
    if (!currentUser) return;

    // User info in sidebar
    const initials = currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    document.getElementById('dsUserInfo').innerHTML = `
    <div class="ds-avatar">${initials}</div>
    <div class="ds-name">${currentUser.name}</div>
    <div class="ds-email">${currentUser.email}</div>
    <div class="ds-role">Guest</div>
  `;

    // Pre-fill profile form
    document.getElementById('pf-name').value = currentUser.name || '';
    document.getElementById('pf-email').value = currentUser.email || '';
    document.getElementById('pf-phone').value = currentUser.phone || '';
    document.getElementById('pf-address').value = currentUser.address || '';

    // Populate room select
    populateRoomSelect();
    loadMyBookings();
}

function showDashTab(tabName, btn) {
    document.querySelectorAll('.dash-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.ds-nav-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`dash-${tabName}`).classList.add('active');
    if (btn) btn.classList.add('active');

    if (tabName === 'myBookings') loadMyBookings();
}

/* ════════════════════════════════════════════════════
   BOOKINGS
   ════════════════════════════════════════════════════ */
async function loadMyBookings() {
    const list = document.getElementById('bookingsList');
    list.innerHTML = '<p style="color:var(--text-sec)">Loading bookings…</p>';

    try {
        const data = await api('/bookings');
        if (!data.data.length) {
            list.innerHTML = `
        <div style="text-align:center;padding:60px 20px;color:var(--text-sec)">
          <div style="font-size:3rem;margin-bottom:16px">📅</div>
          <h3 style="margin-bottom:8px">No Bookings Yet</h3>
          <p>Book your first room to see it here!</p>
          <button class="btn-gold" style="margin-top:20px" onclick="showDashTab('bookRoom',document.getElementById('tab-bookRoom'))">Book a Room</button>
        </div>
      `;
            return;
        }

        list.innerHTML = data.data.map(b => `
      <div class="booking-item" id="booking-${b.id}">
        <img class="bi-room-img" src="${b.room?.image || 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=200&q=80'}" alt="Room" />
        <div class="bi-info">
          <h4>${b.room?.type || 'Room'} — #${b.room?.number || '—'}</h4>
          <div class="bi-dates">📅 ${formatDate(b.checkIn)} → ${formatDate(b.checkOut)} &nbsp;|&nbsp; ${b.nights} nights &nbsp;|&nbsp; ${b.guests} guests</div>
          <div class="bi-price">₹${b.totalAmount.toLocaleString('en-IN')}</div>
          <div style="font-size:0.78rem;color:var(--text-light);margin-top:4px">Booked on ${formatDate(b.createdAt)}</div>
          ${b.specialRequests ? `<div style="font-size:0.78rem;color:var(--text-light);margin-top:2px;">📝 ${b.specialRequests}</div>` : ''}
        </div>
        <div class="bi-actions">
          <span class="status-pill status-${b.status}">${b.status}</span>
          ${b.status === 'pending' ? `<button class="btn-cancel" onclick="cancelBooking('${b.id}')">Cancel</button>` : ''}
        </div>
      </div>
    `).join('');
    } catch (err) {
        list.innerHTML = '<p style="color:#ef4444">Failed to load bookings.</p>';
    }
}

async function cancelBooking(id) {
    if (!confirm('Are you sure you want to cancel this booking?')) return;
    try {
        await api(`/bookings/${id}/status`, { method: 'PUT', body: JSON.stringify({ status: 'cancelled' }) });
        showToast('Booking cancelled successfully', 'info');
        loadMyBookings();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function populateRoomSelect() {
    const sel = document.getElementById('bf-room');
    if (!sel) return;
    const available = allRooms.filter(r => r.status === 'available');
    sel.innerHTML = `<option value="">— Select a Room —</option>` +
        available.map(r => `<option value="${r.id}" data-price="${r.price}">${r.type} — Room ${r.number} (₹${r.price.toLocaleString('en-IN')}/night)</option>`).join('');
    if (!available.length) {
        sel.innerHTML = '<option value="">No rooms currently available</option>';
    }
}

function updateBookingPreview() {
    const roomSel = document.getElementById('bf-room');
    const checkIn = document.getElementById('bf-checkin').value;
    const checkOut = document.getElementById('bf-checkout').value;
    const summary = document.getElementById('bookingSummary');
    const co = document.getElementById('bf-checkout');

    if (checkIn) co.min = checkIn;

    if (!roomSel.value || !checkIn || !checkOut) { summary.style.display = 'none'; return; }

    const nights = calcNights(checkIn, checkOut);
    if (nights <= 0) { summary.style.display = 'none'; return; }

    const selected = roomSel.options[roomSel.selectedIndex];
    const price = parseInt(selected.dataset.price || 0);
    const total = nights * price;

    document.getElementById('bs-room').textContent = selected.text.split('(')[0].trim();
    document.getElementById('bs-checkin').textContent = formatDate(checkIn);
    document.getElementById('bs-checkout').textContent = formatDate(checkOut);
    document.getElementById('bs-nights').textContent = `${nights} night${nights > 1 ? 's' : ''}`;
    document.getElementById('bs-total').textContent = `₹${total.toLocaleString('en-IN')}`;
    summary.style.display = 'block';
}

async function submitBooking(e) {
    e.preventDefault();
    const btn = e.target.querySelector('[type="submit"]');
    btn.textContent = 'Confirming…'; btn.disabled = true;

    try {
        const payload = {
            roomId: document.getElementById('bf-room').value,
            checkIn: document.getElementById('bf-checkin').value,
            checkOut: document.getElementById('bf-checkout').value,
            guests: document.getElementById('bf-guests').value,
            specialRequests: document.getElementById('bf-special').value
        };

        const data = await api('/bookings', { method: 'POST', body: JSON.stringify(payload) });
        showFeedback('bookingFormMsg', '🎉 Booking placed! Status: Pending Confirmation.', 'success');
        showToast('Booking created successfully!', 'success');
        e.target.reset();
        document.getElementById('bookingSummary').style.display = 'none';

        // Switch to My Bookings tab after 1s
        setTimeout(() => {
            showDashTab('myBookings', document.getElementById('tab-myBookings'));
        }, 1200);

        // Refresh room list
        const roomData = await api('/rooms');
        allRooms = roomData.data;
        populateRoomSelect();

    } catch (err) {
        showFeedback('bookingFormMsg', err.message, 'error');
    } finally {
        btn.textContent = 'Confirm Booking 🎉'; btn.disabled = false;
    }
}

/* ════════════════════════════════════════════════════
   PROFILE UPDATE
   ════════════════════════════════════════════════════ */
async function updateProfile(e) {
    e.preventDefault();
    try {
        const data = await api(`/guests/${currentUser.id}`, {
            method: 'PUT',
            body: JSON.stringify({
                name: document.getElementById('pf-name').value,
                phone: document.getElementById('pf-phone').value,
                address: document.getElementById('pf-address').value
            })
        });
        currentUser = { ...currentUser, ...data.data };
        localStorage.setItem('hotelUser', JSON.stringify(currentUser));
        showFeedback('profileMsg', 'Profile updated successfully!', 'success');
        showToast('Profile updated!', 'success');
        updateNavUI();
    } catch (err) {
        showFeedback('profileMsg', err.message, 'error');
    }
}

/* ════════════════════════════════════════════════════
   CONTACT FORM
   ════════════════════════════════════════════════════ */
async function submitContact(e) {
    e.preventDefault();
    const btn = document.getElementById('contactSubmitBtn');
    btn.innerHTML = '<span class="send-icon">⏳</span> Sending…'; btn.disabled = true;

    try {
        const subjectEl = document.getElementById('cSubject');
        const subject = subjectEl.tagName === 'SELECT'
            ? subjectEl.options[subjectEl.selectedIndex].value
            : subjectEl.value;

        await api('/messages', {
            method: 'POST',
            body: JSON.stringify({
                name: document.getElementById('cName').value,
                email: document.getElementById('cEmail').value,
                phone: document.getElementById('cPhone')?.value || '',
                subject,
                message: document.getElementById('cMessage').value
            })
        });
        showFeedback('contactFormMsg', '✅ Message sent! We\'ll get back to you within 2 hours.', 'success');
        showToast('✅ Message sent to our team!', 'success');
        document.getElementById('contactForm').reset();
        const counter = document.getElementById('charCounter');
        if (counter) counter.textContent = '0 / 500 characters';
    } catch (err) {
        showFeedback('contactFormMsg', err.message, 'error');
    } finally {
        btn.innerHTML = '<span class="send-icon">✈️</span> Send Message'; btn.disabled = false;
    }
}

/* ════════════════════════════════════════════════════
   TESTIMONIALS / SLIDER
   ════════════════════════════════════════════════════ */
async function loadTestimonials() {
    try {
        const data = await api('/reviews');
        renderTestimonials(data.data);
    } catch {
        // Use static fallback
        renderTestimonials([
            { guestName: 'Poonam G.', rating: 5, comment: 'Absolutely stunning property! The staff was incredibly welcoming, and the room exceeded all expectations.', avatar: 'https://images.unsplash.com/photo-1494790108755-2616b332c03a?w=100&q=80' },
            { guestName: 'Arjun Mehta', rating: 5, comment: 'The Suite Room was magnificent. Panoramic views, impeccable service, and a spa that rejuvenated my soul.', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80' },
            { guestName: 'Priya Nair', rating: 4, comment: 'A wonderful family stay! The kids loved the pool, and we appreciated the spacious family room.', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&q=80' }
        ]);
    }
}

function renderTestimonials(reviews) {
    const slider = document.getElementById('testimonialsSlider');
    const dots = document.getElementById('sliderDots');
    if (!reviews.length || !slider) return;

    slider.innerHTML = reviews.map((r, i) => `
    <div class="testimonial-card ${i === 0 ? 'active' : ''}" id="slide-${i}">
      <div class="t-quote">"</div>
      <p class="t-text">${r.comment}</p>
      <div class="t-author">
        <img class="t-avatar" src="${r.avatar || 'https://images.unsplash.com/photo-1494790108755-2616b332c03a?w=100&q=80'}" alt="${r.guestName}" onerror="this.src='https://images.unsplash.com/photo-1494790108755-2616b332c03a?w=100&q=80'" />
        <div>
          <div class="t-name">${r.guestName}</div>
          <div class="t-stars">${'⭐'.repeat(r.rating)}</div>
        </div>
      </div>
    </div>
  `).join('');

    dots.innerHTML = reviews.map((_, i) => `
    <div class="s-dot ${i === 0 ? 'active' : ''}" onclick="goToSlide(${i})"></div>
  `).join('');

    currentSlide = 0;
}

function startAutoSlider() {
    autoSliderInt = setInterval(() => {
        const slides = document.querySelectorAll('.testimonial-card');
        if (!slides.length) return;
        goToSlide((currentSlide + 1) % slides.length);
    }, 4500);
}

function goToSlide(i) {
    const slides = document.querySelectorAll('.testimonial-card');
    const dots = document.querySelectorAll('.s-dot');
    if (!slides.length) return;
    slides.forEach(s => s.classList.remove('active'));
    dots.forEach(d => d.classList.remove('active'));
    slides[i]?.classList.add('active');
    dots[i]?.classList.add('active');
    currentSlide = i;
}

/* ════════════════════════════════════════════════════
   REAL-TIME POLLING
   ════════════════════════════════════════════════════ */
function startPolling() {
    clearInterval(pollingInt);
    pollingInt = setInterval(async () => {
        const dashTab = document.getElementById('dash-myBookings');
        if (dashTab && dashTab.classList.contains('active') && currentUser) {
            await loadMyBookings();
        }
    }, 15000);
}

/* ════════════════════════════════════════════════════
   MODALS
   ════════════════════════════════════════════════════ */
function openModal(id) {
    document.getElementById(id).classList.add('open');
    document.body.style.overflow = 'hidden';
}
function closeModal(id) {
    document.getElementById(id).classList.remove('open');
    document.body.style.overflow = '';
}
function switchModal(from, to) {
    closeModal(from); setTimeout(() => openModal(to), 200);
}
// Close modal on backdrop click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
        if (e.target === overlay) closeModal(overlay.id);
    });
});

/* ════════════════════════════════════════════════════
   UI HELPERS
   ════════════════════════════════════════════════════ */
function togglePw(inputId, btn) {
    const inp = document.getElementById(inputId);
    if (inp.type === 'password') { inp.type = 'text'; btn.textContent = '🙈'; }
    else { inp.type = 'password'; btn.textContent = '👁'; }
}

function showFeedback(id, msg, type) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg;
    el.className = `form-feedback ${type}`;
    setTimeout(() => { el.className = 'form-feedback'; }, 5000);
}

function showToast(msg, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icons = { success: '✅', error: '❌', info: 'ℹ️' };
    toast.innerHTML = `<span>${icons[type] || '🔔'}</span> <span>${msg}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'toast-out 0.4s ease both';
        setTimeout(() => toast.remove(), 400);
    }, 3500);
}

/* ─── 3D Tilt on room cards ─────────────────────── */
function add3DTilt(card) {
    card.addEventListener('mousemove', e => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        card.style.transform = `perspective(800px) rotateX(${-y / 25}deg) rotateY(${x / 25}deg) translateY(-8px)`;
    });
    card.addEventListener('mouseleave', () => {
        card.style.transform = '';
    });
}
