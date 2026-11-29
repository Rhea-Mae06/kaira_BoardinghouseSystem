/* Tenant dashboard: booking history, status tracking, cancel & confirm */
(function () {
  "use strict";

  let user = null;
  let statusFilter = "All";
  let lastFocus = null;

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    user = Store.requireLogin("tenant");
    if (!user) return;

    Store.initHeader("dashboard");
    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    document.getElementById("greeting").textContent = "Hello, " + user.name.split(" ")[0] + "!";
    document.getElementById("profileAvatar").textContent = Store.initials(user.name);
    document.getElementById("profileName").textContent = user.name;
    document.getElementById("profileEmail").textContent = user.email;
    document.getElementById("profileContact").textContent = user.contact;
    document.getElementById("profileSince").textContent = Store.fmtDate(user.createdAt);

    document.getElementById("statusChips").addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      document.querySelectorAll("#statusChips .chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      statusFilter = chip.getAttribute("data-status");
      render();
    });

    document.getElementById("bookingList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const id = btn.getAttribute("data-id");
      const action = btn.getAttribute("data-action");
      if (action === "view") openBooking(id);
      else if (action === "cancel") cancelBooking(id);
      else if (action === "confirm") confirmBooking(id);
    });

    render();
  }

  /* ---------- rendering ---------- */
  function myBookings() {
    return Store.getBookings({ tenantId: user.id })
      .slice()
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }

  function render() {
    const all = myBookings();
    setText("statTotal", all.length);
    setText("statPending", all.filter((b) => b.status === "Pending").length);
    setText("statApproved", all.filter((b) => b.status === "Approved").length);
    setText("statConfirmed", all.filter((b) => b.status === "Confirmed").length);

    const list = statusFilter === "All" ? all : all.filter((b) => b.status === statusFilter);
    const wrap = document.getElementById("bookingList");

    if (!list.length) {
      wrap.innerHTML =
        '<div class="empty-state">' +
          '<div class="big" aria-hidden="true">' +
            '<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#0f766e" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v4M16 3v4"/></svg>' +
          "</div>" +
          "<h3>" + (statusFilter === "All" ? "No bookings yet" : "No " + statusFilter.toLowerCase() + " bookings") + "</h3>" +
          "<p>" + (statusFilter === "All"
            ? "Browse available rooms and send your first booking request."
            : "Try another status filter to see your other bookings.") + "</p>" +
          '<a class="btn btn-primary btn-sm" href="index.html#rooms">Browse rooms</a>' +
        "</div>";
      return;
    }

    wrap.innerHTML = list.map(itemHTML).join("");
  }

  function itemHTML(b) {
    const room = Store.getRoom(b.roomId);
    const img = Store.photoOf(room);
    const fallback = room ? room.image : "assets/img/logo.svg";
    const title = room ? room.title : "Room no longer available";
    const house = room ? room.house + " · " + room.location : "—";

    const actions = [];
    actions.push('<button class="btn btn-outline btn-sm" type="button" data-action="view" data-id="' + b.id + '">Details</button>');
    if (b.status === "Pending") {
      actions.push('<button class="btn btn-danger btn-sm" type="button" data-action="cancel" data-id="' + b.id + '">Cancel request</button>');
    } else if (b.status === "Approved") {
      actions.push('<button class="btn btn-danger btn-sm" type="button" data-action="cancel" data-id="' + b.id + '">Cancel</button>');
      actions.push('<button class="btn btn-primary btn-sm" type="button" data-action="confirm" data-id="' + b.id + '">Confirm reservation</button>');
    }

    return (
      '<article class="booking-item">' +
        '<div class="booking-thumb"><img src="' + Store.esc(img) + '" alt="' + Store.esc(title) +
          "\" onerror=\"this.onerror=null;this.src='" + fallback + "'\"></div>" +
        '<div class="booking-main">' +
          "<h3>" + Store.esc(title) + "</h3>" +
          '<div class="meta"><span>' + Store.esc(house) + "</span></div>" +
          '<div class="meta">' +
            "<span>Move-in: " + Store.fmtDate(b.moveInDate) + "</span>" +
            "<span>" + b.months + " month" + (b.months === 1 ? "" : "s") + "</span>" +
            "<span>" + b.occupants + " occupant" + (b.occupants === 1 ? "" : "s") + "</span>" +
            "<span>Requested: " + Store.fmtDate(b.createdAt) + "</span>" +
          "</div>" +
        "</div>" +
        '<div class="booking-side">' +
          '<span class="badge ' + b.status.toLowerCase() + '">' + b.status + "</span>" +
          '<div class="booking-actions">' + actions.join("") + "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  /* ---------- actions ---------- */
  function cancelBooking(id) {
    const b = Store.getBooking(id);
    if (!b) return;
    const ok = window.confirm("Cancel this booking request? This cannot be undone.");
    if (!ok) return;
    Store.updateBooking(id, {
      status: "Cancelled",
      decidedAt: Store.iso(new Date()),
      decidedBy: "tenant",
      adminNote: "Cancelled by the tenant.",
    });
    Store.toast("Booking cancelled.");
    render();
  }

  function confirmBooking(id) {
    const b = Store.getBooking(id);
    if (!b) return;
    if (b.status !== "Approved") return;
    const ok = window.confirm(
      "Confirm your reservation for " + (Store.getRoom(b.roomId)?.title || "this room") + "?\n\n" +
      "Only confirm after you have completed the owner's instructions (ID, advance payment, and deposit)."
    );
    if (!ok) return;
    Store.updateBooking(id, {
      status: "Confirmed",
      tenantConfirmedAt: Store.iso(new Date()),
      adminNote: b.adminNote || "Tenant confirmed the reservation.",
    });
    Store.toast("Reservation confirmed! See you soon.");
    render();
  }

  /* ---------- detail modal ---------- */
  function openBooking(id) {
    const b = Store.getBooking(id);
    if (!b) return;
    const room = Store.getRoom(b.roomId);
    lastFocus = document.activeElement;

    const steps = buildSteps(b);
    const timeline = steps.map((s) =>
      '<div class="tl-item ' + s.state + '">' +
        '<div class="tl-dot">' + (s.state === "done" ? "✓" : "") + "</div>" +
        '<div class="tl-body"><strong>' + s.title + "</strong><span>" + s.desc + "</span></div>" +
      "</div>"
    ).join("");

    let instructions = "";
    if (b.status === "Approved") {
      instructions =
        '<div class="modal-divider"></div>' +
        '<h3 style="font-size:1rem">Owner instructions</h3>' +
        '<ol class="small" style="padding-left:18px;color:#3f4a47;line-height:1.9;margin:8px 0 16px">' +
          "<li>Visit the boarding house office within 48 hours.</li>" +
          "<li>Bring one valid ID and prepare 1 month advance + 1 month deposit.</li>" +
          "<li>Sign the house rules and tenant agreement.</li>" +
          "<li>Come back here and click <strong>Confirm reservation</strong>.</li>" +
        "</ol>" +
        '<button class="btn btn-primary btn-block" type="button" data-confirm="' + b.id + '">I have completed the steps — confirm reservation</button>';
    } else if (b.status === "Confirmed") {
      instructions =
        '<div class="modal-divider"></div>' +
        '<div class="form-note" style="margin:0">Your reservation is confirmed. Please keep your receipt and follow the move-in schedule given by the owner.</div>';
    }

    const note = b.adminNote
      ? '<div class="form-note" style="margin-bottom:0"><strong>Message from the owner:</strong><br>' + Store.esc(b.adminNote) + "</div>"
      : "";

    const modal =
      '<div class="modal-backdrop" id="bookingModal">' +
        '<div class="modal" role="dialog" aria-modal="true" aria-label="Booking details">' +
          (room ? '<div class="modal-media"><img src="' + Store.esc(Store.photoOf(room)) +
            '" alt="' + Store.esc(room.title) + "\" onerror=\"this.onerror=null;this.src='" + room.image + "'\"></div>" : "") +
          '<div class="modal-body">' +
            '<div class="spread" style="align-items:flex-start;gap:12px">' +
              "<div>" +
                "<h2>" + Store.esc(room ? room.title : "Room no longer available") + "</h2>" +
                '<div class="room-loc">' + Store.icon("pin", 15) + "<span>" +
                  Store.esc(room ? room.location + " · " + room.house : "—") + "</span></div>" +
              "</div>" +
              '<span class="badge ' + b.status.toLowerCase() + '">' + b.status + "</span>" +
            "</div>" +
            '<div class="detail-grid">' +
              '<div class="item"><span>Move-in date</span><strong>' + Store.fmtDate(b.moveInDate) + "</strong></div>" +
              '<div class="item"><span>Duration</span><strong>' + b.months + " month" + (b.months === 1 ? "" : "s") + "</strong></div>" +
              '<div class="item"><span>Occupants</span><strong>' + b.occupants + "</strong></div>" +
              '<div class="item"><span>Monthly rent</span><strong>' + (room ? Store.money(room.price) : "—") + "</strong></div>" +
              '<div class="item"><span>Requested on</span><strong>' + Store.fmtDate(b.createdAt) + "</strong></div>" +
              '<div class="item"><span>Booking ID</span><strong>#' + b.id.slice(-6).toUpperCase() + "</strong></div>" +
            "</div>" +
            (b.notes ? '<p class="small"><strong>Your message:</strong> ' + Store.esc(b.notes) + "</p>" : "") +
            note +
            '<div class="modal-divider"></div>' +
            '<h3 style="font-size:1rem">Status timeline</h3>' +
            '<div class="timeline">' + timeline + "</div>" +
            instructions +
            '<button class="btn btn-outline btn-block" type="button" id="closeBooking" style="margin-top:14px">Close</button>' +
          "</div>" +
        "</div>" +
      "</div>";

    document.body.insertAdjacentHTML("beforeend", modal);
    document.body.style.overflow = "hidden";

    const backdrop = document.getElementById("bookingModal");
    const close = () => closeModal(backdrop);
    document.getElementById("closeBooking").addEventListener("click", close);
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) close(); });
    document.addEventListener("keydown", escClose);

    const confirmBtn = backdrop.querySelector("[data-confirm]");
    if (confirmBtn) confirmBtn.addEventListener("click", () => {
      close();
      confirmBooking(b.id);
    });
  }

  function buildSteps(b) {
    return [
      { title: "Booking request submitted", desc: "Requested on " + Store.fmtDate(b.createdAt), state: "done" },
      {
        title: "Owner review",
        desc: b.status === "Pending" ? "Waiting for the owner to review your request." : "Reviewed on " + Store.fmtDate(b.decidedAt),
        state: b.status === "Pending" ? "current" : "done",
      },
      {
        title: b.status === "Rejected" ? "Request rejected" : b.status === "Cancelled" ? "Request cancelled" : "Reservation approved",
        desc:
          b.status === "Pending" ? "Decision will appear here." :
          b.status === "Rejected" ? "The owner could not approve this request." :
          b.status === "Cancelled" ? "This booking was cancelled." :
          "Approved on " + Store.fmtDate(b.decidedAt),
        state: b.status === "Pending" ? "" : "done",
      },
      {
        title: "Reservation confirmed",
        desc:
          b.status === "Confirmed" ? "Confirmed on " + Store.fmtDate(b.tenantConfirmedAt || b.decidedAt) :
          b.status === "Approved" ? "Complete the owner's instructions, then confirm." :
          "Available once the owner approves your request.",
        state: b.status === "Confirmed" ? "done" : b.status === "Approved" ? "current" : "",
      },
    ];
  }

  function escClose(e) {
    if (e.key === "Escape") {
      const backdrop = document.getElementById("bookingModal");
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
})();
