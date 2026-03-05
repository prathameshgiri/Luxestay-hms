/**
 * LuxeStay Hotel — Admin Panel JavaScript
 * © 2026 Poonam Ganachari
 */

const API_BASE = 'http://localhost:3001/api';

/* ════ STATE ════ */
let adminToken = localStorage.getItem('adminToken') || null;
let adminUser = JSON.parse(localStorage.getItem('adminUser')) || null;
let allBookings = [];
let allRooms = [];
let allMessages = [];
let currentMsgId = null;
let pollingInt = null;

/* ════ INIT ════ */
document.addEventListener('DOMContentLoaded', () => {
    initParticles();
    startClock();

    if (adminToken && adminUser) {
        showAdminApp();
    }
});

/* ════ CLOCK ════ */
function startClock() {
    function update() {
        const el = document.getElementById('topbarTime');
        if (el) el.textContent = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }
    update(); setInterval(update, 1000);
}

/* ════ PARTICLES ════ */
function initParticles() {
    const c = document.getElementById('loginParticles'); if (!c) return;
    for (let i = 0; i < 20; i++) {
        const p = document.createElement('div');
        const sz = Math.random() * 5 + 2;
        p.style.cssText = `position:absolute; width:${sz}px; height:${sz}px; border-radius:50%;
      background:radial-gradient(circle, rgba(201,168,76,0.5) 0%, transparent 70%);
      left:${Math.random() * 100}%; animation:float-p ${Math.random() * 15 + 10}s linear ${Math.random() * -15}s infinite;`;
        c.appendChild(p);
    }
    const style = document.createElement('style');
    style.textContent = `@keyframes float-p {
    0%   { transform:translateY(100vh); opacity:0; }
    10%  { opacity:1; }
    90%  { opacity:1; }
    100% { transform:translateY(-100px); opacity:0; }
  }`;
    document.head.appendChild(style);
}

/* ════ API HELPER ════ */
async function api(endpoint, options = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (adminToken) headers['Authorization'] = `Bearer ${adminToken}`;
    const resp = await fetch(`${API_BASE}${endpoint}`, {
        ...options, headers: { ...headers, ...(options.headers || {}) }
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.message || 'Request failed');
    return data;
}

/* ════ LOGIN ════ */
async function adminLogin(e) {
    e.preventDefault();
    const btn = document.getElementById('loginBtn');
    btn.textContent = 'Verifying…'; btn.disabled = true;

    try {
        const data = await api('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                email: document.getElementById('adEmail').value,
                password: document.getElementById('adPassword').value,
                role: 'admin'
            })
        });

        adminToken = data.token;
        adminUser = data.user;
        localStorage.setItem('adminToken', adminToken);
        localStorage.setItem('adminUser', JSON.stringify(adminUser));

        showAdminApp();
        showToast('Welcome back, Admin!', 'success');
    } catch (err) {
        showFeedback('loginMsg', err.message, 'error');
    } finally {
        btn.textContent = 'Sign In →'; btn.disabled = false;
    }
}

function showAdminApp() {
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('adminApp').classList.remove('hidden');

    // Admin info
    const initials = adminUser.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    document.getElementById('sidebarAdminInfo').innerHTML = `
    <div class="sa-avatar">${initials}</div>
    <div class="sa-name">${adminUser.name}</div>
    <div class="sa-role">Administrator</div>
  `;
    document.getElementById('topbarAdmin').textContent = adminUser.name;

    loadDashboard();
    startPolling();
}

function adminLogout() {
    clearInterval(pollingInt);
    adminToken = null; adminUser = null;
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    document.getElementById('loginScreen').classList.remove('hidden');
    document.getElementById('adminApp').classList.add('hidden');
    showToast('Logged out successfully', 'info');
}

/* ════ NAVIGATION ════ */
function switchTab(name, btn) {
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.snav-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`tab-${name}`).classList.add('active');
    if (btn) btn.classList.add('active');

    const titles = { dashboard: 'Dashboard', bookings: 'Booking Management', rooms: 'Room Management', guests: 'Guest Management', messages: 'Messages' };
    document.getElementById('topbarTitle').textContent = titles[name] || 'Admin';

    if (name === 'dashboard') loadDashboard();
    if (name === 'bookings') loadBookings();
    if (name === 'rooms') loadRooms();
    if (name === 'guests') loadGuests();
    if (name === 'messages') loadMessages();
}

function toggleSidebar() {
    document.querySelector('.sidebar').classList.toggle('open');
    document.querySelector('.admin-app').classList.toggle('sidebar-collapsed');
}

/* ════ DASHBOARD ════ */
async function loadDashboard() {
    try {
        const [statsData, booksData, msgsData] = await Promise.all([
            api('/bookings/stats/summary'),
            api('/bookings'),
            api('/messages')
        ]);

        renderStats(statsData.data);
        renderRecentBookings(booksData.data.slice(0, 5));
        renderRecentMessages(msgsData.data.slice(0, 4));
        updateBadges(statsData.data);
    } catch (err) {
        console.error('Dashboard load error:', err);
    }
}

function renderStats(s) {
    document.getElementById('statsGrid').innerHTML = `
    <div class="stat-card">
      <div class="sc-icon">👥</div>
      <div class="sc-value">${s.totalGuests}</div>
      <div class="sc-label">Total Guests</div>
      <div class="sc-change up">↑ Registered Users</div>
    </div>
    <div class="stat-card">
      <div class="sc-icon">📅</div>
      <div class="sc-value">${s.totalBookings}</div>
      <div class="sc-label">Total Bookings</div>
      <div class="sc-change">${s.pendingBookings} pending</div>
    </div>
    <div class="stat-card">
      <div class="sc-icon">🛏</div>
      <div class="sc-value">${s.activeRooms}</div>
      <div class="sc-label">Occupied Rooms</div>
      <div class="sc-change up">${s.availableRooms} available</div>
    </div>
    <div class="stat-card">
      <div class="sc-icon">📥</div>
      <div class="sc-value">${s.todayCheckIns}</div>
      <div class="sc-label">Today's Check-Ins</div>
      <div class="sc-change">${s.todayCheckOuts} check-outs</div>
    </div>
    <div class="stat-card">
      <div class="sc-icon">💰</div>
      <div class="sc-value">₹${(s.totalRevenue / 100000).toFixed(1)}L</div>
      <div class="sc-label">Total Revenue</div>
      <div class="sc-change up">↑ Confirmed + Completed</div>
    </div>
    <div class="stat-card">
      <div class="sc-icon">💬</div>
      <div class="sc-value">${s.unreadMessages}</div>
      <div class="sc-label">Unread Messages</div>
      <div class="sc-change ${s.unreadMessages > 0 ? 'down' : 'up'}">${s.unreadMessages > 0 ? 'Needs attention' : 'All caught up!'}</div>
    </div>
  `;
}

function renderRecentBookings(bookings) {
    const el = document.getElementById('recentBookings');
    if (!bookings.length) {
        el.innerHTML = '<p style="padding:24px;color:var(--text-sec);text-align:center">No bookings yet.</p>';
        return;
    }
    el.innerHTML = bookings.map(b => `
    <div class="mini-booking-item">
      <div class="mb-info">
        <strong>${b.guestName}</strong>
        <span>${b.room?.type || 'Room'} &nbsp;|&nbsp; ${formatDate(b.checkIn)}</span>
      </div>
      <div style="text-align:right">
        <span class="status-pill status-${b.status}">${b.status}</span>
        <div style="color:var(--gold);font-weight:700;font-size:0.85rem;margin-top:4px">₹${b.totalAmount?.toLocaleString('en-IN')}</div>
      </div>
    </div>
  `).join('');
}

function renderRecentMessages(msgs) {
    const el = document.getElementById('recentMessages');
    if (!msgs.length) {
        el.innerHTML = '<p style="padding:24px;color:var(--text-sec);text-align:center">No messages yet.</p>';
        return;
    }
    el.innerHTML = msgs.map(m => `
    <div class="mini-msg-item">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div class="mm-name">${m.name} <span style="color:var(--text-light);font-weight:400;font-size:0.78rem">— ${m.email}</span></div>
        <span class="status-pill status-${m.status}" style="font-size:0.68rem">${m.status}</span>
      </div>
      <div class="mm-text">${m.subject}: ${m.message}</div>
    </div>
  `).join('');
}

function updateBadges(s) {
    const pb = document.getElementById('pendingBadge');
    const mb = document.getElementById('msgBadge');
    pb.textContent = s.pendingBookings > 0 ? s.pendingBookings : '';
    mb.textContent = s.unreadMessages > 0 ? s.unreadMessages : '';
}

/* ════ BOOKINGS ════ */
async function loadBookings() {
    try {
        const data = await api('/bookings');
        allBookings = data.data;
        renderBookingsTable(allBookings);
    } catch (err) {
        showToast('Failed to load bookings', 'error');
    }
}

function renderBookingsTable(bookings) {
    const tbody = document.getElementById('bookingsBody');
    if (!bookings.length) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:40px;color:var(--text-sec)">No bookings found.</td></tr>`;
        return;
    }
    tbody.innerHTML = bookings.map(b => `
    <tr>
      <td><strong>${b.guestName}</strong><br/><span style="color:var(--text-sec);font-size:0.78rem">${b.guestEmail}</span></td>
      <td>${b.room?.type || '—'} #${b.room?.number || '—'}</td>
      <td>${formatDate(b.checkIn)}</td>
      <td>${formatDate(b.checkOut)}</td>
      <td>${b.nights}</td>
      <td style="color:var(--gold);font-weight:700">₹${b.totalAmount?.toLocaleString('en-IN')}</td>
      <td><span class="status-pill status-${b.status}">${b.status}</span></td>
      <td>
        <div class="action-btns">
          ${b.status === 'pending' ? `<button class="btn-sm btn-approve"  onclick="updateBookingStatus('${b.id}','confirmed')">✓ Confirm</button>` : ''}
          ${b.status === 'confirmed' ? `<button class="btn-sm btn-complete" onclick="updateBookingStatus('${b.id}','completed')">🏁 Complete</button>` : ''}
          ${['pending', 'confirmed'].includes(b.status) ? `<button class="btn-sm btn-cancel" onclick="updateBookingStatus('${b.id}','cancelled')">✕ Cancel</button>` : ''}
        </div>
      </td>
    </tr>
  `).join('');
}

function filterBookings(status, btn) {
    document.querySelectorAll('#tab-bookings .filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const filtered = status === 'all' ? allBookings : allBookings.filter(b => b.status === status);
    renderBookingsTable(filtered);
}

async function updateBookingStatus(id, status) {
    try {
        await api(`/bookings/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) });
        showToast(`Booking ${status}!`, 'success');
        await loadBookings();
        await loadDashboard();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

/* ════ ROOMS ════ */
async function loadRooms() {
    try {
        const data = await api('/rooms');
        allRooms = data.data;
        renderRoomsGrid(allRooms);
    } catch (err) {
        showToast('Failed to load rooms', 'error');
    }
}

function renderRoomsGrid(rooms) {
    const grid = document.getElementById('roomsAdminGrid');
    if (!rooms.length) {
        grid.innerHTML = '<p style="color:var(--text-sec);grid-column:1/-1;text-align:center;padding:40px">No rooms found.</p>';
        return;
    }
    grid.innerHTML = rooms.map(r => `
    <div class="room-admin-card">
      <div class="rac-img">
        <img src="${r.image}" alt="${r.type}" onerror="this.src='https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=400&q=80'" />
        <span class="status-pill status-${r.status} rac-status">${r.status}</span>
      </div>
      <div class="rac-body">
        <div class="rac-header">
          <div>
            <div class="rac-type">${r.type}</div>
            <div class="rac-num">Room ${r.number} · Floor ${r.floor}</div>
          </div>
          <div class="rac-price">₹${r.price.toLocaleString('en-IN')}<span style="font-size:0.7rem;color:var(--text-sec);font-family:Inter">/night</span></div>
        </div>
        <div class="rac-meta">🛏 ${r.bedType} &nbsp;·&nbsp; 📐 ${r.size} &nbsp;·&nbsp; 👥 ${r.capacity} guests &nbsp;·&nbsp; ⭐ ${r.rating}</div>
        <div class="rac-actions">
          <button class="btn-sm btn-edit" onclick="editRoom('${r.id}')">✏️ Edit</button>
          <button class="btn-sm btn-delete" onclick="deleteRoom('${r.id}')">🗑 Delete</button>
        </div>
      </div>
    </div>
  `).join('');
}

function openRoomModal(room = null) {
    document.getElementById('roomModalTitle').textContent = room ? 'Edit Room' : 'Add New Room';
    document.getElementById('rf-id').value = room?.id || '';
    document.getElementById('rf-type').value = room?.type || 'Standard Room';
    document.getElementById('rf-number').value = room?.number || '';
    document.getElementById('rf-price').value = room?.price || '';
    document.getElementById('rf-capacity').value = room?.capacity || 2;
    document.getElementById('rf-floor').value = room?.floor || 1;
    document.getElementById('rf-size').value = room?.size || '';
    document.getElementById('rf-bed').value = room?.bedType || '';
    document.getElementById('rf-status').value = room?.status || 'available';
    document.getElementById('rf-image').value = room?.image || '';
    document.getElementById('rf-desc').value = room?.description || '';
    document.getElementById('rf-amenities').value = room?.amenities?.join(', ') || '';
    document.getElementById('saveRoomBtn').textContent = room ? 'Update Room' : 'Save Room';
    openAdminModal('roomModal');
}

function editRoom(id) {
    const room = allRooms.find(r => r.id === id);
    if (room) openRoomModal(room);
}

async function saveRoom(e) {
    e.preventDefault();
    const btn = document.getElementById('saveRoomBtn');
    btn.textContent = 'Saving…'; btn.disabled = true;

    const id = document.getElementById('rf-id').value;
    const body = {
        type: document.getElementById('rf-type').value,
        number: document.getElementById('rf-number').value,
        price: parseFloat(document.getElementById('rf-price').value),
        capacity: parseInt(document.getElementById('rf-capacity').value),
        floor: parseInt(document.getElementById('rf-floor').value),
        size: document.getElementById('rf-size').value,
        bedType: document.getElementById('rf-bed').value,
        status: document.getElementById('rf-status').value,
        image: document.getElementById('rf-image').value,
        description: document.getElementById('rf-desc').value,
        amenities: document.getElementById('rf-amenities').value.split(',').map(a => a.trim()).filter(Boolean)
    };

    try {
        if (id) {
            await api(`/rooms/${id}`, { method: 'PUT', body: JSON.stringify(body) });
            showToast('Room updated successfully!', 'success');
        } else {
            await api('/rooms', { method: 'POST', body: JSON.stringify(body) });
            showToast('Room added successfully!', 'success');
        }
        closeAdminModal('roomModal');
        loadRooms();
        loadDashboard();
    } catch (err) {
        showFeedback('roomFormMsg', err.message, 'error');
    } finally {
        btn.textContent = id ? 'Update Room' : 'Save Room';
        btn.disabled = false;
    }
}

async function deleteRoom(id) {
    if (!confirm('Are you sure you want to delete this room? This cannot be undone.')) return;
    try {
        await api(`/rooms/${id}`, { method: 'DELETE' });
        showToast('Room deleted', 'info');
        loadRooms();
        loadDashboard();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

/* ════ GUESTS ════ */
async function loadGuests() {
    try {
        const data = await api('/guests');
        const tbody = document.getElementById('guestsBody');
        if (!data.data.length) {
            tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:40px;color:var(--text-sec)">No guests registered yet.</td></tr>`;
            return;
        }
        tbody.innerHTML = data.data.map(g => `
      <tr>
        <td><strong>${g.name}</strong></td>
        <td>${g.email}</td>
        <td>${g.phone || '—'}</td>
        <td><span style="background:rgba(107,63,160,0.1);color:var(--purple);padding:3px 10px;border-radius:50px;font-size:0.8rem;font-weight:700">${g.bookingCount || 0} bookings</span></td>
        <td>${formatDate(g.createdAt)}</td>
      </tr>
    `).join('');
    } catch (err) {
        showToast('Failed to load guests', 'error');
    }
}

/* ════ MESSAGES ════ */
async function loadMessages() {
    try {
        const data = await api('/messages');
        allMessages = data.data;
        renderMessages(allMessages);
    } catch (err) {
        showToast('Failed to load messages', 'error');
    }
}

function renderMessages(messages) {
    const list = document.getElementById('messagesList');
    if (!messages.length) {
        list.innerHTML = '<div style="text-align:center;padding:60px;color:var(--text-sec)"><div style="font-size:3rem;margin-bottom:16px">💬</div><h3>No messages yet</h3></div>';
        return;
    }
    list.innerHTML = messages.map(m => `
    <div class="message-card ${m.status}" id="msg-${m.id}">
      <div class="mc-header">
        <div class="mc-sender">
          <h4>${m.name}</h4>
          <p>${m.email}</p>
        </div>
        <div class="mc-meta">
          <span class="status-pill status-${m.status}">${m.status}</span>
          <span style="color:var(--text-light);font-size:0.78rem">${formatDate(m.createdAt)}</span>
        </div>
      </div>
      <div class="mc-subject">📌 ${m.subject}</div>
      <div class="mc-text">${m.message}</div>
      ${m.reply ? `<div class="mc-reply"><strong>✔ Your Reply:</strong><p>${m.reply}</p></div>` : ''}
      <div class="mc-actions">
        ${m.status !== 'resolved' ? `
          <button class="btn-sm btn-reply" onclick="openReplyModal('${m.id}')">💬 Reply</button>
          <button class="btn-sm btn-resolve" onclick="resolveMessage('${m.id}')">✓ Mark Resolved</button>
        ` : ''}
        ${m.status === 'unread' ? `<button class="btn-sm btn-edit" onclick="markMsgRead('${m.id}')">👁 Mark Read</button>` : ''}
        <button class="btn-sm btn-delete" onclick="deleteMessage('${m.id}')">🗑 Delete</button>
      </div>
    </div>
  `).join('');
}

function openReplyModal(msgId) {
    currentMsgId = msgId;
    const msg = allMessages.find(m => m.id === msgId);
    if (!msg) return;
    document.getElementById('replyMsgDetail').innerHTML = `
    <div style="background:var(--bg);border-radius:10px;padding:16px;margin-bottom:20px">
      <strong>${msg.name}</strong> — <span style="color:var(--text-sec)">${msg.email}</span>
      <p style="margin-top:8px;color:var(--text-sec);font-size:0.875rem">${msg.message}</p>
    </div>
  `;
    document.getElementById('replyText').value = msg.reply || '';
    openAdminModal('replyModal');
}

async function sendReply() {
    const reply = document.getElementById('replyText').value.trim();
    if (!reply) { showToast('Please write a reply', 'error'); return; }
    try {
        await api(`/messages/${currentMsgId}`, {
            method: 'PUT', body: JSON.stringify({ reply, status: 'resolved' })
        });
        showToast('Reply sent!', 'success');
        closeAdminModal('replyModal');
        loadMessages();
        loadDashboard();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function resolveMessage(id) {
    try {
        await api(`/messages/${id}`, { method: 'PUT', body: JSON.stringify({ status: 'resolved' }) });
        showToast('Marked as resolved', 'success');
        loadMessages(); loadDashboard();
    } catch (err) { showToast(err.message, 'error'); }
}

async function markMsgRead(id) {
    try {
        await api(`/messages/${id}`, { method: 'PUT', body: JSON.stringify({ status: 'read' }) });
        loadMessages(); loadDashboard();
    } catch (err) { showToast(err.message, 'error'); }
}

async function deleteMessage(id) {
    if (!confirm('Delete this message?')) return;
    try {
        await api(`/messages/${id}`, { method: 'DELETE' });
        showToast('Message deleted', 'info');
        loadMessages(); loadDashboard();
    } catch (err) { showToast(err.message, 'error'); }
}

/* ════ REAL-TIME POLLING ════ */
function startPolling() {
    clearInterval(pollingInt);
    pollingInt = setInterval(async () => {
        try {
            const statsData = await api('/bookings/stats/summary');
            updateBadges(statsData.data);

            // Auto-refresh active tab data
            const activeTab = document.querySelector('.tab-content.active');
            if (activeTab?.id === 'tab-dashboard') renderStats(statsData.data);
            if (activeTab?.id === 'tab-bookings') loadBookings();
            if (activeTab?.id === 'tab-messages') loadMessages();
        } catch { }
    }, 5000);
}

/* ════ MODAL HELPERS ════ */
function openAdminModal(id) {
    document.getElementById(id).classList.add('open');
    document.body.style.overflow = 'hidden';
}
function closeAdminModal(id) {
    document.getElementById(id).classList.remove('open');
    document.body.style.overflow = '';
}
document.querySelectorAll('.modal-overlay').forEach(o => {
    o.addEventListener('click', e => { if (e.target === o) closeAdminModal(o.id); });
});

/* ════ UTIL ════ */
function formatDate(str) {
    if (!str) return '—';
    return new Date(str).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function togglePw(inputId, btn) {
    const inp = document.getElementById(inputId);
    inp.type = inp.type === 'password' ? 'text' : 'password';
    btn.textContent = inp.type === 'password' ? '👁' : '🙈';
}

function showFeedback(id, msg, type) {
    const el = document.getElementById(id); if (!el) return;
    el.textContent = msg; el.className = `form-feedback ${type}`;
    setTimeout(() => { el.className = 'form-feedback'; }, 5000);
}

function showToast(msg, type = 'info') {
    const c = document.getElementById('toastContainer');
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    const icons = { success: '✅', error: '❌', info: 'ℹ️' };
    t.innerHTML = `<span>${icons[type] || '🔔'}</span> <span>${msg}</span>`;
    c.appendChild(t);
    setTimeout(() => {
        t.style.animation = 'toast-out 0.4s ease both';
        setTimeout(() => t.remove(), 400);
    }, 3500);
}
