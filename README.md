# 🏨 LuxeStay — Hotel Management System

LuxeStay is a **production-ready, enterprise-level Hotel Management System** built designed to handle all aspects of hotel operations. 
This project was specifically developed as a **College Project for Poonam Ganachari**.

The system features two fully functioning and interconnected portals:
1. **User Portal**: A beautiful, modern front-facing website where guests can browse rooms, make realtime bookings, manage their dashboard profiles, and send contact messages.
2. **Admin Panel**: A centralized, secure dashboard where hotel administrators can manage rooms, approve/cancel bookings, view guest statistics, and reply to guest contact messages in real-time.

Built with Node.js, Express, and Vanilla JS, it functions as a highly scalable and interactive Single Page Application (SPA).

---

## 🚀 How to Run the Project

Follow these steps to get the Hotel Management System up and running on your local machine:

### 1. Install Dependencies
Open your terminal, navigate to the `backend` folder, and install the required Node.js packages:
```bash
cd backend
npm install
```

### 2. Start the Application
Once the dependencies are installed, start the server:
```bash
npm start
```
*(Alternatively, use `npm run dev` if you are actively making code changes and want the server to auto-restart).*

### 3. Access the Portals
Starting the server automatically launches **both** the User Portal and the Admin Panel simultaneously on different ports:

| Portal | Local URL |
|--------|-----------|
| 👤 **User Portal** | http://localhost:3000 |
| 🛠 **Admin Panel** | http://localhost:3001/admin |

---

## 🔐 Demo Login Credentials

You can test the functionality of the system using the following pre-configured credentials:

### 👤 Guest / User Login
Account to access the User Booking Dashboard:
- **URL:** [http://localhost:3000](http://localhost:3000)
- **Email:** `poonam@user.com`
- **Password:** `1234`

### 🛠 Admin Login
Account to access the Admin Management Panel:
- **URL:** [http://localhost:3001/admin](http://localhost:3001/admin)
- **Email:** `poonam@admin.com`
- **Password:** `1234`

---

## 🌐 Key Features

### User Portal (Port 3000)
- 🏠 **Stunning UI/UX:** Hero section with 3D floating cards & particle animations.
- 🛏 **Interactive Browsing:** Room catalog with 3D hover tilt effects.
- 📅 **Smart Bookings:** Room booking checkout process with date conflict detection.
- 👤 **Guest Dashboard:** Secure area to view, track & cancel pending bookings.
- 💬 **Live Contact Section:** Send messages directly to the admin with real-time character counters & FAQ sections.
- 🔐 **Security:** Full JWT-based authentication system.

### Admin Panel (Port 3001/admin)
- 📊 **Real-Time Analytics:** Dashboard with revenue, occupancy stats, and immediate booking sync (5-second auto-polling).
- 📅 **Manage Bookings:** Instantly confirm, complete, or cancel guest reservations.
- 🛏 **Room Inventory:** Full CRUD capabilities — add, edit, and delete hotel rooms.
- 👥 **Guest Database:** View all registered guests and their total booking counts.
- 💬 **Message Center:** Read and reply to contact form submissions from the User Portal directly.

---

## 📁 Project Structure

```
hotel management system/
├── backend/
│   ├── data/
│   │   └── db.json            # JSON database (MongoDB-ready)
│   ├── middleware/
│   │   └── auth.js            # JWT authentication & route guards
│   ├── routes/
│   │   ├── auth.js            # Login & Register controllers
│   │   ├── rooms.js           # Room inventory APIs
│   │   ├── bookings.js        # Reservation APIs
│   │   ├── guests.js          # Guest data APIs
│   │   ├── messages.js        # Contact message handlers
│   │   └── reviews.js         # Testimonial APIs
│   ├── utils/
│   │   └── db.js              # JSON DB read/write helper
│   ├── server.js              # Dual Express server configuration
│   └── package.json           # Node project dependencies
├── frontend/                  # 👤 User Portal Files
│   ├── index.html
│   ├── style.css
│   └── app.js
└── admin/                     # 🛠 Admin Panel Files
    ├── index.html
    ├── admin.css
    └── admin.js
```

---

## 🎨 Tech Stack & Design

- **Backend Stack:** Node.js, Express.js, JWT, CORS, Bcrypt (ready).
- **Frontend Stack:** HTML5, Vanilla JavaScript (ES6+), Vanilla CSS3.
- **Design Theme:** Luxury hotel aesthetic featuring Gold (`#C9A84C`) and Deep Purple (`#6B3FA0`) accents.
- **UI Elements:** Glassmorphism, 3D tilt interactions, floating notification toasts, and custom modals.
- **Responsive:** Fluid operation across Mobile, Tablet, and Desktop resolutions.

---

## 👨‍💻 Developed By

**Developed by:** Prathamesh Giri  
🌐 **Portfolio:** [https://prathameshgiri.in/](https://prathameshgiri.in/)  
🏗️ **Projects:** [https://build.prathameshgiri.in/](https://build.prathameshgiri.in/)

**Project Owner:**  
This Hotel Management System was developed exclusively for **Poonam Ganachari** as a capstone **College Project**.

*(© 2026 Poonam Ganachari. All Rights Reserved.)*
