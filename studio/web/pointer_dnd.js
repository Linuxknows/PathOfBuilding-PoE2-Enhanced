// Plan of Exile 2 — Universal Pointer-Based Drag-and-Drop Engine
// Replaces native HTML5 DnD (which is broken in WebKitGTK 6.0 on Wayland) with smooth
// pointerdown -> pointermove -> pointerup dragging + floating dark-gold PoE 2 ghost preview.
// Dispatches standard bubbling dragstart / dragover / dragleave / drop / dragend events so
// every Equipment, Stash, Catalog, Rune, Socket, and Skills drag handler works identically
// across Linux Wayland (WebKitGTK), Windows (WebView2), macOS (WKWebView), and browsers.

(function () {
  const DRAG_THRESHOLD_PX = 10;
  const INTERACTIVE_SELECTOR = "button, input, select, textarea, a, label, [data-clear-socket]";

  let pending = null; // { source, startX, startY, pointerId }
  let active = null;  // { source, startX, startY, maxDistSq, ghost, lastTarget, validDrop, dataTransfer }
  let suppressNextClickUntil = 0;

  function makeMockDataTransfer() {
    const store = Object.create(null);
    return {
      dropEffect: "move",
      effectAllowed: "all",
      types: [],
      setData(type, val) {
        store[type] = String(val ?? "");
        if (!this.types.includes(type)) this.types.push(type);
      },
      getData(type) {
        return store[type] || "";
      },
      clearData(type) {
        if (type) delete store[type];
        else Object.keys(store).forEach((k) => delete store[k]);
      },
      setDragImage() {},
    };
  }

  function dispatchDragEvent(target, type, clientX, clientY, dataTransfer) {
    if (!target || !target.isConnected) return false;
    const ev = new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      view: window,
      clientX,
      clientY,
      button: 0,
      buttons: type === "drop" || type === "dragend" ? 0 : 1,
    });
    try {
      Object.defineProperty(ev, "dataTransfer", { value: dataTransfer, enumerable: true });
    } catch (_) {
      ev.dataTransfer = dataTransfer;
    }
    target.dispatchEvent(ev);
    return ev.defaultPrevented;
  }

  function extractGhostInfo(source) {
    const img = source.querySelector("img");
    const imgSrc = img ? img.getAttribute("src") || "" : "";
    const nameEl = source.querySelector(
      ".ic-name, .slot-name, .eq-slot-caption, .card-title, .st-name, .sv-gem-card-name, .sv-gem-name, .sv-sock-lbl, .sv-sock-name, .socket-name, .sock-name, .gem-name"
    );
    let label = nameEl ? nameEl.textContent.trim() : "";
    if (!label) {
      label =
        source.dataset.runeName ||
        source.dataset.svDragSup ||
        source.dataset.supGemId ||
        source.dataset.slot ||
        source.textContent.trim().split("\n")[0].trim();
    }
    if (label.length > 34) label = label.slice(0, 33) + "…";
    return { imgSrc, label: label || "Dragging…" };
  }

  function createGhost(source, x, y) {
    const { imgSrc, label } = extractGhostInfo(source);
    const ghost = document.createElement("div");
    ghost.className = "poe-drag-ghost";
    if (imgSrc) {
      const im = document.createElement("img");
      im.src = imgSrc;
      im.alt = "";
      ghost.appendChild(im);
    }
    const span = document.createElement("span");
    span.textContent = label;
    ghost.appendChild(span);
    ghost.style.transform = `translate3d(${Math.round(x + 14)}px, ${Math.round(y + 14)}px, 0)`;
    document.body.appendChild(ghost);
    return ghost;
  }

  function clearAllDragHighlights() {
    document
      .querySelectorAll(".drag-over-valid, .drag-over-invalid, .drag-over, .drag-target-allowed, .drag-target-blocked")
      .forEach((el) =>
        el.classList.remove(
          "drag-over-valid",
          "drag-over-invalid",
          "drag-over",
          "drag-target-allowed",
          "drag-target-blocked"
        )
      );
  }

  function finishDrag(performDrop, clientX, clientY) {
    if (!active) {
      pending = null;
      return;
    }
    const st = active;
    active = null;
    pending = null;

    document.body.classList.remove("poe-dragging");
    if (st.source && st.source.isConnected) {
      st.source.classList.remove("poe-drag-source");
    }
    if (st.ghost && st.ghost.parentNode) {
      st.ghost.parentNode.removeChild(st.ghost);
    }

    const dropEl = performDrop ? document.elementFromPoint(clientX, clientY) : null;
    let didDrop = false;
    if (performDrop && dropEl) {
      const accepted = dispatchDragEvent(dropEl, "dragover", clientX, clientY, st.dataTransfer);
      if (accepted) {
        didDrop = true;
        dispatchDragEvent(dropEl, "drop", clientX, clientY, st.dataTransfer);
      }
    } else if (st.lastTarget) {
      dispatchDragEvent(st.lastTarget, "dragleave", clientX, clientY, st.dataTransfer);
    }

    clearAllDragHighlights();
    const dragEndTarget = st.source && st.source.isConnected ? st.source : document.body;
    dispatchDragEvent(dragEndTarget, "dragend", clientX, clientY, st.dataTransfer);

    // Only suppress the subsequent click if a real drag happened (dropped or left source element).
    // Small hand jitter inside the same slot/card should still register as a clean click!
    const stayedInSource = Boolean(dropEl && st.source && st.source.contains(dropEl));
    if (didDrop || !stayedInSource || (st.maxDistSq || 0) >= 22 * 22) {
      suppressNextClickUntil = Date.now() + 220;
    }
  }

  // Block broken native WebKitGTK / HTML5 dragstart so pointer DnD owns the gesture cleanly
  window.addEventListener(
    "dragstart",
    (e) => {
      if (e.isTrusted) {
        e.preventDefault();
      }
    },
    true
  );

  // Prevent WebKitGTK / Chromium from starting text highlighting when dragging gear cards or slots
  window.addEventListener(
    "selectstart",
    (e) => {
      if (e.target && e.target.closest && e.target.closest("input, textarea")) return;
      if (active || pending || (e.target && findDraggableSource(e.target))) {
        e.preventDefault();
      }
    },
    true
  );
  window.addEventListener(
    "mousedown",
    (e) => {
      if (e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest(INTERACTIVE_SELECTOR)) return;
      if (findDraggableSource(e.target)) {
        // Prevent browser text selection while STILL allowing normal click events to fire!
        e.preventDefault();
      }
    },
    true
  );

  // Suppress accidental click right after completing a drag-and-drop
  window.addEventListener(
    "click",
    (e) => {
      if (Date.now() < suppressNextClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true
  );

  function findDraggableSource(startEl) {
    let el = startEl;
    while (el && el !== document.body && el !== document.documentElement) {
      if (el.getAttribute && el.getAttribute("draggable") === "true") {
        // Ignore raw <img>/<a href> defaults unless explicitly marked draggable
        if (el.tagName !== "IMG" && el.tagName !== "A") return el;
      }
      el = el.parentElement;
    }
    return null;
  }

  window.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      if (e.target.closest(INTERACTIVE_SELECTOR)) return;
      const draggableEl = findDraggableSource(e.target);
      if (!draggableEl) return;
      pending = {
        source: draggableEl,
        startX: e.clientX,
        startY: e.clientY,
        pointerId: e.pointerId,
      };
    },
    true
  );

  window.addEventListener(
    "pointermove",
    (e) => {
      if (!pending && !active) return;
      if ((e.buttons & 1) === 0) {
        if (active) finishDrag(false, e.clientX, e.clientY);
        else pending = null;
        return;
      }

      if (pending && !active) {
        const dx = e.clientX - pending.startX;
        const dy = e.clientY - pending.startY;
        const distSq = dx * dx + dy * dy;
        if (distSq < DRAG_THRESHOLD_PX * DRAG_THRESHOLD_PX) return;

        try { window.getSelection?.()?.removeAllRanges?.(); } catch (_) {}
        const dt = makeMockDataTransfer();
        const canceled = dispatchDragEvent(pending.source, "dragstart", e.clientX, e.clientY, dt);
        if (canceled) {
          pending = null;
          return;
        }
        const ghost = createGhost(pending.source, e.clientX, e.clientY);
        pending.source.classList.add("poe-drag-source");
        document.body.classList.add("poe-dragging");
        active = {
          source: pending.source,
          startX: pending.startX,
          startY: pending.startY,
          maxDistSq: distSq,
          ghost,
          lastTarget: null,
          validDrop: false,
          dataTransfer: dt,
        };
        pending = null;
      }

      if (!active) return;
      const adx = e.clientX - active.startX;
      const ady = e.clientY - active.startY;
      const adistSq = adx * adx + ady * ady;
      if (adistSq > active.maxDistSq) active.maxDistSq = adistSq;
      e.preventDefault();
      active.ghost.style.transform = `translate3d(${Math.round(e.clientX + 14)}px, ${Math.round(e.clientY + 14)}px, 0)`;

      const under = document.elementFromPoint(e.clientX, e.clientY);
      if (under !== active.lastTarget) {
        if (active.lastTarget) {
          dispatchDragEvent(active.lastTarget, "dragleave", e.clientX, e.clientY, active.dataTransfer);
        }
        active.lastTarget = under;
      }
      let accepted = false;
      if (under) {
        accepted = dispatchDragEvent(under, "dragover", e.clientX, e.clientY, active.dataTransfer);
      }
      active.validDrop = accepted;
      active.ghost.classList.toggle("valid-drop", accepted);
    },
    true
  );

  window.addEventListener(
    "pointerup",
    (e) => {
      if (active) {
        finishDrag(true, e.clientX, e.clientY);
      } else {
        pending = null;
      }
    },
    true
  );

  window.addEventListener(
    "pointercancel",
    (e) => {
      if (active) {
        finishDrag(false, e.clientX, e.clientY);
      } else {
        pending = null;
      }
    },
    true
  );

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && active) {
      finishDrag(false, 0, 0);
    }
  });

  window.addEventListener("blur", () => {
    if (active) finishDrag(false, 0, 0);
    else pending = null;
  });
})();
