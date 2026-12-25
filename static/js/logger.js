/**
 * 하단 실행 이력 / 에러 로그 표시창 컨트롤러
 * - API 요청/응답, UI 알림, JS 런타임 에러, Unhandled Promise Rejection 자동 기록
 */
const appLogger = (() => {
  const MAX_ENTRIES = 300;
  let entries = [];
  let activeLevel = "ALL";
  let nextId = 1;
  let initialized = false;

  function pad(n, width = 2) {
    return String(n).padStart(width, "0");
  }

  function formatTimestamp(d) {
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`;
  }

  function escapeHtml(v) {
    return String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function formatDetail(detail) {
    if (detail === undefined || detail === null || detail === "") return "";
    if (typeof detail === "string") return detail;
    if (detail instanceof Error) {
      return detail.stack || `${detail.name}: ${detail.message}`;
    }
    try {
      return JSON.stringify(detail, null, 2);
    } catch {
      return String(detail);
    }
  }

  function log(level, source, message, options = {}) {
    const normLevel = String(level || "INFO").toUpperCase();
    const entry = {
      id: nextId++,
      time: formatTimestamp(new Date()),
      level: ["INFO", "SUCCESS", "WARN", "ERROR"].includes(normLevel) ? normLevel : "INFO",
      source: String(source || "APP"),
      keys: options.keys ? String(options.keys) : "",
      message: String(message || ""),
      meta: options.meta ? String(options.meta) : "",
      detail: formatDetail(options.detail),
      expanded: Boolean(options.expand || normLevel === "ERROR"),
    };

    entries.push(entry);
    if (entries.length > MAX_ENTRIES) {
      entries = entries.slice(entries.length - MAX_ENTRIES);
    }

    if (initialized) {
      render();
      if (entry.level === "ERROR") {
        expandDockIfCollapsed();
      }
    }
    return entry;
  }

  function expandDockIfCollapsed() {
    const dock = document.getElementById("log-dock");
    const toggleBtn = document.getElementById("btn-log-toggle");
    if (dock && dock.classList.contains("collapsed")) {
      dock.classList.remove("collapsed");
      if (toggleBtn) toggleBtn.textContent = "접기 ▾";
    }
  }

  function getVisibleEntries() {
    if (activeLevel === "ALL") return entries;
    return entries.filter((e) => e.level === activeLevel);
  }

  function render() {
    const listEl = document.getElementById("log-list");
    const totalEl = document.getElementById("log-total-count");
    const errEl = document.getElementById("log-error-count");
    if (!listEl || !totalEl || !errEl) return;

    const errorCount = entries.filter((e) => e.level === "ERROR").length;
    totalEl.textContent = String(entries.length);
    errEl.textContent = `ERROR ${errorCount}`;
    errEl.classList.toggle("hidden", errorCount === 0);

    const visible = getVisibleEntries();
    if (!visible.length) {
      listEl.innerHTML = `<div class="log-empty">${
        entries.length ? `'${escapeHtml(activeLevel)}' 레벨의 로그가 없습니다.` : "실행된 API 요청, 작업 결과, 에러 상세 내용이 여기에 기록됩니다."
      }</div>`;
      return;
    }

    listEl.innerHTML = visible
      .map((e) => {
        const lvlCls = e.level.toLowerCase();
        const hasDetail = Boolean(e.detail);
        return `
          <div class="log-item level-${lvlCls}" data-log-id="${e.id}">
            <div class="log-row">
              <span class="log-time">${escapeHtml(e.time)}</span>
              <span class="log-lvl log-lvl-${lvlCls}">${escapeHtml(e.level)}</span>
              <span class="log-source">[${escapeHtml(e.source)}]</span>
              ${e.keys ? `<span class="log-key">${escapeHtml(e.keys)}</span>` : ""}
              <span class="log-msg">${escapeHtml(e.message)}</span>
              ${e.meta ? `<span class="log-meta">${escapeHtml(e.meta)}</span>` : ""}
              ${hasDetail ? `<button type="button" class="log-detail-toggle" data-log-id="${e.id}">${e.expanded ? "상세 접기" : "상세 보기"}</button>` : ""}
            </div>
            ${hasDetail && e.expanded ? `<pre class="log-detail">${escapeHtml(e.detail)}</pre>` : ""}
          </div>`;
      })
      .join("");

    const autoScroll = document.getElementById("log-auto-scroll");
    if (autoScroll && autoScroll.checked) {
      listEl.scrollTop = listEl.scrollHeight;
    }
  }

  function clear() {
    entries = [];
    render();
  }

  async function copyVisible() {
    const visible = getVisibleEntries();
    if (!visible.length) {
      if (typeof toast === "function") toast("복사할 로그가 없습니다.", "info");
      return;
    }
    const text = visible
      .map((e) => {
        const head = `[${e.time}] [${e.level}] [${e.source}]${e.keys ? ` {${e.keys}}` : ""} ${e.message}${e.meta ? ` (${e.meta})` : ""}`;
        return e.detail ? `${head}\n${e.detail}` : head;
      })
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      if (typeof toast === "function") toast(`로그 ${visible.length}건을 클립보드에 복사했습니다.`, "success");
    } catch (err) {
      if (typeof toast === "function") toast(`클립보드 복사 실패: ${err.message}`, "error");
    }
  }

  function initResizer() {
    const dock = document.getElementById("log-dock");
    const resizer = document.getElementById("log-resizer");
    if (!dock || !resizer) return;

    let dragging = false;
    let startY = 0;
    let startH = 0;

    resizer.addEventListener("mousedown", (e) => {
      if (dock.classList.contains("collapsed")) return;
      dragging = true;
      startY = e.clientY;
      startH = dock.getBoundingClientRect().height;
      document.body.style.userSelect = "none";
      e.preventDefault();
    });

    window.addEventListener("mousemove", (e) => {
      if (!dragging) return;
      const nextH = Math.max(90, Math.min(window.innerHeight * 0.65, startH + (startY - e.clientY)));
      dock.style.height = `${nextH}px`;
    });

    window.addEventListener("mouseup", () => {
      if (!dragging) return;
      dragging = false;
      document.body.style.userSelect = "";
    });
  }

  function init() {
    if (initialized) return;
    initialized = true;

    document.querySelectorAll(".log-filter").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeLevel = btn.dataset.level || "ALL";
        document.querySelectorAll(".log-filter").forEach((b) => b.classList.toggle("active", b === btn));
        render();
      });
    });

    document.getElementById("btn-log-clear")?.addEventListener("click", clear);
    document.getElementById("btn-log-copy")?.addEventListener("click", copyVisible);
    document.getElementById("btn-log-toggle")?.addEventListener("click", (e) => {
      const dock = document.getElementById("log-dock");
      if (!dock) return;
      const collapsed = dock.classList.toggle("collapsed");
      e.currentTarget.textContent = collapsed ? "펼치기 ▴" : "접기 ▾";
    });

    document.getElementById("log-list")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".log-detail-toggle");
      if (!btn) return;
      const id = Number(btn.dataset.logId);
      const item = entries.find((x) => x.id === id);
      if (!item) return;
      item.expanded = !item.expanded;
      render();
    });

    initResizer();
    render();
  }

  // 전역 JS 런타임 에러 / 미처리 Promise 에러 자동 기록
  window.addEventListener("error", (event) => {
    const loc = event.filename ? `${event.filename}:${event.lineno}:${event.colno}` : "unknown";
    log("ERROR", "JS ERROR", event.message || "알 수 없는 JavaScript 에러", {
      meta: loc,
      detail: event.error?.stack || `${event.message}\n위치: ${loc}`,
      expand: true,
    });
  });

  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason;
    const msg = reason instanceof Error ? reason.message : String(reason);
    log("ERROR", "PROMISE", msg || "처리되지 않은 비동기 에러", {
      detail: reason instanceof Error ? reason.stack || msg : reason,
      expand: true,
    });
  });

  return {
    init,
    log,
    info: (source, message, options) => log("INFO", source, message, options),
    success: (source, message, options) => log("SUCCESS", source, message, options),
    warn: (source, message, options) => log("WARN", source, message, options),
    error: (source, message, options) => log("ERROR", source, message, options),
    clear,
  };
})();
