/* Landing page: browse rooms, view details and send a booking request */
(function () {
  "use strict";

  let lastFocus = null;

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    Store.initHeader("home");
    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    renderStats();
    renderRooms();

    document.getElementById("roomsGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-room]");
      if (btn) openRoom(btn.getAttribute("data-room"));
    });

    const roomId = new URLSearchParams(location.search).get("room");
    if (roomId && Store.getRoom(roomId)) openRoom(roomId);
  }

  /* ---------- stats ---------- */
  function renderStats() {
    const rooms = Store.getRooms();
    const slots = rooms.reduce((sum, r) => sum + Store.slotsLeft(r), 0);
    const houses = new Set(rooms.map((r) => r.house)).size;
    setText("statRooms", rooms.length);
    setText("statSlots", slots);
    setText("statHouses", houses);
  }

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  /* ---------- rooms grid ---------- */
  function imgHTML(room, alt) {
    const photo = Store.photoOf(room);
    const fallback = room.image || "assets/img/logo.svg";
    return (
      '<img src="' + Store.esc(photo) + '" alt="' + Store.esc(alt || room.title) + '" loading="lazy" ' +
      "onerror=\"this.onerror=null;this.src='" + fallback + "'\">"
    );
  }

  function renderRooms() {
    const grid = document.getElementById("roomsGrid");
    if (!grid) return;
    const rooms = Store.getRooms();
    const count = document.getElementById("roomsCount");
    if (count) {
      const open = rooms.reduce((sum, r) => sum + Store.slotsLeft(r), 0);
      count.textContent = rooms.length + " rooms · " + open + " slots open";
    }
    if (!rooms.length) {
      grid.innerHTML =
        '<div class="empty-state"><h3>No rooms listed yet</h3>' +
        "<p>Please check back soon — the owner is still preparing the rooms.</p></div>";
      return;
    }
    grid.innerHTML = rooms.map(cardHTML).join("");
  }

  function cardHTML(room) {
    const left = Store.slotsLeft(room);
    const full = Store.isRoomFull(room);
    const amenities = (room.amenities || []).slice(0, 4)
      .map((a) => '<span class="amenity">' + Store.esc(a) + "</span>").join("");
    return (
      '<article class="room-card">' +
        '<div class="room-media">' +
          imgHTML(room) +
          '<span class="price-tag">' + Store.money(room.price) + " <small>/ month</small></span>" +
          '<span class="avail-badge ' + (full ? "full" : "open") + '">' +
            (full ? "Fully booked" : left + (left === 1 ? " slot open" : " slots open")) +
          "</span>" +
        "</div>" +
        '<div class="room-body">' +
          "<div>" +
            "<h3>" + Store.esc(room.title) + "</h3>" +
            '<div class="room-loc">' + Store.icon("pin", 14) + "<span>" + Store.esc(room.location) + "</span></div>" +
          "</div>" +
          '<div class="room-facts">' +
            '<span class="fact">Fits ' + room.capacity + "</span>" +
            '<span class="fact">' + Store.esc(room.house) + "</span>" +
          "</div>" +
          '<div class="room-amenities">' + amenities + "</div>" +
          '<div class="room-foot">' +
            '<span class="small muted">' + (room.slots || 0) + " total slot" + ((room.slots || 0) === 1 ? "" : "s") + "</span>" +
            '<button class="btn ' + (full ? "btn-outline" : "btn-primary") + ' btn-sm" type="button" data-room="' +
              Store.esc(room.id) + '">' + (full ? "View details" : "View &amp; book") + "</button>" +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  /* ---------- room modal ---------- */
  function openRoom(id) {
    const room = Store.getRoom(id);
    if (!room) return;
    const user = Store.currentUser();
    const left = Store.slotsLeft(room);
    const full = Store.isRoomFull(room);
    lastFocus = document.activeElement;

    const amenities = (room.amenities || [])
      .map((a) => '<span class="amenity">' + Store.esc(a) + "</span>").join("");

    let bookingArea = "";
    if (!user) {
      bookingArea =
        '<div class="form-note">Log in or create an account to send a booking request for this room.</div>' +
        '<a class="btn btn-primary btn-block" href="auth.html?next=' +
          encodeURIComponent("index.html?room=" + room.id) + '">Log in to book this room</a>';
    } else if (user.role === "owner") {
      bookingArea =
        '<div class="form-note">You are signed in as the landlord / admin. Booking requests are made by tenants.</div>' +
        '<a class="btn btn-outline btn-block" href="admin.html">Go to admin panel</a>';
    } else if (full) {
      bookingArea =
        '<div class="form-note">This room is currently fully booked. Please check back later or browse other rooms.</div>';
    } else {
      const minDate = Store.iso(new Date());
      bookingArea =
        '<h3 style="margin-bottom:12px">Send a booking request</h3>' +
        '<form id="bookingForm">' +
          '<input type="hidden" name="roomId" value="' + Store.esc(room.id) + '">' +
          '<div class="form-grid">' +
            '<div class="field">' +
              '<label for="moveInDate">Desired move-in date</label>' +
              '<input class="input" type="date" id="moveInDate" name="moveInDate" min="' + minDate + '" ' +
                'value="' + Store.iso(new Date(Date.now() + 7 * 86400000)) + '" required>' +
            '</div>' +
            '<div class="field">' +
              '<label for="months">How many months?</label>' +
              '<select class="select" id="months" name="months">' +
                '<option value="1">1 month</option>' +
                '<option value="3">3 months</option>' +
                '<option value="6" selected>6 months</option>' +
                '<option value="12">12 months</option>' +
              "</select>" +
            "</div>" +
          "</div>" +
          '<div class="field">' +
            '<label for="occupants">Number of occupants</label>' +
            '<input class="input" type="number" id="occupants" name="occupants" min="1" max="' + room.capacity + '" value="1" required>' +
            '<span class="hint">This room fits up to ' + room.capacity + " " + (room.capacity === 1 ? "person" : "people") + ".</span>" +
          "</div>" +
          '<div class="field">' +
            '<label for="notes">Message to the owner (optional)</label>' +
            '<textarea class="textarea" id="notes" name="notes" placeholder="Tell the owner a bit about yourself, or when you can visit the office."></textarea>' +
          "</div>" +
          '<div class="form-error hidden" id="bookingError"></div>' +
          '<button class="btn btn-primary btn-block" type="submit">Submit booking request</button>' +
          '<p class="tiny muted center" style="margin:12px 0 0">Your request will be marked <strong>Pending</strong> until the owner reviews it.</p>' +
        "</form>";
    }

    const modal =
      '<div class="modal-backdrop" id="roomModal">' +
        '<div class="modal" role="dialog" aria-modal="true" aria-label="' + Store.esc(room.title) + '">' +
          '<div class="modal-media">' +
            imgHTML(room) +
            '<button class="modal-close" type="button" id="closeModal" aria-label="Close">' +
              '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#17211f" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
            "</button>" +
          "</div>" +
          '<div class="modal-body">' +
            '<div class="spread" style="align-items:flex-start">' +
              "<div>" +
                "<h2>" + Store.esc(room.title) + "</h2>" +
                '<div class="room-loc">' + Store.icon("pin", 15) + "<span>" + Store.esc(room.location) + " · " + Store.esc(room.house) + "</span></div>" +
              "</div>" +
              '<div class="modal-price">' + Store.money(room.price) + " <small>/ month</small></div>" +
            "</div>" +
            '<div class="detail-grid">' +
              '<div class="item"><span>Room capacity</span><strong>' + room.capacity + (room.capacity === 1 ? " person" : " people") + "</strong></div>" +
              '<div class="item"><span>Slots open</span><strong>' + left + " of " + (room.slots || 0) + "</strong></div>" +
              '<div class="item"><span>Availability</span><strong>' + (full ? "Fully booked" : "Available now") + "</strong></div>" +
              '<div class="item"><span>Boarding house</span><strong>' + Store.esc(room.house) + "</strong></div>" +
            "</div>" +
            "<p>" + Store.esc(room.description) + "</p>" +
            '<div class="room-amenities" style="margin-bottom:18px">' + amenities + "</div>" +
            '<div class="modal-divider"></div>' +
            bookingArea +
          "</div>" +
        "</div>" +
      "</div>";

    document.body.insertAdjacentHTML("beforeend", modal);
    document.body.style.overflow = "hidden";

    const backdrop = document.getElementById("roomModal");
    const close = () => closeModal(backdrop);
    document.getElementById("closeModal").addEventListener("click", close);
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) close(); });
    document.addEventListener("keydown", escClose);
    setTimeout(() => {
      const first = backdrop.querySelector("input, select, textarea, a.btn, button.btn");
      if (first) first.focus();
    }, 60);

    const form = document.getElementById("bookingForm");
    if (form) form.addEventListener("submit", (e) => submitBooking(e, room));
  }

  function escClose(e) {
    if (e.key === "Escape") {
      const backdrop = document.getElementById("roomModal");
      if (backdrop) closeModal(backdrop);
    }
  }

  function closeModal(backdrop) {
    if (!backdrop) return;
    backdrop.remove();
    document.body.style.overflow = "";
    document.removeEventListener("keydown", escClose);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function submitBooking(e, room) {
    e.preventDefault();
    const form = e.target;
    const errorBox = document.getElementById("bookingError");
    const user = Store.currentUser();
    if (!user) { location.href = "auth.html"; return; }

    const moveInDate = form.moveInDate.value;
    const months = form.months.value;
    const occupants = Number(form.occupants.value);
    const notes = form.notes.value.trim();

    const showError = (msg) => {
      errorBox.textContent = msg;
      errorBox.classList.remove("hidden");
      errorBox.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    errorBox.classList.add("hidden");

    if (!moveInDate) return showError("Please choose your desired move-in date.");
    if (moveInDate < Store.iso(new Date())) return showError("The move-in date cannot be in the past.");
    if (!occupants || occupants < 1) return showError("Please enter at least one occupant.");
    if (occupants > room.capacity) return showError("This room only fits up to " + room.capacity + " people.");

    const res = Store.createBooking({
      roomId: room.id, tenantId: user.id, tenantName: user.name,
      tenantEmail: user.email, tenantContact: user.contact,
      moveInDate, months, occupants, notes,
    });

    if (!res.ok) return showError(res.error);

    Store.toast("Booking request sent! Waiting for owner approval.");
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = "Sending…";
    setTimeout(() => { location.href = "dashboard.html"; }, 900);
  }
})();
