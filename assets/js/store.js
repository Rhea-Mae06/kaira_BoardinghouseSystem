/* ============================================================
   Boarding House System — shared data layer, auth & UI helpers
   Pure HTML/CSS/JS. Data is persisted in localStorage.
   ============================================================ */
(function (global) {
  "use strict";

  const DB_KEY = "kaira_db_v5";
  const SESSION_KEY = "kaira_session_v1";

  /* Local room photos (real photography, cropped for the cards) */
  const PHOTOS = {
    "r-1": "assets/img/photos/room-1.jpg",
    "r-2": "assets/img/photos/room-2.jpg",
    "r-3": "assets/img/photos/room-3.jpg",
    "r-4": "assets/img/photos/room-4.jpg",
    "r-5": "assets/img/photos/room-5.jpg",
    "r-6": "assets/img/photos/room-6.jpg",
  };

  /* ---------- utilities ---------- */
  const uid = (p) => p + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const iso = (d) => d.toISOString().slice(0, 10);
  const addDays = (n) => iso(new Date(Date.now() + n * 86400000));
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
  const money = (n) => "\u20B1" + Number(n || 0).toLocaleString("en-PH");
  const fmtDate = (d) =>
    d ? new Date(d + "T00:00:00").toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }) : "—";

  /* ---------- seed data ---------- */
  function seed() {
    const owner = {
      id: "u-owner", name: "Kaira Dela Cruz", email: "kaira@gmail.com",
      contact: "0917 555 0101", password: "admin123", role: "owner",
      createdAt: addDays(-240),
    };
    const tenants = [
      { id: "u-tenant", name: "Juan Dela Cruz", email: "tenant@gmail.com", contact: "0918 555 0202", password: "tenant123", role: "tenant", createdAt: addDays(-40) },
      { id: "u-maria", name: "Maria Santos", email: "maria@example.com", contact: "0919 555 0303", password: "tenant123", role: "tenant", createdAt: addDays(-20) },
      { id: "u-pedro", name: "Pedro Reyes", email: "pedro@example.com", contact: "0920 555 0404", password: "tenant123", role: "tenant", createdAt: addDays(-12) },
    ];

    const rooms = [
      {
        id: "r-1", title: "Sunrise Room A", house: "Main House", location: "Brgy. Lahug, Cebu City",
        price: 2500, capacity: 2, slots: 2, available: true, image: "assets/img/room-1.svg",
        amenities: ["WiFi", "Aircon", "Own CR", "Study Desk"],
        description: "A bright corner room with morning sunlight, a comfortable double deck, and a private bathroom. Perfect for students or working professionals who want a quiet space near the city.",
      },
      {
        id: "r-2", title: "Sunset Room B", house: "Main House", location: "Brgy. Lahug, Cebu City",
        price: 3200, capacity: 2, slots: 1, available: true, image: "assets/img/room-2.svg",
        amenities: ["WiFi", "Aircon", "Own CR", "Balcony"],
        description: "Relax after a long day on your own private balcony overlooking the neighborhood. Comes with airconditioning, a queen-size bed, and a spacious private bathroom.",
      },
      {
        id: "r-3", title: "Garden View Room C", house: "Garden Annex", location: "Brgy. Banilad, Cebu City",
        price: 2000, capacity: 1, slots: 3, available: true, image: "assets/img/room-3.svg",
        amenities: ["WiFi", "Electric Fan", "Shared CR", "Cabinet"],
        description: "An affordable single room facing our small garden. Ideal for budget-conscious tenants who still want a clean, safe, and well-ventilated space.",
      },
      {
        id: "r-4", title: "Veranda Suite D", house: "Garden Annex", location: "Brgy. Talamban, Cebu City",
        price: 4500, capacity: 3, slots: 1, available: true, image: "assets/img/room-4.svg",
        amenities: ["WiFi", "Aircon", "Own CR", "Kitchenette"],
        description: "Our biggest suite with a mini kitchenette and dining nook. Great for small families or friends who want to share a space without sacrificing comfort.",
      },
      {
        id: "r-5", title: "Cozy Single E", house: "IT Park House", location: "Brgy. Apas, Cebu City",
        price: 1800, capacity: 1, slots: 2, available: true, image: "assets/img/room-5.svg",
        amenities: ["WiFi", "Electric Fan", "Shared CR"],
        description: "A no-frills single room just minutes away from IT Park. Walking distance to convenience stores, food stalls, and public transport.",
      },
      {
        id: "r-6", title: "Family Room F", house: "IT Park House", location: "Brgy. Mabolo, Cebu City",
        price: 5500, capacity: 4, slots: 1, available: true, image: "assets/img/room-6.svg",
        amenities: ["WiFi", "Aircon", "Own CR", "Parking"],
        description: "Spacious family room with two double decks, airconditioning, and reserved parking. Located in a gated compound with 24/7 security.",
      },
    ];

    rooms.forEach((r) => {
      r.photo = PHOTOS[r.id] || "";
      if (r.photo) r.image = r.photo;
    });

    const bookings = [
      {
        id: "b-1", roomId: "r-2", tenantId: "u-tenant", tenantName: "Juan Dela Cruz",
        tenantEmail: "tenant@gmail.com", tenantContact: "0918 555 0202",
        moveInDate: addDays(14), months: 6, occupants: 1,
        notes: "I can visit the office this weekend to submit my requirements.",
        status: "Pending", createdAt: addDays(-2), decidedAt: null, adminNote: "",
      },
      {
        id: "b-2", roomId: "r-1", tenantId: "u-maria", tenantName: "Maria Santos",
        tenantEmail: "maria@example.com", tenantContact: "0919 555 0303",
        moveInDate: addDays(7), months: 12, occupants: 2,
        notes: "Moving in with my sister. Please let us know the downpayment details.",
        status: "Approved", createdAt: addDays(-6), decidedAt: addDays(-4),
        adminNote: "Approved! Please visit the office with a valid ID and 1 month advance + 1 month deposit.",
      },
      {
        id: "b-3", roomId: "r-3", tenantId: "u-pedro", tenantName: "Pedro Reyes",
        tenantEmail: "pedro@example.com", tenantContact: "0920 555 0404",
        moveInDate: addDays(3), months: 3, occupants: 1,
        notes: "Night shift worker, I need a quiet room.",
        status: "Rejected", createdAt: addDays(-9), decidedAt: addDays(-8),
        adminNote: "Sorry, the room is already reserved by another tenant for your target date.",
      },
      {
        id: "b-4", roomId: "r-5", tenantId: "u-tenant", tenantName: "Juan Dela Cruz",
        tenantEmail: "tenant@gmail.com", tenantContact: "0918 555 0202",
        moveInDate: addDays(21), months: 3, occupants: 1,
        notes: "I can visit the office this week to complete the requirements.",
        status: "Approved", createdAt: addDays(-5), decidedAt: addDays(-3),
        adminNote: "Approved! Please visit the office with a valid ID and prepare 1 month advance + 1 month deposit.",
      },
    ];

    return { users: [owner, ...tenants], rooms, bookings };
  }

  /* ---------- persistence ---------- */
  function read() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (!raw) {
        const db = seed();
        localStorage.setItem(DB_KEY, JSON.stringify(db));
        return db;
      }
      const db = JSON.parse(raw);
      const owner = db.users.find((u) => u.id === "u-owner");
      if (owner && owner.email.toLowerCase() === "admin@kaira.com" &&
          !db.users.some((u) => u.id !== "u-owner" && u.email.toLowerCase() === "kaira@gmail.com")) {
        owner.email = "kaira@gmail.com";
        localStorage.setItem(DB_KEY, JSON.stringify(db));
      }
      return db;
    } catch (e) {
      const db = seed();
      try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (_) {}
      return db;
    }
  }

  function write(db) {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  }

  /* ---------- session ---------- */
  function currentUser() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      return read().users.find((u) => u.id === s.userId) || null;
    } catch (e) { return null; }
  }

  function login(email, password) {
    const db = read();
    const user = db.users.find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase());
    if (!user) return { ok: false, error: "No account found with that email address." };
    if (user.password !== password) return { ok: false, error: "Incorrect password. Please try again." };
    localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id }));
    return { ok: true, user };
  }

  function register(data) {
    const db = read();
    const email = String(data.email).trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return { ok: false, error: "That email is already registered. Try logging in instead." };
    }
    const role = "tenant";
    const user = {
      id: uid("u"), name: String(data.name).trim(), email,
      contact: String(data.contact).trim(), password: data.password,
      role, createdAt: iso(new Date()),
    };
    db.users.push(user);
    write(db);
    localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id }));
    return { ok: true, user };
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY);
  }

  /* ---------- rooms ---------- */
  function getRooms() { return read().rooms; }
  function getRoom(id) { return read().rooms.find((r) => r.id === id) || null; }

  function photoOf(room) {
    if (!room) return "assets/img/logo.svg";
    return room.photo || room.image || "assets/img/logo.svg";
  }

  function activeBookingsFor(roomId) {
    return read().bookings.filter(
      (b) => b.roomId === roomId && (b.status === "Approved" || b.status === "Confirmed")
    );
  }

  function slotsLeft(room) {
    const taken = activeBookingsFor(room.id).length;
    return Math.max(0, Number(room.slots || 0) - taken);
  }

  function isRoomFull(room) {
    return !room.available || slotsLeft(room) <= 0;
  }

  function saveRoom(data) {
    const db = read();
    if (data.id) {
      const i = db.rooms.findIndex((r) => r.id === data.id);
      if (i > -1) db.rooms[i] = Object.assign({}, db.rooms[i], data);
    } else {
      const room = Object.assign({}, data);
      room.id = uid("r");
      db.rooms.push(room);
    }
    write(db);
  }

  function deleteRoom(id) {
    const db = read();
    db.rooms = db.rooms.filter((r) => r.id !== id);
    db.bookings = db.bookings.filter((b) => b.roomId !== id);
    write(db);
  }

  /* ---------- bookings ---------- */
  function createBooking(data) {
    const db = read();
    const room = db.rooms.find((r) => r.id === data.roomId);
    if (!room) return { ok: false, error: "Room not found." };
    if (isRoomFull(room)) return { ok: false, error: "Sorry, this room is already fully booked." };
    const booking = {
      id: uid("b"), roomId: data.roomId, tenantId: data.tenantId,
      tenantName: data.tenantName, tenantEmail: data.tenantEmail, tenantContact: data.tenantContact,
      moveInDate: data.moveInDate, months: Number(data.months) || 1,
      occupants: Number(data.occupants) || 1, notes: data.notes || "",
      status: "Pending", createdAt: iso(new Date()), decidedAt: null, adminNote: "",
    };
    db.bookings.unshift(booking);
    write(db);
    return { ok: true, booking };
  }

  function getBookings(filter) {
    const list = read().bookings.slice();
    if (!filter) return list;
    return list.filter((b) => Object.keys(filter).every((k) => b[k] === filter[k]));
  }

  function getBooking(id) { return read().bookings.find((b) => b.id === id) || null; }

  function updateBooking(id, patch) {
    const db = read();
    const i = db.bookings.findIndex((b) => b.id === id);
    if (i < 0) return { ok: false, error: "Booking not found." };
    db.bookings[i] = Object.assign({}, db.bookings[i], patch);
    write(db);
    return { ok: true, booking: db.bookings[i] };
  }

  function setBookingStatus(id, status, note, by) {
    return updateBooking(id, {
      status,
      adminNote: note != null ? note : getBooking(id)?.adminNote || "",
      decidedAt: iso(new Date()),
      decidedBy: by || "",
    });
  }

  /* ---------- header / nav ---------- */
  const ICONS = {
    pin: '<path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    users: '<circle cx="9" cy="8" r="3.4"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M17.6 14.4A6.5 6.5 0 0 1 21.5 20"/>',
    bed: '<path d="M3 18v-6h18v6"/><path d="M3 12V7"/><path d="M7 12V9h4.5v3"/><path d="M3 18h18"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v4M16 3v4"/>',
    check: '<path d="M5 13l4 4L19 7"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l5-5-5-5M15 12H3"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2M10 21v-3h4v3"/>',
    shield: '<path d="M12 3l7 3v6c0 4.6-3 7.6-7 9-4-1.4-7-4.4-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M14 6l4 4"/>',
    trash: '<path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    wallet: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 14h2"/>',
  };

  function icon(name, size) {
    const s = size || 18;
    return (
      '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true">' + (ICONS[name] || "") + "</svg>"
    );
  }

  function initials(name) {
    return String(name || "?")
      .split(/\s+/).filter(Boolean).slice(0, 2)
      .map((w) => w[0].toUpperCase()).join("");
  }

  function initHeader(active) {
    const el = document.getElementById("siteHeader");
    if (!el) return;
    const user = currentUser();
    const role = user ? user.role : null;

    const links = [
      { key: "home", href: "index.html", label: "Home" },
      { key: "rooms", href: "index.html#rooms", label: "Rooms" },
    ];
    if (role === "tenant") links.push({ key: "dashboard", href: "dashboard.html", label: "My Bookings" });
    if (role === "owner") links.push({ key: "admin", href: "admin.html", label: "Admin Panel" });

    el.innerHTML =
      '<a class="brand" href="index.html">' +
        '<img src="assets/img/logo.svg" alt="Boarding House System logo">' +
        "<span>Boarding House System<small>Rooms &amp; Reservations</small></span>" +
      "</a>" +
      '<nav class="nav" id="mainNav">' +
        links.map((l) =>
          '<a href="' + l.href + '" class="' + (active === l.key ? "active" : "") + '">' + l.label + "</a>"
        ).join("") +
      "</nav>" +
      '<div class="header-actions">' +
        (user
          ? '<a class="user-chip" href="' + (role === "owner" ? "admin.html" : "dashboard.html") + '">' +
              '<span class="avatar">' + esc(initials(user.name)) + "</span>" +
              '<span class="uname">' + esc(user.name.split(" ")[0]) + "</span>" +
            "</a>" +
            '<button class="btn btn-ghost btn-sm" id="logoutBtn" type="button">' + icon("logout", 16) + "Logout</button>"
          : '<a class="btn btn-ghost btn-sm" href="auth.html">Log in</a>' +
            '<a class="btn btn-primary btn-sm" href="auth.html?mode=register">Register</a>'
        ) +
      "</div>" +
      '<button class="btn btn-ghost btn-icon nav-toggle" id="navToggle" type="button" aria-label="Toggle menu">' +
        icon("menu", 18) +
      "</button>";

    const toggle = document.getElementById("navToggle");
    const nav = document.getElementById("mainNav");
    if (toggle && nav) toggle.addEventListener("click", () => nav.classList.toggle("open"));

    const out = document.getElementById("logoutBtn");
    if (out) out.addEventListener("click", () => {
      logout();
      location.href = "index.html";
    });
  }

  /* ---------- guard ---------- */
  function requireLogin(role) {
    const user = currentUser();
    const next = encodeURIComponent(location.pathname.split("/").pop() + location.search);
    if (!user) {
      location.replace("auth.html?next=" + next);
      return null;
    }
    if (role && user.role !== role) {
      location.replace(user.role === "owner" ? "admin.html" : "dashboard.html");
      return null;
    }
    return user;
  }

  /* ---------- toast ---------- */
  function toast(message, type) {
    let wrap = document.querySelector(".toast-wrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.className = "toast-wrap";
      document.body.appendChild(wrap);
    }
    const t = document.createElement("div");
    t.className = "toast " + (type === "error" ? "err" : "ok");
    t.innerHTML = icon(type === "error" ? "close" : "check", 17) + "<span>" + esc(message) + "</span>";
    wrap.appendChild(t);
    setTimeout(() => {
      t.style.transition = "opacity .3s, transform .3s";
      t.style.opacity = "0";
      t.style.transform = "translateY(8px)";
      setTimeout(() => t.remove(), 320);
    }, 3200);
  }

  /* ---------- expose ---------- */
  global.Store = {
    // auth
    currentUser, login, register, logout, requireLogin,
    // rooms
    getRooms, getRoom, photoOf, slotsLeft, isRoomFull, saveRoom, deleteRoom,
    // bookings
    createBooking, getBookings, getBooking, updateBooking, setBookingStatus,
    // ui
    initHeader, toast, icon, initials,
    // helpers
    esc, money, fmtDate, uid, iso,
  };
})(window);
