/* Owner admin panel: review bookings, approve/reject, manage rooms */
(function () {
  "use strict";

  let user = null;
  let reqFilter = "All";

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    user = Store.requireLogin("owner");
    if (!user) return;

    Store.initHeader("admin");
    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    document.getElementById("adminTabs").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-tab]");
      if (!btn) return;
      document.querySelectorAll("#adminTabs button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const tab = btn.getAttribute("data-tab");
      document.getElementById("requestsPanel").classList.toggle("hidden", tab !== "requests");
      document.getElementById("roomsPanel").classList.toggle("hidden", tab !== "rooms");
    });

    document.getElementById("reqChips").addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      document.querySelectorAll("#reqChips .chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      reqFilter = chip.getAttribute("data-status");
      renderRequests();
    });

    document.getElementById("requestsBody").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-act]");
      if (!btn) return;
      const id = btn.getAttribute("data-id");
      const act = btn.getAttribute("data-act");
      if (act === "view") openRequest(id);
      else if (act === "approve") openDecision(id, "approve");
      else if (act === "reject") openDecision(id, "reject");
    });

    document.getElementById("roomsBody").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-act]");
      if (!btn) return;
      const id = btn.getAttribute("data-id");
      const act = btn.getAttribute("data-act");
      if (act === "edit") openRoomForm(Store.getRoom(id));
      else if (act === "delete") deleteRoom(id);
    });

    document.getElementById("addRoomBtn").addEventListener("click", () => openRoomForm());
    const add2 = document.getElementById("addRoomBtn2");
    if (add2) add2.addEventListener("click", () => openRoomForm());

    renderAll();
  }

  /* ---------- rendering ---------- */
  function renderAll() {
    renderStats();
    renderRequests();
    renderRooms();
  }

  function renderStats() {
    const bookings = Store.getBookings();
    setText("statPending", bookings.filter((b) => b.status === "Pending").length);
    setText("statApproved", bookings.filter((b) => b.status === "Approved").length);
    setText("statConfirmed", bookings.filter((b) => b.status === "Confirmed").length);
    setText("statRooms", Store.getRooms().length);
  }

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function renderRequests() {
    const all = Store.getBookings().slice().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    const list = reqFilter === "All" ? all : all.filter((b) => b.status === reqFilter);
    const body = document.getElementById("requestsBody");
    const table = document.querySelector("#requestsPanel .table-wrap");
    const empty = document.getElementById("requestsEmpty");

    if (!list.length) {
      body.innerHTML = "";
      table.classList.add("hidden");
      empty.classList.remove("hidden");
      return;
    }
    table.classList.remove("hidden");
    empty.classList.add("hidden");
    body.innerHTML = list.map(requestRow).join("");
  }

  function thumb(room) {
    const src = Store.photoOf(room);
    const fb = room && room.image ? room.image : "assets/img/logo.svg";
    return '<img src="' + Store.esc(src) + '" alt="" onerror="this.onerror=null;this.src=\'' + fb + '\'">';
  }

  function requestRow(b) {
    const room = Store.getRoom(b.roomId);
    const actions = ['<button class="btn btn-outline btn-sm" type="button" data-act="view" data-id="' + b.id + '">View</button>'];
    if (b.status === "Pending") {
      actions.push('<button class="btn btn-success btn-sm" type="button" data-act="approve" data-id="' + b.id + '">Approve</button>');
      actions.push('<button class="btn btn-danger btn-sm" type="button" data-act="reject" data-id="' + b.id + '">Reject</button>');
    }
    return (
      "<tr>" +
        "<td><strong>" + Store.esc(b.tenantName) + "</strong><br>" +
          '<span class="tiny muted">' + Store.esc(b.tenantContact) + "</span></td>" +
        '<td><div class="cell-room">' +
          thumb(room) +
          "<div><strong>" + Store.esc(room ? room.title : "Removed room") + "</strong>" +
          "<span>" + Store.esc(room ? room.house : "—") + "</span></div>" +
        "</div></td>" +
        "<td>" + Store.fmtDate(b.moveInDate) + "</td>" +
        "<td>" + b.months + " mo</td>" +
        '<td><span class="badge ' + b.status.toLowerCase() + '">' + b.status + "</span></td>" +
        '<td class="tiny muted">' + Store.fmtDate(b.createdAt) + "</td>" +
        '<td><div class="table-actions">' + actions.join("") + "</div></td>" +
      "</tr>"
    );
  }

  function renderRooms() {
    const rooms = Store.getRooms();
    const body = document.getElementById("roomsBody");
    const table = document.querySelector("#roomsPanel .table-wrap");
    const empty = document.getElementById("roomsEmpty");

    if (!rooms.length) {
      body.innerHTML = "";
      table.classList.add("hidden");
      empty.classList.remove("hidden");
      return;
    }
    table.classList.remove("hidden");
    empty.classList.add("hidden");

    body.innerHTML = rooms.map((r) => {
      const left = Store.slotsLeft(r);
      const full = Store.isRoomFull(r);
      return (
        "<tr>" +
          '<td><div class="cell-room">' +
            thumb(r) +
            "<div><strong>" + Store.esc(r.title) + "</strong>" +
            "<span>" + Store.esc(r.location) + "</span></div>" +
          "</div></td>" +
          "<td><strong>" + Store.money(r.price) + "</strong><br><span class=\"tiny muted\">per month</span></td>" +
          "<td>" + r.capacity + " " + (r.capacity === 1 ? "person" : "people") + "</td>" +
          "<td>" + left + " / " + (r.slots || 0) + "</td>" +
          '<td><span class="badge ' + (full ? "rejected" : "confirmed") + '">' + (full ? "Fully booked" : "Available") + "</span></td>" +
          '<td><div class="table-actions">' +
            '<button class="btn btn-outline btn-sm" type="button" data-act="edit" data-id="' + r.id + '">Edit</button>' +
            '<button class="btn btn-danger btn-sm" type="button" data-act="delete" data-id="' + r.id + '">Delete</button>' +
          "</div></td>" +
        "</tr>"
      );
    }).join("");
  }

  /* ---------- modal helper ---------- */
  function mountModal(inner, opts) {
    opts = opts || {};
    const lastFocus = document.activeElement;
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.innerHTML =
      '<div class="modal ' + (opts.small ? "modal-sm" : "") + '" role="dialog" aria-modal="true">' +
        '<button class="modal-close" type="button" data-close aria-label="Close">' + Store.icon("close", 16) + "</button>" +
        inner +
      "</div>";
    document.body.appendChild(backdrop);
    document.body.style.overflow = "hidden";

    const onKey = (e) => { if (e.key === "Escape") close(); };
    function close() {
      backdrop.remove();
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    document.addEventListener("keydown", onKey);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop || e.target.closest("[data-close]")) close();
    });
    return { backdrop, close };
  }

  /* ---------- request details ---------- */
  function openRequest(id) {
    const b = Store.getBooking(id);
    if (!b) return;
    const room = Store.getRoom(b.roomId);

    const pendingBtns = b.status === "Pending"
      ? '<div class="row" style="margin-top:18px">' +
          '<button class="btn btn-success btn-block" type="button" data-decision="approve">Approve</button>' +
          '<button class="btn btn-danger btn-block" type="button" data-decision="reject">Reject</button>' +
        "</div>"
      : "";

    const { backdrop } = mountModal(
      '<div class="modal-body" style="padding-top:26px">' +
        '<div class="spread" style="align-items:flex-start;gap:12px;padding-right:30px">' +
          "<div><h2>" + Store.esc(room ? room.title : "Removed room") + "</h2>" +
            '<div class="room-loc">' + Store.icon("pin", 15) + "<span>" +
              Store.esc(room ? room.location + " · " + room.house : "—") + "</span></div></div>" +
          '<span class="badge ' + b.status.toLowerCase() + '">' + b.status + "</span>" +
        "</div>" +
        '<div class="detail-grid">' +
          '<div class="item"><span>Tenant</span><strong>' + Store.esc(b.tenantName) + "</strong></div>" +
          '<div class="item"><span>Contact number</span><strong>' + Store.esc(b.tenantContact) + "</strong></div>" +
          '<div class="item"><span>Email</span><strong style="word-break:break-all">' + Store.esc(b.tenantEmail) + "</strong></div>" +
          '<div class="item"><span>Move-in date</span><strong>' + Store.fmtDate(b.moveInDate) + "</strong></div>" +
          '<div class="item"><span>Duration</span><strong>' + b.months + " month" + (b.months === 1 ? "" : "s") + "</strong></div>" +
          '<div class="item"><span>Occupants</span><strong>' + b.occupants + "</strong></div>" +
          '<div class="item"><span>Monthly rent</span><strong>' + (room ? Store.money(room.price) : "—") + "</strong></div>" +
          '<div class="item"><span>Requested on</span><strong>' + Store.fmtDate(b.createdAt) + "</strong></div>" +
        "</div>" +
        (b.notes ? '<p class="small"><strong>Message from tenant:</strong> ' + Store.esc(b.notes) + "</p>" : "") +
        (b.adminNote ? '<div class="form-note"><strong>Your message:</strong><br>' + Store.esc(b.adminNote) + "</div>" : "") +
        pendingBtns +
      "</div>"
    );

    backdrop.querySelectorAll("[data-decision]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const kind = btn.getAttribute("data-decision");
        const m = btn.closest(".modal-backdrop");
        if (m) { m.remove(); document.body.style.overflow = ""; }
        openDecision(id, kind);
      });
    });
  }

  /* ---------- approve / reject ---------- */
  function openDecision(id, kind) {
    const b = Store.getBooking(id);
    if (!b) return;
    const room = Store.getRoom(b.roomId);
    const isApprove = kind === "approve";
    const defaultNote = isApprove
      ? "Approved! Please visit the office with a valid ID and prepare 1 month advance + 1 month deposit."
      : "We're sorry, but we cannot approve this request. The room may already be reserved for your target date.";

    const { backdrop, close } = mountModal(
      '<div class="modal-body" style="padding-top:26px">' +
        "<h2 style=\"padding-right:30px\">" + (isApprove ? "Approve" : "Reject") + " booking request</h2>" +
        '<p class="small muted">' + Store.esc(b.tenantName) + " · " +
          Store.esc(room ? room.title : "Room") + " · Move-in " + Store.fmtDate(b.moveInDate) + "</p>" +
        '<div class="field">' +
          '<label for="decisionNote">Message to the tenant</label>' +
          '<textarea class="textarea" id="decisionNote">' + Store.esc(defaultNote) + "</textarea>" +
        "</div>" +
        '<div class="form-error hidden" id="decisionError"></div>' +
        '<div class="row" style="justify-content:flex-end">' +
          '<button class="btn btn-outline" type="button" data-close>Cancel</button>' +
          '<button class="btn ' + (isApprove ? "btn-primary" : "btn-danger") + '" type="button" id="decisionConfirm">' +
            (isApprove ? "Approve booking" : "Reject booking") +
          "</button>" +
        "</div>" +
      "</div>",
      { small: true }
    );

    document.getElementById("decisionConfirm").addEventListener("click", () => {
      const note = document.getElementById("decisionNote").value.trim();
      const err = document.getElementById("decisionError");
      const showError = (msg) => { err.textContent = msg; err.classList.remove("hidden"); };

      if (!isApprove && !note) return showError("Please tell the tenant why the request was rejected.");

      if (isApprove) {
        if (!room) return showError("This room no longer exists.");
        if (Store.slotsLeft(room) <= 0) {
          return showError("This room has no open slots left. Reject this request or wait for a cancellation.");
        }
      }

      Store.setBookingStatus(id, isApprove ? "Approved" : "Rejected", note, "owner");
      close();
      Store.toast(isApprove ? "Booking approved." : "Booking rejected.");
      renderAll();
    });
  }

  /* ---------- room form ---------- */
  function openRoomForm(room) {
    const editing = !!room;
    const r = room || {
      title: "", house: "", location: "", price: "", capacity: 1, slots: 1,
      available: true, image: "assets/img/photos/room-1.jpg", amenities: [], description: "",
    };
    const imageOptions = [1, 2, 3, 4, 5, 6].map((n) => {
      const src = "assets/img/photos/room-" + n + ".jpg";
      return '<option value="' + src + '"' + (r.image === src ? " selected" : "") + ">Room photo " + n + "</option>";
    }).join("");

    const modalRef = mountModal(
      '<div class="modal-body" style="padding-top:26px">' +
        '<h2 style="padding-right:30px">' + (editing ? "Edit room" : "Add a new room") + "</h2>" +
        '<p class="small muted">Fill in the room details tenants will see on the website.</p>' +
        '<form id="roomForm" novalidate>' +
          '<div class="field"><label for="fTitle">Room name</label>' +
            '<input class="input" id="fTitle" value="' + Store.esc(r.title) + '" placeholder="e.g. Sunrise Room A" required></div>' +
          '<div class="form-grid">' +
            '<div class="field"><label for="fHouse">Boarding house</label>' +
              '<input class="input" id="fHouse" value="' + Store.esc(r.house) + '" placeholder="e.g. Main House" required></div>' +
            '<div class="field"><label for="fLocation">Location</label>' +
              '<input class="input" id="fLocation" value="' + Store.esc(r.location) + '" placeholder="e.g. Brgy. Lahug, Cebu City" required></div>' +
          "</div>" +
          '<div class="form-grid">' +
            '<div class="field"><label for="fPrice">Monthly rent (₱)</label>' +
              '<input class="input" id="fPrice" type="number" min="0" step="100" value="' + (r.price || "") + '" required></div>' +
            '<div class="field"><label for="fCapacity">Room capacity (people)</label>' +
              '<input class="input" id="fCapacity" type="number" min="1" value="' + r.capacity + '" required></div>' +
          "</div>" +
          '<div class="form-grid">' +
            '<div class="field"><label for="fSlots">Total slots</label>' +
              '<input class="input" id="fSlots" type="number" min="1" value="' + (r.slots || 1) + '" required></div>' +
            '<div class="field"><label for="fImage">Room photo</label>' +
              '<select class="select" id="fImage">' + imageOptions + "</select></div>" +
          "</div>" +
          '<div class="field"><label for="fPhoto">Photo URL (optional)</label>' +
            '<input class="input" id="fPhoto" value="' + Store.esc(r.photo || "") + '" placeholder="https://... or upload below">' +
            '<span class="hint">Paste a direct image link, or upload a photo from your device.</span></div>' +
          '<div class="field"><label for="fPhotoFile">Upload room photo</label>' +
            '<input class="input" id="fPhotoFile" type="file" accept="image/*">' +
            '<span class="hint">JPG or PNG. The photo is resized automatically before saving.</span>' +
            '<img id="fPhotoPreview" alt="Photo preview" style="display:none;width:100%;max-width:320px;border-radius:12px;margin-top:10px;border:1px solid var(--line)">' +
          "</div>" +
          '<div class="field"><label for="fAmenities">Amenities (comma separated)</label>' +
            '<input class="input" id="fAmenities" value="' + Store.esc((r.amenities || []).join(", ")) + '" placeholder="WiFi, Aircon, Own CR"></div>' +
          '<div class="field"><label for="fDescription">Description</label>' +
            '<textarea class="textarea" id="fDescription" placeholder="Describe the room, nearby landmarks, and house rules.">' + Store.esc(r.description) + "</textarea></div>" +
          '<label class="row" style="gap:9px;font-size:.88rem;font-weight:600;margin-bottom:16px">' +
            '<input type="checkbox" id="fAvailable"' + (r.available ? " checked" : "") + "> Room is open for booking" +
          "</label>" +
          '<div class="form-error hidden" id="roomError"></div>' +
          '<div class="row" style="justify-content:flex-end">' +
            '<button class="btn btn-outline" type="button" data-close>Cancel</button>' +
            '<button class="btn btn-primary" type="submit">' + (editing ? "Save changes" : "Add room") + "</button>" +
          "</div>" +
        "</form>" +
      "</div>"
    );

    let uploadedPhoto = "";
    const fileInput = document.getElementById("fPhotoFile");
    const preview = document.getElementById("fPhotoPreview");
    if (r.photo) { preview.src = r.photo; preview.style.display = "block"; }
    fileInput.addEventListener("change", () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      if (!/^image\//.test(file.type)) {
        Store.toast("Please choose an image file.", "error");
        fileInput.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxW = 1000;
          const scale = Math.min(1, maxW / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          uploadedPhoto = canvas.toDataURL("image/jpeg", 0.82);
          preview.src = uploadedPhoto;
          preview.style.display = "block";
        };
        img.onerror = () => Store.toast("Could not read that image.", "error");
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });

    document.getElementById("roomForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const err = document.getElementById("roomError");
      const showError = (msg) => { err.textContent = msg; err.classList.remove("hidden"); };
      err.classList.add("hidden");

      const title = document.getElementById("fTitle").value.trim();
      const house = document.getElementById("fHouse").value.trim();
      const location = document.getElementById("fLocation").value.trim();
      const price = Number(document.getElementById("fPrice").value);
      const capacity = Number(document.getElementById("fCapacity").value);
      const slots = Number(document.getElementById("fSlots").value);
      const amenities = document.getElementById("fAmenities").value.split(",").map((s) => s.trim()).filter(Boolean);
      const description = document.getElementById("fDescription").value.trim();

      if (!title) return showError("Please enter a room name.");
      if (!house) return showError("Please enter the boarding house name.");
      if (!location) return showError("Please enter the location.");
      if (!price || price <= 0) return showError("Please enter a valid monthly rent.");
      if (!capacity || capacity < 1) return showError("Capacity must be at least 1 person.");
      if (!slots || slots < 1) return showError("Total slots must be at least 1.");

      try {
        Store.saveRoom({
          id: editing ? r.id : undefined,
          title, house, location, price, capacity, slots,
          available: document.getElementById("fAvailable").checked,
          image: document.getElementById("fImage").value,
          photo: uploadedPhoto || document.getElementById("fPhoto").value.trim(),
          amenities, description,
        });
      } catch (err) {
        return showError("Could not save the photo — it may be too large. Please use a smaller image.");
      }

      modalRef.close();
      Store.toast(editing ? "Room updated." : "Room added.");
      renderAll();
    });
  }

  function deleteRoom(id) {
    const room = Store.getRoom(id);
    if (!room) return;
    const related = Store.getBookings({ roomId: id }).length;
    const ok = window.confirm(
      'Delete "' + room.title + '"?' +
      (related ? "\n\nThis will also remove " + related + " related booking request(s)." : "") +
      "\n\nThis cannot be undone."
    );
    if (!ok) return;
    Store.deleteRoom(id);
    Store.toast("Room deleted.");
    renderAll();
  }
})();
