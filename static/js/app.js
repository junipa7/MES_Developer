/**
 * MESDB Core Framework - Frontend Application (Vanilla JS)
 */
const VIEW_META = {
  erd: { title: "ERD", subtitle: "데이터베이스 테이블, 컬럼, 키 관계" },
  dashboard: { title: "생산 대시보드", subtitle: "MESDB 투입계획, LOT 공정 진행, 설비 가동 현황 요약" },
  plans: { title: "투입계획 관리", subtitle: "InputPlan 수립 및 LOT 생성 (dbo.InputPlan_Save / dbo.Lot_Create)" },
  "lot-creation": { title: "LOT 생성", subtitle: "잔량이 있는 투입계획을 선택하여 dbo.Lot_Create 실행" },
  lots: { title: "LOT 목록", subtitle: "LOT 상태, 공정 위치 및 제어" },
  "lot-process": { title: "실적 처리", subtitle: "선택 LOT의 검사 및 공정 실적 입력" },
  "lot-stop": { title: "LOT 중지", subtitle: "선택 LOT의 중지 사유 및 알람 등록" },
  "process-results": { title: "최근 공정실적 이력", subtitle: "최근 완료된 공정실적 (dbo.ProcessResult)" },
  "defect-rates": { title: "불량율 조회", subtitle: "기간·공장·라인·공정·관리번호별 투입/양품/불량 수량 및 불량율" },
  machines: { title: "설비 모니터링", subtitle: "공장/상태별 설비 조회 및 중지/해제 (MachineStop_Stop/Release)" },
  "machine-stops": { title: "설비 중지 조회", subtitle: "기간·공장·라인·공정·설비별 중지사유 및 중지시간 (dbo.MachineStop)" },
  "machine-master": { title: "설비 관리 (dbo.Machine)", subtitle: "스프레드시트 편집 · 추가 / 저장 / 삭제 / Excel Upload" },
  inventory: { title: "창고별 자재재고 (dbo.MaterialInventory)", subtitle: "스프레드시트 편집 · 추가 / 저장 / 삭제 / Excel Upload" },
  materials: { title: "자재 관리 (dbo.Material)", subtitle: "스프레드시트 편집 · 추가 / 저장 / 삭제 / Excel Upload" },
  warehouses: { title: "창고 관리 (dbo.WhereHouse)", subtitle: "스프레드시트 편집 · 추가 / 저장 / 삭제 / Excel Upload" },
  "material-receipt": { title: "입고처리", subtitle: "기종 BOM 기준 통합창고 자재 입고 (dbo.MaterialInventory_Create)" },
  "material-move": { title: "자재이동 (dbo.MaterialMove)", subtitle: "이동전/이동후 창고 및 대상기종 선택 · BOM 자재 이동 (dbo.MaterialMove_Moving)" },
  "material-move-history": { title: "최근 자재이동 이력", subtitle: "최근 처리된 자재이동 이력 (dbo.MaterialMove)" },
  bom: { title: "관리번호별 BOM (dbo.BillOfMaterial)", subtitle: "스프레드시트 편집 · 추가 / 저장 / 삭제 / Excel Upload (BillOfMaterial_Treeview / Save / Delete)" },
  "management-specs": { title: "기종별 사양입력 (dbo.ManagementSpec)", subtitle: "기종정보 및 사양값 지정 (SP: ManagementSpec_Select / Save / Delete)" },
  specs: { title: "사양 기준정보 (dbo.Spec)", subtitle: "스프레드시트 편집 · 추가 / 저장 / 삭제 / Excel Upload" },
  factories: { title: "공장 관리 (dbo.Factory)", subtitle: "스프레드시트 편집 · 추가 / 저장 / 삭제 / Excel Upload" },
  lines: { title: "라인 관리 (dbo.Line)", subtitle: "스프레드시트 편집 · 추가 / 저장 / 삭제 / Excel Upload" },
  routings: { title: "라우팅 관리 (dbo.Routing)", subtitle: "스프레드시트 편집 · 추가 / 저장 / 삭제 / Excel Upload" },
  "routing-processes": { title: "라우팅 공정 (dbo.RoutingProcess)", subtitle: "라우팅 선택 후 공정 순서 및 연결 정보를 편집" },
  processes: { title: "공정 관리 (dbo.Process)", subtitle: "스프레드시트 편집 · 추가 / 삭제 / Excel Upload (Process_Select / Save / Delete)" },
  managements: { title: "관리번호 (dbo.Management)", subtitle: "스프레드시트 편집 · 추가 / 삭제 / Excel Upload (Management_Select / Save / Delete)" },
  employees: { title: "직원 관리 (dbo.Employee)", subtitle: "스프레드시트 편집 · 추가 / 저장 / 삭제 / Excel Upload" },
  defects: { title: "불량코드 (dbo.Defect)", subtitle: "스프레드시트 편집 · 추가 / 삭제 / Excel Upload (Table: dbo.Defect)" },
  alarms: { title: "알람코드 (dbo.Alarm)", subtitle: "스프레드시트 편집 · 추가 / 삭제 / Excel Upload (Alarm_Save / Alarm_Delete)" },
  "auto-production": { title: "자동 생산 처리", subtitle: "투입된 LOT의 공정실적을 서버에서 자동으로 처리" },
};

const TAB_LABELS = {
  erd: "ERD",
  dashboard: "대시보드",
  plans: "투입계획",
  "lot-creation": "LOT 생성",
  lots: "LOT 목록",
  "lot-process": "실적 처리",
  "lot-stop": "LOT 중지",
  "process-results": "공정실적 이력",
  "defect-rates": "불량율 조회",
  machines: "설비 모니터링",
  "machine-stops": "설비 중지 조회",
  "machine-master": "설비 관리",
  inventory: "창고별 자재재고",
  materials: "자재 관리",
  warehouses: "창고 관리",
  "material-receipt": "입고처리",
  "material-move": "자재이동",
  "material-move-history": "자재이동 이력",
  bom: "관리번호별 BOM",
  "management-specs": "기종별 사양입력",
  specs: "사양 기준정보",
  factories: "공장 관리",
  lines: "라인 관리",
  routings: "라우팅 관리",
  "routing-processes": "라우팅 공정",
  processes: "공정 관리",
  managements: "관리번호",
  employees: "직원 관리",
  defects: "불량코드",
  alarms: "알람코드",
  "auto-production": "자동 생산 처리",
};

const TAB_FILTER_IDS = {
  lots: ["lot-factory-filter", "lot-line-filter", "lot-status-filter"],
  "defect-rates": ["dr-start", "dr-end", "dr-factory", "dr-line", "dr-process", "dr-management"],
  machines: ["machine-factory-filter", "machine-line-filter", "machine-status-filter"],
  "machine-stops": ["mst-start", "mst-end", "mst-factory", "mst-line", "mst-process", "mst-machine"],
  "machine-master": ["mcm-factory", "mcm-line", "mcm-process"],
  inventory: ["inv-wh-filter"],
  "material-receipt": ["mr-mgmt", "mr-sets", "mr-mode"],
  "material-move": ["mm-from-wh", "mm-to-wh", "mm-mgmt"],
  bom: ["bom-mgmt-filter"],
  "management-specs": ["mspec-mgmt-select"],
  processes: ["proc-type-filter"],
  "routing-processes": ["routing-process-filter"],
  managements: ["mgmt-code-filter"],
  defects: ["defect-proc-filter"],
};

const MAX_TABS = 20;
let openTabs = [];
let activeTabId = null;
let tabSeqCounter = 1;
let currentView = "dashboard";
let selectedLotCreationPlanId = null;
let lotCreationPlans = [];
let lotCreationLines = [];
let lotCreationFactories = [];
let lotCreationLots = [];
let erdData = null;
let erdZoom = 1;
let mermaidReady = false;
let routingFlowRows = null;
let bomFlowRows = null;
let erdFieldsExpanded = false;

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function fmtTime(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  return d.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function badge(status) {
  const s = String(status || "");
  let cls = "badge-idle";
  if (["RUN", "진행", "투입진행", "정상"].includes(s)) cls = "badge-run";
  else if (["WAIT", "생성", "계획수립"].includes(s)) cls = "badge-idle";
  else if (["STOP", "중지", "LOTOUT"].includes(s)) cls = "badge-down";
  else if (["완료", "투입완료", "생산완료", "해제"].includes(s)) cls = "badge-completed";
  return `<span class="badge ${cls}">${escapeHtml(s)}</span>`;
}

function toast(message, type = "info") {
  const container = document.getElementById("toast-container");
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function updateClock() {
  document.getElementById("clock").textContent = new Date().toLocaleString("ko-KR", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
}

async function checkHealth() {
  const card = document.getElementById("db-status-card");
  const label = card.querySelector(".db-label");
  const target = document.getElementById("db-target-text");
  try {
    const data = await api.getHealth();
    const ok = data.database?.connected;
    card.className = `db-pill ${ok ? "connected" : "disconnected"}`;
    label.textContent = ok ? "DB 연결 정상" : "DB 연결 실패";
    target.textContent = data.database?.target || "-";
  } catch (err) {
    card.className = "db-pill disconnected";
    label.textContent = "서버 응답 오류";
    target.textContent = err.message;
  }
}

function saveActiveTabFilters() {
  if (!activeTabId) return;
  const tab = openTabs.find((t) => t.id === activeTabId);
  if (!tab) return;
  const ids = TAB_FILTER_IDS[tab.viewName] || [];
  tab.filters = Object.fromEntries(Object.entries(tab.filters || {}).filter(([key]) => key.startsWith("_")));
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el) tab.filters[id] = el.value;
  });
}

function restoreTabFilters(tab) {
  if (!tab?.filters) return;
  Object.entries(tab.filters).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el && (!el.options || Array.from(el.options).some((o) => o.value === val))) {
      el.value = val;
    }
  });
}

function renderTabBar() {
  const listEl = document.getElementById("tab-list");
  const countEl = document.getElementById("tab-count");
  const emptyEl = document.getElementById("no-tabs-state");
  if (!listEl || !countEl) return;

  countEl.textContent = `${openTabs.length} / ${MAX_TABS}`;
  countEl.classList.toggle("limit-reached", openTabs.length >= MAX_TABS);
  if (emptyEl) emptyEl.classList.toggle("hidden", openTabs.length > 0);

  listEl.innerHTML = openTabs
    .map((tab) => {
      const isActive = tab.id === activeTabId;
      return `
        <div class="tab-item ${isActive ? "active" : ""}" role="tab" aria-selected="${isActive}" data-tab-id="${escapeHtml(tab.id)}" title="${escapeHtml(tab.title)}">
          <span class="tab-title">${escapeHtml(tab.title)}</span>
          <button type="button" class="tab-close" data-close-tab="${escapeHtml(tab.id)}" title="탭 닫기">×</button>
        </div>`;
    })
    .join("");

  const activeEl = listEl.querySelector(".tab-item.active");
  if (activeEl) activeEl.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
}

function highlightSidebar(viewName) {
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
    if (btn.dataset.view) btn.setAttribute("aria-selected", btn.dataset.view === viewName ? "true" : "false");
  });
  document.querySelectorAll(".nav-group").forEach((group) => {
    const hasActive = Boolean(viewName && group.querySelector(`.nav-item[data-view="${viewName}"]`));
    group.classList.toggle("has-active", hasActive);
    if (hasActive) {
      group.classList.remove("collapsed");
      const toggle = group.querySelector(".nav-group-toggle");
      if (toggle) toggle.setAttribute("aria-expanded", "true");
    }
  });
}

async function openTab(viewName, options = {}) {
  if (openTabs.length >= MAX_TABS) {
    const msg = `최대 ${MAX_TABS}개의 탭까지만 생성할 수 있습니다. 기존 탭을 닫은 후 다시 시도하세요.`;
    toast(msg, "error");
    if (typeof appLogger !== "undefined") {
      appLogger.warn("TAB", msg, { keys: `OpenTabs=${openTabs.length}/${MAX_TABS}` });
    }
    return;
  }

  saveActiveTabFilters();

  const baseTitle = TAB_LABELS[viewName] || VIEW_META[viewName]?.title || viewName;
  const sameViewCount = openTabs.filter((t) => t.viewName === viewName).length;
  const title = options.customTitle || (sameViewCount === 0 ? baseTitle : `${baseTitle} (${sameViewCount + 1})`);
  const tab = {
    id: `tab-${tabSeqCounter++}`,
    viewName,
    title,
    filters: { ...(options.initialFilters || {}) },
  };
  openTabs.push(tab);
  if (typeof appLogger !== "undefined") {
    appLogger.info("TAB", `새 탭 생성: ${title}`, {
      keys: options.logKey
        ? `${options.logKey} · Tab=${openTabs.length}/${MAX_TABS}`
        : `Tab=${openTabs.length}/${MAX_TABS} · View=${viewName}`,
    });
  }
  await activateTab(tab.id);
}

async function activateTab(tabId) {
  const tab = openTabs.find((t) => t.id === tabId);
  if (!tab) return;

  saveActiveTabFilters();
  activeTabId = tab.id;
  currentView = tab.viewName;

  highlightSidebar(tab.viewName);
  document.querySelectorAll(".view").forEach((sec) => {
    sec.classList.toggle("active", sec.id === `view-${tab.viewName}`);
  });
  const meta = VIEW_META[tab.viewName] || VIEW_META.dashboard;
  document.getElementById("page-title").textContent = tab.title;
  document.getElementById("page-subtitle").textContent = `(${meta.subtitle})`;
  renderTabBar();
  restoreTabFilters(tab);
  await refreshCurrentView(tab.filters);
  restoreTabFilters(tab);
}

async function closeTab(tabId) {
  const idx = openTabs.findIndex((t) => t.id === tabId);
  if (idx === -1) return;
  const [closed] = openTabs.splice(idx, 1);

  if (activeTabId === tabId) {
    if (openTabs.length > 0) {
      const nextTab = openTabs[Math.min(idx, openTabs.length - 1)];
      activeTabId = null;
      await activateTab(nextTab.id);
      return;
    }
    activeTabId = null;
    currentView = null;
    highlightSidebar(null);
    document.querySelectorAll(".view").forEach((sec) => sec.classList.remove("active"));
    document.getElementById("page-title").textContent = "열린 탭 없음";
    document.getElementById("page-subtitle").textContent = "(좌측 메뉴를 선택하여 새 탭을 여세요)";
  }

  renderTabBar();
  if (typeof appLogger !== "undefined") {
    appLogger.info("TAB", `탭 닫기: ${closed.title}`, { keys: `Tab=${openTabs.length}/${MAX_TABS}` });
  }
}

function closeAllTabs() {
  if (!openTabs.length) return;
  openTabs = [];
  activeTabId = null;
  currentView = null;
  highlightSidebar(null);
  document.querySelectorAll(".view").forEach((sec) => sec.classList.remove("active"));
  document.getElementById("page-title").textContent = "열린 탭 없음";
  document.getElementById("page-subtitle").textContent = "(좌측 메뉴를 선택하여 새 탭을 여세요)";
  renderTabBar();
  if (typeof appLogger !== "undefined") {
    appLogger.info("TAB", "모든 탭을 닫았습니다.", { keys: `Tab=0/${MAX_TABS}` });
  }
}

async function switchView(viewName) {
  if (viewName === "lots") {
    const existingLotsTab = openTabs.find((tab) => tab.viewName === "lots");
    if (existingLotsTab) {
      await activateTab(existingLotsTab.id);
      return;
    }
  }
  await openTab(viewName);
}

async function refreshCurrentView(preferredFilters = {}) {
  try {
    await checkHealth();
    if (!currentView) return;
    if (currentView === "dashboard") await loadDashboard();
    if (currentView === "erd") await loadErd();
    if (currentView === "plans") await loadPlans();
    if (currentView === "lot-creation") await loadLotCreationView();
    if (currentView === "lots") await loadLots();
    if (currentView === "lot-process") await loadLotProcessView(preferredFilters._lotProcessContext);
    if (currentView === "lot-stop") await loadLotStopView(preferredFilters._lotStopContext);
    if (currentView === "process-results") await loadProcessResultHistory();
    if (currentView === "defect-rates") await loadDefectRates(preferredFilters);
    if (currentView === "machines") await loadMachines();
    if (currentView === "machine-stops") await loadMachineStops(preferredFilters);
    if (currentView === "machine-master") await machineSheet.load(preferredFilters);
    if (currentView === "inventory") await loadInventorySheet();
    if (currentView === "materials") await materialSheet.load();
    if (currentView === "warehouses") await warehouseSheet.load();
    if (currentView === "material-receipt") await loadMaterialReceiptView(preferredFilters["mr-mgmt"]);
    if (currentView === "material-move") await loadMaterialMoveView();
    if (currentView === "material-move-history") await loadMaterialMoveHistoryView();
    if (currentView === "bom") await loadBomSheet(preferredFilters["bom-mgmt-filter"]);
    if (currentView === "management-specs") await loadManagementSpecView(preferredFilters["mspec-mgmt-select"]);
    if (currentView === "specs") await specSheet.load();
    if (currentView === "factories") await loadFactorySheet();
    if (currentView === "lines") await lineSheet.load();
    if (currentView === "routings") await routingSheet.load();
    if (currentView === "routing-processes") await routingProcessSheet.load(preferredFilters["routing-process-filter"]);
    if (currentView === "processes") await loadProcessSheet();
    if (currentView === "managements") await loadManagementSheet(preferredFilters["mgmt-code-filter"]);
    if (currentView === "employees") await employeeSheet.load();
    if (currentView === "defects") await loadDefectSheet();
    if (currentView === "alarms") await loadAlarmSheet();
    if (currentView === "auto-production") await loadAutoProduction();
  } catch (err) {
    if (typeof appLogger !== "undefined") {
      appLogger.error("REFRESH", `화면 조회 오류 (${currentView}): ${err.message}`, {
        detail: err.stack || err.message,
      });
    }
    toast(`조회 오류: ${err.message}`, "error");
  }
}

/* ---------- 1. 대시보드 ---------- */
async function loadErd() {
  const diagram = document.getElementById("erd-diagram");
  const summary = document.getElementById("erd-summary");
  const sourceNote = document.getElementById("erd-source-note");
  try {
    erdData = await api.getErd();
    const declaredCount = erdData.relations.filter((relation) => relation.kind === "declared").length;
    const inferredCount = erdData.relations.length - declaredCount;
    const columnCount = erdData.tables.reduce((total, table) => total + table.columns.length, 0);
    summary.textContent = erdData.tables.length + "개 테이블 · " + columnCount + "개 컬럼 · DB FK " + declaredCount + "개 · 추정 관계 " + inferredCount + "개";
    sourceNote.classList.toggle("hidden", erdData.source === "database");
    sourceNote.textContent = "데이터베이스에 연결할 수 없어 애플리케이션 모델 기준으로 표시합니다.";
    await renderErdDiagram();
  } catch (err) {
    summary.textContent = "스키마 조회 실패";
    sourceNote.classList.remove("hidden");
    sourceNote.textContent = "ERD를 불러오지 못했습니다: " + err.message;
    diagram.innerHTML = '<div class="empty-state">ERD를 표시할 수 없습니다.</div>';
  }
}

function erdMermaidQuote(value) {
  return '"' + String(value ?? "").replaceAll("\\", "\\\\").replaceAll('"', '\\"').replaceAll("\r", " ").replaceAll("\n", " ") + '"';
}

function setErdZoom(value) {
  if (!Number.isFinite(value) || value <= 0) return;
  const cssZoom = 1 / value;
  if (!Number.isFinite(cssZoom) || cssZoom <= 0) return;
  erdZoom = value;
  document.getElementById("erd-diagram").style.zoom = String(cssZoom);
  document.getElementById("btn-erd-zoom-reset").textContent = Math.round(cssZoom * 100) + "%";
}

function themeColor(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
}

function ensureMermaid() {
  if (mermaidReady) return;
  window.mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    theme: "base",
    themeVariables: {
      darkMode: document.documentElement.dataset.theme === "dark",
      background: themeColor("surface"),
      primaryColor: themeColor("surface-muted"),
      primaryTextColor: themeColor("text"),
      primaryBorderColor: themeColor("primary"),
      secondaryColor: themeColor("surface-hover"),
      tertiaryColor: themeColor("surface-alt"),
      tertiaryTextColor: themeColor("text"),
      tertiaryBorderColor: themeColor("border-strong"),
      lineColor: themeColor("muted"),
      textColor: themeColor("text"),
      edgeLabelBackground: themeColor("surface"),
      rowOdd: themeColor("surface"),
      rowEven: themeColor("surface-muted"),
      fontFamily: "Segoe UI, Malgun Gothic, sans-serif",
    },
  });
  mermaidReady = true;
}

async function renderErdDiagram() {
  const diagram = document.getElementById("erd-diagram");
  const sourceView = document.getElementById("erd-mermaid-source");
  if (!erdData) return;
  if (!window.mermaid) {
    diagram.innerHTML = '<div class="empty-state">Mermaid 라이브러리를 불러오지 못했습니다. 네트워크 연결을 확인해 주세요.</div>';
    return;
  }
  ensureMermaid();

  const query = document.getElementById("erd-search").value.trim().toLowerCase();
  const tableKey = (table) => table.schema + "." + table.name;
  const matching = erdData.tables.filter((table) =>
    (table.schema + "." + table.name + " " + table.columns.map((column) => column.name).join(" ")).toLowerCase().includes(query)
  );
  const visibleKeys = new Set(matching.map(tableKey));
  if (query) {
    erdData.relations.forEach((relation) => {
      const fromKey = relation.from_schema + "." + relation.from_table;
      const toKey = relation.to_schema + "." + relation.to_table;
      if (visibleKeys.has(fromKey)) visibleKeys.add(toKey);
      if (visibleKeys.has(toKey)) visibleKeys.add(fromKey);
    });
  }
  const tables = erdData.tables.filter((table) => visibleKeys.has(tableKey(table)));
  if (!tables.length) {
    diagram.innerHTML = '<div class="empty-state">검색 조건에 맞는 테이블이 없습니다.</div>';
    sourceView.textContent = "";
    return;
  }

  const ids = new Map(tables.map((table, index) => [tableKey(table), "T" + index]));
  const lines = ["erDiagram", "    direction TB"];
  tables.forEach((table) => {
    const tableId = ids.get(tableKey(table));
    if (!erdFieldsExpanded) {
      lines.push("    " + tableId + "[" + erdMermaidQuote(tableKey(table)) + "]");
      return;
    }
    lines.push("    " + tableId + "[" + erdMermaidQuote(tableKey(table)) + "] {");
    const foreignColumns = new Set(
      erdData.relations
        .filter((relation) => relation.from_schema === table.schema && relation.from_table === table.name)
        .map((relation) => relation.from_column)
    );
    table.columns.forEach((column) => {
      const type = String(column.type || "string").replace(/[^A-Za-z0-9_()[\]-]/g, "") || "string";
      const name = String(column.name || "column").replace(/[^A-Za-z0-9_]/g, "_");
      const keys = [
        column.primary_key ? "PK" : "",
        foreignColumns.has(column.name) ? "FK" : "",
      ].filter(Boolean).join(", ");
      const fieldLabel = name + (keys ? "_" + keys.replaceAll(", ", "_") : "");
      lines.push("        " + fieldLabel + " " + type);
    });
    lines.push("    }");
  });

  const grouped = new Map();
  erdData.relations.forEach((relation) => {
    const fromKey = relation.from_schema + "." + relation.from_table;
    const toKey = relation.to_schema + "." + relation.to_table;
    if (!ids.has(fromKey) || !ids.has(toKey)) return;
    const parentId = ids.get(toKey);
    const childId = ids.get(fromKey);
    const pair = parentId + ":" + childId;
    if (!grouped.has(pair)) grouped.set(pair, { parentId, childId, labels: [] });
    grouped.get(pair).labels.push(relation.from_column + (relation.kind === "inferred" ? " (추정)" : " (FK)"));
  });
  grouped.forEach(({ parentId, childId, labels }) => {
    lines.push("    " + parentId + " ||--o{ " + childId + " : " + erdMermaidQuote([...new Set(labels)].join(", ")));
  });

  const source = lines.join("\n");
  sourceView.textContent = source;
  try {
    const result = await window.mermaid.render("erd-render-" + Date.now(), source);
    diagram.innerHTML = result.svg;
    const svg = diagram.querySelector("svg");
    if (svg) {
      svg.removeAttribute("height");
      svg.style.maxWidth = "none";
      svg.style.height = "auto";
    }
    diagram.style.zoom = String(1 / erdZoom);
    const relationshipCount = [...grouped.values()].length;
    document.getElementById("erd-summary").textContent =
      matching.length + "개 일치 테이블 · " + (tables.length - matching.length) + "개 연결 테이블 · 관계 " + relationshipCount + "개";
  } catch (err) {
    diagram.innerHTML = '<div class="empty-state">Mermaid 관계도를 그리지 못했습니다: ' + escapeHtml(err.message) + '</div>';
  }
}

let routingProcessDiagramTimer = null;
let routingProcessDiagramRevision = 0;
function renderRoutingProcessDiagram(rows) {
  const diagram = document.getElementById("routing-process-diagram");
  if (!diagram) return;
  routingFlowRows = rows;
  // 표를 정렬해도 흐름도는 항상 공정 순서로 그린다. (번호가 없는 새 행은 맨 뒤)
  const flowOrder = (row) => Number(row.RoutingNo) || Number.MAX_SAFE_INTEGER;
  const snapshot = rows.map((row) => ({ ...row })).sort((a, b) => flowOrder(a) - flowOrder(b));
  clearTimeout(routingProcessDiagramTimer);
  routingProcessDiagramTimer = setTimeout(async () => {
    const revision = ++routingProcessDiagramRevision;
    if (!snapshot.length) {
      diagram.innerHTML = '<div class="empty-state">선택한 라우팅에 표시할 공정이 없습니다.</div>';
      return;
    }
    if (!window.mermaid) {
      diagram.innerHTML = '<div class="empty-state">Mermaid 라이브러리를 불러오지 못했습니다.</div>';
      return;
    }
    ensureMermaid();

    const clean = (value) => String(value ?? "")
      .replace(/[^0-9a-zA-Z가-힣ㄱ-ㅎㅏ-ㅣ ._-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const nodeId = (row, index) => Number(row.RoutingNo) > 0 ? `rp_${Number(row.RoutingNo)}` : `rp_new_${index + 1}`;
    const byRoutingNo = new Map(snapshot
      .filter((row) => Number(row.RoutingNo) > 0)
      .map((row, index) => [Number(row.RoutingNo), nodeId(row, snapshot.indexOf(row))]));
    const lines = ["flowchart LR", `classDef routeNode fill:${themeColor("surface-muted")},stroke:${themeColor("primary")},color:${themeColor("text")},stroke-width:1.5px`, `classDef routeEdge fill:${themeColor("success-soft")},stroke:${themeColor("success")},color:${themeColor("success-text")}`];
    const edges = new Set();
    const externalNodes = new Map();
    snapshot.forEach((row, index) => {
      const id = nodeId(row, index);
      const processLabel = clean(row.ProcessName || `공정 ${row.Process}`);
      const workLabel = clean(row.Work || "작업 미지정");
      const routingNo = Number(row.RoutingNo) || 0;
      lines.push(`${id}["${routingNo || "신규"} · ${processLabel} · ${workLabel}"]`);
      lines.push(`class ${id} routeNode`);
      if (Number(row.PrevNo) === 0) edges.add(`rp_start --> ${id}`);
      const nextNo = Number(row.NextNo) || 0;
      if (nextNo === 99999) {
        edges.add(`${id} --> rp_done`);
      } else if (nextNo > 0) {
        const target = byRoutingNo.get(nextNo) || `rp_ref_${nextNo}`;
        edges.add(`${id} --> ${target}`);
        if (!byRoutingNo.has(nextNo)) externalNodes.set(target, `미등록 공정 ${nextNo}`);
      } else {
        edges.add(`${id} --> rp_done`);
      }
      const reworkNo = Number(row.ReworkNo) || 0;
      if (reworkNo > 0) {
        const target = byRoutingNo.get(reworkNo) || `rp_ref_${reworkNo}`;
        edges.add(`${id} -. 재작업 .-> ${target}`);
        if (!byRoutingNo.has(reworkNo)) externalNodes.set(target, `미등록 공정 ${reworkNo}`);
      }
    });
    lines.push('rp_start(("시작"))', 'rp_done(("완료"))');
    for (const [id, label] of externalNodes) lines.push(`${id}(["${clean(label)}"])`);
    lines.push(...edges, "class rp_start,rp_done routeEdge");
    try {
      const result = await window.mermaid.render(`routing-process-flow-${revision}`, lines.join("\n"));
      if (revision !== routingProcessDiagramRevision) return;
      diagram.innerHTML = result.svg;
      const svg = diagram.querySelector("svg");
      if (svg) {
        svg.removeAttribute("height");
        svg.style.maxWidth = "none";
        svg.style.height = "auto";
      }
    } catch (err) {
      if (revision === routingProcessDiagramRevision) {
        diagram.innerHTML = `<div class="empty-state">라우팅 흐름도를 그리지 못했습니다: ${escapeHtml(err.message)}</div>`;
      }
    }
  }, 100);
}

function renderDailyXAxisChart(target, dates, series, kind, emptyText) {
  if (!dates.length || !series.length) {
    target.innerHTML = `<div class="empty-state">${emptyText}</div>`;
    return;
  }
  const totals = dates.map((_, dateIdx) =>
    series.reduce((sum, item) => sum + (Number(item.data?.[dateIdx]) || 0), 0)
  );
  const maxTotal = Math.max(...totals, 1);
  const colors = Array.from({ length: 10 }, (_, idx) => `var(--chart-${idx + 1})`);
  const getCode = (item) => kind === "management" ? item.management : item.process;
  target.innerHTML = `
    <div class="daily-input-legend">
      ${series.map((item, idx) => `
        <span class="daily-input-legend-item" title="${escapeHtml(getCode(item))}">
          <i style="background:${colors[idx % colors.length]}"></i>
          ${escapeHtml(item.name)} <span class="mono">(${escapeHtml(getCode(item))})</span>
        </span>`).join("")}
    </div>
    <div class="daily-date-chart-scroll">
      <div class="daily-date-chart" role="img" aria-label="일자별 ${kind === "management" ? "기종 투입량" : "공정 생산실적"}">
        ${dates.map((day, dateIdx) => {
    const total = totals[dateIdx];
    const segments = series.map((item, idx) => {
      const qty = Number(item.data?.[dateIdx]) || 0;
      if (qty <= 0) return "";
      const code = getCode(item);
      const goodQty = Number(item.good?.[dateIdx]) || 0;
      const defectQty = Number(item.defect?.[dateIdx]) || 0;
      const detail = kind === "management"
        ? `${item.name} (${code}): ${qty.toLocaleString()} EA`
        : `${item.name} (${code}): ${qty.toLocaleString()} EA, 양품 ${goodQty.toLocaleString()} / 불량 ${defectQty.toLocaleString()}`;
      return `<div class="daily-date-segment" style="height:${(qty / maxTotal) * 100}%;background:${colors[idx % colors.length]}" title="${escapeHtml(day)} · ${escapeHtml(detail)}"></div>`;
    }).join("");
    return `<div class="daily-date-column">
            <strong class="daily-date-total">${total.toLocaleString()}</strong>
            <div class="daily-date-bar">${segments}</div>
            <span class="daily-date-label mono">${escapeHtml(day.slice(5).replace("-", "/"))}</span>
          </div>`;
  }).join("")}
      </div>
      <div class="daily-date-axis-title">일자</div>
    </div>`;
}

async function loadDashboard() {
  const data = await api.getDashboard();
  const kpi = data.kpi;

  document.getElementById("kpi-attainment").textContent = `${kpi.attainment_rate}%`;
  document.getElementById("kpi-input-result").textContent = kpi.input_result_total.toLocaleString();
  document.getElementById("kpi-plan-total").textContent = kpi.plan_total.toLocaleString();
  document.getElementById("kpi-attainment-bar").style.width = `${Math.min(kpi.attainment_rate, 100)}%`;

  document.getElementById("kpi-fpy").textContent = `${kpi.fpy_rate}%`;
  document.getElementById("kpi-lot-input").textContent = kpi.lot_input_total.toLocaleString();
  document.getElementById("kpi-lot-defect").textContent = kpi.lot_defect_total.toLocaleString();

  document.getElementById("kpi-util").textContent = `${kpi.utilization_rate}%`;
  document.getElementById("kpi-machine-breakdown").textContent =
    `RUN ${kpi.machine_counts.RUN || 0} / WAIT ${kpi.machine_counts.WAIT || 0} / STOP ${kpi.machine_counts.STOP || 0}`;

  document.getElementById("kpi-active-lots").textContent = kpi.active_lots;
  document.getElementById("kpi-stopped-lots").textContent = kpi.stopped_lots;
  document.getElementById("kpi-total-lots").textContent = kpi.total_lots;

  const factoryEl = document.getElementById("factory-chart");
  factoryEl.innerHTML = data.factory_stats.length
    ? data.factory_stats.map((f) => {
      const pct = f.total > 0 ? Math.round((f.run / f.total) * 100) : 0;
      return `
          <div class="bar-row">
            <div class="bar-label">${escapeHtml(f.name)}</div>
            <div class="bar-track"><div class="bar-fill blue" style="width:${pct}%"></div></div>
            <div class="bar-value">RUN ${f.run}/${f.total} (${pct}%)</div>
          </div>`;
    }).join("")
    : `<div class="empty-state">설비 데이터가 없습니다.</div>`;

  const defectEl = document.getElementById("defect-chart");
  if (!data.defect_stats.length) {
    defectEl.innerHTML = `<div class="empty-state">집계된 불량 이력이 없습니다.</div>`;
  } else {
    const maxD = Math.max(...data.defect_stats.map((d) => d.qty), 1);
    defectEl.innerHTML = data.defect_stats.map((d) => `
      <div class="bar-row">
        <div class="bar-label">${escapeHtml(d.name)}</div>
        <div class="bar-track"><div class="bar-fill red" style="width:${Math.round((d.qty / maxD) * 100)}%"></div></div>
        <div class="bar-value">${d.qty} EA</div>
      </div>`).join("");
  }

  const dailyInput = data.daily_input_stats || { dates: [], series: [] };
  renderDailyXAxisChart(
    document.getElementById("daily-input-chart"),
    dailyInput.dates || [],
    dailyInput.series || [],
    "management",
    "최근 14일간 투입 데이터가 없습니다.",
  );
  const dailyProcess = data.daily_process_stats || { dates: [], series: [] };
  renderDailyXAxisChart(
    document.getElementById("daily-process-chart"),
    dailyProcess.dates || [],
    dailyProcess.series || [],
    "process",
    "최근 14일간 공정실적 데이터가 없습니다.",
  );
}

/* ---------- 2. 투입계획 ---------- */
async function loadPlans() {
  const plans = await api.getInputPlans();
  const tbody = document.getElementById("plan-tbody");
  tbody.innerHTML = plans.length
    ? plans.map((p) => `
        <tr>
          <td class="mono">${p.PlanID}</td>
          <td>${escapeHtml(p.PlanDate)}</td>
          <td class="mono">${escapeHtml(p.Management)}</td>
          <td>${escapeHtml(p.ManagementName)}</td>
          <td>${p.LotSize}</td>
          <td>${p.PlanQty.toLocaleString()}</td>
          <td>${p.ResultQty.toLocaleString()}</td>
          <td><strong>${p.RemainQty.toLocaleString()}</strong></td>
          <td>${badge(p.Status)}</td>
          <td>${Number(p.RemainQty) > 0
        ? `<button class="btn btn-primary btn-xs" onclick="openLotCreationScreen(${p.PlanID})">LOT 생성</button>`
        : "-"}</td>
        </tr>`).join("")
    : `<tr><td colspan="10" class="empty-state">등록된 투입계획이 없습니다.</td></tr>`;
}

async function openLotCreationScreen(planId) {
  selectedLotCreationPlanId = Number(planId);
  await openTab("lot-creation", { customTitle: `LOT 생성 · 계획 ${planId}`, logKey: `PlanID=${planId}` });
}

async function loadLotCreationView() {
  const [plans, factories, lines, lots] = await Promise.all([
    api.getInputPlans(), api.getFactories(), api.getLines(), api.getLots(),
  ]);
  lotCreationPlans = plans.filter((plan) => Number(plan.RemainQty) > 0);
  lotCreationFactories = factories;
  lotCreationLines = lines;
  lotCreationLots = lots;
  const planSelect = document.getElementById("lc-plan-select");
  const oldPlanId = planSelect.value;
  const selectedPlanId = selectedLotCreationPlanId || Number(oldPlanId) || lotCreationPlans[0]?.PlanID || "";
  selectedLotCreationPlanId = null;
  planSelect.innerHTML = lotCreationPlans.length
    ? lotCreationPlans.map((plan) => `<option value="${plan.PlanID}">PlanID ${plan.PlanID} · ${escapeHtml(plan.Management)} · 잔량 ${Number(plan.RemainQty).toLocaleString()}</option>`).join("")
    : `<option value="">잔량이 있는 투입계획이 없습니다.</option>`;
  planSelect.value = String(selectedPlanId);

  const factorySelect = document.getElementById("lc-factory");
  const oldFactory = factorySelect.value;
  factorySelect.innerHTML = factories.map((factory) => `<option value="${factory.Factory}">${escapeHtml(factory.Name)} (${factory.Factory})</option>`).join("");
  if (factories.some((factory) => String(factory.Factory) === oldFactory)) factorySelect.value = oldFactory;
  document.getElementById("lot-create-form").querySelector('button[type="submit"]').disabled = !lotCreationPlans.length;
  renderLotCreationPlanInfo();
}

function renderLotCreationPlanInfo() {
  const planId = Number(document.getElementById("lc-plan-select").value);
  const plan = lotCreationPlans.find((item) => Number(item.PlanID) === planId);
  const info = document.getElementById("lc-plan-info");
  const planIdInput = document.getElementById("lc-plan-id");
  const countInput = document.getElementById("lc-max-qty");
  if (!plan) {
    planIdInput.value = "";
    info.innerHTML = `<div class="empty-state">LOT을 생성할 수 있는 잔량이 있는 투입계획이 없습니다.</div>`;
    countInput.value = "1";
    updateLotCreateLines(lotCreationLines);
    return;
  }
  planIdInput.value = plan.PlanID;
  const lotSize = Number(plan.LotSize) || 0;
  const maxLots = Math.max(1, Math.min(100, lotSize ? Math.ceil(Number(plan.RemainQty) / lotSize) : 1));
  countInput.max = String(maxLots);
  countInput.value = String(maxLots);
  info.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card"><div class="kpi-label">PlanID / 계획일</div><div class="kpi-value">${plan.PlanID}</div><div class="kpi-meta">${escapeHtml(plan.PlanDate)} · ${badge(plan.Status)}</div></div>
      <div class="kpi-card"><div class="kpi-label">관리번호 / 제품명</div><div class="kpi-value">${escapeHtml(plan.Management)}</div><div class="kpi-meta">${escapeHtml(plan.ManagementName)}</div></div>
      <div class="kpi-card"><div class="kpi-label">계획수량 / 투입실적</div><div class="kpi-value">${Number(plan.PlanQty).toLocaleString()}</div><div class="kpi-meta">실적 ${Number(plan.ResultQty).toLocaleString()}</div></div>
      <div class="kpi-card"><div class="kpi-label">잔량 / LOT당 수량</div><div class="kpi-value">${Number(plan.RemainQty).toLocaleString()}</div><div class="kpi-meta">LOT당 ${lotSize.toLocaleString()}</div></div>
    </div>`;
  updateLotCreateLines(lotCreationLines);
}

/* ---------- 3. LOT 추적 / 공정실적 ---------- */
async function syncLotFilterOptions() {
  const fSel = document.getElementById("lot-factory-filter");
  const lSel = document.getElementById("lot-line-filter");
  const prevF = fSel.value;
  const prevL = lSel.value;

  const [factories, allLines] = await Promise.all([api.getFactories(), api.getLines()]);
  fSel.innerHTML =
    `<option value="">전체</option>` +
    factories.map((f) => `<option value="${f.Factory}">${escapeHtml(f.Name)} (${f.Factory})</option>`).join("");
  if (prevF && Array.from(fSel.options).some((o) => o.value === prevF)) fSel.value = prevF;
  const lines = fSel.value
    ? allLines.filter((line) => Number(line.Factory) === Number(fSel.value))
    : allLines;
  lSel.innerHTML =
    `<option value="">전체</option>` +
    lines.map((ln) => `<option value="${ln.Line}">${escapeHtml(ln.Name)} (${ln.Line})</option>`).join("");

  if (prevL && Array.from(lSel.options).some((o) => o.value === prevL)) lSel.value = prevL;
}

async function loadLots() {
  await syncLotFilterOptions();
  const factory = document.getElementById("lot-factory-filter").value;
  const line = document.getElementById("lot-line-filter").value;
  const status = document.getElementById("lot-status-filter").value;
  const lots = await api.getLots(status, factory, line);

  document.getElementById("lot-tbody").innerHTML = lots.length
    ? lots.map((l) => {
      const actions = [];
      if (["생성", "진행"].includes(l.LotStatus) && l.RoutingNo !== 99999) {
        actions.push(`<button class="btn btn-primary btn-xs" onclick="openLotRunModal('${escapeHtml(l.Lot)}', ${l.Seq}, ${l.RoutingNo}, '${escapeHtml(l.Management)}', ${l.Process || 0}, '${escapeHtml(l.ProcessName)}', '${escapeHtml(l.ProcessType || "")}', '${escapeHtml(l.Work)}')">실적처리</button>`);
        actions.push(`<button class="btn btn-secondary btn-xs" onclick="openLotStopModal('${escapeHtml(l.Lot)}', ${l.Seq})">중지</button>`);
      }
      if (l.LotStatus === "중지" && l.ActiveStopID) {
        actions.push(`<button class="btn btn-success btn-xs" onclick="releaseLotAction(${l.ActiveStopID}, '${escapeHtml(l.Lot)}', ${l.Seq})">해제</button>`);
      }
      return `
          <tr>
            <td class="mono">${escapeHtml(l.Lot)}</td>
            <td>${l.Seq}</td>
            <td class="mono">${escapeHtml(l.Management)}</td>
            <td>${escapeHtml(l.FactoryName)} / ${escapeHtml(l.LineName)}</td>
            <td>${escapeHtml(l.ProcessName)} (${escapeHtml(l.Work)})</td>
            <td>${l.InputQty} / <span style="color:var(--danger-text)">${l.DefectQty}</span> / <strong>${l.CurrentQty}</strong></td>
            <td>${badge(l.LotStatus)}</td>
            <td>${actions.join(" ") || "-"}</td>
          </tr>`;
    }).join("")
    : `<tr><td colspan="8" class="empty-state">LOT가 없습니다.</td></tr>`;

}

async function loadProcessResultHistory() {
  const results = await api.getProcessResults(40);
  document.getElementById("result-tbody").innerHTML = results.length
    ? results.map((r) => `
        <tr>
          <td class="mono">${fmtTime(r.FinishTime)}</td>
          <td class="mono">${escapeHtml(r.Lot)}</td>
          <td>${r.Seq}</td>
          <td>${escapeHtml(r.ProcessName)} (${escapeHtml(r.Work)})</td>
          <td class="mono">${escapeHtml(r.Machine)}</td>
          <td>${r.InputQty} / <span style="color:var(--danger-text)">${r.DefectQty}</span> / <strong>${r.ResultQty}</strong></td>
          <td>${escapeHtml(r.EventUser)}</td>
        </tr>`).join("")
    : `<tr><td colspan="7" class="empty-state">공정실적 이력이 없습니다.</td></tr>`;
}

async function releaseLotAction(stopId, lotId, seq) {
  await openLotStopModal(lotId, seq);
}

/* ---------- 불량율 조회 ---------- */
const DEFECT_RATE_GROUPS = {
  process: { label: "공정", key: "by_process", name: (r) => `${r.ProcessName} (${r.Process})` },
  factory: { label: "공장", key: "by_factory", name: (r) => `${r.FactoryName} (${r.Factory})` },
  line: { label: "라인", key: "by_line", name: (r) => `${r.FactoryName} / ${r.LineName} (${r.Line})` },
  management: { label: "관리번호", key: "by_management", name: (r) => `${r.ManagementName} (${r.Management})` },
};
let defectRateData = null;
let defectRateGroup = "process";
let defectRateLines = [];
let defectRateRevision = 0;

function localDateString(daysAgo = 0) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function setFilterOptions(select, items, value = select.value) {
  select.innerHTML = `<option value="">전체</option>` +
    items.map(([code, name]) => `<option value="${escapeHtml(code)}">${escapeHtml(name)} (${escapeHtml(code)})</option>`).join("");
  select.value = items.some(([code]) => String(code) === String(value)) ? String(value) : "";
}

function syncDefectRateLines(value) {
  const factory = document.getElementById("dr-factory").value;
  const lines = defectRateLines.filter((ln) => !factory || String(ln.Factory) === factory);
  setFilterOptions(document.getElementById("dr-line"), lines.map((ln) => [ln.Line, ln.Name]), value);
}

function updatePeriodPresets(prefix) {
  const start = document.getElementById(`${prefix}-start`).value;
  const end = document.getElementById(`${prefix}-end`).value;
  document.querySelectorAll(`#${prefix}-form [data-days]`).forEach((btn) => {
    const active = end === localDateString() && start === localDateString(Number(btn.dataset.days) - 1);
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
}

// 조회 폼 공통: 조회 버튼, 기간 입력, 기간 바로가기 버튼
function bindPeriodForm(prefix) {
  const start = document.getElementById(`${prefix}-start`);
  const end = document.getElementById(`${prefix}-end`);
  document.getElementById(`${prefix}-form`).addEventListener("submit", (event) => {
    event.preventDefault();
    refreshCurrentView();
  });
  [start, end].forEach((input) => input.addEventListener("change", () => updatePeriodPresets(prefix)));
  document.querySelectorAll(`#${prefix}-form [data-days]`).forEach((btn) => btn.addEventListener("click", () => {
    start.value = localDateString(Number(btn.dataset.days) - 1);
    end.value = localDateString();
    refreshCurrentView();
  }));
}

async function loadDefectRates(preferred = {}) {
  const revision = ++defectRateRevision;
  const field = (name) => document.getElementById(`dr-${name}`);
  const [factories, lines, processes, managements] = await Promise.all([
    api.getFactories(), api.getLines(), api.getProcesses(), api.getManagements(),
  ]);
  if (revision !== defectRateRevision) return;

  defectRateLines = lines;
  setFilterOptions(field("factory"), factories.map((f) => [f.Factory, f.Name]), preferred["dr-factory"]);
  syncDefectRateLines(preferred["dr-line"]);
  setFilterOptions(field("process"), processes.map((p) => [p.Process, p.Name]), preferred["dr-process"]);
  setFilterOptions(field("management"), managements.map((m) => [m.Management, m.Name]), preferred["dr-management"]);
  // 최초 조회는 오늘을 포함한 최근 30일
  if (!defectRateData && !field("start").value && !field("end").value) {
    field("start").value = localDateString(29);
    field("end").value = localDateString();
  }
  updatePeriodPresets("dr");

  const data = await api.getDefectRates({
    startDate: field("start").value,
    endDate: field("end").value,
    factory: field("factory").value,
    line: field("line").value,
    process: field("process").value,
    management: field("management").value,
  });
  if (revision !== defectRateRevision) return;
  defectRateData = data;
  renderDefectRates();
}

function renderDefectRates() {
  if (!defectRateData) return;
  const qty = (value) => Number(value).toLocaleString();
  const rate = (value) => `${Number(value).toFixed(2)}%`;
  const { summary } = defectRateData;
  document.getElementById("dr-kpi-input").textContent = qty(summary.input_qty);
  document.getElementById("dr-kpi-good").textContent = qty(summary.good_qty);
  document.getElementById("dr-kpi-defect").textContent = qty(summary.defect_qty);
  document.getElementById("dr-kpi-rate").textContent = rate(summary.defect_rate);
  document.getElementById("dr-kpi-meta").textContent = `LOT ${qty(summary.total_lots)}개 · 완료 실적 ${qty(summary.total_records)}건`;

  const group = DEFECT_RATE_GROUPS[defectRateGroup];
  const rows = defectRateData[group.key];
  document.querySelectorAll("[data-dr-group]").forEach((btn) => {
    const active = btn.dataset.drGroup === defectRateGroup;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  document.getElementById("dr-title").textContent = `${group.label}별 불량율`;
  document.getElementById("dr-group-head").textContent = group.label;

  const maxRate = Math.max(...rows.map((r) => r.DefectRate), 0);
  document.getElementById("dr-chart").innerHTML = rows.length
    ? rows.map((r) => `
        <div class="dr-bar-row">
          <span class="dr-bar-label" title="${escapeHtml(group.name(r))}">${escapeHtml(group.name(r))}</span>
          <div class="bar-track"><div class="bar-fill red" style="width:${maxRate ? (r.DefectRate / maxRate) * 100 : 0}%"></div></div>
          <span class="dr-bar-value">${rate(r.DefectRate)}</span>
        </div>`).join("")
    : `<div class="empty-state">조회 조건에 해당하는 완료 실적이 없습니다.</div>`;

  const cells = (lots, input, good, defect, defectRate) => `
    <td class="dr-num">${qty(lots)}</td>
    <td class="dr-num">${qty(input)}</td>
    <td class="dr-num">${qty(good)}</td>
    <td class="dr-num" style="color:var(--danger-text)">${qty(defect)}</td>
    <td class="dr-num"><strong>${rate(defectRate)}</strong></td>`;
  document.getElementById("dr-tbody").innerHTML = rows.length
    ? rows.map((r) => `<tr><td>${escapeHtml(group.name(r))}</td>${cells(r.LotCount, r.InputQty, r.GoodQty, r.DefectQty, r.DefectRate)}</tr>`).join("")
    : `<tr><td colspan="6" class="empty-state">데이터가 없습니다.</td></tr>`;
  document.getElementById("dr-tfoot").innerHTML = rows.length
    ? `<tr><th>합계</th>${cells(summary.total_lots, summary.input_qty, summary.good_qty, summary.defect_qty, summary.defect_rate)}</tr>`
    : "";
}

function bindDefectRateEvents() {
  bindPeriodForm("dr");
  document.getElementById("dr-factory").addEventListener("change", () => syncDefectRateLines());
  document.querySelectorAll("[data-dr-group]").forEach((btn) => btn.addEventListener("click", () => {
    defectRateGroup = btn.dataset.drGroup;
    renderDefectRates();
  }));
}

/* ---------- 4. 설비 모니터링 ---------- */
async function loadMachines() {
  const fSel = document.getElementById("machine-factory-filter");
  if (fSel.options.length <= 1) {
    const factories = await api.getFactories();
    fSel.innerHTML = `<option value="">전체</option>` +
      factories.map((f) => `<option value="${f.Factory}">${escapeHtml(f.Name)}</option>`).join("");
    await syncMachineLineOptions(fSel.value);
  }
  const machines = await api.getMachines(
    fSel.value,
    document.getElementById("machine-status-filter").value,
    document.getElementById("machine-line-filter").value,
  );
  const grid = document.getElementById("machine-grid");
  grid.innerHTML = machines.length
    ? machines.map((m) => `
        <article class="eqp-card status-${escapeHtml(m.Status === "WAIT" ? "IDLE" : m.Status === "STOP" ? "DOWN" : m.Status)}">
          <div class="eqp-head">
            <div>
              <div class="eqp-name">${escapeHtml(m.Name)}</div>
              <div class="eqp-sub mono">${escapeHtml(m.Machine)} · ${escapeHtml(m.FactoryName)} / ${escapeHtml(m.ProcessName)}</div>
            </div>
            ${badge(m.Status)}
          </div>
          <div class="eqp-actions">
            ${m.Status !== "STOP"
        ? `<button class="btn btn-secondary btn-xs" onclick="openMachineStopModal('${escapeHtml(m.Machine)}', '${escapeHtml(m.Name)}')">설비 중지</button>`
        : `<button class="btn btn-primary btn-xs" onclick="releaseMachineAction(${m.StopID}, '${escapeHtml(m.Machine)}')">중지 해제</button>`}
          </div>
        </article>`).join("")
    : `<div class="empty-state">표시할 설비가 없습니다.</div>`;
}

async function syncMachineLineOptions(factory = "") {
  const lineSel = document.getElementById("machine-line-filter");
  const previousLine = lineSel.value;
  const lines = await api.getLines(factory);
  lineSel.innerHTML = `<option value="">전체</option>` +
    lines.map((line) => `<option value="${line.Line}">${escapeHtml(line.Name)} (${line.Line})</option>`).join("");
  if (previousLine && Array.from(lineSel.options).some((option) => option.value === previousLine)) {
    lineSel.value = previousLine;
  }
}

async function releaseMachineAction(stopId, machineCode) {
  if (!stopId) {
    toast("연결된 중지 StopID가 없습니다. (초기 샘플 STOP 설비)", "error");
    return;
  }
  const reason = window.prompt(`${machineCode} 해제 사유를 입력하세요:`, "점검 완료 후 가동 재개");
  if (!reason) return;
  try {
    await api.releaseMachine({ StopID: stopId, ReleaseReason: reason, EventUser: "이승훈" });
    toast(`${machineCode} 중지가 해제되었습니다.`, "success");
    await loadMachines();
  } catch (err) {
    toast(err.message, "error");
  }
}

/* ---------- 설비 중지 조회 ---------- */
let machineStopLoaded = false;
let machineStopLines = [];
let machineStopMachines = [];
let machineStopRevision = 0;

function formatDuration(totalSeconds) {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (days) return `${days}일 ${hours}시간 ${minutes}분`;
  if (hours) return `${hours}시간 ${minutes}분`;
  return `${minutes}분 ${totalSeconds % 60}초`;
}

function fmtDateTime(iso) {
  return iso ? iso.slice(0, 19).replace("T", " ") : "-";
}

function syncMachineStopLines(value) {
  const factory = document.getElementById("mst-factory").value;
  const lines = machineStopLines.filter((ln) => !factory || String(ln.Factory) === factory);
  setFilterOptions(document.getElementById("mst-line"), lines.map((ln) => [ln.Line, ln.Name]), value);
}

function syncMachineStopMachines(value) {
  const matches = (name, code) => {
    const selected = document.getElementById(`mst-${name}`).value;
    return !selected || String(code) === selected;
  };
  const machines = machineStopMachines.filter((m) =>
    matches("factory", m.Factory) && matches("line", m.Line) && matches("process", m.Process));
  setFilterOptions(document.getElementById("mst-machine"), machines.map((m) => [m.Machine, m.Name]), value);
}

async function loadMachineStops(preferred = {}) {
  const revision = ++machineStopRevision;
  const field = (name) => document.getElementById(`mst-${name}`);
  const [factories, lines, processes, machines] = await Promise.all([
    api.getFactories(), api.getLines(), api.getProcesses(), api.getMachines("", "", "", "", 1000),
  ]);
  if (revision !== machineStopRevision) return;

  machineStopLines = lines;
  machineStopMachines = machines;
  setFilterOptions(field("factory"), factories.map((f) => [f.Factory, f.Name]), preferred["mst-factory"]);
  syncMachineStopLines(preferred["mst-line"]);
  setFilterOptions(field("process"), processes.map((p) => [p.Process, p.Name]), preferred["mst-process"]);
  syncMachineStopMachines(preferred["mst-machine"]);
  // 최초 조회는 오늘을 포함한 최근 30일
  if (!machineStopLoaded && !field("start").value && !field("end").value) {
    field("start").value = localDateString(29);
    field("end").value = localDateString();
  }
  updatePeriodPresets("mst");

  const data = await api.getMachineStops({
    startDate: field("start").value,
    endDate: field("end").value,
    factory: field("factory").value,
    line: field("line").value,
    process: field("process").value,
    machine: field("machine").value,
  });
  if (revision !== machineStopRevision) return;
  machineStopLoaded = true;
  renderMachineStops(data);
}

function renderMachineStops({ now, summary, items }) {
  document.getElementById("mst-kpi-count").textContent = summary.count.toLocaleString();
  document.getElementById("mst-kpi-machines").textContent = `설비 ${summary.machine_count.toLocaleString()}대`;
  document.getElementById("mst-kpi-ongoing").textContent = summary.ongoing_count.toLocaleString();
  document.getElementById("mst-kpi-total").textContent = formatDuration(summary.total_seconds);
  document.getElementById("mst-kpi-avg").textContent = formatDuration(summary.avg_seconds);
  document.getElementById("mst-now").textContent = `미해제 중지는 현재시간(${fmtDateTime(now)})까지로 계산`;
  document.getElementById("mst-tbody").innerHTML = items.length
    ? items.map((s) => `
        <tr>
          <td>${badge(s.Ongoing ? "중지" : "해제")}</td>
          <td>${escapeHtml(s.MachineName)} <span class="mono">(${escapeHtml(s.Machine)})</span></td>
          <td>${escapeHtml(s.FactoryName)} / ${escapeHtml(s.LineName)}</td>
          <td>${escapeHtml(s.ProcessName)}</td>
          <td>${escapeHtml(s.StopCode)}</td>
          <td class="cell-wrap">${escapeHtml(s.StopReason)}</td>
          <td class="dr-num"${s.Ongoing ? ' style="color:var(--danger-text)"' : ""}><strong>${formatDuration(s.StopSeconds)}</strong></td>
          <td class="mono">${fmtDateTime(s.StopTime)}</td>
          <td>${escapeHtml(s.StopWorker)}</td>
          <td class="mono">${fmtDateTime(s.ReleaseTime)}</td>
          <td class="cell-wrap">${escapeHtml(s.ReleaseReason || "-")}</td>
          <td>${escapeHtml(s.ReleaseWorker || "-")}</td>
        </tr>`).join("")
    : `<tr><td colspan="12" class="empty-state">조회 조건에 해당하는 설비 중지 이력이 없습니다.</td></tr>`;
}

function bindMachineStopEvents() {
  bindPeriodForm("mst");
  document.getElementById("mst-factory").addEventListener("change", () => {
    syncMachineStopLines();
    syncMachineStopMachines();
  });
  ["mst-line", "mst-process"].forEach((id) =>
    document.getElementById(id).addEventListener("change", () => syncMachineStopMachines()));
}

/* ---------- 5. 창고별 자재재고 (dbo.MaterialInventory) / 관리번호별 BOM (dbo.BillOfMaterial) ---------- */
let invWarehouseOptions = [];
let invMaterialOptions = [];
let invStatusOptions = [];

async function loadInventorySheet() {
  await inventorySheet.load();
}

let bomManagementOptions = [];
let bomMaterialOptions = [];
let bomProcessOptions = [];

async function loadBomSheet(preferredMgmt) {
  await bomSheet.load(preferredMgmt);
}

/* ---------- 스프레드시트 공통: 컬럼 정렬 ---------- */
const sheetCollator = new Intl.Collator("ko", { numeric: true, sensitivity: "base" });

/**
 * th[data-sort]를 누를 때마다 오름차순 → 내림차순 → 원래 순서로 바꾼다.
 * 편집 중인 행이 움직이지 않도록 클릭할 때와 데이터를 새로 읽었을 때만 정렬한다.
 * - sortValue: 행에 없는 계산 컬럼의 값 (선택)
 * - setOrder: 정렬된 행 목록을 반영하는 방법 (기본: 행 배열 자체의 순서를 바꿈)
 */
function createSheetSort(tbodyId, { getRows, render, sortValue, setOrder }) {
  const heads = [...document.getElementById(tbodyId).closest("table").querySelectorAll("th[data-sort]")];
  let field = "";
  let direction = 1;
  let originalRows = [];

  function valueOf(row) {
    if (field === "_state") return row._isNew ? 0 : row._dirty ? 1 : 2;
    return sortValue ? sortValue(row, field) : row[field];
  }

  function compare(a, b) {
    const [x, y] = [valueOf(a), valueOf(b)];
    const [xEmpty, yEmpty] = [x, y].map((v) => v === null || v === undefined || v === "");
    if (xEmpty || yEmpty) return xEmpty - yEmpty; // 빈 값은 방향과 관계없이 맨 뒤
    const result = typeof x === "number" && typeof y === "number" ? x - y : sheetCollator.compare(x, y);
    return result * direction;
  }

  function apply() {
    const rows = getRows();
    const position = new Map(originalRows.map((row, idx) => [row, idx]));
    const original = (row) => position.get(row) ?? originalRows.length; // 추가한 행은 맨 뒤
    const sorted = [...rows].sort(field ? compare : (a, b) => original(a) - original(b));
    if (setOrder) setOrder(sorted, Boolean(field));
    else sorted.forEach((row, idx) => { rows[idx] = row; });
  }

  function toggle(th) {
    if (field !== th.dataset.sort) [field, direction] = [th.dataset.sort, 1];
    else if (direction === 1) direction = -1;
    else field = "";
    heads.forEach((head) => {
      if (head.dataset.sort === field) head.setAttribute("aria-sort", direction === 1 ? "ascending" : "descending");
      else head.removeAttribute("aria-sort");
    });
    apply();
    render();
  }

  heads.forEach((th) => {
    th.tabIndex = 0;
    th.title = "클릭하여 정렬";
    th.addEventListener("click", () => toggle(th));
    th.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      toggle(th);
    });
  });

  return {
    /** 데이터를 새로 읽은 뒤, 화면에 그리기 전에 호출한다. */
    loaded() {
      originalRows = [...getRows()];
      if (field) apply();
    },
  };
}

/* ---------- 6. 공장 관리 (dbo.Factory 스프레드시트) ---------- */
let factorySheetRows = [];
const factorySheetSort = createSheetSort("factory-sheet-tbody", {
  getRows: () => factorySheetRows,
  render: () => renderFactorySheet(),
});

async function loadFactorySheet() {
  const rows = await api.getFactories();
  factorySheetRows = rows.map((r) => ({
    ...r,
    _isNew: false,
    _dirty: false,
    _checked: false,
  }));
  factorySheetSort.loaded();
  renderFactorySheet();
}

function renderFactorySheet() {
  const tbody = document.getElementById("factory-sheet-tbody");
  document.getElementById("factory-row-count").textContent = `${factorySheetRows.length}건`;
  document.getElementById("factory-check-all").checked =
    factorySheetRows.length > 0 && factorySheetRows.every((r) => r._checked);

  if (!factorySheetRows.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-state">조회된 공장 데이터가 없습니다.</td></tr>`;
    return;
  }

  tbody.innerHTML = factorySheetRows
    .map((row, idx) => {
      const rowCls = [
        row._isNew ? "row-new" : row._dirty ? "row-dirty" : "",
        row._checked ? "row-selected" : "",
      ].filter(Boolean).join(" ");

      const stateHtml = row._isNew
        ? `<span class="row-state-badge row-state-new">신규</span>`
        : row._dirty
          ? `<span class="row-state-badge row-state-dirty">수정됨</span>`
          : `<span class="row-state-badge row-state-saved">정상</span>`;

      return `
        <tr class="${rowCls}" data-idx="${idx}">
          <td class="col-check">
            <input type="checkbox" class="factory-row-check" data-idx="${idx}" ${row._checked ? "checked" : ""} />
          </td>
          <td class="col-num">${idx + 1}</td>
          <td>
            <input type="number" min="1" class="sheet-cell-input mono factory-field"
              data-idx="${idx}" data-field="Factory"
              value="${escapeHtml(row.Factory)}" ${row._isNew ? "" : "readonly"} />
          </td>
          <td>
            <input type="text" maxlength="50" class="sheet-cell-input factory-field"
              data-idx="${idx}" data-field="Name" value="${escapeHtml(row.Name)}" placeholder="공장명 입력" />
          </td>
          <td>
            <input type="text" maxlength="50" class="sheet-cell-input factory-field"
              data-idx="${idx}" data-field="EventUser" value="${escapeHtml(row.EventUser || "SYSTEM")}" />
          </td>
          <td class="sheet-cell-readonly mono">${row.EventTime ? fmtTime(row.EventTime) : "-"}</td>
          <td style="text-align:center;">${stateHtml}</td>
        </tr>`;
    })
    .join("");
}

function addFactoryRow() {
  const maxCode = factorySheetRows.reduce((max, r) => Math.max(max, Number(r.Factory) || 0), 0);
  factorySheetRows.push({
    Factory: maxCode > 0 ? maxCode + 1 : 1,
    Name: "",
    EventUser: "SYSTEM",
    EventTime: null,
    _isNew: true,
    _dirty: true,
    _checked: true,
  });
  renderFactorySheet();
  const tbody = document.getElementById("factory-sheet-tbody");
  const lastRow = tbody.lastElementChild;
  if (lastRow) {
    lastRow.scrollIntoView({ behavior: "smooth", block: "nearest" });
    const nameInput = lastRow.querySelector('[data-field="Name"]');
    if (nameInput) nameInput.focus();
  }
}

async function saveFactorySheet() {
  const targets = factorySheetRows.filter((r) => r._isNew || r._dirty);
  if (!targets.length) {
    toast("저장할 변경 사항이 없습니다.", "info");
    return;
  }

  const payloadRows = [];
  for (const r of targets) {
    const code = Number(r.Factory);
    if (!code || code < 1) {
      toast("공장코드(Factory)는 1 이상의 숫자여야 합니다.", "error");
      return;
    }
    if (!String(r.Name || "").trim()) {
      toast(`공장코드 ${code}의 공장명(Name)을 입력하세요.`, "error");
      return;
    }
    payloadRows.push({
      Factory: code,
      Name: String(r.Name).trim(),
      EventUser: String(r.EventUser || "SYSTEM").trim() || "SYSTEM",
    });
  }

  try {
    const res = await api.saveFactoriesBulk(payloadRows);
    if (res.failed > 0) {
      toast(`저장 ${res.saved}건, 실패 ${res.failed}건: ${res.errors[0].error}`, "error");
    } else {
      toast(`${res.saved}건이 저장되었습니다. (dbo.Factory)`, "success");
    }
    await loadFactorySheet();
  } catch (err) {
    toast(`저장 오류: ${err.message}`, "error");
  }
}

async function deleteSelectedFactories() {
  const checked = factorySheetRows.filter((r) => r._checked);
  if (!checked.length) {
    toast("삭제할 행을 체크박스로 선택하세요.", "info");
    return;
  }
  if (!window.confirm(`선택한 ${checked.length}건을 삭제하시겠습니까?`)) return;

  const existingToDelete = checked.filter((r) => !r._isNew);
  let deleted = 0;
  let failed = 0;
  let lastErr = "";

  for (const row of existingToDelete) {
    try {
      await api.deleteFactory(row.Factory);
      deleted++;
    } catch (err) {
      failed++;
      lastErr = err.message;
    }
  }

  const removedNew = checked.length - existingToDelete.length;
  factorySheetRows = factorySheetRows.filter((r) => !(r._checked && r._isNew));

  if (failed > 0) {
    toast(`삭제 ${deleted}건, 실패 ${failed}건: ${lastErr}`, "error");
  } else {
    toast(`삭제 완료 (DB ${deleted}건${removedNew ? `, 미저장 행 ${removedNew}건 제거` : ""})`, "success");
  }
  await loadFactorySheet();
}

async function handleFactoryExcelUpload(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  try {
    const res = await api.uploadFactoryExcel(file, "SYSTEM");
    if (res.failed > 0) {
      toast(`엑셀 업로드: 성공 ${res.saved}/${res.total}건, 실패 ${res.failed}건 (${res.errors[0].error})`, "error");
    } else {
      toast(`엑셀 업로드 완료: ${res.saved}건 저장됨`, "success");
    }
    await loadFactorySheet();
  } catch (err) {
    toast(`엑셀 업로드 오류: ${err.message}`, "error");
  }
}

/* ---------- 7. 공정 관리 (dbo.Process 스프레드시트) ---------- */
let procTypeOptions = [];
let procWorkOptions = [];
let procSheetRows = [];
const procSheetSort = createSheetSort("proc-sheet-tbody", {
  getRows: () => procSheetRows,
  render: () => renderProcessSheet(),
});
let procCodesLoaded = false;

async function ensureProcessCodes() {
  if (procCodesLoaded) return;
  const [filterTypes, works] = await Promise.all([
    api.getCodes("Process.Type", true),
    api.getCodes("Process.Work", false),
  ]);
  procTypeOptions = filterTypes.filter((c) => c.Name !== "전체");
  procWorkOptions = works;

  const filterEl = document.getElementById("proc-type-filter");
  filterEl.innerHTML = filterTypes
    .map((c) => `<option value="${escapeHtml(c.Name)}">${escapeHtml(c.Name)}</option>`)
    .join("");
  procCodesLoaded = true;
}

async function loadProcessSheet() {
  await ensureProcessCodes();
  const gubun = document.getElementById("proc-type-filter").value || "전체";
  const rows = await api.getProcesses(gubun);
  procSheetRows = rows.map((r) => ({
    ...r,
    _isNew: false,
    _dirty: false,
    _checked: false,
  }));
  procSheetSort.loaded();
  renderProcessSheet();
}

function renderProcessSheet() {
  const tbody = document.getElementById("proc-sheet-tbody");
  document.getElementById("proc-row-count").textContent = `${procSheetRows.length}건`;
  document.getElementById("proc-check-all").checked =
    procSheetRows.length > 0 && procSheetRows.every((r) => r._checked);

  if (!procSheetRows.length) {
    tbody.innerHTML = `<tr><td colspan="10" class="empty-state">조회된 공정 데이터가 없습니다.</td></tr>`;
    return;
  }

  tbody.innerHTML = procSheetRows
    .map((row, idx) => {
      const rowCls = [
        row._isNew ? "row-new" : row._dirty ? "row-dirty" : "",
        row._checked ? "row-selected" : "",
      ].filter(Boolean).join(" ");

      const workOptionsHtml = procWorkOptions
        .map((w) => `<option value="${escapeHtml(w.Name)}" ${row.Work === w.Name ? "selected" : ""}>${escapeHtml(w.Name)}</option>`)
        .join("");
      const typeOptionsHtml = procTypeOptions
        .map((t) => `<option value="${escapeHtml(t.Name)}" ${row.Type === t.Name ? "selected" : ""}>${escapeHtml(t.Name)}</option>`)
        .join("");

      const stateHtml = row._isNew
        ? `<span class="row-state-badge row-state-new">신규</span>`
        : row._dirty
          ? `<span class="row-state-badge row-state-dirty">수정됨</span>`
          : `<span class="row-state-badge row-state-saved">정상</span>`;

      return `
        <tr class="${rowCls}" data-idx="${idx}">
          <td class="col-check">
            <input type="checkbox" class="proc-row-check" data-idx="${idx}" ${row._checked ? "checked" : ""} />
          </td>
          <td class="col-num">${idx + 1}</td>
          <td>
            <input type="number" min="1" class="sheet-cell-input mono proc-field"
              data-idx="${idx}" data-field="Process"
              value="${escapeHtml(row.Process)}" ${row._isNew ? "" : "readonly"} />
          </td>
          <td>
            <input type="text" maxlength="50" class="sheet-cell-input proc-field"
              data-idx="${idx}" data-field="Name" value="${escapeHtml(row.Name)}" placeholder="공정명 입력" />
          </td>
          <td>
            <select class="sheet-cell-select proc-field" data-idx="${idx}" data-field="Work">
              ${workOptionsHtml}
            </select>
          </td>
          <td>
            <select class="sheet-cell-select proc-field" data-idx="${idx}" data-field="Type">
              ${typeOptionsHtml}
            </select>
          </td>
          <td>
            <select class="sheet-cell-select proc-field" data-idx="${idx}" data-field="MachineFlag">
              <option value="Y" ${row.MachineFlag === "Y" ? "selected" : ""}>Y</option>
              <option value="N" ${row.MachineFlag !== "Y" ? "selected" : ""}>N</option>
            </select>
          </td>
          <td>
            <input type="text" maxlength="50" class="sheet-cell-input proc-field"
              data-idx="${idx}" data-field="EventUser" value="${escapeHtml(row.EventUser || "SYSTEM")}" />
          </td>
          <td class="sheet-cell-readonly mono">${row.EventTime ? fmtTime(row.EventTime) : "-"}</td>
          <td style="text-align:center;">${stateHtml}</td>
        </tr>`;
    })
    .join("");
}

function addProcessRow() {
  const defaultWork = procWorkOptions[0]?.Name || "완료";
  const selectedFilter = document.getElementById("proc-type-filter").value;
  const defaultType =
    selectedFilter && selectedFilter !== "전체"
      ? selectedFilter
      : (procTypeOptions[0]?.Name || "작업공정");
  const maxCode = procSheetRows.reduce((max, r) => Math.max(max, Number(r.Process) || 0), 0);

  procSheetRows.push({
    Process: maxCode > 0 ? maxCode + 10 : 10,
    Name: "",
    Work: defaultWork,
    Type: defaultType,
    MachineFlag: "N",
    EventUser: "SYSTEM",
    EventTime: null,
    _isNew: true,
    _dirty: true,
    _checked: true,
  });
  renderProcessSheet();
  const tbody = document.getElementById("proc-sheet-tbody");
  const lastRow = tbody.lastElementChild;
  if (lastRow) {
    lastRow.scrollIntoView({ behavior: "smooth", block: "nearest" });
    const nameInput = lastRow.querySelector('[data-field="Name"]');
    if (nameInput) nameInput.focus();
  }
}

async function saveProcessSheet() {
  const targets = procSheetRows.filter((r) => r._isNew || r._dirty);
  if (!targets.length) {
    toast("저장할 변경 사항이 없습니다.", "info");
    return;
  }

  const payloadRows = [];
  for (const r of targets) {
    const code = Number(r.Process);
    if (!code || code < 1) {
      toast("공정코드(Process)는 1 이상의 숫자여야 합니다.", "error");
      return;
    }
    if (!String(r.Name || "").trim()) {
      toast(`공정코드 ${code}의 공정명(Name)을 입력하세요.`, "error");
      return;
    }
    payloadRows.push({
      Process: code,
      Name: String(r.Name).trim(),
      Work: String(r.Work).trim(),
      Type: String(r.Type).trim(),
      MachineFlag: r.MachineFlag === "Y" ? "Y" : "N",
      EventUser: String(r.EventUser || "SYSTEM").trim() || "SYSTEM",
    });
  }

  try {
    const res = await api.saveProcessesBulk(payloadRows);
    if (res.failed > 0) {
      toast(`저장 ${res.saved}건, 실패 ${res.failed}건: ${res.errors[0].error}`, "error");
    } else {
      toast(`${res.saved}건이 저장되었습니다. (dbo.Process_Save)`, "success");
    }
    await loadProcessSheet();
  } catch (err) {
    toast(`저장 오류: ${err.message}`, "error");
  }
}

async function deleteSelectedProcesses() {
  const checked = procSheetRows.filter((r) => r._checked);
  if (!checked.length) {
    toast("삭제할 행을 체크박스로 선택하세요.", "info");
    return;
  }
  if (!window.confirm(`선택한 ${checked.length}건을 삭제하시겠습니까?`)) return;

  const existingToDelete = checked.filter((r) => !r._isNew);
  let deleted = 0;
  let failed = 0;
  let lastErr = "";

  for (const row of existingToDelete) {
    try {
      await api.deleteProcess(row.Process);
      deleted++;
    } catch (err) {
      failed++;
      lastErr = err.message;
    }
  }

  const removedNew = checked.length - existingToDelete.length;
  procSheetRows = procSheetRows.filter((r) => !(r._checked && r._isNew));

  if (failed > 0) {
    toast(`삭제 ${deleted}건, 실패 ${failed}건: ${lastErr}`, "error");
  } else {
    toast(`삭제 완료 (DB ${deleted}건${removedNew ? `, 미저장 행 ${removedNew}건 제거` : ""})`, "success");
  }
  await loadProcessSheet();
}

async function handleProcessExcelUpload(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  try {
    const res = await api.uploadProcessExcel(file, "SYSTEM");
    if (res.failed > 0) {
      toast(`엑셀 업로드: 성공 ${res.saved}/${res.total}건, 실패 ${res.failed}건 (${res.errors[0].error})`, "error");
    } else {
      toast(`엑셀 업로드 완료: ${res.saved}건 저장됨`, "success");
    }
    await loadProcessSheet();
  } catch (err) {
    toast(`엑셀 업로드 오류: ${err.message}`, "error");
  }
}

/* ---------- 공통 스프레드시트 컨트롤러 ---------- */
function createSimpleSheet(cfg) {
  let rows = [];
  let activeRowIdx = -1;
  const sheetSort = createSheetSort(cfg.tbodyId, {
    getRows: () => rows,
    setOrder: (sorted) => {
      const activeRow = rows[activeRowIdx];
      rows = sorted;
      activeRowIdx = rows.indexOf(activeRow);
    },
    render,
  });

  function render() {
    const tbody = document.getElementById(cfg.tbodyId);
    const countEl = document.getElementById(cfg.countId);
    const checkAllEl = document.getElementById(cfg.checkAllId);
    countEl.textContent = `${rows.length}건`;
    checkAllEl.checked = rows.length > 0 && rows.every((r) => r._checked);

    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="${cfg.colSpan}" class="empty-state">${escapeHtml(cfg.emptyText)}</td></tr>`;
      if (cfg.afterRender) cfg.afterRender(rows);
      return;
    }

    tbody.innerHTML = rows
      .map((row, idx) => {
        const rowCls = [
          row._isNew ? "row-new" : row._dirty ? "row-dirty" : "",
          row._checked ? "row-selected" : "",
        ].filter(Boolean).join(" ");
        const stateHtml = row._isNew
          ? `<span class="row-state-badge row-state-new">신규</span>`
          : row._dirty
            ? `<span class="row-state-badge row-state-dirty">수정됨</span>`
            : `<span class="row-state-badge row-state-saved">정상</span>`;

        return `
          <tr class="${rowCls}" data-idx="${idx}">
            <td class="col-check">
              <input type="checkbox" class="sheet-row-check" data-idx="${idx}" ${row._checked ? "checked" : ""} />
            </td>
            <td class="col-num">${idx + 1}</td>
            ${cfg.renderCells(row, idx)}
            <td class="sheet-cell-readonly mono">${row.EventTime ? fmtTime(row.EventTime) : "-"}</td>
            <td style="text-align:center;">${stateHtml}</td>
          </tr>`;
      })
      .join("");
    if (cfg.afterRender) cfg.afterRender(rows);
  }

  async function load(arg) {
    if (cfg.beforeLoad) await cfg.beforeLoad(arg);
    const data = await cfg.fetchRows();
    rows = data.map((r) => ({ ...r, _isNew: false, _dirty: false, _checked: false }));
    sheetSort.loaded();
    render();
  }

  function add() {
    const newRow = cfg.makeNewRow(rows);
    rows.push({ ...newRow, _isNew: true, _dirty: true, _checked: true });
    render();
    const tbody = document.getElementById(cfg.tbodyId);
    const lastRow = tbody.lastElementChild;
    if (lastRow) {
      lastRow.scrollIntoView({ behavior: "smooth", block: "nearest" });
      const firstInput = lastRow.querySelector(cfg.focusSelector || 'input[type="text"]');
      if (firstInput) firstInput.focus();
    }
  }

  async function save() {
    const targets = rows.filter((r) => r._isNew || r._dirty);
    if (!targets.length) {
      toast("저장할 변경 사항이 없습니다.", "info");
      return;
    }
    const payloadRows = [];
    for (const r of targets) {
      const result = cfg.validateAndBuild(r);
      if (result.error) {
        toast(result.error, "error");
        if (typeof appLogger !== "undefined") appLogger.warn(cfg.label, result.error);
        return;
      }
      payloadRows.push(result.payload);
    }
    try {
      const res = await cfg.saveBulk(payloadRows);
      if (res.failed > 0) {
        toast(`저장 ${res.saved}건, 실패 ${res.failed}건: ${res.errors[0].error}`, "error");
      } else {
        toast(`${res.saved}건이 저장되었습니다. (${cfg.label})`, "success");
      }
      await load();
    } catch (err) {
      toast(`저장 오류: ${err.message}`, "error");
    }
  }

  async function remove() {
    const checked = rows.filter((r) => r._checked);
    if (!checked.length) {
      toast("삭제할 행을 체크박스로 선택하세요.", "info");
      return;
    }
    if (!window.confirm(`선택한 ${checked.length}건을 삭제하시겠습니까?`)) return;

    const existing = checked.filter((r) => !r._isNew);
    let deleted = 0;
    let failed = 0;
    let lastErr = "";

    for (const row of existing) {
      try {
        await cfg.deleteRow(row);
        deleted++;
      } catch (err) {
        failed++;
        lastErr = err.message;
      }
    }
    const removedNew = checked.length - existing.length;
    rows = rows.filter((r) => !(r._checked && r._isNew));

    if (failed > 0) {
      toast(`삭제 ${deleted}건, 실패 ${failed}건: ${lastErr}`, "error");
    } else {
      toast(`삭제 완료 (DB ${deleted}건${removedNew ? `, 미저장 행 ${removedNew}건 제거` : ""})`, "success");
    }
    await load();
  }

  async function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const res = await cfg.uploadExcel(file);
      if (res.failed > 0) {
        toast(`엑셀 업로드: 성공 ${res.saved}/${res.total}건, 실패 ${res.failed}건 (${res.errors[0].error})`, "error");
      } else {
        toast(`엑셀 업로드 완료: ${res.saved}건 저장됨`, "success");
      }
      await load();
    } catch (err) {
      toast(`엑셀 업로드 오류: ${err.message}`, "error");
    }
  }

  function bind() {
    if (cfg.filterId) {
      document.getElementById(cfg.filterId).addEventListener("change", load);
    }
    document.getElementById(cfg.searchBtnId).addEventListener("click", load);
    document.getElementById(cfg.addBtnId).addEventListener("click", add);
    document.getElementById(cfg.saveBtnId).addEventListener("click", save);
    document.getElementById(cfg.deleteBtnId).addEventListener("click", remove);
    document.getElementById(cfg.uploadBtnId).addEventListener("click", () => {
      document.getElementById(cfg.excelInputId).click();
    });
    document.getElementById(cfg.excelInputId).addEventListener("change", upload);

    document.getElementById(cfg.checkAllId).addEventListener("change", (e) => {
      const checked = e.target.checked;
      rows.forEach((r) => { r._checked = checked; });
      render();
    });

    const tbody = document.getElementById(cfg.tbodyId);
    tbody.addEventListener("focusin", (e) => {
      const tr = e.target.closest("tr[data-idx]");
      if (tr) activeRowIdx = Number(tr.dataset.idx);
    });
    tbody.addEventListener("click", (e) => {
      const tr = e.target.closest("tr[data-idx]");
      if (tr) activeRowIdx = Number(tr.dataset.idx);
    });
    tbody.addEventListener("change", (e) => {
      const idx = Number(e.target.dataset.idx);
      if (Number.isNaN(idx) || !rows[idx]) return;
      if (e.target.classList.contains("sheet-row-check")) {
        rows[idx]._checked = e.target.checked;
        const tr = e.target.closest("tr");
        if (tr) tr.classList.toggle("row-selected", e.target.checked);
        document.getElementById(cfg.checkAllId).checked = rows.length > 0 && rows.every((r) => r._checked);
        return;
      }
      const field = e.target.dataset.field;
      if (field) {
        rows[idx][field] = cfg.parseField ? cfg.parseField(field, e.target.value) : e.target.value;
        if (cfg.onFieldChange) cfg.onFieldChange(rows[idx], field);
        if (!rows[idx]._isNew) rows[idx]._dirty = true;
        render();
      }
    });

    tbody.addEventListener("input", (e) => {
      const idx = Number(e.target.dataset.idx);
      const field = e.target.dataset.field;
      if (!Number.isNaN(idx) && field && rows[idx]) {
        rows[idx][field] = cfg.parseField ? cfg.parseField(field, e.target.value) : e.target.value;
        if (cfg.afterChange) cfg.afterChange(rows);
        if (!rows[idx]._isNew && !rows[idx]._dirty) {
          rows[idx]._dirty = true;
          const tr = e.target.closest("tr");
          if (tr) tr.classList.add("row-dirty");
        }
      }
    });
  }

  return {
    load,
    bind,
    getCheckedRows: () => rows.filter((r) => r._checked),
    getActiveRow: () => (activeRowIdx >= 0 && activeRowIdx < rows.length ? rows[activeRowIdx] : null),
  };
}

/* ---------- 7. 관리번호 (dbo.Management 스프레드시트) ---------- */
let mgmtRoutingOptions = [];
let mgmtMetaLoaded = false;

async function syncManagementFilter(selected = "전체") {
  const [routings, allMgmts] = await Promise.all([
    api.getRoutings(),
    api.getManagements("전체"),
  ]);
  mgmtRoutingOptions = routings;
  const sel = document.getElementById("mgmt-code-filter");
  const prev = selected || sel.value || "전체";
  sel.innerHTML =
    `<option value="전체">전체</option>` +
    allMgmts.map((m) => `<option value="${escapeHtml(m.Management)}">${escapeHtml(m.Management)} · ${escapeHtml(m.Name)}</option>`).join("");
  sel.value = Array.from(sel.options).some((o) => o.value === prev) ? prev : "전체";
  mgmtMetaLoaded = true;
}

const managementSheet = createSimpleSheet({
  label: "dbo.Management",
  tbodyId: "mgmt-sheet-tbody",
  countId: "mgmt-row-count",
  checkAllId: "mgmt-check-all",
  filterId: "mgmt-code-filter",
  searchBtnId: "btn-mgmt-search",
  addBtnId: "btn-mgmt-add",
  saveBtnId: "btn-mgmt-save",
  deleteBtnId: "btn-mgmt-delete",
  uploadBtnId: "btn-mgmt-upload",
  excelInputId: "mgmt-excel-input",
  colSpan: 16,
  emptyText: "조회된 관리번호 데이터가 없습니다.",
  focusSelector: '[data-field="Name"]',
  beforeLoad: async (preferredMgmt) => {
    const sel = document.getElementById("mgmt-code-filter");
    await syncManagementFilter(preferredMgmt || (mgmtMetaLoaded ? sel.value : "전체"));
  },
  fetchRows: () => api.getManagements(document.getElementById("mgmt-code-filter").value || "전체"),
  parseField: (field, val) => (field === "Routing" || field === "LotSize" ? Number(val) : val),
  makeNewRow: () => ({
    Management: "",
    Name: "",
    Routing: mgmtRoutingOptions[0]?.Routing || 100,
    Customer: "",
    Memory: "",
    PCB: "",
    Lens: "",
    Battery: "",
    CPU: "",
    Screen: "",
    LotSize: 100,
    EventUser: "SYSTEM",
    EventTime: null,
  }),
  renderCells: (row, idx) => {
    const routingOpts = mgmtRoutingOptions
      .map((rt) => `<option value="${rt.Routing}" ${Number(row.Routing) === Number(rt.Routing) ? "selected" : ""}>${escapeHtml(rt.Routing)} · ${escapeHtml(rt.Name)}</option>`)
      .join("");
    const cell = (field, val, opts = "") =>
      `<td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="${field}" value="${escapeHtml(val || "")}" ${opts} /></td>`;
    return `
      <td><input type="text" maxlength="50" class="sheet-cell-input mono" data-idx="${idx}" data-field="Management" value="${escapeHtml(row.Management)}" placeholder="자동채번" ${row._isNew ? "" : "readonly"} /></td>
      ${cell("Name", row.Name, 'placeholder="제품명"')}
      <td><select class="sheet-cell-select" data-idx="${idx}" data-field="Routing">${routingOpts}</select></td>
      ${cell("Customer", row.Customer, 'placeholder="고객사"')}
      ${cell("Memory", row.Memory)}
      ${cell("PCB", row.PCB)}
      ${cell("Lens", row.Lens)}
      ${cell("Battery", row.Battery)}
      ${cell("CPU", row.CPU)}
      ${cell("Screen", row.Screen)}
      <td><input type="number" min="1" max="1000" class="sheet-cell-input mono" data-idx="${idx}" data-field="LotSize" value="${escapeHtml(row.LotSize)}" /></td>
      ${cell("EventUser", row.EventUser || "SYSTEM")}`;
  },
  validateAndBuild: (r) => {
    const name = String(r.Name || "").trim();
    const customer = String(r.Customer || "").trim();
    const routing = Number(r.Routing);
    const lotSize = Number(r.LotSize);
    if (!name) return { error: "제품명(Name)을 입력하세요." };
    if (!routing || routing < 1) return { error: "라우팅(Routing)을 선택하세요." };
    if (!customer) return { error: "고객사(Customer)를 입력하세요." };
    if (!lotSize || lotSize < 1 || lotSize > 1000) return { error: "LotSize는 1~1000 사이여야 합니다." };
    return {
      payload: {
        Management: String(r.Management || "").trim(),
        Name: name,
        Routing: routing,
        Customer: customer,
        Memory: String(r.Memory || "").trim(),
        PCB: String(r.PCB || "").trim(),
        Lens: String(r.Lens || "").trim(),
        Battery: String(r.Battery || "").trim(),
        CPU: String(r.CPU || "").trim(),
        Screen: String(r.Screen || "").trim(),
        LotSize: lotSize,
        EventUser: String(r.EventUser || "SYSTEM").trim() || "SYSTEM",
      },
    };
  },
  saveBulk: (payloadRows) => api.saveManagementsBulk(payloadRows),
  deleteRow: (row) => api.deleteManagement(row.Management),
  uploadExcel: (file) => api.uploadManagementExcel(file, "SYSTEM"),
});

const employeeSheet = createSimpleSheet({
  label: "dbo.Employee",
  tbodyId: "employee-sheet-tbody",
  countId: "employee-row-count",
  checkAllId: "employee-check-all",
  searchBtnId: "btn-employee-search",
  addBtnId: "btn-employee-add",
  saveBtnId: "btn-employee-save",
  deleteBtnId: "btn-employee-delete",
  uploadBtnId: "btn-employee-upload",
  excelInputId: "employee-excel-input",
  colSpan: 9,
  emptyText: "조회된 직원 데이터가 없습니다.",
  focusSelector: '[data-field="Name"]',
  fetchRows: () => api.getEmployees(),
  parseField: (field, val) => (field === "Employee" || field === "Process" ? Number(val) : val),
  makeNewRow: (rows) => ({
    Employee: rows.reduce((max, row) => Math.max(max, Number(row.Employee) || 0), 0) + 1,
    Name: "",
    Process: 0,
    Status: "정상",
    EventUser: "SYSTEM",
    EventTime: null,
  }),
  renderCells: (row, idx) => {
    const cell = (field, value, attrs = "") =>
      `<td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="${field}" value="${escapeHtml(value ?? "")}" ${attrs} /></td>`;
    return `
      <td><input type="number" min="0" max="32767" class="sheet-cell-input mono" data-idx="${idx}" data-field="Employee" value="${escapeHtml(row.Employee)}" ${row._isNew ? "" : "readonly"} /></td>
      ${cell("Name", row.Name, 'placeholder="직원명"')}
      <td><input type="number" min="0" max="32767" class="sheet-cell-input mono" data-idx="${idx}" data-field="Process" value="${escapeHtml(row.Process)}" /></td>
      ${cell("Status", row.Status, 'placeholder="정상"')}
      ${cell("EventUser", row.EventUser || "SYSTEM")}`;
  },
  validateAndBuild: (row) => {
    const employee = Number(row.Employee);
    const process = Number(row.Process);
    const name = String(row.Name || "").trim();
    const status = String(row.Status || "").trim();
    if (!Number.isInteger(employee) || employee < 0 || employee > 32767) return { error: "직원코드(Employee)는 0~32767 숫자로 입력하세요." };
    if (!name) return { error: "이름(Name)을 입력하세요." };
    if (!Number.isInteger(process) || process < 0 || process > 32767) return { error: "공정(Process)은 0~32767 숫자로 입력하세요." };
    if (!status) return { error: "상태(Status)를 입력하세요." };
    return {
      payload: {
        Employee: employee,
        Name: name,
        Process: process,
        Status: status,
        EventUser: String(row.EventUser || "SYSTEM").trim() || "SYSTEM",
      }
    };
  },
  saveBulk: (rows) => api.saveEmployeesBulk(rows),
  deleteRow: (row) => api.deleteEmployee(row.Employee),
  uploadExcel: (file) => api.uploadEmployeeExcel(file, "SYSTEM"),
});

let lineFactoryOptions = [];
const lineSheet = createSimpleSheet({
  label: "dbo.Line",
  tbodyId: "line-sheet-tbody",
  countId: "line-row-count",
  checkAllId: "line-check-all",
  searchBtnId: "btn-line-search",
  addBtnId: "btn-line-add",
  saveBtnId: "btn-line-save",
  deleteBtnId: "btn-line-delete",
  uploadBtnId: "btn-line-upload",
  excelInputId: "line-excel-input",
  colSpan: 8,
  emptyText: "조회된 라인 데이터가 없습니다.",
  focusSelector: '[data-field="Name"]',
  beforeLoad: async () => { lineFactoryOptions = await api.getFactories(); },
  fetchRows: () => api.getLines(),
  parseField: (field, value) => ["Line", "Factory"].includes(field) ? Number(value) : value,
  makeNewRow: (rows) => ({
    Line: rows.reduce((max, row) => Math.max(max, Number(row.Line) || 0), 0) + 1,
    Factory: lineFactoryOptions[0]?.Factory || 1,
    Name: "",
    EventUser: "SYSTEM",
    EventTime: null,
  }),
  renderCells: (row, idx) => {
    const factoryExists = lineFactoryOptions.some((factory) => Number(factory.Factory) === Number(row.Factory));
    const factoryOptions = [
      ...(row.Factory && !factoryExists ? [`<option value="${escapeHtml(row.Factory)}" selected>${escapeHtml(row.Factory)} · 미등록</option>`] : []),
      ...lineFactoryOptions.map((factory) => `<option value="${factory.Factory}" ${Number(row.Factory) === Number(factory.Factory) ? "selected" : ""}>${escapeHtml(factory.Factory)} · ${escapeHtml(factory.Name)}</option>`),
    ].join("");
    return `
      <td><input type="number" min="1" max="32767" class="sheet-cell-input mono" data-idx="${idx}" data-field="Line" value="${escapeHtml(row.Line)}" ${row._isNew ? "" : "readonly"} /></td>
      <td><select class="sheet-cell-select" data-idx="${idx}" data-field="Factory">${factoryOptions}</select></td>
      <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="Name" value="${escapeHtml(row.Name || "")}" placeholder="라인명" /></td>
      <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="EventUser" value="${escapeHtml(row.EventUser || "SYSTEM")}" /></td>`;
  },
  validateAndBuild: (row) => {
    const line = Number(row.Line);
    const factory = Number(row.Factory);
    const name = String(row.Name || "").trim();
    if (!Number.isInteger(line) || line < 1 || line > 32767) return { error: "라인코드(Line)는 1~32767 숫자로 입력하세요." };
    if (!lineFactoryOptions.some((item) => Number(item.Factory) === factory)) return { error: "공장(Factory)을 선택하세요." };
    if (!name) return { error: "라인명(Name)을 입력하세요." };
    return { payload: { Line: line, Factory: factory, Name: name, EventUser: String(row.EventUser || "SYSTEM").trim() || "SYSTEM" } };
  },
  saveBulk: (rows) => api.saveLinesBulk(rows),
  deleteRow: (row) => api.deleteLine(row.Line),
  uploadExcel: (file) => api.uploadLineExcel(file, "SYSTEM"),
});

const routingSheet = createSimpleSheet({
  label: "dbo.Routing",
  tbodyId: "routing-sheet-tbody",
  countId: "routing-row-count",
  checkAllId: "routing-check-all",
  searchBtnId: "btn-routing-search",
  addBtnId: "btn-routing-add",
  saveBtnId: "btn-routing-save",
  deleteBtnId: "btn-routing-delete",
  uploadBtnId: "btn-routing-upload",
  excelInputId: "routing-excel-input",
  colSpan: 7,
  emptyText: "조회된 라우팅 데이터가 없습니다.",
  focusSelector: '[data-field="Routing"]',
  fetchRows: () => api.getRoutings(),
  parseField: (field, value) => field === "Routing" ? Number(value) : value,
  makeNewRow: (rows) => ({
    Routing: rows.reduce((max, row) => Math.max(max, Number(row.Routing) || 0), 0) + 1,
    Name: "",
    EventUser: "SYSTEM",
    EventTime: null,
  }),
  renderCells: (row, idx) => `
    <td><input type="number" min="1" max="2147483647" class="sheet-cell-input mono" data-idx="${idx}" data-field="Routing" value="${escapeHtml(row.Routing)}" ${row._isNew ? "" : "readonly"} /></td>
    <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="Name" value="${escapeHtml(row.Name || "")}" placeholder="라우팅명" /></td>
    <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="EventUser" value="${escapeHtml(row.EventUser || "SYSTEM")}" /></td>`,
  validateAndBuild: (row) => {
    const routing = Number(row.Routing);
    const name = String(row.Name || "").trim();
    if (!Number.isInteger(routing) || routing < 1 || routing > 2147483647) return { error: "라우팅번호(Routing)는 1~2147483647 숫자로 입력하세요." };
    if (!name) return { error: "라우팅명(Name)을 입력하세요." };
    return {
      payload: {
        Routing: routing,
        Name: name,
        EventUser: String(row.EventUser || "SYSTEM").trim() || "SYSTEM",
      }
    };
  },
  saveBulk: (rows) => api.saveRoutingsBulk(rows),
  deleteRow: (row) => api.deleteRouting(row.Routing),
  uploadExcel: (file) => api.uploadRoutingExcel(file, "SYSTEM"),
});

let routingProcessRoutingOptions = [];
let routingProcessOptions = [];
const routingProcessSheet = createSimpleSheet({
  label: "dbo.RoutingProcess",
  tbodyId: "routing-process-sheet-tbody",
  countId: "routing-process-row-count",
  checkAllId: "routing-process-check-all",
  filterId: "routing-process-filter",
  searchBtnId: "btn-routing-process-search",
  addBtnId: "btn-routing-process-add",
  saveBtnId: "btn-routing-process-save",
  deleteBtnId: "btn-routing-process-delete",
  uploadBtnId: "btn-routing-process-upload",
  excelInputId: "routing-process-excel-input",
  colSpan: 14,
  emptyText: "선택한 라우팅의 공정 데이터가 없습니다.",
  focusSelector: '[data-field="Process"]',
  beforeLoad: async (preferredRouting) => {
    const [routings, processes] = await Promise.all([
      api.getRoutings(),
      api.getProcesses("전체"),
    ]);
    routingProcessRoutingOptions = routings;
    routingProcessOptions = processes;
    const select = document.getElementById("routing-process-filter");
    const requested = typeof preferredRouting === "string" || typeof preferredRouting === "number"
      ? String(preferredRouting)
      : "";
    const current = requested || String(select.value || "");
    select.innerHTML = routings
      .map((r) => `<option value="${escapeHtml(r.Routing)}">${escapeHtml(r.Routing)} · ${escapeHtml(r.Name)}</option>`)
      .join("");
    select.value = routings.some((r) => String(r.Routing) === current)
      ? current
      : String(routings[0]?.Routing ?? "");
  },
  fetchRows: () => {
    const selected = document.getElementById("routing-process-filter").value;
    return selected ? api.getRoutingProcesses(selected) : Promise.resolve([]);
  },
  parseField: (field, value) => ["RoutingNo", "Routing", "Process", "PrevNo", "NextNo", "ReworkNo", "PlanLeadTime"].includes(field) ? Number(value) : value,
  makeNewRow: () => ({
    RoutingNo: 0,
    Routing: Number(document.getElementById("routing-process-filter").value) || 0,
    RoutingName: routingProcessRoutingOptions.find((r) => String(r.Routing) === document.getElementById("routing-process-filter").value)?.Name || "",
    Process: routingProcessOptions[0]?.Process ?? 0,
    ProcessName: routingProcessOptions[0]?.Name || "",
    Work: "",
    PrevNo: 0,
    NextNo: 0,
    ReworkNo: 0,
    PlanLeadTime: 0,
    EventUser: "SYSTEM",
    EventTime: null,
  }),
  renderCells: (row, idx) => {
    const process = routingProcessOptions.find((option) => Number(option.Process) === Number(row.Process));
    const processOptionsHtml = routingProcessOptions
      .map((option) => `<option value="${escapeHtml(option.Process)}" ${Number(option.Process) === Number(row.Process) ? "selected" : ""}>${escapeHtml(option.Process)} · ${escapeHtml(option.Name)}</option>`)
      .join("");
    const numberCell = (field, value) => `<td><input type="number" min="0" class="sheet-cell-input mono" data-idx="${idx}" data-field="${field}" value="${escapeHtml(value ?? 0)}" /></td>`;
    return `
      <td><input type="number" min="0" max="2147483647" class="sheet-cell-input mono" data-idx="${idx}" data-field="RoutingNo" value="${escapeHtml(row.RoutingNo ?? 0)}" ${row._isNew ? "" : "readonly"} /></td>
      <td class="sheet-cell-readonly mono">${escapeHtml(row.Routing)} · ${escapeHtml(row.RoutingName || "")}</td>
      <td><select class="sheet-cell-select" data-idx="${idx}" data-field="Process">${processOptionsHtml}</select></td>
      <td class="sheet-cell-readonly">${escapeHtml(process?.Name || row.ProcessName || "")}</td>
      <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="Work" value="${escapeHtml(row.Work || "")}" placeholder="작업구분" /></td>
      ${numberCell("PrevNo", row.PrevNo)}
      ${numberCell("NextNo", row.NextNo)}
      ${numberCell("ReworkNo", row.ReworkNo)}
      ${numberCell("PlanLeadTime", row.PlanLeadTime)}
      <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="EventUser" value="${escapeHtml(row.EventUser || "SYSTEM")}" /></td>`;
  },
  validateAndBuild: (row) => {
    const routing = Number(row.Routing);
    const routingNo = Number(row.RoutingNo) || 0;
    const process = Number(row.Process);
    const work = String(row.Work || "").trim();
    const prevNo = Number(row.PrevNo);
    const nextNo = Number(row.NextNo);
    const reworkNo = Number(row.ReworkNo);
    const planLeadTime = Number(row.PlanLeadTime);
    if (!Number.isInteger(routing) || routing < 1) return { error: "라우팅을 먼저 선택하세요." };
    if (!Number.isInteger(process) || process < 0) return { error: "공정을 선택하세요." };
    if (!work) return { error: "작업(Work)을 입력하세요." };
    if (![prevNo, nextNo, reworkNo, planLeadTime].every((value) => Number.isInteger(value) && value >= 0)) return { error: "이전/다음/재작업 번호와 계획시간은 0 이상의 정수여야 합니다." };
    return {
      payload: {
        RoutingNo: routingNo,
        Routing: routing,
        Process: process,
        Work: work,
        PrevNo: prevNo,
        NextNo: nextNo,
        ReworkNo: reworkNo,
        PlanLeadTime: planLeadTime,
        EventUser: String(row.EventUser || "SYSTEM").trim() || "SYSTEM",
      }
    };
  },
  saveBulk: (rows) => api.saveRoutingProcessesBulk(rows),
  deleteRow: (row) => api.deleteRoutingProcess(row.Routing, row.RoutingNo),
  uploadExcel: (file) => api.uploadRoutingProcessExcel(document.getElementById("routing-process-filter").value, file, "SYSTEM"),
  afterRender: (rows) => renderRoutingProcessDiagram(rows),
  afterChange: (rows) => renderRoutingProcessDiagram(rows),
});

const specSheet = createSimpleSheet({
  label: "dbo.Spec",
  tbodyId: "spec-sheet-tbody",
  countId: "spec-row-count",
  checkAllId: "spec-check-all",
  searchBtnId: "btn-spec-search",
  addBtnId: "btn-spec-add",
  saveBtnId: "btn-spec-save",
  deleteBtnId: "btn-spec-delete",
  uploadBtnId: "btn-spec-upload",
  excelInputId: "spec-excel-input",
  colSpan: 9,
  emptyText: "조회된 사양 데이터가 없습니다.",
  focusSelector: '[data-field="Spec"]',
  fetchRows: () => api.getSpecs(),
  parseField: (field, value) => field === "Spec" ? Number(value) : value,
  makeNewRow: (rows) => ({
    Spec: rows.reduce((max, row) => Math.max(max, Number(row.Spec) || 0), 0) + 1,
    Name: "",
    Type: "문자",
    COMBO: "없음",
    EventUser: "SYSTEM",
    EventTime: null,
  }),
  renderCells: (row, idx) => {
    const typeOptions = ["문자", "숫자", "선택", "1", "2", "3"];
    if (row.Type && !typeOptions.includes(row.Type)) typeOptions.push(row.Type);
    return `
      <td><input type="number" min="1" max="32767" class="sheet-cell-input mono" data-idx="${idx}" data-field="Spec" value="${escapeHtml(row.Spec)}" ${row._isNew ? "" : "readonly"} /></td>
      <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="Name" value="${escapeHtml(row.Name || "")}" placeholder="사양명" /></td>
      <td><select class="sheet-cell-select" data-idx="${idx}" data-field="Type">${typeOptions.map((type) => `<option value="${escapeHtml(type)}" ${row.Type === type ? "selected" : ""}>${escapeHtml(type)}</option>`).join("")}</select></td>
      <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="COMBO" value="${escapeHtml(row.COMBO || "없음")}" placeholder="없음 또는 값1,값2" /></td>
      <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="EventUser" value="${escapeHtml(row.EventUser || "SYSTEM")}" /></td>`;
  },
  validateAndBuild: (row) => {
    const spec = Number(row.Spec);
    const name = String(row.Name || "").trim();
    const type = String(row.Type || "").trim();
    const combo = String(row.COMBO || "없음").trim() || "없음";
    if (!Number.isInteger(spec) || spec < 1 || spec > 32767) return { error: "사양코드(Spec)는 1~32767 숫자로 입력하세요." };
    if (!name) return { error: "사양명(Name)을 입력하세요." };
    if (!type) return { error: "형식(Type)을 선택하세요." };
    if (["선택", "3"].includes(type) && combo === "없음") return { error: "형식이 선택인 경우 COMBO 선택값을 입력하세요." };
    return {
      payload: {
        Spec: spec,
        Name: name,
        Type: type,
        COMBO: combo,
        EventUser: String(row.EventUser || "SYSTEM").trim() || "SYSTEM",
      }
    };
  },
  saveBulk: (rows) => api.saveSpecsBulk(rows),
  deleteRow: (row) => api.deleteSpec(row.Spec),
  uploadExcel: (file) => api.uploadSpecExcel(file, "SYSTEM"),
});

async function loadManagementSheet(preferredMgmt) {
  await managementSheet.load(preferredMgmt);
}

/* ---------- 8. 불량코드 (dbo.Defect 스프레드시트) ---------- */
let defectProcessOptions = [];

async function syncDefectProcessOptions() {
  const procs = await api.getProcesses("전체");
  defectProcessOptions = procs;
  const sel = document.getElementById("defect-proc-filter");
  const prev = sel.value;
  sel.innerHTML =
    `<option value="">전체</option>` +
    procs.map((p) => `<option value="${p.Process}">${p.Process} · ${escapeHtml(p.Name)}</option>`).join("");
  sel.value = Array.from(sel.options).some((o) => o.value === prev) ? prev : "";
}

const defectSheet = createSimpleSheet({
  label: "dbo.Defect",
  tbodyId: "defect-sheet-tbody",
  countId: "defect-row-count",
  checkAllId: "defect-check-all",
  filterId: "defect-proc-filter",
  searchBtnId: "btn-defect-search",
  addBtnId: "btn-defect-add",
  saveBtnId: "btn-defect-save",
  deleteBtnId: "btn-defect-delete",
  uploadBtnId: "btn-defect-upload",
  excelInputId: "defect-excel-input",
  colSpan: 9,
  emptyText: "조회된 불량코드 데이터가 없습니다.",
  focusSelector: '[data-field="Defect"]',
  beforeLoad: syncDefectProcessOptions,
  fetchRows: () => api.getDefects(document.getElementById("defect-proc-filter").value || undefined),
  parseField: (field, val) => {
    if (field === "Process") return val === "" ? null : Number(val);
    if (field === "SortSeq") return Number(val) || 0;
    return val;
  },
  makeNewRow: (currentRows) => {
    const filterProc = document.getElementById("defect-proc-filter").value;
    const maxSeq = currentRows.reduce((m, r) => Math.max(m, Number(r.SortSeq) || 0), 0);
    return {
      Defect: "",
      Name: "",
      Process: filterProc ? Number(filterProc) : null,
      SortSeq: maxSeq + 1,
      EventUser: "SYSTEM",
      EventTime: null,
    };
  },
  renderCells: (row, idx) => {
    const procOpts =
      `<option value="" ${row.Process === null || row.Process === undefined ? "selected" : ""}>공통 (없음)</option>` +
      defectProcessOptions
        .map((p) => `<option value="${p.Process}" ${Number(row.Process) === Number(p.Process) ? "selected" : ""}>${p.Process} · ${escapeHtml(p.Name)}</option>`)
        .join("");
    return `
      <td><input type="text" maxlength="50" class="sheet-cell-input mono" data-idx="${idx}" data-field="Defect" value="${escapeHtml(row.Defect)}" placeholder="예: D026" ${row._isNew ? "" : "readonly"} /></td>
      <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="Name" value="${escapeHtml(row.Name)}" placeholder="불량명 입력" /></td>
      <td><select class="sheet-cell-select" data-idx="${idx}" data-field="Process">${procOpts}</select></td>
      <td><input type="number" min="0" class="sheet-cell-input mono" data-idx="${idx}" data-field="SortSeq" value="${escapeHtml(row.SortSeq)}" /></td>
      <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="EventUser" value="${escapeHtml(row.EventUser || "SYSTEM")}" /></td>`;
  },
  validateAndBuild: (r) => {
    const code = String(r.Defect || "").trim();
    const name = String(r.Name || "").trim();
    if (!code) return { error: "불량코드(Defect)를 입력하세요." };
    if (!name) return { error: `불량코드 ${code}의 불량명(Name)을 입력하세요.` };
    return {
      payload: {
        Defect: code,
        Name: name,
        Process: r.Process === null || r.Process === "" || r.Process === undefined ? null : Number(r.Process),
        SortSeq: Number(r.SortSeq) || 0,
        EventUser: String(r.EventUser || "SYSTEM").trim() || "SYSTEM",
      },
    };
  },
  saveBulk: (payloadRows) => api.saveDefectsBulk(payloadRows),
  deleteRow: (row) => api.deleteDefect(row.Defect),
  uploadExcel: (file) => api.uploadDefectExcel(file, "SYSTEM"),
});

async function loadDefectSheet() {
  await defectSheet.load();
}

/* ---------- 9. 알람코드 (dbo.Alarm 스프레드시트) ---------- */
const alarmSheet = createSimpleSheet({
  label: "dbo.Alarm",
  tbodyId: "alarm-sheet-tbody",
  countId: "alarm-row-count",
  checkAllId: "alarm-check-all",
  filterId: null,
  searchBtnId: "btn-alarm-search",
  addBtnId: "btn-alarm-add",
  saveBtnId: "btn-alarm-save",
  deleteBtnId: "btn-alarm-delete",
  uploadBtnId: "btn-alarm-upload",
  excelInputId: "alarm-excel-input",
  colSpan: 7,
  emptyText: "조회된 알람코드 데이터가 없습니다.",
  focusSelector: '[data-field="Alarm"]',
  fetchRows: () => api.getAlarms(),
  makeNewRow: () => ({
    Alarm: "",
    Name: "",
    EventUser: "SYSTEM",
    EventTime: null,
  }),
  renderCells: (row, idx) => `
    <td><input type="text" maxlength="50" class="sheet-cell-input mono" data-idx="${idx}" data-field="Alarm" value="${escapeHtml(row.Alarm)}" placeholder="예: A013" ${row._isNew ? "" : "readonly"} /></td>
    <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="Name" value="${escapeHtml(row.Name)}" placeholder="알람명 입력" /></td>
    <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="EventUser" value="${escapeHtml(row.EventUser || "SYSTEM")}" /></td>`,
  validateAndBuild: (r) => {
    const code = String(r.Alarm || "").trim();
    const name = String(r.Name || "").trim();
    if (!code) return { error: "알람코드(Alarm)를 입력하세요." };
    if (!name) return { error: `알람코드 ${code}의 알람명(Name)을 입력하세요.` };
    return {
      payload: {
        Alarm: code,
        Name: name,
        EventUser: String(r.EventUser || "SYSTEM").trim() || "SYSTEM",
      },
    };
  },
  saveBulk: (payloadRows) => api.saveAlarmsBulk(payloadRows),
  deleteRow: (row) => api.deleteAlarm(row.Alarm),
  uploadExcel: (file) => api.uploadAlarmExcel(file, "SYSTEM"),
});

async function loadAlarmSheet() {
  await alarmSheet.load();
}

/* ---------- 5-1. 창고별 자재재고 시트 인스턴스 ---------- */
const inventorySheet = createSimpleSheet({
  label: "dbo.MaterialInventory",
  tbodyId: "inv-sheet-tbody",
  countId: "inv-row-count",
  checkAllId: "inv-check-all",
  filterId: "inv-wh-filter",
  searchBtnId: "btn-inv-search",
  addBtnId: "btn-inv-add",
  saveBtnId: "btn-inv-save",
  deleteBtnId: "btn-inv-delete",
  uploadBtnId: "btn-inv-upload",
  excelInputId: "inv-excel-input",
  colSpan: 9,
  emptyText: "조회된 자재재고 데이터가 없습니다.",
  focusSelector: '[data-field="Qty"]',
  beforeLoad: async () => {
    const [whs, mats, statuses] = await Promise.all([
      api.getWarehouses(),
      api.getMaterials(),
      api.getCodes("MaterialInventory.Status", false),
    ]);
    invWarehouseOptions = whs;
    invMaterialOptions = mats;
    invStatusOptions = statuses;

    const sel = document.getElementById("inv-wh-filter");
    const prev = sel.value || "전체";
    sel.innerHTML =
      `<option value="전체">전체</option>` +
      whs.map((w) => `<option value="${escapeHtml(w.WhereHouse)}">${escapeHtml(w.WhereHouse)} · ${escapeHtml(w.Name)}</option>`).join("");
    sel.value = Array.from(sel.options).some((o) => o.value === prev) ? prev : "전체";
  },
  fetchRows: () => api.getInventory(document.getElementById("inv-wh-filter").value || "전체"),
  parseField: (field, val) => (field === "Qty" ? Number(val) : val),
  makeNewRow: () => {
    const filterWh = document.getElementById("inv-wh-filter").value;
    return {
      WhereHouse: filterWh && filterWh !== "전체" ? filterWh : (invWarehouseOptions[0]?.WhereHouse || ""),
      Material: invMaterialOptions[0]?.Material || "",
      Status: invStatusOptions[0]?.Name || "정상",
      Qty: 0,
      EventUser: "SYSTEM",
      EventTime: null,
    };
  },
  renderCells: (row, idx) => {
    const warehouseType = invWarehouseOptions.find((w) => w.WhereHouse === row.WhereHouse)?.Type || row.WhereHouseType || "";
    const qtyReadOnly = warehouseType !== "원자재창고";
    const whOpts = invWarehouseOptions
      .map((w) => `<option value="${escapeHtml(w.WhereHouse)}" ${row.WhereHouse === w.WhereHouse ? "selected" : ""}>${escapeHtml(w.WhereHouse)} · ${escapeHtml(w.Name)}</option>`)
      .join("");
    const matOpts = invMaterialOptions
      .map((m) => `<option value="${escapeHtml(m.Material)}" ${row.Material === m.Material ? "selected" : ""}>${escapeHtml(m.Material)} · ${escapeHtml(m.Name)}</option>`)
      .join("");
    const statusOpts = invStatusOptions
      .map((s) => `<option value="${escapeHtml(s.Name)}" ${row.Status === s.Name ? "selected" : ""}>${escapeHtml(s.Name)}</option>`)
      .join("");

    if (row._isNew) {
      return `
        <td><select class="sheet-cell-select" data-idx="${idx}" data-field="WhereHouse">${whOpts}</select></td>
        <td><select class="sheet-cell-select" data-idx="${idx}" data-field="Material">${matOpts}</select></td>
        <td><select class="sheet-cell-select" data-idx="${idx}" data-field="Status">${statusOpts}</select></td>
        <td><input type="number" class="sheet-cell-input mono" data-idx="${idx}" data-field="Qty" value="${escapeHtml(row.Qty)}" ${qtyReadOnly ? "readonly" : ""} /></td>
        <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="EventUser" value="${escapeHtml(row.EventUser || "SYSTEM")}" /></td>`;
    }
    return `
      <td class="sheet-cell-readonly mono">${escapeHtml(row.WhereHouse)} (${escapeHtml(row.WhereHouseName || "")})</td>
      <td class="sheet-cell-readonly mono">${escapeHtml(row.Material)} (${escapeHtml(row.MaterialName || "")})</td>
      <td class="sheet-cell-readonly">${escapeHtml(row.Status)}</td>
      <td><input type="number" class="sheet-cell-input mono" data-idx="${idx}" data-field="Qty" value="${escapeHtml(row.Qty)}" ${qtyReadOnly ? "readonly" : ""} /></td>
      <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="EventUser" value="${escapeHtml(row.EventUser || "SYSTEM")}" /></td>`;
  },
  validateAndBuild: (r) => {
    const wh = String(r.WhereHouse || "").trim();
    const mat = String(r.Material || "").trim();
    const status = String(r.Status || "").trim();
    const qty = Number(r.Qty);
    if (!wh) return { error: "창고(WhereHouse)를 선택하세요." };
    if (!mat) return { error: "자재코드(Material)를 선택하세요." };
    if (!status) return { error: "상태(Status)를 선택하세요." };
    if (Number.isNaN(qty)) return { error: "수량(Qty)은 숫자여야 합니다." };
    return {
      payload: {
        WhereHouse: wh,
        Material: mat,
        Status: status,
        Qty: Math.trunc(qty),
        EventUser: String(r.EventUser || "SYSTEM").trim() || "SYSTEM",
      },
    };
  },
  saveBulk: (payloadRows) => api.saveInventoryBulk(payloadRows),
  deleteRow: (row) => api.deleteInventory(row.WhereHouse, row.Material, row.Status),
  uploadExcel: (file) => api.uploadInventoryExcel(file, "SYSTEM"),
});

const materialSheet = createSimpleSheet({
  label: "dbo.Material",
  tbodyId: "material-sheet-tbody",
  countId: "material-row-count",
  checkAllId: "material-check-all",
  searchBtnId: "btn-material-search",
  addBtnId: "btn-material-add",
  saveBtnId: "btn-material-save",
  deleteBtnId: "btn-material-delete",
  uploadBtnId: "btn-material-upload",
  excelInputId: "material-excel-input",
  colSpan: 8,
  emptyText: "조회된 자재 데이터가 없습니다.",
  focusSelector: '[data-field="Material"]',
  fetchRows: () => api.getMaterials(),
  makeNewRow: () => ({
    Material: "",
    Name: "",
    Type: "",
    EventUser: "SYSTEM",
    EventTime: null,
  }),
  renderCells: (row, idx) => {
    const cell = (field, value, placeholder, readonly = false) =>
      `<td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="${field}" value="${escapeHtml(value ?? "")}" placeholder="${placeholder}" ${readonly ? "readonly" : ""} /></td>`;
    return `${cell("Material", row.Material, "자재코드", !row._isNew)}${cell("Name", row.Name, "자재명")}${cell("Type", row.Type, "자재유형")}${cell("EventUser", row.EventUser || "SYSTEM", "작업자")}`;
  },
  validateAndBuild: (row) => {
    const material = String(row.Material || "").trim();
    const name = String(row.Name || "").trim();
    const type = String(row.Type || "").trim();
    if (!material) return { error: "자재코드(Material)를 입력하세요." };
    if (!name) return { error: "자재명(Name)을 입력하세요." };
    if (!type) return { error: "자재유형(Type)을 입력하세요." };
    return {
      payload: {
        Material: material,
        Name: name,
        Type: type,
        EventUser: String(row.EventUser || "SYSTEM").trim() || "SYSTEM",
      }
    };
  },
  saveBulk: (rows) => api.saveMaterialsBulk(rows),
  deleteRow: (row) => api.deleteMaterial(row.Material),
  uploadExcel: (file) => api.uploadMaterialExcel(file, "SYSTEM"),
});

let warehouseFactoryOptions = [];
let warehouseLineOptions = [];
const warehouseSheet = createSimpleSheet({
  label: "dbo.WhereHouse",
  tbodyId: "warehouse-sheet-tbody",
  countId: "warehouse-row-count",
  checkAllId: "warehouse-check-all",
  searchBtnId: "btn-warehouse-search",
  addBtnId: "btn-warehouse-add",
  saveBtnId: "btn-warehouse-save",
  deleteBtnId: "btn-warehouse-delete",
  uploadBtnId: "btn-warehouse-upload",
  excelInputId: "warehouse-excel-input",
  colSpan: 10,
  emptyText: "조회된 창고 데이터가 없습니다.",
  focusSelector: '[data-field="WhereHouse"]',
  onFieldChange: (row, field) => {
    if (field === "Factory") row.Line = 0;
  },
  beforeLoad: async () => {
    const [factories, lines] = await Promise.all([api.getFactories(), api.getLines()]);
    warehouseFactoryOptions = factories;
    warehouseLineOptions = lines;
  },
  fetchRows: () => api.getWarehouses(),
  parseField: (field, value) => ["Factory", "Line"].includes(field) ? Number(value) : value,
  makeNewRow: () => ({
    WhereHouse: "",
    Name: "",
    Type: "원자재창고",
    Factory: 0,
    Line: 0,
    EventUser: "SYSTEM",
    EventTime: null,
  }),
  renderCells: (row, idx) => {
    const factoryKnown = warehouseFactoryOptions.some((factory) => Number(factory.Factory) === Number(row.Factory));
    const rowLines = warehouseLineOptions.filter((line) => Number(line.Factory) === Number(row.Factory));
    const lineKnown = rowLines.some((line) => Number(line.Line) === Number(row.Line));
    const factoryOptions = [
      ...(Number(row.Factory) !== 0 && !factoryKnown ? [`<option value="${escapeHtml(row.Factory)}" selected>${escapeHtml(row.Factory)} · 미등록</option>`] : []),
      `<option value="0" ${Number(row.Factory) === 0 ? "selected" : ""}>0 · 연결 없음</option>`,
      ...warehouseFactoryOptions.map((factory) => `<option value="${escapeHtml(factory.Factory)}" ${Number(row.Factory) === Number(factory.Factory) ? "selected" : ""}>${escapeHtml(factory.Factory)} · ${escapeHtml(factory.Name)}</option>`),
    ].join("");
    const lineOptions = [
      ...(Number(row.Line) !== 0 && !lineKnown ? [`<option value="${escapeHtml(row.Line)}" selected>${escapeHtml(row.Line)} · 미등록</option>`] : []),
      `<option value="0" ${Number(row.Line) === 0 ? "selected" : ""}>0 · 연결 없음</option>`,
      ...rowLines.map((line) => `<option value="${escapeHtml(line.Line)}" ${Number(row.Line) === Number(line.Line) ? "selected" : ""}>${escapeHtml(line.Line)} · ${escapeHtml(line.Name)}</option>`),
    ].join("");
    return `
      <td><input type="text" maxlength="50" class="sheet-cell-input mono" data-idx="${idx}" data-field="WhereHouse" value="${escapeHtml(row.WhereHouse || "")}" placeholder="창고코드" ${row._isNew ? "" : "readonly"} /></td>
      <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="Name" value="${escapeHtml(row.Name || "")}" placeholder="창고명" /></td>
      <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="Type" value="${escapeHtml(row.Type || "")}" placeholder="예: 원자재창고" /></td>
      <td><select class="sheet-cell-select" data-idx="${idx}" data-field="Factory">${factoryOptions}</select></td>
      <td><select class="sheet-cell-select" data-idx="${idx}" data-field="Line">${lineOptions}</select></td>
      <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="EventUser" value="${escapeHtml(row.EventUser || "SYSTEM")}" /></td>`;
  },
  validateAndBuild: (row) => {
    const whereHouse = String(row.WhereHouse || "").trim();
    const name = String(row.Name || "").trim();
    const type = String(row.Type || "").trim();
    const factory = Number(row.Factory);
    const line = Number(row.Line);
    if (!whereHouse) return { error: "창고코드(WhereHouse)를 입력하세요." };
    if (!name) return { error: "창고명(Name)을 입력하세요." };
    if (!type) return { error: "창고유형(Type)을 입력하세요." };
    if (![factory, line].every((value) => Number.isInteger(value) && value >= 0 && value <= 32767)) return { error: "공장과 라인은 0~32767 정수여야 합니다." };
    return {
      payload: {
        WhereHouse: whereHouse,
        Name: name,
        Type: type,
        Factory: factory,
        Line: line,
        EventUser: String(row.EventUser || "SYSTEM").trim() || "SYSTEM",
      }
    };
  },
  saveBulk: (rows) => api.saveWarehousesBulk(rows),
  deleteRow: (row) => api.deleteWarehouse(row.WhereHouse),
  uploadExcel: (file) => api.uploadWarehouseExcel(file, "SYSTEM"),
});

/* ---------- 설비 관리 (dbo.Machine 스프레드시트) ---------- */
let machineFactoryOptions = [];
let machineLineOptions = [];
let machineProcessOptions = [];
let machineSavedCodes = new Set();

const machineFilterValue = (name) => document.getElementById(`mcm-${name}`).value;

const machineSheet = createSimpleSheet({
  label: "dbo.Machine",
  tbodyId: "machine-master-sheet-tbody",
  countId: "machine-master-row-count",
  checkAllId: "machine-master-check-all",
  searchBtnId: "btn-machine-master-search",
  addBtnId: "btn-machine-master-add",
  saveBtnId: "btn-machine-master-save",
  deleteBtnId: "btn-machine-master-delete",
  uploadBtnId: "btn-machine-master-upload",
  excelInputId: "machine-master-excel-input",
  colSpan: 13,
  emptyText: "조회된 설비 데이터가 없습니다.",
  focusSelector: '[data-field="Machine"]',
  onFieldChange: (row, field) => {
    if (field === "Factory") row.Line = machineLineOptions.find((line) => line.Factory === row.Factory)?.Line ?? "";
  },
  beforeLoad: async (preferred = {}) => {
    [machineFactoryOptions, machineLineOptions, machineProcessOptions] = await Promise.all([
      api.getFactories(), api.getLines(), api.getProcesses("전체"),
    ]);
    const sync = (name, field, items) => setFilterOptions(
      document.getElementById(`mcm-${name}`), items.map((item) => [item[field], item.Name]), preferred[`mcm-${name}`]);
    sync("factory", "Factory", machineFactoryOptions);
    const factory = machineFilterValue("factory");
    sync("line", "Line", machineLineOptions.filter((line) => !factory || String(line.Factory) === factory));
    sync("process", "Process", machineProcessOptions);
  },
  fetchRows: async () => {
    const machines = await api.getMachines("", "", "", "", 10000);
    // 조회 조건에서 제외된 설비와도 코드 중복을 검사하도록 전체를 받아 화면에서 거른다.
    machineSavedCodes = new Set(machines.map((m) => m.Machine.toUpperCase()));
    const matches = (name, code) => !machineFilterValue(name) || String(code) === machineFilterValue(name);
    return machines.filter((m) => matches("factory", m.Factory) && matches("line", m.Line) && matches("process", m.Process));
  },
  parseField: (field, value) =>
    ["Factory", "Line", "Process", "Cycle"].includes(field) && value !== "" ? Number(value) : value,
  makeNewRow: () => {
    // 조회 조건으로 선택한 공장, 라인, 공정을 새 행의 기본값으로 쓴다.
    const factory = machineFilterValue("factory");
    const lineCode = machineFilterValue("line");
    const line = machineLineOptions.find((item) =>
      (!factory || String(item.Factory) === factory) && (!lineCode || String(item.Line) === lineCode));
    return {
      Machine: "",
      Name: "",
      Factory: line?.Factory ?? (factory ? Number(factory) : ""),
      Line: line?.Line ?? "",
      Process: Number(machineFilterValue("process")) || (machineProcessOptions[0]?.Process ?? ""),
      CycleType: "w",
      Cycle: 1,
      Status: "WAIT",
      EventUser: "SYSTEM",
      EventTime: null,
    };
  },
  renderCells: (row, idx) => {
    const textCell = (field, placeholder, cls = "", attrs = "") =>
      `<td><input type="text" maxlength="50" class="sheet-cell-input ${cls}" data-idx="${idx}" data-field="${field}" value="${escapeHtml(row[field] || "")}" placeholder="${placeholder}" ${attrs} /></td>`;
    const selectCell = (field, items) => {
      const known = items.some((item) => item[field] === row[field]);
      const options = items.map((item) =>
        `<option value="${item[field]}" ${item[field] === row[field] ? "selected" : ""}>${item[field]} · ${escapeHtml(item.Name)}</option>`);
      if (!known) {
        options.unshift(`<option value="${escapeHtml(row[field])}" selected>${row[field] === "" ? "선택" : `${escapeHtml(row[field])} · 미등록`}</option>`);
      }
      return `<td><select class="sheet-cell-select" data-idx="${idx}" data-field="${field}">${options.join("")}</select></td>`;
    };
    return `
      ${textCell("Machine", "설비코드", "mono", row._isNew ? "" : "readonly")}
      ${textCell("Name", "설비명")}
      ${selectCell("Factory", machineFactoryOptions)}
      ${selectCell("Line", machineLineOptions.filter((line) => line.Factory === row.Factory))}
      ${selectCell("Process", machineProcessOptions)}
      ${textCell("CycleType", "예: w", "mono")}
      <td><input type="number" min="0" max="32767" class="sheet-cell-input mono" data-idx="${idx}" data-field="Cycle" value="${escapeHtml(row.Cycle)}" /></td>
      <td class="sheet-cell-readonly">${badge(row.Status)}</td>
      ${textCell("EventUser", "작업자")}`;
  },
  validateAndBuild: (row) => {
    const code = String(row.Machine || "").trim();
    const name = String(row.Name || "").trim();
    const cycleType = String(row.CycleType || "").trim();
    if (!code) return { error: "설비코드(Machine)를 입력하세요." };
    if (row._isNew && machineSavedCodes.has(code.toUpperCase())) return { error: `이미 등록된 설비코드입니다. [${code}]` };
    if (!name) return { error: `설비명(Name)을 입력하세요. [${code}]` };
    if (row.Factory === "" || row.Line === "" || row.Process === "") return { error: `공장, 라인, 공정을 선택하세요. [${code}]` };
    if (!cycleType) return { error: `주기유형(CycleType)을 입력하세요. [${code}]` };
    if (!Number.isInteger(row.Cycle) || row.Cycle < 0 || row.Cycle > 32767) return { error: `주기(Cycle)는 0~32767 정수여야 합니다. [${code}]` };
    return {
      payload: {
        Machine: code,
        Name: name,
        Factory: row.Factory,
        Line: row.Line,
        Process: row.Process,
        CycleType: cycleType,
        Cycle: row.Cycle,
        EventUser: String(row.EventUser || "").trim() || "SYSTEM",
      },
    };
  },
  saveBulk: (rows) => api.saveMachinesBulk(rows),
  deleteRow: (row) => api.deleteMachine(row.Machine),
  uploadExcel: (file) => api.uploadMachineExcel(file, "SYSTEM"),
});

/* ---------- 입고처리 (통합창고) ---------- */
let mrRows = [];
let mrWarehouseName = "";
const mrSheetSort = createSheetSort("mr-sheet-tbody", {
  getRows: () => mrRows,
  render: () => renderMaterialReceipt(),
  sortValue: (row, field) => {
    if (field === "Processes") return row.Processes.join(", ");
    if (field === "_receipt") return receiptQty(row);
    if (field === "_after") return row.StockQty + receiptQty(row);
    return row[field];
  },
});

async function loadMaterialReceiptView(preferredMgmt) {
  const select = document.getElementById("mr-mgmt");
  const selected = preferredMgmt || select.value;
  const managements = await api.getManagements("전체");
  select.innerHTML = managements
    .map((m) => `<option value="${escapeHtml(m.Management)}">${escapeHtml(m.Management)} · ${escapeHtml(m.Name)}</option>`)
    .join("");
  if (managements.some((m) => m.Management === selected)) select.value = selected;
  await loadReceiptMaterials();
}

async function loadReceiptMaterials() {
  const management = document.getElementById("mr-mgmt").value;
  mrRows = [];
  renderMaterialReceipt();
  if (!management) return;
  const data = await api.getReceiptMaterials(management);
  if (management !== document.getElementById("mr-mgmt").value) return; // 그 사이 다른 기종을 선택함
  mrWarehouseName = data.WhereHouseName;
  document.getElementById("mr-warehouse").textContent = `${data.WhereHouseName} (${data.WhereHouse})`;
  mrRows = data.items;
  applyReceiptSets();
  mrSheetSort.loaded(); // 필요 수량이 계산된 뒤에 정렬한다.
  renderMaterialReceipt();
}

function applyReceiptSets() {
  const sets = Math.max(Math.trunc(Number(document.getElementById("mr-sets").value)) || 0, 0);
  mrRows.forEach((r) => { r.RequiredQty = r.BomQty * sets; });
  renderMaterialReceipt();
}

function receiptQty(row) {
  const isFull = document.getElementById("mr-mode").value === "전체";
  return isFull ? row.RequiredQty : Math.max(row.RequiredQty - row.StockQty, 0);
}

function renderMaterialReceipt() {
  document.getElementById("mr-row-count").textContent = `${mrRows.length}건`;
  document.getElementById("mr-sheet-tbody").innerHTML = mrRows.length
    ? mrRows.map((r, idx) => `
        <tr data-idx="${idx}">
          <td class="col-num">${idx + 1}</td>
          <td class="sheet-cell-readonly mono">${escapeHtml(r.Material)}</td>
          <td class="sheet-cell-readonly">${escapeHtml(r.MaterialName)}</td>
          <td class="sheet-cell-readonly">${escapeHtml(r.Processes.join(", ") || "-")}</td>
          <td class="sheet-cell-readonly mono" style="text-align:right;">${r.BomQty.toLocaleString()}</td>
          <td class="sheet-cell-readonly mono" style="text-align:right;">${r.StockQty.toLocaleString()}</td>
          <td><input type="number" min="0" step="1" class="sheet-cell-input mono" data-idx="${idx}" value="${r.RequiredQty}" aria-label="${escapeHtml(r.Material)} 필요 수량" style="text-align:right;" /></td>
          <td class="sheet-cell-readonly mono mr-receipt" style="text-align:right;font-weight:700;"></td>
          <td class="sheet-cell-readonly mono mr-after" style="text-align:right;"></td>
        </tr>`).join("")
    : `<tr><td colspan="9" class="empty-state">선택한 기종의 BOM에 등록된 원자재(ROH)가 없습니다.</td></tr>`;
  updateReceiptQuantities();
}

// 입력 중인 칸의 포커스를 유지하도록 계산 결과만 갱신한다.
function updateReceiptQuantities() {
  document.querySelectorAll("#mr-sheet-tbody tr[data-idx]").forEach((tr) => {
    const row = mrRows[Number(tr.dataset.idx)];
    const qty = receiptQty(row);
    tr.classList.toggle("row-new", qty > 0);
    tr.querySelector(".mr-receipt").textContent = qty.toLocaleString();
    tr.querySelector(".mr-after").textContent = (row.StockQty + qty).toLocaleString();
  });
}

async function saveMaterialReceipt() {
  const management = document.getElementById("mr-mgmt").value;
  const mode = document.getElementById("mr-mode").value;
  if (mrRows.some((r) => !Number.isInteger(r.RequiredQty) || r.RequiredQty < 0)) {
    toast("필요 수량은 0 이상의 정수로 입력하세요.", "error");
    return;
  }
  const targets = mrRows.filter((r) => receiptQty(r) > 0);
  if (!targets.length) {
    const hasRequired = mrRows.some((r) => r.RequiredQty > 0);
    toast(hasRequired ? "재고가 충분하여 입고할 자재가 없습니다." : "수량을 입력하세요.", "info");
    return;
  }
  const total = targets.reduce((sum, r) => sum + receiptQty(r), 0);
  const modeText = mode === "전체" ? "전체 수량" : "재고와의 차이만";
  if (!window.confirm(`${mrWarehouseName}에 입고할까요?\n기종 ${management} · ${modeText}\n자재 ${targets.length}종, 총 ${total.toLocaleString()}개`)) return;

  const button = document.getElementById("btn-mr-save");
  button.disabled = true;
  try {
    const res = await api.receiveMaterials({
      Management: management,
      Mode: mode,
      EventUser: document.getElementById("mr-user").value.trim() || "SYSTEM",
      items: targets.map((r) => ({ Material: r.Material, Qty: r.RequiredQty })),
    });
    toast(res.message, "success");
    document.getElementById("mr-sets").value = ""; // 같은 수량이 다시 입고되지 않게 비운다.
    await loadReceiptMaterials();
  } catch (err) {
    toast(`입고처리 오류: ${err.message}`, "error");
  } finally {
    button.disabled = false;
  }
}

function bindMaterialReceiptEvents() {
  const reload = () => loadReceiptMaterials().catch((err) => toast(`조회 오류: ${err.message}`, "error"));
  document.getElementById("mr-mgmt").addEventListener("change", reload);
  document.getElementById("btn-mr-search").addEventListener("click", reload);
  document.getElementById("mr-sets").addEventListener("input", applyReceiptSets);
  document.getElementById("mr-mode").addEventListener("change", updateReceiptQuantities);
  document.getElementById("btn-mr-save").addEventListener("click", saveMaterialReceipt);
  document.getElementById("mr-sheet-tbody").addEventListener("input", (event) => {
    const row = mrRows[Number(event.target.dataset.idx)];
    if (!row) return;
    row.RequiredQty = Number(event.target.value);
    updateReceiptQuantities();
  });
}

/* ---------- 5-2. 자재이동 (dbo.MaterialMove) ---------- */
let mmRows = [];
const mmSheetSort = createSheetSort("mm-sheet-tbody", {
  getRows: () => mmRows,
  render: () => renderMaterialMoveTable(),
});
let mmMetaLoaded = false;

async function ensureMaterialMoveOptions() {
  const [whs, mgmts] = await Promise.all([
    api.getWarehouses(),
    api.getManagements("전체"),
  ]);
  const fromSel = document.getElementById("mm-from-wh");
  const toSel = document.getElementById("mm-to-wh");
  const mgmtSel = document.getElementById("mm-mgmt");

  const prevFrom = fromSel.value;
  const prevTo = toSel.value;
  const prevMgmt = mgmtSel.value;

  const whOpts = whs
    .map((w) => `<option value="${escapeHtml(w.WhereHouse)}">${escapeHtml(w.WhereHouse)} · ${escapeHtml(w.Name)} (${escapeHtml(w.Type)})</option>`)
    .join("");
  fromSel.innerHTML = whOpts;
  toSel.innerHTML = whOpts;
  mgmtSel.innerHTML = mgmts
    .map((m) => `<option value="${escapeHtml(m.Management)}">${escapeHtml(m.Management)} · ${escapeHtml(m.Name)}</option>`)
    .join("");

  if (prevFrom && Array.from(fromSel.options).some((o) => o.value === prevFrom)) {
    fromSel.value = prevFrom;
  } else if (whs.length > 0) {
    fromSel.value = whs[0].WhereHouse;
  }

  if (prevTo && Array.from(toSel.options).some((o) => o.value === prevTo)) {
    toSel.value = prevTo;
  } else if (whs.length > 1) {
    toSel.value = whs[1].WhereHouse;
  } else if (whs.length > 0) {
    toSel.value = whs[0].WhereHouse;
  }

  if (prevMgmt && Array.from(mgmtSel.options).some((o) => o.value === prevMgmt)) {
    mgmtSel.value = prevMgmt;
  } else if (mgmts.length > 0) {
    mgmtSel.value = mgmts[0].Management;
  }
  mmMetaLoaded = true;
}

async function loadMaterialMoveView() {
  await ensureMaterialMoveOptions();
  const fromWh = document.getElementById("mm-from-wh").value;
  const toWh = document.getElementById("mm-to-wh").value;
  const mgmt = document.getElementById("mm-mgmt").value;

  const bomItems = fromWh && toWh && mgmt
    ? await api.getBomMaterialsForMove(fromWh, toWh, mgmt)
    : [];
  mmRows = bomItems.map((r) => ({ ...r, MoveQty: 0 }));
  mmSheetSort.loaded();
  renderMaterialMoveTable();
}

async function loadMaterialMoveHistoryView() {
  const history = await api.getMaterialMoves(50);
  renderMaterialMoveHistory(history);
}

function renderMaterialMoveTable() {
  const tbody = document.getElementById("mm-sheet-tbody");
  document.getElementById("mm-row-count").textContent = `${mmRows.length}건`;

  if (!mmRows.length) {
    tbody.innerHTML = `<tr><td colspan="10" class="empty-state">선택한 기종의 BOM에 등록된 ROH(원자재)가 없습니다.</td></tr>`;
    return;
  }

  tbody.innerHTML = mmRows
    .map((r, idx) => {
      const moveQty = Number(r.MoveQty) || 0;
      const fromQty = Number(r.FromQty) || 0;
      const hasQty = moveQty > 0;
      const isShort = hasQty && moveQty > fromQty;
      const rowCls = isShort ? "row-error" : hasQty ? "row-new" : "";
      const lvCls = r.Level === 1 ? "bom-lv-1" : r.Level === 2 ? "bom-lv-2" : r.Level === 3 ? "bom-lv-3" : "bom-lv-deep";
      return `
        <tr class="${rowCls}" data-idx="${idx}">
          <td class="col-num">${idx + 1}</td>
          <td style="text-align:center;"><span class="bom-lv-badge ${lvCls}">${r.Level}</span></td>
          <td class="sheet-cell-readonly mono">${escapeHtml(r.Material)}</td>
          <td class="sheet-cell-readonly">${escapeHtml(r.MaterialName)}</td>
          <td class="sheet-cell-readonly" style="text-align:center;"><span class="badge badge-idle">${escapeHtml(r.MaterialType || "-")}</span></td>
          <td class="sheet-cell-readonly">${escapeHtml(r.ProcessName)}</td>
          <td class="sheet-cell-readonly mono" style="text-align:right;">${Number(r.BomQty).toLocaleString()}</td>
          <td class="sheet-cell-readonly mono" style="text-align:right;font-weight:700;color:${fromQty > 0 ? "var(--text)" : "var(--muted)"};">${fromQty.toLocaleString()}</td>
          <td class="sheet-cell-readonly mono" style="text-align:right;">${Number(r.ToQty).toLocaleString()}</td>
          <td>
            <input type="number" min="0" class="sheet-cell-input mono mm-qty-input"
              data-idx="${idx}" value="${escapeHtml(r.MoveQty)}" style="text-align:right;" />
            ${isShort ? `<span class="mm-error-text">재고 부족 (${fromQty.toLocaleString()} &lt; ${moveQty.toLocaleString()})</span>` : ""}
          </td>
        </tr>`;
    })
    .join("");
}

function renderMaterialMoveHistory(history) {
  const countEl = document.getElementById("mm-history-count");
  if (countEl) countEl.textContent = `${history.length}건`;
  const tbody = document.getElementById("mm-history-tbody");
  if (!history.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="empty-state">자재이동 이력이 없습니다.</td></tr>`;
    return;
  }
  tbody.innerHTML = history
    .map(
      (h) => `
      <tr>
        <td class="mono">${h.MoveID}</td>
        <td class="mono">${fmtTime(h.MoveTime)}</td>
        <td class="mono">${escapeHtml(h.Material)}</td>
        <td>${escapeHtml(h.MaterialName)}</td>
        <td class="mono"><strong>${escapeHtml(h.Qty)}</strong></td>
        <td>${h.WhereHouse ? `${escapeHtml(h.WhereHouseName)} <span class="mono">(${escapeHtml(h.WhereHouse)})</span>` : escapeHtml(h.Status)}</td>
        <td>${escapeHtml(h.MoveHouseName)} <span class="mono">(${escapeHtml(h.MoveHouse)})</span></td>
        <td>${escapeHtml(h.EventUser)}</td>
      </tr>`
    )
    .join("");
}

function applyMaterialMoveSets() {
  const sets = Number(document.getElementById("mm-sets").value || 0);
  if (!sets || sets < 1) {
    toast("세트수는 1 이상의 숫자를 입력하세요.", "error");
    return;
  }
  mmRows.forEach((r) => {
    r.MoveQty = Number(r.BomQty || 0) * sets;
  });
  renderMaterialMoveTable();
  const shortRows = mmRows.filter((r) => Number(r.MoveQty) > Number(r.FromQty));
  if (shortRows.length) {
    const msg = `${sets}세트 반영 완료 — 재고 부족 ${shortRows.length}건 발생 (${shortRows.map((r) => r.Material).join(", ")})`;
    toast(msg, "error");
    if (typeof appLogger !== "undefined") {
      appLogger.error("MATERIAL MOVE", msg, {
        keys: `Management=${document.getElementById("mm-mgmt").value}`,
        detail: shortRows.map((r) => ({ Material: r.Material, FromQty: r.FromQty, MoveQty: r.MoveQty })),
      });
    }
  } else {
    toast(`${sets}세트 기준 소요량이 이동 수량에 반영되었습니다.`, "info");
  }
}

async function saveMaterialMoves() {
  const fromWh = document.getElementById("mm-from-wh").value;
  const toWh = document.getElementById("mm-to-wh").value;
  const mgmt = document.getElementById("mm-mgmt").value;
  const user = document.getElementById("mm-user").value.trim() || "SYSTEM";

  if (!fromWh || !toWh || !mgmt) {
    toast("이동전 창고, 이동후 창고, 대상기종을 모두 선택하세요.", "error");
    return;
  }
  if (fromWh === toWh) {
    toast("이동전 창고와 이동후 창고는 서로 달라야 합니다.", "error");
    return;
  }

  const targetRows = mmRows.filter((r) => Number(r.MoveQty) > 0);
  if (!targetRows.length) {
    toast("이동 수량이 1 이상인 자재를 입력하세요.", "info");
    return;
  }

  // 이동전 재고 부족 검증 (이동전 재고 < 이동수량 시 저장 차단 및 에러 표시)
  const shortRows = targetRows.filter((r) => Number(r.MoveQty) > Number(r.FromQty));
  if (shortRows.length > 0) {
    renderMaterialMoveTable();
    const summary = shortRows
      .slice(0, 3)
      .map((r) => `${r.Material}(재고 ${r.FromQty} < 이동 ${r.MoveQty})`)
      .join(", ");
    const msg = `이동전 재고가 부족하여 이동할 수 없습니다: ${summary}${shortRows.length > 3 ? ` 외 ${shortRows.length - 3}건` : ""}`;
    toast(msg, "error");
    if (typeof appLogger !== "undefined") {
      appLogger.error("MATERIAL MOVE", msg, {
        keys: `${fromWh}→${toWh} · Management=${mgmt}`,
        detail: shortRows.map((r) => ({
          Material: r.Material,
          MaterialName: r.MaterialName,
          FromQty: r.FromQty,
          MoveQty: r.MoveQty,
        })),
        expand: true,
      });
    }
    return;
  }

  const items = targetRows.map((r) => ({ Material: r.Material, Qty: Math.trunc(Number(r.MoveQty)) }));

  try {
    const res = await api.executeMaterialMoves({
      WhereHouse: fromWh,
      MoveHouse: toWh,
      Management: mgmt,
      Status: "정상",
      MoveStatus: "정상",
      EventUser: user,
      items,
    });
    if (res.failed > 0) {
      toast(`${res.message} · 첫 오류: ${res.errors[0].error}`, "error");
    } else {
      toast(res.message, "success");
    }
    await loadMaterialMoveView();
  } catch (err) {
    toast(`자재이동 오류: ${err.message}`, "error");
  }
}

/* ---------- 5-3. 기종별 사양입력 (dbo.ManagementSpec - 참조 이미지 UI) ---------- */
let mspecMgmtOptions = [];
let mspecProcessOptions = [];
let mspecSpecOptions = [];
let mspecRows = [];
const mspecSheetSort = createSheetSort("mspec-sheet-tbody", {
  getRows: () => mspecRows,
  render: () => renderMspecTable(),
});
let mspecChangedFields = new Set();

function _mapSpecToMgmtField(specCode, specName) {
  const nameL = String(specName || "").toLowerCase();
  if (nameL.includes("메모리") || nameL.includes("memory")) return "Memory";
  if (nameL.includes("pcb")) return "PCB";
  if (nameL.includes("렌즈") || nameL.includes("lens")) return "Lens";
  if (nameL.includes("배터리") || nameL.includes("battery")) return "Battery";
  if (nameL.includes("cpu")) return "CPU";
  if (
    nameL.includes("디스플레이") ||
    nameL.includes("display") ||
    nameL.includes("패널") ||
    nameL.includes("screen") ||
    nameL.includes("화면")
  ) {
    return "Screen";
  }
  const fallback = {
    1: "Memory", 100: "Memory",
    2: "PCB", 101: "PCB",
    3: "Lens", 102: "Lens", 103: "Lens",
    4: "Battery", 104: "Battery",
    5: "Screen", 6: "Screen", 105: "Screen", 106: "Screen",
  };
  return fallback[Number(specCode)] || null;
}

function syncMspecInfoPreview(changedSpecRow) {
  const mgmtCode = document.getElementById("mspec-mgmt-select").value;
  const mgmt = mspecMgmtOptions.find((x) => x.Management === mgmtCode);
  if (!mgmt || !changedSpecRow) return;

  const targetField = _mapSpecToMgmtField(changedSpecRow.Spec, changedSpecRow.SpecName);
  if (!targetField) return;

  const matchingValues = mspecRows
    .filter((r) => _mapSpecToMgmtField(r.Spec, r.SpecName) === targetField && String(r.Value ?? "").trim() !== "")
    .map((r) => String(r.Value).trim());

  if (matchingValues.length > 0) {
    mgmt[targetField] = matchingValues.join(" ");
    mspecChangedFields.add(targetField);
    renderMspecInfoVertical(mgmtCode);
  }
}

function renderMspecInfoVertical(selectedMgmt) {
  const container = document.getElementById("mspec-info-body");
  if (!container) return;
  const m = mspecMgmtOptions.find((x) => x.Management === selectedMgmt);
  if (!m) {
    container.innerHTML = `<div class="empty-state">기종 정보를 찾을 수 없습니다.</div>`;
    return;
  }
  const rows = [
    ["기종", `<span class="mono">${escapeHtml(m.Management)}</span>`, null],
    ["기종명", escapeHtml(m.Name || "-"), null],
    ["Routing", escapeHtml(m.Routing), null],
    ["거래선", escapeHtml(m.Customer || "-"), null],
    ["메모리", escapeHtml(m.Memory || "-"), "Memory"],
    ["PCB", escapeHtml(m.PCB || "-"), "PCB"],
    ["Lens", escapeHtml(m.Lens || "-"), "Lens"],
    ["Battery", escapeHtml(m.Battery || "-"), "Battery"],
    ["CPU", escapeHtml(m.CPU || "-"), "CPU"],
    ["Screen", escapeHtml(m.Screen || "-"), "Screen"],
    ["LotSize", escapeHtml(m.LotSize), null],
    ["수정일시", `<span class="mono">${m.EventTime ? m.EventTime.replace("T", " ").slice(0, 19) : "-"}</span>`, null],
    ["수정자", escapeHtml(m.EventUser || "-"), null],
  ];
  container.innerHTML = `
    <table class="mspec-info-table">
      <thead><tr><th>항목</th><th>정보</th></tr></thead>
      <tbody>
        ${rows.map(([k, v, field]) => {
    const changed = field && mspecChangedFields.has(field);
    return `<tr><th>${k}</th><td${changed ? ' class="mspec-info-changed" title="저장 시 기종정보에 반영됩니다"' : ""}>${v}</td></tr>`;
  }).join("")}
      </tbody>
    </table>`;
}

function renderMspecTable() {
  const tbody = document.getElementById("mspec-sheet-tbody");
  const countEl = document.getElementById("mspec-row-count");
  const checkAllEl = document.getElementById("mspec-check-all");
  countEl.textContent = `${mspecRows.length}건`;
  checkAllEl.checked = mspecRows.length > 0 && mspecRows.every((r) => r._checked);

  if (!mspecRows.length) {
    tbody.innerHTML = `<tr><td colspan="14" class="empty-state">조회된 사양 데이터가 없습니다. [+ 추가]로 등록하세요.</td></tr>`;
    return;
  }

  tbody.innerHTML = mspecRows
    .map((row, idx) => {
      const rowCls = [
        row._isNew ? "row-new" : row._dirty ? "row-dirty" : "",
        row._checked ? "row-selected" : "",
      ].filter(Boolean).join(" ");

      const stateHtml = row._isNew
        ? `<span class="row-state-badge row-state-new">신규</span>`
        : row._dirty
          ? `<span class="row-state-badge row-state-dirty">수정됨</span>`
          : `<span class="row-state-badge row-state-saved">정상</span>`;

      const specType = String(row.SpecType || "").trim();
      const isNumeric = specType === "숫자" || specType === "2";
      const isSelection = specType === "선택" || specType === "3";
      const comboStr = String(row.COMBO || "없음");

      const procOpts =
        `<option value="0" ${Number(row.Process) === 0 ? "selected" : ""}>선택</option>` +
        mspecProcessOptions
          .map((p) => `<option value="${p.Process}" ${Number(row.Process) === Number(p.Process) ? "selected" : ""}>${p.Process} · ${escapeHtml(p.Name)}</option>`)
          .join("");
      const specOpts = mspecSpecOptions
        .map((s) => `<option value="${s.Spec}" ${Number(row.Spec) === Number(s.Spec) ? "selected" : ""}>${s.Spec} · ${escapeHtml(s.Name)}</option>`)
        .join("");

      const processCell = row._isNew
        ? `<td colspan="2"><select class="sheet-cell-select mspec-field" data-idx="${idx}" data-field="Process">${procOpts}</select></td>`
        : `<td class="sheet-cell-readonly mono" style="text-align:center;">${escapeHtml(row.Process)}</td>
           <td class="sheet-cell-readonly">${escapeHtml(row.ProcName || "-")}</td>`;

      const specCell = row._isNew
        ? `<td colspan="2"><select class="sheet-cell-select mspec-field" data-idx="${idx}" data-field="Spec">${specOpts}</select></td>`
        : `<td class="sheet-cell-readonly mono" style="text-align:center;">${escapeHtml(row.Spec)}</td>
           <td class="sheet-cell-readonly">${escapeHtml(row.SpecName || "-")}</td>`;

      let valueInputHtml = "";
      if (isSelection) {
        const opts = comboStr === "없음"
          ? []
          : comboStr.split(",").map((s) => s.trim()).filter(Boolean);
        const value = String(row.Value ?? "").trim();
        const selectedValue = value && value !== "선택" ? value : "";
        const includesValue = opts.includes(selectedValue);
        valueInputHtml = `
          <select class="sheet-cell-select mspec-field" data-idx="${idx}" data-field="Value">
            <option value="" ${!selectedValue ? "selected" : ""}>미지정</option>
            ${selectedValue && !includesValue ? `<option value="${escapeHtml(selectedValue)}" selected>${escapeHtml(selectedValue)}</option>` : ""}
            ${opts.map((o) => `<option value="${escapeHtml(o)}" ${selectedValue === o ? "selected" : ""}>${escapeHtml(o)}</option>`).join("")}
          </select>`;
      } else {
        valueInputHtml = `
          <input type="text" maxlength="50" class="sheet-cell-input mono mspec-field"
            data-idx="${idx}" data-field="Value" value="${escapeHtml(row.Value)}" placeholder="${row.Value ? (isNumeric ? "숫자 입력" : "지정값") : "미지정"}" />`;
      }

      const dateStr = row.EventTime ? row.EventTime.slice(0, 10) : "-";
      return `
        <tr class="${rowCls}" data-idx="${idx}">
          <td class="col-check">
            <input type="checkbox" class="mspec-row-check" data-idx="${idx}" ${row._checked ? "checked" : ""} />
          </td>
          <td class="col-num">${idx + 1}</td>
          <td class="sheet-cell-readonly mono">${escapeHtml(row.Management)}</td>
          ${processCell}
          ${specCell}
          <td class="sheet-cell-readonly" style="text-align:center;">${escapeHtml(row.SpecType || "-")}</td>
          <td class="mspec-edit-cell">${valueInputHtml}</td>
          <td class="mspec-edit-cell">
            <input type="number" step="any" class="sheet-cell-input mono mspec-field" data-idx="${idx}" data-field="Min"
              value="${escapeHtml(row.Min ?? 0)}" style="text-align:right;" />
          </td>
          <td class="mspec-edit-cell">
            <input type="number" step="any" class="sheet-cell-input mono mspec-field" data-idx="${idx}" data-field="Max"
              value="${escapeHtml(row.Max ?? 0)}" style="text-align:right;" />
          </td>
          <td class="sheet-cell-readonly mono" style="text-align:center;">${escapeHtml(dateStr)}</td>
          <td>
            <input type="text" maxlength="50" class="sheet-cell-input mspec-field" data-idx="${idx}" data-field="EventUser"
              value="${escapeHtml(row.EventUser || "SYSTEM")}" />
          </td>
          <td style="text-align:center;">${stateHtml}</td>
        </tr>`;
    })
    .join("");
}

async function loadManagementSpecView(preferredMgmt) {
  const [mgmts, procs, specs] = await Promise.all([
    api.getManagements("전체"),
    api.getProcesses("전체"),
    api.getSpecs(),
  ]);
  mspecMgmtOptions = mgmts;
  mspecProcessOptions = procs;
  mspecSpecOptions = specs;

  const sel = document.getElementById("mspec-mgmt-select");
  const target = preferredMgmt || sel.value || (mgmts[0]?.Management || "");
  sel.innerHTML = mgmts
    .map((m) => `<option value="${escapeHtml(m.Management)}">${escapeHtml(m.Management)} · ${escapeHtml(m.Name)}</option>`)
    .join("");
  if (target && Array.from(sel.options).some((o) => o.value === target)) {
    sel.value = target;
  }

  const activeMgmt = sel.value;
  mspecChangedFields.clear();
  renderMspecInfoVertical(activeMgmt);
  if (!activeMgmt) {
    mspecRows = [];
    renderMspecTable();
    return;
  }

  const data = await api.getManagementSpecs(activeMgmt, undefined, true);
  mspecRows = data.map((r) => ({
    ...r,
    _isNew: Boolean(r.IsTemplate),
    _dirty: Boolean(r.IsTemplate),
    _checked: false,
  }));
  mspecSheetSort.loaded();
  renderMspecTable();
}

function addMspecRow() {
  const mgmt = document.getElementById("mspec-mgmt-select").value;
  if (!mgmt) {
    toast("먼저 기종을 선택하세요.", "error");
    return;
  }
  const firstSpec = mspecSpecOptions[0];
  mspecRows.push({
    Management: mgmt,
    Process: mspecProcessOptions[0]?.Process || 20,
    ProcName: mspecProcessOptions[0]?.Name || "",
    Spec: firstSpec?.Spec || 1,
    SpecName: firstSpec?.Name || "",
    SpecType: firstSpec?.Type || "숫자",
    COMBO: firstSpec?.COMBO || "없음",
    Value: "",
    Min: 0,
    Max: 0,
    EventTime: null,
    EventUser: "SYSTEM",
    _isNew: true,
    _dirty: true,
    _checked: true,
  });
  renderMspecTable();
  const tbody = document.getElementById("mspec-sheet-tbody");
  const lastTr = tbody?.lastElementChild;
  if (lastTr) lastTr.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

async function saveMspecSheet() {
  const unselectedRow = mspecRows.find((r) => {
    const type = String(r.SpecType || "").trim();
    const isSelection = type === "선택" || type === "3";
    const value = String(r.Value ?? "").trim();
    return isSelection && (!value || value === "선택");
  });
  if (unselectedRow) {
    toast(`사양 ${unselectedRow.Spec}(${unselectedRow.SpecName || ""})의 지정값을 선택하세요.`, "error");
    return;
  }

  const targets = mspecRows.filter((r) => r._isNew || r._dirty);
  if (!targets.length) {
    toast("저장할 변경 사항이 없습니다.", "info");
    return;
  }
  const payloadRows = [];
  for (const r of targets) {
    const proc = Number(r.Process);
    const spec = Number(r.Spec);
    if (!proc || proc < 1) {
      toast(`사양 ${spec}(${r.SpecName || ""})의 공정을 선택하세요.`, "error");
      return;
    }
    if (!spec || spec < 1) {
      toast("사양 코드를 선택하세요.", "error");
      return;
    }
    payloadRows.push({
      Management: r.Management,
      Process: Math.trunc(proc),
      Spec: Math.trunc(spec),
      Value: String(r.Value ?? "").trim(),
      Min: Number(r.Min) || 0,
      Max: Number(r.Max) || 0,
      EventUser: String(r.EventUser || "SYSTEM").trim() || "SYSTEM",
    });
  }
  try {
    const res = await api.saveManagementSpecsBulk(payloadRows);
    if (res.failed > 0) {
      toast(`저장 ${res.saved}건, 실패 ${res.failed}건: ${res.errors[0].error}`, "error");
    } else {
      toast(`${res.saved}건이 저장되었습니다. (dbo.ManagementSpec)`, "success");
    }
    await loadManagementSpecView(document.getElementById("mspec-mgmt-select").value);
  } catch (err) {
    toast(`저장 오류: ${err.message}`, "error");
  }
}

async function deleteSelectedMspecs() {
  const checked = mspecRows.filter((r) => r._checked);
  if (!checked.length) {
    toast("삭제할 행을 체크박스로 선택하세요.", "info");
    return;
  }
  if (!window.confirm(`선택한 ${checked.length}건을 삭제하시겠습니까?`)) return;

  const existing = checked.filter((r) => !r._isNew);
  let deleted = 0;
  let failed = 0;
  let lastErr = "";
  for (const row of existing) {
    try {
      await api.deleteManagementSpec(row.Management, row.Process, row.Spec);
      deleted++;
    } catch (err) {
      failed++;
      lastErr = err.message;
    }
  }
  const removedNew = checked.length - existing.length;
  mspecRows = mspecRows.filter((r) => !(r._checked && r._isNew));
  if (failed > 0) {
    toast(`삭제 ${deleted}건, 실패 ${failed}건: ${lastErr}`, "error");
  } else {
    toast(`삭제 완료 (DB ${deleted}건${removedNew ? `, 미저장 행 ${removedNew}건 제거` : ""})`, "success");
  }
  await loadManagementSpecView(document.getElementById("mspec-mgmt-select").value);
}

/* ---------- 5-4. 관리번호별 BOM (좌: 관리번호 사양 종 표시 / 우: TreeGrid) ---------- */
let bomSheetRows = [];
let bomSortedPosition = null; // 정렬 중일 때 행 → 정렬 순번
const bomSheetSort = createSheetSort("bom-sheet-tbody", {
  getRows: () => bomSheetRows,
  render: () => renderBomTreeSheet(),
  // 트리 구조, 저장할 Level, 흐름도가 배열 순서를 따르므로 배열은 그대로 두고 표시 순서만 바꾼다.
  setOrder: (sorted, active) => { bomSortedPosition = active ? new Map(sorted.map((row, idx) => [row, idx])) : null; },
});
let bomCollapsedNodes = new Set();

function _bomNodeKey(row) {
  return `${row.Management}::${row.Material}`;
}

function renderBomSpecVertical(selectedMgmt) {
  const container = document.getElementById("bom-spec-body");
  if (!container) return;

  if (!selectedMgmt) {
    container.innerHTML = `<div class="empty-state">관리번호 정보가 없습니다.</div>`;
    return;
  }

  const m = bomManagementOptions.find((x) => x.Management === selectedMgmt);
  if (!m) {
    container.innerHTML = `<div class="empty-state">관리번호 정보를 찾을 수 없습니다.</div>`;
    return;
  }

  const specRows = [
    ["관리번호", `<span class="mono">${escapeHtml(m.Management)}</span>`],
    ["제품명", escapeHtml(m.Name)],
    ["라우팅", `${escapeHtml(m.Routing)} (${escapeHtml(m.RoutingName || "-")})`],
    ["고객사", escapeHtml(m.Customer || "-")],
    ["Memory", escapeHtml(m.Memory || "-")],
    ["PCB", escapeHtml(m.PCB || "-")],
    ["Lens", escapeHtml(m.Lens || "-")],
    ["Battery", escapeHtml(m.Battery || "-")],
    ["CPU", escapeHtml(m.CPU || "-")],
    ["Screen", escapeHtml(m.Screen || "-")],
    ["LotSize", escapeHtml(m.LotSize)],
    ["수정일시", `<span class="mono">${m.EventTime ? fmtTime(m.EventTime) : "-"}</span>`],
    ["작업자", escapeHtml(m.EventUser || "-")],
  ];

  container.innerHTML = `
    <table class="bom-spec-table">
      <tbody>
        ${specRows.map(([label, value]) => `<tr><th>${label}</th><td>${value}</td></tr>`).join("")}
      </tbody>
    </table>`;
}

let bomFlowRenderTimer = null;
let bomFlowRenderRevision = 0;
function renderBomFlowDiagram(rows) {
  const diagram = document.getElementById("bom-flow-diagram");
  if (!diagram) return;
  bomFlowRows = rows;
  const snapshot = rows.map((row) => ({ ...row }));
  clearTimeout(bomFlowRenderTimer);
  bomFlowRenderTimer = setTimeout(async () => {
    const revision = ++bomFlowRenderRevision;
    if (!snapshot.length) {
      diagram.innerHTML = '<div class="empty-state">선택한 관리번호에 표시할 BOM 데이터가 없습니다.</div>';
      return;
    }
    if (!window.mermaid) {
      diagram.innerHTML = '<div class="empty-state">Mermaid 라이브러리를 불러오지 못했습니다.</div>';
      return;
    }
    ensureMermaid();

    const clean = (value) => String(value ?? "")
      .replace(/[^0-9a-zA-Z가-힣ㄱ-ㅎㅏ-ㅣ ._-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const grouped = new Map();
    snapshot.forEach((row) => {
      const management = String(row.Management || "미지정");
      if (!grouped.has(management)) grouped.set(management, []);
      grouped.get(management).push(row);
    });

    const lines = ["flowchart LR", `classDef bomProduct fill:${themeColor("primary-tint")},stroke:${themeColor("primary")},color:${themeColor("text")},stroke-width:2px`, `classDef bomMaterial fill:${themeColor("surface-alt")},stroke:${themeColor("muted")},color:${themeColor("text")}`];
    let groupIndex = 0;
    for (const [management, items] of grouped.entries()) {
      groupIndex += 1;
      const managementMeta = bomManagementOptions.find((item) => item.Management === management);
      const managementLabel = clean(`${management} ${managementMeta?.Name || ""}`);
      lines.push(`subgraph bom_group_${groupIndex}["${managementLabel}"]`);
      const productId = `bom_product_${groupIndex}`;
      lines.push(`${productId}["${managementLabel}"]`, `class ${productId} bomProduct`);
      const materialNodes = new Map();
      const rowsWithNodes = items.map((row, index) => {
        const id = `bom_m${groupIndex}_r${index + 1}`;
        if (!materialNodes.has(String(row.Material))) materialNodes.set(String(row.Material), id);
        const name = clean(row.MaterialName || row.Material || "자재 미지정");
        lines.push(`${id}["${name} · ${clean(row.Material)}"]`, `class ${id} bomMaterial`);
        return { row, id };
      });
      for (const { row, id } of rowsWithNodes) {
        const parentCode = String(row.Parents || "");
        const parentId = parentCode && parentCode !== String(row.Material)
          ? materialNodes.get(parentCode)
          : null;
        const sourceId = parentId || productId;
        const processName = clean(row.ProcessName || (Number(row.Process) ? `공정 ${row.Process}` : "공정 없음"));
        const edgeLabel = clean(`수량 ${Number(row.Qty) || 0} · ${processName}`);
        lines.push(`${sourceId} -->|${edgeLabel}| ${id}`);
      }
      lines.push("end");
    }
    try {
      const result = await window.mermaid.render(`bom-flow-${revision}`, lines.join("\n"));
      if (revision !== bomFlowRenderRevision) return;
      diagram.innerHTML = result.svg;
      const svg = diagram.querySelector("svg");
      if (svg) {
        svg.removeAttribute("height");
        svg.style.maxWidth = "none";
        svg.style.height = "auto";
      }
    } catch (err) {
      if (revision === bomFlowRenderRevision) {
        diagram.innerHTML = `<div class="empty-state">BOM 흐름도를 그리지 못했습니다: ${escapeHtml(err.message)}</div>`;
      }
    }
  }, 100);
}

function buildBomTreeOrder(rows, includeCollapsed = false) {
  // 같은 관리번호 내에서 Parents -> Material 계층 순서로 정렬하고
  // Root는 depth=0 (Level=1), 하위로 한 단계 내려갈 때마다 +1 증가
  const grouped = new Map();
  rows.forEach((row, idx) => {
    const m = row.Management || "";
    if (!grouped.has(m)) grouped.set(m, []);
    grouped.get(m).push({ row, idx });
  });

  const ordered = [];
  for (const [, items] of grouped.entries()) {
    const childrenByParent = new Map();
    const materialSet = new Set(items.map((it) => it.row.Material));
    const roots = [];

    items.forEach((it) => {
      const parent = it.row.Parents;
      const mat = it.row.Material;
      const isRoot = !parent || parent === mat || !materialSet.has(parent);
      if (isRoot) {
        roots.push(it);
      } else {
        if (!childrenByParent.has(parent)) childrenByParent.set(parent, []);
        childrenByParent.get(parent).push(it);
      }
    });

    const visited = new Set();
    const visit = (item, depth, parentCollapsed) => {
      if (visited.has(item.idx)) return;
      visited.add(item.idx);
      const nodeKey = _bomNodeKey(item.row);
      const children = (childrenByParent.get(item.row.Material) || []).filter((c) => !visited.has(c.idx));
      const hasChildren = children.length > 0;
      const isCollapsed = bomCollapsedNodes.has(nodeKey);

      if (includeCollapsed || !parentCollapsed) {
        ordered.push({
          row: item.row,
          idx: item.idx,
          depth,
          treeLevel: depth + 1,
          hasChildren,
          isCollapsed,
          nodeKey,
        });
      }
      children.forEach((child) => visit(child, depth + 1, parentCollapsed || isCollapsed));
    };

    roots.sort((a, b) => (Number(a.row.Seq) - Number(b.row.Seq)));
    roots.forEach((root) => visit(root, 0, false));

    // 혹시 순환 참조 등으로 방문되지 않은 항목이 있으면 Root(Level=1)로 뒤에 표시
    items.forEach((it) => {
      if (!visited.has(it.idx)) {
        ordered.push({
          row: it.row,
          idx: it.idx,
          depth: 0,
          treeLevel: 1,
          hasChildren: false,
          isCollapsed: false,
          nodeKey: _bomNodeKey(it.row),
        });
      }
    });
  }
  return ordered;
}

/** 상위-하위 관계를 유지하면서 같은 상위 아래의 형제끼리만 정렬한다. */
function sortBomTreeOrder(ordered) {
  if (!bomSortedPosition) return ordered;
  const root = { children: [] };
  const path = [root];
  ordered.forEach((item) => {
    const node = { item, children: [] };
    path[item.depth].children.push(node);
    path[item.depth + 1] = node;
  });
  const position = ({ item }) => bomSortedPosition.get(item.row) ?? bomSortedPosition.size; // 추가한 행은 맨 뒤
  const flatten = (node) => node.children
    .sort((a, b) => position(a) - position(b))
    .flatMap((child) => [child.item, ...flatten(child)]);
  return flatten(root);
}

function renderBomTreeSheet() {
  const tbody = document.getElementById("bom-sheet-tbody");
  const countEl = document.getElementById("bom-row-count");
  const checkAllEl = document.getElementById("bom-check-all");
  const selectedMgmt = document.getElementById("bom-mgmt-filter").value;

  countEl.textContent = `${bomSheetRows.length}건`;
  checkAllEl.checked = bomSheetRows.length > 0 && bomSheetRows.every((r) => r._checked);
  renderBomSpecVertical(selectedMgmt);
  renderBomFlowDiagram(bomSheetRows);

  if (!bomSheetRows.length) {
    tbody.innerHTML = `<tr><td colspan="11" class="empty-state">조회된 BOM 데이터가 없습니다.</td></tr>`;
    return;
  }

  const ordered = sortBomTreeOrder(buildBomTreeOrder(bomSheetRows));
  tbody.innerHTML = ordered
    .map(({ row, idx, depth, treeLevel, hasChildren, isCollapsed, nodeKey }, visualNo) => {
      const rowCls = [
        row._isNew ? "row-new" : row._dirty ? "row-dirty" : "",
        row._checked ? "row-selected" : "",
      ].filter(Boolean).join(" ");

      const stateHtml = row._isNew
        ? `<span class="row-state-badge row-state-new">신규</span>`
        : row._dirty
          ? `<span class="row-state-badge row-state-dirty">수정됨</span>`
          : `<span class="row-state-badge row-state-saved">정상</span>`;

      const guides = Array.from({ length: Math.min(depth, 6) })
        .map(() => `<span class="bom-tree-guide"></span>`)
        .join("");

      const toggleBtn = hasChildren
        ? `<button type="button" class="bom-tree-toggle" data-node-key="${escapeHtml(nodeKey)}" title="${isCollapsed ? "펼치기" : "접기"}">${isCollapsed ? "▸" : "▾"}</button>`
        : `<span class="bom-tree-spacer">•</span>`;

      const lvNum = treeLevel;
      const lvCls = lvNum === 1 ? "bom-lv-1" : lvNum === 2 ? "bom-lv-2" : lvNum === 3 ? "bom-lv-3" : "bom-lv-deep";

      const matMeta = bomMaterialOptions.find((m) => m.Material === row.Material);
      const matType = row.MaterialType || matMeta?.Type || "-";

      const matExists = bomMaterialOptions.some((m) => m.Material === row.Material);
      const matOpts =
        (!matExists && row.Material
          ? `<option value="${escapeHtml(row.Material)}" selected>${escapeHtml(row.Material)}</option>`
          : "") +
        bomMaterialOptions
          .map((m) => `<option value="${escapeHtml(m.Material)}" ${row.Material === m.Material ? "selected" : ""}>${escapeHtml(m.Material)} · ${escapeHtml(m.Name)}</option>`)
          .join("");
      const procOpts =
        `<option value="0" ${Number(row.Process) === 0 ? "selected" : ""}>0 · 없음</option>` +
        bomProcessOptions
          .map((p) => `<option value="${p.Process}" ${Number(row.Process) === Number(p.Process) ? "selected" : ""}>${p.Process} · ${escapeHtml(p.Name)}</option>`)
          .join("");

      return `
        <tr class="${rowCls}" data-idx="${idx}">
          <td class="col-check">
            <input type="checkbox" class="sheet-row-check" data-idx="${idx}" ${row._checked ? "checked" : ""} />
          </td>
          <td class="col-num">${visualNo + 1}</td>
          <td>
            <div class="bom-tree-cell">
              ${guides}
              ${toggleBtn}
              <select class="sheet-cell-select" data-idx="${idx}" data-field="Material">${matOpts}</select>
            </div>
          </td>
          <td class="sheet-cell-readonly" style="text-align:center;"><span class="badge badge-idle">${escapeHtml(matType)}</span></td>
          <td class="sheet-cell-readonly" style="text-align:center;"><span class="bom-lv-badge ${lvCls}">${lvNum}</span></td>
          <td><input type="text" maxlength="50" class="sheet-cell-input mono" data-idx="${idx}" data-field="Parents" value="${escapeHtml(row.Parents)}" placeholder="상위코드" /></td>
          <td><select class="sheet-cell-select" data-idx="${idx}" data-field="Process">${procOpts}</select></td>
          <td><input type="number" min="0" class="sheet-cell-input mono" data-idx="${idx}" data-field="Qty" value="${escapeHtml(row.Qty)}" /></td>
          <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="EventUser" value="${escapeHtml(row.EventUser || "SYSTEM")}" /></td>
          <td class="sheet-cell-readonly mono">${row.EventTime ? fmtTime(row.EventTime) : "-"}</td>
          <td style="text-align:center;">${stateHtml}</td>
        </tr>`;
    })
    .join("");
}

const bomSheet = {
  async load(preferredMgmt) {
    const [mgmts, mats, procs] = await Promise.all([
      api.getManagements("전체"),
      api.getMaterials(),
      api.getProcesses("전체"),
    ]);
    bomManagementOptions = mgmts;
    bomMaterialOptions = mats;
    bomProcessOptions = procs;

    const sel = document.getElementById("bom-mgmt-filter");
    const target = preferredMgmt || sel.value || String(mgmts[0]?.Management || "");
    sel.innerHTML = mgmts
      .map((m) => `<option value="${escapeHtml(m.Management)}">${escapeHtml(m.Management)} · ${escapeHtml(m.Name)}</option>`)
      .join("");
    sel.value = Array.from(sel.options).some((o) => o.value === target)
      ? target
      : String(mgmts[0]?.Management || "");

    const data = sel.value ? await api.getBom(sel.value) : [];
    bomSheetRows = data.map((r) => ({ ...r, _isNew: false, _dirty: false, _checked: false }));
    bomCollapsedNodes.clear();
    bomSheetSort.loaded();
    renderBomTreeSheet();
  },
  add() {
    const filterMgmt = document.getElementById("bom-mgmt-filter").value;
    const defaultMgmt =
      filterMgmt || (bomManagementOptions[0]?.Management || "");
    const maxSeq = bomSheetRows
      .filter((r) => r.Management === defaultMgmt)
      .reduce((m, r) => Math.max(m, Number(r.Seq) || 0), 0);
    bomSheetRows.push({
      Management: defaultMgmt,
      Seq: maxSeq + 1,
      Level: 1,
      Parents: defaultMgmt,
      Material: bomMaterialOptions[0]?.Material || defaultMgmt,
      Process: 0,
      Qty: 1,
      EventUser: "SYSTEM",
      EventTime: null,
      _isNew: true,
      _dirty: true,
      _checked: true,
    });
    renderBomTreeSheet();
    const tbody = document.getElementById("bom-sheet-tbody");
    const lastRow = tbody.lastElementChild;
    if (lastRow) {
      lastRow.scrollIntoView({ behavior: "smooth", block: "nearest" });
      const parentsInput = lastRow.querySelector('[data-field="Parents"]');
      if (parentsInput) parentsInput.focus();
    }
  },
  async save() {
    const levelMap = new Map(
      buildBomTreeOrder(bomSheetRows, true).map((item) => [item.idx, item.treeLevel])
    );
    const targets = bomSheetRows
      .map((r, idx) => ({ r, idx }))
      .filter(({ r }) => r._isNew || r._dirty);
    if (!targets.length) {
      toast("저장할 변경 사항이 없습니다.", "info");
      return;
    }
    const payloadRows = [];
    for (const { r, idx } of targets) {
      const mgmt = String(r.Management || "").trim();
      const seq = Number(r.Seq);
      const level = levelMap.get(idx) || Math.max(1, Number(r.Level) || 1);
      const parents = String(r.Parents || "").trim();
      const mat = String(r.Material || "").trim();
      const proc = Number(r.Process) || 0;
      const qty = Number(r.Qty);
      if (!mgmt) { toast("관리번호(Management)를 선택하세요.", "error"); return; }
      if (!seq || seq < 1) { toast("Seq는 1 이상의 숫자여야 합니다.", "error"); return; }
      if (!parents) { toast("상위코드(Parents)를 입력하세요.", "error"); return; }
      if (!mat) { toast("자재코드(Material)를 선택하세요.", "error"); return; }
      if (Number.isNaN(qty) || qty < 0) { toast("소요량(Qty)은 0 이상이어야 합니다.", "error"); return; }
      payloadRows.push({
        Management: mgmt,
        Seq: Math.trunc(seq),
        Level: Math.trunc(level),
        Parents: parents,
        Material: mat,
        Process: Math.trunc(proc),
        Qty: Math.trunc(qty),
        EventUser: String(r.EventUser || "SYSTEM").trim() || "SYSTEM",
      });
    }
    try {
      const res = await api.saveBomBulk(payloadRows);
      if (res.failed > 0) {
        toast(`저장 ${res.saved}건, 실패 ${res.failed}건: ${res.errors[0].error}`, "error");
      } else {
        toast(`${res.saved}건이 저장되었습니다. (dbo.BillOfMaterial)`, "success");
      }
      await bomSheet.load();
    } catch (err) {
      toast(`저장 오류: ${err.message}`, "error");
    }
  },
  async remove() {
    const checked = bomSheetRows.filter((r) => r._checked);
    if (!checked.length) {
      toast("삭제할 행을 체크박스로 선택하세요.", "info");
      return;
    }
    if (!window.confirm(`선택한 ${checked.length}건을 삭제하시겠습니까?`)) return;

    const existing = checked.filter((r) => !r._isNew);
    let deleted = 0;
    let failed = 0;
    let lastErr = "";
    for (const row of existing) {
      try {
        await api.deleteBom(row.Management, row.Seq);
        deleted++;
      } catch (err) {
        failed++;
        lastErr = err.message;
      }
    }
    const removedNew = checked.length - existing.length;
    bomSheetRows = bomSheetRows.filter((r) => !(r._checked && r._isNew));
    if (failed > 0) {
      toast(`삭제 ${deleted}건, 실패 ${failed}건: ${lastErr}`, "error");
    } else {
      toast(`삭제 완료 (DB ${deleted}건${removedNew ? `, 미저장 행 ${removedNew}건 제거` : ""})`, "success");
    }
    await bomSheet.load();
  },
  async upload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const res = await api.uploadBomExcel(file, "SYSTEM");
      if (res.failed > 0) {
        toast(`엑셀 업로드: 성공 ${res.saved}/${res.total}건, 실패 ${res.failed}건 (${res.errors[0].error})`, "error");
      } else {
        toast(`엑셀 업로드 완료: ${res.saved}건 저장됨`, "success");
      }
      await bomSheet.load();
    } catch (err) {
      toast(`엑셀 업로드 오류: ${err.message}`, "error");
    }
  },
  expandAll() {
    bomCollapsedNodes.clear();
    renderBomTreeSheet();
  },
  collapseAll() {
    bomSheetRows.forEach((row) => bomCollapsedNodes.add(_bomNodeKey(row)));
    renderBomTreeSheet();
  },
  bind() {
    document.getElementById("bom-mgmt-filter").addEventListener("change", () => bomSheet.load());
    document.getElementById("btn-bom-search").addEventListener("click", () => bomSheet.load());
    document.getElementById("btn-bom-expand-all").addEventListener("click", () => bomSheet.expandAll());
    document.getElementById("btn-bom-collapse-all").addEventListener("click", () => bomSheet.collapseAll());
    document.getElementById("btn-bom-add").addEventListener("click", () => bomSheet.add());
    document.getElementById("btn-bom-save").addEventListener("click", () => bomSheet.save());
    document.getElementById("btn-bom-delete").addEventListener("click", () => bomSheet.remove());
    document.getElementById("btn-bom-upload").addEventListener("click", () => {
      document.getElementById("bom-excel-input").click();
    });
    document.getElementById("bom-excel-input").addEventListener("change", (e) => bomSheet.upload(e));

    document.getElementById("bom-check-all").addEventListener("change", (e) => {
      const checked = e.target.checked;
      bomSheetRows.forEach((r) => { r._checked = checked; });
      renderBomTreeSheet();
    });

    const tbody = document.getElementById("bom-sheet-tbody");
    tbody.addEventListener("click", (e) => {
      const toggle = e.target.closest(".bom-tree-toggle");
      if (!toggle) return;
      const key = toggle.dataset.nodeKey;
      if (!key) return;
      if (bomCollapsedNodes.has(key)) bomCollapsedNodes.delete(key);
      else bomCollapsedNodes.add(key);
      renderBomTreeSheet();
    });
    tbody.addEventListener("change", (e) => {
      const idx = Number(e.target.dataset.idx);
      if (Number.isNaN(idx) || !bomSheetRows[idx]) return;
      if (e.target.classList.contains("sheet-row-check")) {
        bomSheetRows[idx]._checked = e.target.checked;
        const tr = e.target.closest("tr");
        if (tr) tr.classList.toggle("row-selected", e.target.checked);
        document.getElementById("bom-check-all").checked =
          bomSheetRows.length > 0 && bomSheetRows.every((r) => r._checked);
        return;
      }
      const field = e.target.dataset.field;
      if (field) {
        bomSheetRows[idx][field] = ["Seq", "Level", "Process", "Qty"].includes(field)
          ? Number(e.target.value)
          : e.target.value;
        if (field === "Material") {
          const matMeta = bomMaterialOptions.find((m) => m.Material === e.target.value);
          bomSheetRows[idx].MaterialType = matMeta?.Type || "";
        }
        if (!bomSheetRows[idx]._isNew) bomSheetRows[idx]._dirty = true;
        renderBomTreeSheet();
      }
    });
    tbody.addEventListener("input", (e) => {
      const idx = Number(e.target.dataset.idx);
      const field = e.target.dataset.field;
      if (!Number.isNaN(idx) && field && bomSheetRows[idx]) {
        bomSheetRows[idx][field] = ["Seq", "Level", "Process", "Qty"].includes(field)
          ? Number(e.target.value)
          : e.target.value;
        if (!bomSheetRows[idx]._isNew && !bomSheetRows[idx]._dirty) {
          bomSheetRows[idx]._dirty = true;
          const tr = e.target.closest("tr");
          if (tr) tr.classList.add("row-dirty");
        }
        renderBomFlowDiagram(bomSheetRows);
      }
    });
  },
};

/* ---------- 모달 제어 ---------- */
function openModal(id) { document.getElementById(id).classList.remove("hidden"); }
function closeModal(id) { document.getElementById(id).classList.add("hidden"); }

async function openPlanModal() {
  const mgmts = await api.getManagements();
  document.getElementById("plan-mgmt").innerHTML = mgmts
    .map((m) => `<option value="${escapeHtml(m.Management)}">${escapeHtml(m.Management)} · ${escapeHtml(m.Name)}</option>`).join("");
  document.getElementById("plan-date").value = new Date().toISOString().slice(0, 10);
  openModal("modal-plan");
}

async function updateLotCreateLines(lines) {
  const factorySelect = document.getElementById("lc-factory");
  const lineSelect = document.getElementById("lc-line");
  const factory = factorySelect.value;
  const lineBody = document.getElementById("lc-line-wip-tbody");
  const lineHead = document.getElementById("lc-line-wip-thead");
  const factoryLines = factory
    ? lines.filter((line) => Number(line.Factory) === Number(factory))
    : [];
  const oldLine = lineSelect.value;
  lineSelect.innerHTML = factoryLines.length
    ? factoryLines.map((line) => `<option value="${line.Line}">${escapeHtml(line.Name)}</option>`).join("")
    : `<option value="" disabled selected>선택한 공장에 등록된 라인이 없습니다.</option>`;
  if (factoryLines.some((line) => String(line.Line) === oldLine)) lineSelect.value = oldLine;
  lineSelect.disabled = factoryLines.length === 0;
  const factoryLinePairs = lines.map((line) => ({ Factory: Number(line.Factory), Line: Number(line.Line) }));
  const factoryNames = new Map(lotCreationFactories.map((item) => [Number(item.Factory), item.Name]));
  const lineNames = new Map(lines.map((item) => [Number(item.Line), item.Name]));
  const allFactoryLines = Array.from(factoryLinePairs.values())
    .filter((pair) => factoryNames.has(pair.Factory) && lineNames.has(pair.Line))
    .sort((a, b) => a.Factory - b.Factory || a.Line - b.Line);
  const stats = allFactoryLines.map((pair) => {
    const lineLots = lotCreationLots.filter((lot) => Number(lot.Factory) === pair.Factory && Number(lot.Line) === pair.Line);
    const activeLots = lineLots.filter((lot) => !["완료", "LOTOUT"].includes(String(lot.LotStatus)) && Number(lot.CurrentQty) > 0);
    return {
      ...pair,
      waitingQty: activeLots.filter((lot) => String(lot.LotStatus) === "생성").reduce((sum, lot) => sum + Number(lot.CurrentQty || 0), 0),
      wipQty: activeLots.reduce((sum, lot) => sum + Number(lot.CurrentQty || 0), 0),
    };
  });
  const isSelected = (item) => factory && Number(factory) === item.Factory && Number(lineSelect.value) === item.Line;
  const lineHeader = (item) => `<th class="${isSelected(item) ? "line-wip-selected" : ""}" onclick="selectLotCreationLine(${item.Factory}, ${item.Line})" style="cursor:pointer;">
    ${escapeHtml(factoryNames.get(item.Factory))}<br/>${escapeHtml(lineNames.get(item.Line))} (${item.Line})
  </th>`;
  lineHead.innerHTML = `<tr><th>항목</th>${stats.map(lineHeader).join("")}</tr>`;
  lineBody.innerHTML = stats.length
    ? `<tr><th>투입대기량</th>${stats.map((item) => `<td class="${isSelected(item) ? "line-wip-selected" : ""}" onclick="selectLotCreationLine(${item.Factory}, ${item.Line})" style="cursor:pointer;">${item.waitingQty.toLocaleString()}</td>`).join("")}</tr>
       <tr><th>Line 재공량</th>${stats.map((item) => `<td class="${isSelected(item) ? "line-wip-selected" : ""}" onclick="selectLotCreationLine(${item.Factory}, ${item.Line})" style="cursor:pointer;">${item.wipQty.toLocaleString()}</td>`).join("")}</tr>`
    : `<tr><td colspan="1" class="empty-state">표시할 공장별 라인이 없습니다.</td></tr>`;
}

function selectLotCreationLine(factory, line) {
  const factorySelect = document.getElementById("lc-factory");
  factorySelect.value = String(factory);
  updateLotCreateLines(lotCreationLines);
  const select = document.getElementById("lc-line");
  if (Array.from(select.options).some((option) => option.value === String(line))) {
    select.value = String(line);
    updateLotCreateLines(lotCreationLines);
  }
}

let lrSpecItems = [];
let lrSpecDirty = false;
let lrSpecSavedOnce = false;

function _computeAutoJudgment(spec, rawVal) {
  const val = String(rawVal ?? "").trim();
  if (!val) return "";
  if (spec.SpecType === "숫자") {
    const num = Number(val);
    if (Number.isNaN(num)) return "NG";
    const min = Number(spec.Min);
    const max = Number(spec.Max);
    if (!Number.isNaN(min) && !Number.isNaN(max) && max > min) {
      return num >= min && num <= max ? "OK" : "NG";
    }
    return "OK";
  }
  const stdVal = String(spec.Value || "").trim();
  if (stdVal && stdVal.toUpperCase() !== "XXX") {
    return val === stdVal ? "OK" : "NG";
  }
  return "OK";
}

function updateLrSpecBadge() {
  const badgeEl = document.getElementById("lr-spec-summary-badge");
  const submitBtn = document.getElementById("btn-lr-submit");
  if (!badgeEl) return;

  if (!lrSpecItems.length) {
    badgeEl.className = "badge spec-badge-pending";
    badgeEl.textContent = "등록된 사양 없음";
    if (submitBtn) submitBtn.textContent = "실적 처리";
    return;
  }

  const allEntered = lrSpecItems.every((it) => String(it.Result ?? "").trim() !== "" && (it.Judgment === "OK" || it.Judgment === "NG"));
  const hasNg = lrSpecItems.some((it) => it.Judgment === "NG");

  if (!allEntered) {
    badgeEl.className = "badge spec-badge-pending";
    badgeEl.textContent = "미입력";
  } else if (hasNg) {
    badgeEl.className = "badge spec-badge-ng";
    badgeEl.textContent = lrSpecDirty || !lrSpecSavedOnce ? "NG (미저장)" : "NG (저장됨)";
  } else {
    badgeEl.className = "badge spec-badge-ok";
    badgeEl.textContent = lrSpecDirty || !lrSpecSavedOnce ? "OK (미저장)" : "OK (저장됨)";
  }
  if (submitBtn) {
    submitBtn.textContent = lrSpecDirty || !lrSpecSavedOnce ? "검사실적 저장 후 실적 처리" : "실적 처리";
  }
}

function renderLrSpecTable() {
  const bodyEl = document.getElementById("lr-spec-body");
  if (!bodyEl) return;

  if (!lrSpecItems.length) {
    bodyEl.innerHTML = `<div class="empty-state" style="padding:12px;">해당 관리번호/공정에 등록된 사양(ManagementSpec)이 없습니다.</div>`;
    updateLrSpecBadge();
    return;
  }

  bodyEl.innerHTML = `
    <table class="spec-entry-table">
      <thead>
        <tr>
          <th style="width:62px;">코드</th>
          <th>검사항목</th>
          <th style="width:120px;">기준값</th>
          <th style="width:140px;">범위</th>
          <th style="width:140px;">측정값 입력</th>
          <th style="width:86px;">판정</th>
        </tr>
      </thead>
      <tbody>
        ${lrSpecItems.map((it, idx) => {
    const isNumeric = it.SpecType === "숫자";
    const rangeLabel = isNumeric
      ? `${it.Min} ~ ${it.Max}`
      : (it.COMBO && it.COMBO !== "없음" ? it.COMBO : "-");
    const basisLabel = String(it.Value ?? "").trim() || "-";

    let inputHtml = "";
    if (!isNumeric && it.COMBO && it.COMBO !== "없음") {
      const opts = it.COMBO.split(",").map((s) => s.trim()).filter(Boolean);
      inputHtml = `
              <select class="sheet-cell-select spec-inline-control lr-spec-result" data-idx="${idx}">
                <option value="">선택</option>
                ${opts.map((o) => `<option value="${escapeHtml(o)}" ${it.Result === o ? "selected" : ""}>${escapeHtml(o)}</option>`).join("")}
              </select>`;
    } else {
      inputHtml = `
              <input type="${isNumeric ? "number" : "text"}" ${isNumeric ? 'step="any"' : ""}
                class="sheet-cell-input mono spec-inline-control lr-spec-result" data-idx="${idx}"
                value="${escapeHtml(it.Result)}" placeholder="${isNumeric ? "수치 입력" : "결과 입력"}" />`;
    }

    return `
            <tr data-idx="${idx}">
              <td class="mono">${it.Spec}</td>
              <td>${escapeHtml(it.SpecName)}</td>
              <td class="mono">${escapeHtml(basisLabel)}</td>
              <td class="mono" style="color:var(--muted);">${escapeHtml(rangeLabel)}</td>
              <td>${inputHtml}</td>
              <td>
                <select class="sheet-cell-select spec-inline-control lr-spec-judgment ${it.Judgment === "NG" ? "spec-judge-ng" : it.Judgment === "OK" ? "spec-judge-ok" : "spec-judge-empty"}" data-idx="${idx}">
                  <option value="" ${!it.Judgment ? "selected" : ""}>-</option>
                  <option value="OK" ${it.Judgment === "OK" ? "selected" : ""}>OK</option>
                  <option value="NG" ${it.Judgment === "NG" ? "selected" : ""}>NG</option>
                </select>
              </td>
            </tr>`;
  }).join("")}
      </tbody>
    </table>`;
  updateLrSpecBadge();
}

async function saveLrSpecResultsOnly() {
  const lotId = document.getElementById("lr-lot").value;
  const seq = Number(document.getElementById("lr-seq").value);
  const user = document.getElementById("lr-user").value.trim() || "SYSTEM";

  if (!lrSpecItems.length) {
    toast("저장할 검사항목이 없습니다.", "info");
    return false;
  }
  const missing = lrSpecItems.filter((it) => String(it.Result ?? "").trim() === "" || !["OK", "NG"].includes(it.Judgment));
  if (missing.length > 0) {
    toast(`미입력 검사항목이 있습니다: ${missing.map((m) => m.SpecName).join(", ")}`, "error");
    return false;
  }

  const res = await api.saveSpecResults({
    Lot: lotId,
    Seq: seq,
    Specs: lrSpecItems.map((it) => ({
      Spec: Number(it.Spec),
      Result: String(it.Result).trim(),
      Judgment: it.Judgment,
    })),
    EventUser: user,
  });
  lrSpecDirty = false;
  lrSpecSavedOnce = true;
  updateLrSpecBadge();
  toast(res.message || "검사실적이 저장되었습니다.", "success");
  return true;
}

let lrDefectOptions = [];
let lrDefectRows = [];

function createInitialLrDefectRows() {
  return Array.from({ length: 5 }, () => ({ Defect: "", Qty: 0 }));
}

function updateLrDefectTotal() {
  const total = lrDefectRows.reduce((sum, r) => sum + (r.Defect && Number(r.Qty) > 0 ? Math.trunc(Number(r.Qty)) : 0), 0);
  const el = document.getElementById("lr-defect-total");
  if (el) {
    el.textContent = `불량 합계: ${total}`;
    el.className = `badge ${total > 0 ? "spec-badge-ng" : "badge-idle"}`;
  }
}

function renderLrDefectRows() {
  const tbody = document.getElementById("lr-defect-tbody");
  if (!tbody) return;
  const optHtml =
    `<option value="">선택 안 함</option>` +
    lrDefectOptions.map((d) => `<option value="${escapeHtml(d.Defect)}">${escapeHtml(d.Defect)} · ${escapeHtml(d.Name)}</option>`).join("");

  tbody.innerHTML = lrDefectRows
    .map(
      (r, idx) => `
      <tr data-idx="${idx}">
        <td style="text-align:center;color:var(--muted);">${idx + 1}</td>
        <td>
          <select class="sheet-cell-select spec-inline-control lr-defect-code" data-idx="${idx}">
            ${optHtml}
          </select>
        </td>
        <td>
          <input type="number" min="0" class="sheet-cell-input mono spec-inline-control lr-defect-qty" data-idx="${idx}"
            value="${escapeHtml(r.Qty)}" style="text-align:right;" />
        </td>
      </tr>`
    )
    .join("");

  tbody.querySelectorAll(".lr-defect-code").forEach((sel) => {
    const idx = Number(sel.dataset.idx);
    if (lrDefectRows[idx]) sel.value = lrDefectRows[idx].Defect || "";
  });
  updateLrDefectTotal();
}

function maybeAppendLrDefectRow() {
  // 현재 모든 행에 불량코드가 선택되고 수량이 0보다 크게 입력되면 새 행 자동 추가
  const allFilled = lrDefectRows.length > 0 && lrDefectRows.every((r) => r.Defect && Number(r.Qty) > 0);
  if (allFilled) {
    lrDefectRows.push({ Defect: "", Qty: 0 });
    renderLrDefectRows();
    const tbody = document.getElementById("lr-defect-tbody");
    const lastTr = tbody?.lastElementChild;
    if (lastTr) lastTr.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

function renderLotSummaryGrid(elementId, lot, extraFields = []) {
  const summaryFields = [
    ["Lot번호", lot.Lot], ["상태", lot.LotStatus], ["관리번호", lot.Management],
    ["제품명", lot.ManagementName], ["PlanID", lot.PlanID], ["공장", `${lot.FactoryName || lot.Factory} (${lot.Factory})`],
    ["라인", `${lot.LineName || lot.Line} (${lot.Line})`], ["현재공정", `${lot.ProcessName} (${lot.Process ?? "-"})`],
    ["공정유형", lot.ProcessType || "-"], ["작업", lot.Work || "-"],
    ["투입수량", lot.InputQty], ["불량수량", lot.DefectQty], ["현재수량", lot.CurrentQty],
    ["시작일시", lot.StartTime || "-"], ["계획일시", lot.PlanTime || "-"],
    ...extraFields,
  ];
  document.getElementById(elementId).innerHTML = summaryFields.map(([label, value]) =>
    `<div class="lot-info-item"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value ?? "-")}</strong></div>`).join("");
}

function renderManagementInfoList(elementId, lot, managementInfo) {
  const managementFields = [
    ["관리번호", managementInfo?.Management || lot.Management], ["기종명", managementInfo?.Name || lot.ManagementName],
    ["라우팅", managementInfo?.RoutingName || managementInfo?.Routing], ["고객사", managementInfo?.Customer],
    ["메모리", managementInfo?.Memory], ["PCB", managementInfo?.PCB], ["렌즈", managementInfo?.Lens],
    ["배터리", managementInfo?.Battery], ["CPU", managementInfo?.CPU], ["화면", managementInfo?.Screen],
    ["LOT 크기", managementInfo?.LotSize],
  ];
  document.getElementById(elementId).innerHTML = managementFields.map(([label, value]) =>
    `<div class="management-info-row"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value ?? "-")}</strong></div>`).join("");
}

function populateEmployeeSelect(selectEl, employees, preferredName = "") {
  selectEl.innerHTML = `<option value="">직원 선택</option>` +
    employees.map((employee) => `<option value="${escapeHtml(employee.Name)}">${escapeHtml(employee.Name)} (${escapeHtml(employee.Employee)})</option>`).join("");
  if (employees.some((employee) => employee.Name === "김정연")) selectEl.value = "김정연";
  const preferred = String(preferredName || "").trim();
  if (preferred) {
    if (!Array.from(selectEl.options).some((option) => option.value === preferred)) {
      selectEl.insertAdjacentHTML("beforeend", `<option value="${escapeHtml(preferred)}">${escapeHtml(preferred)} · 기존 입력 작업자</option>`);
    }
    selectEl.value = preferred;
  }
}

async function prepareLotRunForm(lot, managementInfo, readOnly = false) {
  const { Lot: lotId, Seq: seq, RoutingNo: routingNo, Management: management, Process: processCode, ProcessName: processName, ProcessType: processType, Work: work } = lot;
  const isInspection = String(processType || "").trim() === "검사공정";
  const card = document.getElementById("modal-lot-run-card");
  const specSection = document.getElementById("lr-spec-section");
  const step2Label = document.getElementById("lr-step2-label");

  const reqs = [api.getMachines(lot.Factory, "", lot.Line, processCode || ""), api.getDefects(processCode || undefined), api.getEmployees()];
  if (isInspection) {
    reqs.push(api.getManagementSpecs(management, processCode || undefined));
    reqs.push(api.getSpecResults(lotId, seq));
  }
  const [machines, defects, employees, mgmtSpecs = [], existingResults = []] = await Promise.all(reqs);
  const processResults = await api.getProcessResults(500, lotId);
  const completedWork = String(lot.LotStatus) === "완료" || Number(routingNo) === 99999;
  const lastCompletedMachine = processResults[0]?.Machine || "-";

  document.getElementById("lr-lot").value = lotId;
  document.getElementById("lr-seq").value = seq;
  document.getElementById("lr-routing-no").value = routingNo;
  document.getElementById("lr-process-type").value = processType || "";
  const extraSummary = completedWork ? [["시작설비", lastCompletedMachine]] : [];
  renderLotSummaryGrid("lr-lot-summary", lot, extraSummary);
  renderManagementInfoList("lr-management-info", lot, managementInfo);
  document.getElementById("lr-machine").innerHTML = `<option value="">미사용/공백</option>` +
    machines.map((m) => `<option value="${escapeHtml(m.Machine)}">${escapeHtml(m.Machine)} · ${escapeHtml(m.Name)}</option>`).join("");
  let startedProcessResult = null;
  if (String(work) === "완료") {
    const started = processResults.find((result) => Number(result.Process) === Number(processCode) && String(result.Work) === "시작");
    startedProcessResult = started || null;
    const startingMachine = String(started?.Machine || "").trim();
    if (startingMachine) {
      const machineSelect = document.getElementById("lr-machine");
      if (!Array.from(machineSelect.options).some((option) => option.value === startingMachine)) {
        machineSelect.insertAdjacentHTML("beforeend", `<option value="${escapeHtml(startingMachine)}">${escapeHtml(startingMachine)} · 시작 입력 설비</option>`);
      }
      machineSelect.value = startingMachine;
    }
  }
  populateEmployeeSelect(document.getElementById("lr-user"), employees, startedProcessResult?.EventUser || "");

  lrDefectOptions = defects;
  lrDefectRows = createInitialLrDefectRows();
  renderLrDefectRows();

  lrSpecItems = [];
  lrSpecDirty = false;
  lrSpecSavedOnce = false;

  if (isInspection) {
    card.classList.add("modal-wide");
    specSection.classList.remove("hidden");
    step2Label.classList.remove("hidden");

    const savedMap = new Map(existingResults.map((r) => [Number(r.Spec), r]));
    lrSpecItems = mgmtSpecs.map((s) => {
      const saved = savedMap.get(Number(s.Spec));
      return {
        Spec: s.Spec,
        SpecName: s.SpecName,
        SpecType: s.SpecType,
        COMBO: s.COMBO,
        Value: s.Value,
        Min: s.Min,
        Max: s.Max,
        Result: saved ? saved.Result : "",
        Judgment: saved ? saved.Judgment : "",
      };
    });
    lrSpecSavedOnce = lrSpecItems.length > 0 && lrSpecItems.every((it) => savedMap.has(Number(it.Spec)));
    renderLrSpecTable();
  } else {
    card.classList.remove("modal-wide");
    specSection.classList.add("hidden");
    step2Label.classList.add("hidden");
    document.getElementById("btn-lr-submit").textContent = "실적 처리";
  }

  document.getElementById("lr-machine").disabled = readOnly;
  document.getElementById("lr-user").disabled = readOnly;
  document.getElementById("btn-lr-submit").disabled = readOnly;

}

async function openLotRunModal(lotId, seq, routingNo, management, processCode, processName, processType, work) {
  await openTab("lot-process", {
    customTitle: `실적 처리 · ${lotId}`,
    initialFilters: { _lotProcessContext: { lotId } },
  });
}

async function openLotStopModal(lotId, seq) {
  await openTab("lot-stop", { customTitle: `LOT 중지 · ${lotId}`, initialFilters: { _lotStopContext: { lotId, seq } } });
}

async function loadLotProcessView(context) {
  const lookupInput = document.getElementById("lr-lookup-lot");
  lookupInput.value = context?.lotId || "";
  document.getElementById("lr-process-content").classList.add("hidden");
  document.getElementById("lr-lot").value = "";
  document.getElementById("lr-seq").value = "";
  document.getElementById("lr-routing-no").value = "";
  if (context?.lotId) await lookupLotForProcess();
}

async function lookupLotForProcess() {
  const lotId = document.getElementById("lr-lookup-lot").value.trim();
  if (!lotId) {
    toast("Lot번호를 입력하세요.", "error");
    return;
  }
  try {
    const [lots, managements] = await Promise.all([api.getLots(), api.getManagements("전체")]);
    const lot = lots.find((row) => String(row.Lot).trim().toLowerCase() === lotId.toLowerCase());
    if (!lot) {
      document.getElementById("lr-process-content").classList.add("hidden");
      toast(`Lot번호 ${lotId}를 찾을 수 없습니다.`, "error");
      return;
    }
    const canProcess = ["생성", "진행"].includes(String(lot.LotStatus)) && Number(lot.RoutingNo) !== 99999;
    const management = managements.find((row) => String(row.Management) === String(lot.Management));
    await prepareLotRunForm(lot, management, !canProcess);
    document.getElementById("lr-process-content").classList.remove("hidden");
    if (!canProcess) toast("LOT 조회 완료. 현재 실적 처리 가능한 공정이 없습니다.", "info");
  } catch (err) {
    toast(`LOT 조회 실패: ${err.message}`, "error");
  }
}

function renderLotStopHistory(stops, alarmMap) {
  const countEl = document.getElementById("ls-history-count");
  const tbody = document.getElementById("ls-history-tbody");
  if (countEl) countEl.textContent = `${stops.length}건`;
  if (!tbody) return;
  if (!stops.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="empty-state">중지 / 해제 이력이 없습니다.</td></tr>`;
    return;
  }
  tbody.innerHTML = stops.map((s) => {
    const alarmName = alarmMap.get(String(s.Alarm)) || "";
    const alarmLabel = alarmName ? `${s.Alarm} · ${alarmName}` : (s.Alarm || "-");
    const statusCls = s.Status === "중지" ? "badge-stopped" : "badge-released";
    const stopTime = s.StopTime ? String(s.StopTime).replace("T", " ").slice(0, 19) : "-";
    return `
      <tr>
        <td class="mono">${escapeHtml(s.StopID)}</td>
        <td class="mono">${escapeHtml(s.Seq)}</td>
        <td>${escapeHtml(alarmLabel)}</td>
        <td><span class="badge ${statusCls}">${escapeHtml(s.Status || "-")}</span></td>
        <td>${escapeHtml(s.StopReason || "-")}</td>
        <td>${escapeHtml(s.StopWorker || "-")}</td>
        <td class="mono">${escapeHtml(stopTime)}</td>
        <td>${escapeHtml(s.ReleaseReason || "-")}</td>
        <td>${escapeHtml(s.ReleaseWorker || "-")}</td>
      </tr>`;
  }).join("");
}

async function prepareLotStopForm(lot, managementInfo, stops) {
  const [alarms, employees] = await Promise.all([api.getAlarms(), api.getEmployees()]);
  const alarmMap = new Map(alarms.map((a) => [String(a.Alarm), a.Name]));
  const canStop = ["생성", "진행"].includes(String(lot.LotStatus)) && Number(lot.RoutingNo) !== 99999;
  const isStopped = String(lot.LotStatus) === "중지";
  const activeStopId = lot.ActiveStopID || stops.find((s) => s.Status === "중지")?.StopID || "";

  document.getElementById("ls-lot").value = lot.Lot;
  document.getElementById("ls-seq").value = lot.Seq;
  document.getElementById("ls-active-stop-id").value = isStopped ? String(activeStopId) : "";

  const extraSummary = isStopped && activeStopId ? [["활성 StopID", activeStopId]] : [];
  renderLotSummaryGrid("ls-lot-summary", lot, extraSummary);
  renderManagementInfoList("ls-management-info", lot, managementInfo);

  const alarmSelect = document.getElementById("ls-alarm");
  const userSelect = document.getElementById("ls-user");
  const reasonInput = document.getElementById("ls-reason");
  const stopTimeField = document.getElementById("ls-stop-time-field");
  const stopTimeInput = document.getElementById("ls-stop-time");
  const stopPanelTitle = document.getElementById("ls-stop-panel-title");
  const stopStateBadge = document.getElementById("ls-stop-state-badge");
  const userLabel = document.getElementById("ls-user-label");
  const noticeBox = document.getElementById("ls-status-notice");
  const noticeTitle = document.getElementById("ls-notice-title");
  const noticeBadge = document.getElementById("ls-notice-badge");
  const noticeHint = document.getElementById("ls-notice-hint");
  const releasePanel = document.getElementById("ls-release-panel");
  const releaseStopBadge = document.getElementById("ls-release-stop-badge");
  const releaseUserSelect = document.getElementById("ls-release-user");
  const releaseReasonInput = document.getElementById("ls-release-reason");
  const submitBtn = document.getElementById("btn-ls-submit");
  const releaseBtn = document.getElementById("btn-ls-release");

  alarmSelect.innerHTML =
    `<option value="">알람 선택</option>` +
    alarms.map((a) => `<option value="${escapeHtml(a.Alarm)}">${escapeHtml(a.Alarm)} · ${escapeHtml(a.Name)}</option>`).join("");

  if (isStopped && activeStopId) {
    const activeRow =
      stops.find((s) => Number(s.StopID) === Number(activeStopId)) ||
      stops.find((s) => s.Status === "중지");

    // 중지 당시 내용을 그대로 표시 (읽기 전용)
    stopPanelTitle.textContent = "중지 정보 (조회)";
    stopStateBadge.textContent = "중지됨";
    stopStateBadge.className = "badge badge-stopped";
    stopStateBadge.classList.remove("hidden");
    userLabel.textContent = "중지 작업자";

    const stoppedAlarm = String(activeRow?.Alarm || "").trim();
    if (stoppedAlarm) {
      if (!Array.from(alarmSelect.options).some((opt) => opt.value === stoppedAlarm)) {
        alarmSelect.insertAdjacentHTML("beforeend", `<option value="${escapeHtml(stoppedAlarm)}">${escapeHtml(stoppedAlarm)}</option>`);
      }
      alarmSelect.value = stoppedAlarm;
    }
    populateEmployeeSelect(userSelect, employees, activeRow?.StopWorker || "");
    if (!activeRow?.StopWorker) userSelect.value = "";
    reasonInput.value = activeRow?.StopReason || "";
    stopTimeInput.value = activeRow?.StopTime ? String(activeRow.StopTime).replace("T", " ").slice(0, 19) : "-";
    stopTimeField.classList.remove("hidden");

    noticeBox.classList.remove("hidden", "is-info");
    noticeTitle.textContent = `현재 중지 중인 LOT입니다. (StopID: ${activeStopId})`;
    noticeBadge.textContent = "중지";
    noticeBadge.className = "badge badge-stopped";
    noticeHint.textContent = "아래는 등록된 중지 내용입니다. 조치 완료 후 하단 [해제 정보 입력]을 작성하고 [중지 해제]를 눌러주세요.";

    // 하단 해제 정보 입력 영역 활성화
    releasePanel.classList.remove("hidden");
    releaseStopBadge.textContent = `StopID ${activeStopId}`;
    populateEmployeeSelect(releaseUserSelect, employees);
    releaseReasonInput.value = "";

    alarmSelect.disabled = true;
    userSelect.disabled = true;
    reasonInput.disabled = true;
    submitBtn.classList.add("hidden");
    submitBtn.disabled = true;
    releaseBtn.classList.remove("hidden");
    releaseBtn.disabled = false;
  } else if (!canStop) {
    stopPanelTitle.textContent = "중지 정보 입력";
    stopStateBadge.classList.add("hidden");
    userLabel.textContent = "작업자 *";
    populateEmployeeSelect(userSelect, employees);
    reasonInput.value = "";
    stopTimeField.classList.add("hidden");
    stopTimeInput.value = "";

    noticeBox.classList.remove("hidden");
    noticeBox.classList.add("is-info");
    noticeTitle.textContent = "중지 처리가 불가능한 LOT 상태입니다.";
    noticeBadge.textContent = lot.LotStatus || "-";
    noticeBadge.className = "badge badge-idle";
    noticeHint.textContent = "생성 또는 진행 상태의 미완료 LOT만 중지할 수 있습니다.";

    releasePanel.classList.add("hidden");
    alarmSelect.disabled = true;
    userSelect.disabled = true;
    reasonInput.disabled = true;
    submitBtn.classList.remove("hidden");
    submitBtn.disabled = true;
    releaseBtn.classList.add("hidden");
    releaseBtn.disabled = true;
  } else {
    stopPanelTitle.textContent = "중지 정보 입력";
    stopStateBadge.classList.add("hidden");
    userLabel.textContent = "작업자 *";
    if (alarms.length > 0) alarmSelect.value = alarms[0].Alarm;
    populateEmployeeSelect(userSelect, employees);
    reasonInput.value = "";
    stopTimeField.classList.add("hidden");
    stopTimeInput.value = "";

    noticeBox.classList.add("hidden");
    noticeBox.classList.remove("is-info");
    releasePanel.classList.add("hidden");

    alarmSelect.disabled = false;
    userSelect.disabled = false;
    reasonInput.disabled = false;
    submitBtn.classList.remove("hidden");
    submitBtn.disabled = false;
    releaseBtn.classList.add("hidden");
    releaseBtn.disabled = true;
  }
  renderLotStopHistory(stops, alarmMap);
}

async function loadLotStopView(context) {
  const lookupInput = document.getElementById("ls-lookup-lot");
  lookupInput.value = context?.lotId || "";
  document.getElementById("ls-stop-content").classList.add("hidden");
  document.getElementById("ls-lot").value = "";
  document.getElementById("ls-seq").value = "";
  document.getElementById("ls-active-stop-id").value = "";
  if (context?.lotId) await lookupLotForStop();
}

async function lookupLotForStop() {
  const lotId = document.getElementById("ls-lookup-lot").value.trim();
  if (!lotId) {
    toast("Lot번호를 입력하세요.", "error");
    return;
  }
  try {
    const [lots, managements, stops] = await Promise.all([
      api.getLots(),
      api.getManagements("전체"),
      api.getLotStops(lotId),
    ]);
    const lot = lots.find((row) => String(row.Lot).trim().toLowerCase() === lotId.toLowerCase());
    if (!lot) {
      document.getElementById("ls-stop-content").classList.add("hidden");
      toast(`Lot번호 ${lotId}를 찾을 수 없습니다.`, "error");
      return;
    }
    const management = managements.find((row) => String(row.Management) === String(lot.Management));
    await prepareLotStopForm(lot, management, stops);
    document.getElementById("ls-stop-content").classList.remove("hidden");
    const canStop = ["생성", "진행"].includes(String(lot.LotStatus)) && Number(lot.RoutingNo) !== 99999;
    if (String(lot.LotStatus) === "중지") {
      toast("현재 중지 중인 LOT입니다. 아래 [중지 해제]로 해제할 수 있습니다.", "info");
    } else if (!canStop) {
      toast("LOT 조회 완료. 현재 중지 처리 가능한 상태가 아닙니다.", "info");
    }
  } catch (err) {
    toast(`LOT 조회 실패: ${err.message}`, "error");
  }
}

async function releaseLotFromView() {
  const stopId = Number(document.getElementById("ls-active-stop-id").value);
  const lotId = document.getElementById("ls-lot").value;
  const reason = document.getElementById("ls-release-reason").value.trim();
  const user = document.getElementById("ls-release-user").value.trim();
  if (!stopId) {
    toast("해제할 중지 이력이 없습니다.", "error");
    return;
  }
  if (!user) {
    toast("해제 작업자를 선택하세요.", "error");
    return;
  }
  if (!reason) {
    toast("해제 사유를 입력하세요.", "error");
    return;
  }
  try {
    const res = await api.releaseLot({ StopID: stopId, ReleaseReason: reason, EventUser: user });
    toast(res.message || `${lotId} 중지가 해제되었습니다.`, "success");
    await lookupLotForStop();
  } catch (err) {
    toast(err.message, "error");
  }
}

function openMachineStopModal(machineCode, name) {
  document.getElementById("ms-machine").value = machineCode;
  document.getElementById("ms-label").value = `${machineCode} · ${name}`;
  openModal("modal-machine-stop");
}

function bindSidebarResize() {
  const resizer = document.getElementById("sidebar-resizer");
  if (!resizer) return;
  const minWidth = 190;
  const maxWidth = 520;
  let currentWidth = 248;
  const applyWidth = (width) => {
    currentWidth = Math.max(minWidth, Math.min(maxWidth, Math.round(width)));
    document.documentElement.style.setProperty("--sidebar-width", `${currentWidth}px`);
    resizer.setAttribute("aria-valuenow", String(currentWidth));
  };

  try {
    const savedWidth = Number(localStorage.getItem("mes-sidebar-width"));
    if (Number.isFinite(savedWidth) && savedWidth > 0) applyWidth(savedWidth);
    else applyWidth(currentWidth);
  } catch (_) {
    applyWidth(currentWidth);
  }

  resizer.addEventListener("pointerdown", (event) => {
    if (window.matchMedia("(max-width: 780px)").matches) return;
    event.preventDefault();
    resizer.setPointerCapture(event.pointerId);
    document.body.classList.add("sidebar-resizing");
  });
  resizer.addEventListener("pointermove", (event) => {
    if (!resizer.hasPointerCapture(event.pointerId)) return;
    applyWidth(event.clientX);
  });
  const finishResize = (event) => {
    if (resizer.hasPointerCapture(event.pointerId)) resizer.releasePointerCapture(event.pointerId);
    document.body.classList.remove("sidebar-resizing");
    try { localStorage.setItem("mes-sidebar-width", String(currentWidth)); } catch (_) { /* Keep current width for this session. */ }
  };
  resizer.addEventListener("pointerup", finishResize);
  resizer.addEventListener("pointercancel", finishResize);
  resizer.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const step = event.shiftKey ? 30 : 10;
    if (event.key === "ArrowLeft") applyWidth(currentWidth - step);
    if (event.key === "ArrowRight") applyWidth(currentWidth + step);
    if (event.key === "Home") applyWidth(minWidth);
    if (event.key === "End") applyWidth(maxWidth);
    try { localStorage.setItem("mes-sidebar-width", String(currentWidth)); } catch (_) { /* Keep current width for this session. */ }
  });
}

function bindSidebarToggle() {
  const shell = document.querySelector(".app-shell");
  const button = document.getElementById("btn-sidebar-toggle");
  if (!shell || !button) return;
  const applyHidden = (hidden) => {
    const label = hidden ? "메뉴 보이기" : "메뉴 숨기기";
    shell.classList.toggle("sidebar-hidden", hidden);
    button.setAttribute("aria-expanded", String(!hidden));
    button.setAttribute("aria-label", label);
    button.title = label;
  };

  try {
    applyHidden(localStorage.getItem("mes-sidebar-hidden") === "true");
  } catch (_) {
    applyHidden(false);
  }

  button.addEventListener("click", () => {
    const hidden = !shell.classList.contains("sidebar-hidden");
    applyHidden(hidden);
    try { localStorage.setItem("mes-sidebar-hidden", String(hidden)); } catch (_) { /* Keep current state for this session. */ }
  });
}

function bindThemeToggle() {
  const root = document.documentElement;
  const button = document.getElementById("btn-theme-toggle");
  if (!button) return;
  const updateLabel = () => {
    const label = root.dataset.theme === "dark" ? "라이트 테마로 전환" : "다크 테마로 전환";
    button.setAttribute("aria-label", label);
    button.title = label;
  };
  updateLabel();
  button.addEventListener("click", () => {
    if (root.dataset.theme === "dark") delete root.dataset.theme;
    else root.dataset.theme = "dark";
    updateLabel();
    try { localStorage.setItem("mes-theme", root.dataset.theme || "light"); } catch (_) { /* Keep current theme for this session. */ }

    // Mermaid SVG에는 색상이 고정되므로 이미 그린 다이어그램은 새 테마로 다시 그린다.
    mermaidReady = false;
    if (erdData) renderErdDiagram();
    if (routingFlowRows) renderRoutingProcessDiagram(routingFlowRows);
    if (bomFlowRows) renderBomFlowDiagram(bomFlowRows);
  });
}

/* ---------- 시스템: 자동 생산 처리 ---------- */
const AUTO_PRODUCTION_POLL_MS = 5000;
const AUTO_STATE_BADGES = { 진행중: "badge-run", 처리예정: "badge-idle", 대기: "badge-completed", 설비대기: "badge-pm", 오류: "badge-down" };
let autoProductionRunning = false;
let autoProductionTargets = 0;

const AUTO_SETTING_INPUTS = {
  MinMinutes: "ap-min",
  MaxMinutes: "ap-max",
  DefectRate: "ap-defect",
  FailureMinMinutes: "ap-fail-min",
  FailureMaxMinutes: "ap-fail-max",
  RepairMinMinutes: "ap-repair-min",
  RepairMaxMinutes: "ap-repair-max",
};

function syncAutoFailureInputs() {
  const enabled = document.getElementById("ap-fail-enabled").checked;
  ["ap-fail-min", "ap-fail-max", "ap-repair-min", "ap-repair-max"].forEach((id) => {
    document.getElementById(id).disabled = !enabled;
  });
}

async function loadAutoProduction() {
  const data = await api.getAutoProduction();
  Object.entries(AUTO_SETTING_INPUTS).forEach(([key, id]) => { document.getElementById(id).value = data.Settings[key]; });
  document.getElementById("ap-fail-enabled").checked = data.Settings.FailureEnabled;
  syncAutoFailureInputs();
  renderAutoProduction(data);
}

function renderAutoProduction(data) {
  const text = (id, value) => { document.getElementById(id).textContent = value; };
  autoProductionRunning = data.Running;
  autoProductionTargets = data.Targets.length;
  text("ap-kpi-state", data.Running ? "실행 중" : "중지");
  document.getElementById("ap-kpi-state").classList.toggle("success", data.Running);
  text("ap-kpi-setting", data.Running
    ? `${fmtDateTime(data.StartedAt)} 시작 · ${data.Settings.MinMinutes}~${data.Settings.MaxMinutes}분 · 불량율 ${data.Settings.DefectRate}%`
    : "시작 버튼을 누르면 실행됩니다.");
  text("ap-kpi-targets", data.Targets.length.toLocaleString());
  text("ap-kpi-processed", data.ProcessedCount.toLocaleString());
  text("ap-kpi-defect", `시작 이후 누계 · 불량 ${data.DefectQty.toLocaleString()}개`);
  text("ap-failure-hint", [
    data.NextFailureSeconds === null ? "" : `다음 고장까지 ${formatDuration(data.NextFailureSeconds)}`,
    `시작 이후 고장 ${data.FailureCount.toLocaleString()}회`,
    "전체 이력은 설비 중지 조회에서 확인",
  ].filter(Boolean).join(" · "));
  text("ap-kpi-completed", data.CompletedLots.toLocaleString());
  text("btn-ap-start", data.Running ? "설정 적용" : "시작");
  document.getElementById("btn-ap-stop").disabled = !data.Running;
  const errorEl = document.getElementById("ap-error");
  errorEl.classList.toggle("hidden", !data.LastError);
  errorEl.textContent = `자동 처리 중 오류가 발생해 다시 시도하고 있습니다: ${data.LastError}`;

  document.getElementById("ap-target-tbody").innerHTML = data.Targets.length
    ? data.Targets.map((t) => `
        <tr>
          <td class="mono">${escapeHtml(t.Lot)}</td>
          <td class="mono">${escapeHtml(t.Management)}</td>
          <td class="dr-num">${Number(t.CurrentQty).toLocaleString()}</td>
          <td>${escapeHtml(t.ProcessName)} (${escapeHtml(t.Work)})</td>
          <td class="mono">${escapeHtml(t.Machine || "-")}</td>
          <td><span class="badge ${AUTO_STATE_BADGES[t.State] || "badge-idle"}">${escapeHtml(t.State)}</span></td>
          <td class="mono">${fmtDateTime(t.PrevProcessTime)}</td>
          <td class="mono">${fmtDateTime(t.DueTime)}</td>
          <td class="dr-num">${t.RemainSeconds === null ? "-" : formatDuration(t.RemainSeconds)}</td>
          <td class="cell-wrap">${escapeHtml(t.Message || "-")}</td>
        </tr>`).join("")
    : `<tr><td colspan="10" class="empty-state">처리할 LOT(생성·진행 상태)가 없습니다.</td></tr>`;

  document.getElementById("ap-failure-tbody").innerHTML = data.Failures.length
    ? data.Failures.map((f) => `
        <tr>
          <td>${escapeHtml(f.MachineName)} <span class="mono">(${escapeHtml(f.Machine)})</span></td>
          <td>${escapeHtml(f.StopReason)}</td>
          <td class="mono">${fmtDateTime(f.StopTime)}</td>
          <td class="mono">${fmtDateTime(f.DueTime)}</td>
          <td class="dr-num">${f.RemainSeconds === null ? "-" : formatDuration(f.RemainSeconds)}</td>
        </tr>`).join("")
    : `<tr><td colspan="5" class="empty-state">자동으로 고장 난 설비가 없습니다.</td></tr>`;

  document.getElementById("ap-history-tbody").innerHTML = data.History.length
    ? data.History.map((h) => `
        <tr>
          <td class="mono">${fmtDateTime(h.Time)}</td>
          <td class="mono">${escapeHtml(h.Lot)}</td>
          <td>${h.Seq}</td>
          <td>${escapeHtml(h.ProcessName)} (${escapeHtml(h.Work)})</td>
          <td class="mono">${escapeHtml(h.Machine || "-")}</td>
          <td class="dr-num">${h.ElapsedSeconds === null ? "-" : formatDuration(h.ElapsedSeconds)}</td>
          <td class="dr-num"${h.DefectQty ? ' style="color:var(--danger-text)"' : ""}>${h.DefectQty === null ? "-" : h.DefectQty.toLocaleString()}</td>
          <td><span class="badge ${h.Ok ? "badge-run" : "badge-down"}">${h.Ok ? "성공" : "실패"}</span></td>
          <td class="cell-wrap">${escapeHtml(h.Message || "-")}</td>
        </tr>`).join("")
    : `<tr><td colspan="9" class="empty-state">자동 처리 이력이 없습니다.</td></tr>`;
}

function bindAutoProductionEvents() {
  document.getElementById("ap-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const settings = { FailureEnabled: document.getElementById("ap-fail-enabled").checked };
    Object.entries(AUTO_SETTING_INPUTS).forEach(([key, id]) => { settings[key] = Number(document.getElementById(id).value); });
    const reversed = [["시작~완료", ""], ["고장 간격", "Failure"], ["복구 시간", "Repair"]]
      .find(([, prefix]) => settings[`${prefix}MinMinutes`] > settings[`${prefix}MaxMinutes`]);
    if (reversed) {
      toast(`${reversed[0]}의 최소 시간은 최대 시간보다 클 수 없습니다.`, "error");
      return;
    }
    if (!autoProductionRunning && !window.confirm(
      `생성·진행 상태의 모든 LOT(현재 ${autoProductionTargets}건, 이후 투입분 포함)에 공정실적이 자동으로 저장됩니다.` +
      `\n불량율 ${settings.DefectRate}%${settings.FailureEnabled ? ", 임의의 설비에 고장도 발생합니다." : ", 설비 고장은 발생하지 않습니다."}\n시작할까요?`)) return;
    try {
      const res = await api.startAutoProduction(settings);
      toast(res.message, "success");
      await loadAutoProduction();
    } catch (err) { toast(err.message, "error"); }
  });
  document.getElementById("ap-fail-enabled").addEventListener("change", syncAutoFailureInputs);
  document.getElementById("btn-ap-stop").addEventListener("click", async () => {
    try {
      const res = await api.stopAutoProduction();
      toast(res.message, "success");
      await loadAutoProduction();
    } catch (err) { toast(err.message, "error"); }
  });

  let polling = false;
  setInterval(async () => {
    if (polling || currentView !== "auto-production" || document.hidden || !autoProductionRunning) return;
    polling = true;
    try {
      renderAutoProduction(await api.getAutoProduction(true));
    } catch (_) {
      // 오류는 api.request가 로그에 남기며, 다음 주기에 다시 조회한다.
    } finally {
      polling = false;
    }
  }, AUTO_PRODUCTION_POLL_MS);
}

/* ---------- 이벤트 바인딩 ---------- */
function bindEvents() {
  const content = document.querySelector(".content");
  ["view-lot-process", "view-lot-stop"].forEach((id) => {
    const view = document.getElementById(id);
    if (view && content) content.appendChild(view);
  });
  bindSidebarResize();
  bindSidebarToggle();
  bindThemeToggle();
  bindDefectRateEvents();
  bindMachineStopEvents();
  bindAutoProductionEvents();
  try {
    const savedCollapsedGroups = localStorage.getItem("mes-sidebar-collapsed");
    const collapsedGroups = savedCollapsedGroups === null
      ? ["master-data"]
      : JSON.parse(savedCollapsedGroups);
    if (Array.isArray(collapsedGroups)) {
      document.querySelectorAll(".nav-group").forEach((group) => {
        const collapsed = collapsedGroups.includes(group.dataset.group);
        group.classList.toggle("collapsed", collapsed);
        group.querySelector(".nav-group-toggle")?.setAttribute("aria-expanded", collapsed ? "false" : "true");
      });
    }
  } catch (_) {
    // Navigation remains usable when browser storage is unavailable.
  }

  document.getElementById("lc-plan-select").addEventListener("change", renderLotCreationPlanInfo);
  document.getElementById("lc-factory").addEventListener("change", async () => {
    try {
      await updateLotCreateLines(lotCreationLines);
    } catch (err) {
      toast(`라인 목록 조회 실패: ${err.message}`, "error");
    }
  });
  document.getElementById("lc-line").addEventListener("change", () => updateLotCreateLines(lotCreationLines));

  document.querySelectorAll(".nav-group-toggle").forEach((toggle) => {
    toggle.addEventListener("click", () => {
      const group = toggle.closest(".nav-group");
      if (!group) return;
      const collapsed = group.classList.toggle("collapsed");
      toggle.setAttribute("aria-expanded", collapsed ? "false" : "true");
      try {
        const collapsedGroups = Array.from(document.querySelectorAll(".nav-group.collapsed"), (item) => item.dataset.group);
        localStorage.setItem("mes-sidebar-collapsed", JSON.stringify(collapsedGroups));
      } catch (_) {
        // The expanded state still works for this session.
      }
    });
  });
  document.querySelectorAll(".nav-item").forEach((btn) => btn.addEventListener("click", () => switchView(btn.dataset.view)));
  document.querySelectorAll("[data-goto]").forEach((btn) => btn.addEventListener("click", () => switchView(btn.dataset.goto)));
  document.querySelectorAll("[data-close]").forEach((btn) => btn.addEventListener("click", () => closeModal(btn.dataset.close)));

  document.getElementById("tab-list").addEventListener("click", (e) => {
    const closeBtn = e.target.closest("[data-close-tab]");
    if (closeBtn) {
      e.stopPropagation();
      closeTab(closeBtn.dataset.closeTab);
      return;
    }
    const tabEl = e.target.closest("[data-tab-id]");
    if (tabEl) activateTab(tabEl.dataset.tabId);
  });
  document.getElementById("btn-close-all-tabs").addEventListener("click", closeAllTabs);

  document.getElementById("btn-refresh").addEventListener("click", () => refreshCurrentView());
  document.getElementById("btn-erd-refresh").addEventListener("click", loadErd);
  document.getElementById("erd-search").addEventListener("input", renderErdDiagram);
  document.getElementById("btn-erd-zoom-out").addEventListener("click", () => setErdZoom(erdZoom * 1.1));
  document.getElementById("btn-erd-zoom-reset").addEventListener("click", () => setErdZoom(1));
  document.getElementById("btn-erd-zoom-in").addEventListener("click", () => setErdZoom(erdZoom / 1.1));
  document.getElementById("btn-erd-fields-toggle").addEventListener("click", async (event) => {
    erdFieldsExpanded = !erdFieldsExpanded;
    event.currentTarget.textContent = erdFieldsExpanded ? "필드 접기" : "필드 펼치기";
    event.currentTarget.setAttribute("aria-expanded", String(erdFieldsExpanded));
    await renderErdDiagram();
  });
  document.getElementById("erd-diagram").addEventListener("wheel", (event) => {
    event.preventDefault();
    setErdZoom(erdZoom * Math.exp(event.deltaY * 0.001));
  }, { passive: false });
  const erdViewport = document.querySelector(".erd-diagram-viewport");
  let pan = null;
  erdViewport.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    pan = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: erdViewport.scrollLeft,
      top: erdViewport.scrollTop,
    };
    erdViewport.classList.add("is-panning");
    erdViewport.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  erdViewport.addEventListener("pointermove", (event) => {
    if (!pan || pan.pointerId !== event.pointerId) return;
    erdViewport.scrollLeft = pan.left - (event.clientX - pan.x);
    erdViewport.scrollTop = pan.top - (event.clientY - pan.y);
  });
  const stopErdPan = (event) => {
    if (!pan || pan.pointerId !== event.pointerId) return;
    pan = null;
    erdViewport.classList.remove("is-panning");
    if (erdViewport.hasPointerCapture(event.pointerId)) erdViewport.releasePointerCapture(event.pointerId);
  };
  erdViewport.addEventListener("pointerup", stopErdPan);
  erdViewport.addEventListener("pointercancel", stopErdPan);
  document.getElementById("btn-open-plan-modal").addEventListener("click", openPlanModal);
  document.getElementById("btn-lot-creation-refresh").addEventListener("click", loadLotCreationView);
  document.getElementById("btn-process-results-refresh").addEventListener("click", loadProcessResultHistory);
  document.getElementById("btn-lr-lookup").addEventListener("click", lookupLotForProcess);
  document.getElementById("lr-lookup-lot").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      lookupLotForProcess();
    }
  });
  document.getElementById("btn-ls-lookup").addEventListener("click", lookupLotForStop);
  document.getElementById("ls-lookup-lot").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      lookupLotForStop();
    }
  });
  document.getElementById("btn-ls-release").addEventListener("click", releaseLotFromView);
  document.getElementById("lot-factory-filter").addEventListener("change", loadLots);
  document.getElementById("lot-line-filter").addEventListener("change", loadLots);
  document.getElementById("lot-status-filter").addEventListener("change", loadLots);
  document.getElementById("btn-lot-search").addEventListener("click", loadLots);
  document.getElementById("machine-factory-filter").addEventListener("change", async (event) => {
    await syncMachineLineOptions(event.target.value);
    await loadMachines();
  });
  document.getElementById("machine-line-filter").addEventListener("change", loadMachines);
  document.getElementById("machine-status-filter").addEventListener("change", loadMachines);

  // 창고별 자재재고 / 자재이동 / 관리번호별 BOM 이벤트 바인딩
  inventorySheet.bind();
  materialSheet.bind();
  warehouseSheet.bind();
  machineSheet.bind();
  ["mcm-factory", "mcm-line", "mcm-process"].forEach((id) =>
    document.getElementById(id).addEventListener("change", () =>
      machineSheet.load().catch((err) => toast(`조회 오류: ${err.message}`, "error"))));
  bindMaterialReceiptEvents();
  document.getElementById("mm-from-wh").addEventListener("change", loadMaterialMoveView);
  document.getElementById("mm-to-wh").addEventListener("change", loadMaterialMoveView);
  document.getElementById("mm-mgmt").addEventListener("change", loadMaterialMoveView);
  document.getElementById("btn-mm-search").addEventListener("click", loadMaterialMoveView);
  document.getElementById("btn-mm-history-refresh").addEventListener("click", loadMaterialMoveHistoryView);
  document.getElementById("btn-mm-apply-sets").addEventListener("click", applyMaterialMoveSets);
  document.getElementById("btn-mm-save").addEventListener("click", saveMaterialMoves);
  document.getElementById("mm-sheet-tbody").addEventListener("input", (e) => {
    if (!e.target.classList.contains("mm-qty-input")) return;
    const idx = Number(e.target.dataset.idx);
    if (Number.isNaN(idx) || !mmRows[idx]) return;
    const moveQty = Math.max(0, Number(e.target.value) || 0);
    const fromQty = Number(mmRows[idx].FromQty) || 0;
    mmRows[idx].MoveQty = moveQty;
    const tr = e.target.closest("tr");
    if (tr) {
      const hasQty = moveQty > 0;
      const isShort = hasQty && moveQty > fromQty;
      tr.classList.toggle("row-new", hasQty && !isShort);
      tr.classList.toggle("row-error", isShort);
      const td = e.target.closest("td");
      if (td) {
        let errEl = td.querySelector(".mm-error-text");
        if (isShort) {
          if (!errEl) {
            errEl = document.createElement("span");
            errEl.className = "mm-error-text";
            td.appendChild(errEl);
          }
          errEl.textContent = `재고 부족 (${fromQty.toLocaleString()} < ${moveQty.toLocaleString()})`;
        } else if (errEl) {
          errEl.remove();
        }
      }
    }
  });
  // 기종별 사양입력 (dbo.ManagementSpec) 이벤트 바인딩
  document.getElementById("mspec-mgmt-select").addEventListener("change", () => loadManagementSpecView());
  document.getElementById("btn-mspec-search").addEventListener("click", () => loadManagementSpecView());
  document.getElementById("btn-mspec-add").addEventListener("click", addMspecRow);
  document.getElementById("btn-mspec-delete").addEventListener("click", deleteSelectedMspecs);
  document.getElementById("btn-mspec-save").addEventListener("click", saveMspecSheet);
  document.getElementById("btn-mspec-link-mgmt").addEventListener("click", async () => {
    const mgmt = document.getElementById("mspec-mgmt-select").value;
    if (!mgmt) { toast("기종을 선택하세요.", "error"); return; }
    await openTab("managements", {
      initialFilters: { "mgmt-code-filter": mgmt },
      customTitle: `기종 · ${mgmt}`,
      logKey: `Management=${mgmt}`,
    });
  });
  document.getElementById("btn-mspec-link-bom").addEventListener("click", async () => {
    const mgmt = document.getElementById("mspec-mgmt-select").value;
    if (!mgmt) { toast("기종을 선택하세요.", "error"); return; }
    await openTab("bom", {
      initialFilters: { "bom-mgmt-filter": mgmt },
      customTitle: `BOM · ${mgmt}`,
      logKey: `Management=${mgmt}`,
    });
  });
  document.getElementById("mspec-check-all").addEventListener("change", (e) => {
    const checked = e.target.checked;
    mspecRows.forEach((r) => { r._checked = checked; });
    renderMspecTable();
  });
  const mspecTbody = document.getElementById("mspec-sheet-tbody");
  mspecTbody.addEventListener("change", (e) => {
    const idx = Number(e.target.dataset.idx);
    if (Number.isNaN(idx) || !mspecRows[idx]) return;
    if (e.target.classList.contains("mspec-row-check")) {
      mspecRows[idx]._checked = e.target.checked;
      const tr = e.target.closest("tr");
      if (tr) tr.classList.toggle("row-selected", e.target.checked);
      document.getElementById("mspec-check-all").checked =
        mspecRows.length > 0 && mspecRows.every((r) => r._checked);
      return;
    }
    const field = e.target.dataset.field;
    if (!field) return;
    if (field === "Process") {
      mspecRows[idx].Process = Number(e.target.value);
      const pMeta = mspecProcessOptions.find((p) => Number(p.Process) === Number(e.target.value));
      mspecRows[idx].ProcName = pMeta?.Name || "";
    } else if (field === "Spec") {
      mspecRows[idx].Spec = Number(e.target.value);
      const sMeta = mspecSpecOptions.find((s) => Number(s.Spec) === Number(e.target.value));
      mspecRows[idx].SpecName = sMeta?.Name || "";
      mspecRows[idx].SpecType = sMeta?.Type || "";
      mspecRows[idx].COMBO = sMeta?.COMBO || "없음";
      mspecRows[idx].Value = "";
    } else if (field === "Min" || field === "Max") {
      mspecRows[idx][field] = Number(e.target.value) || 0;
    } else {
      mspecRows[idx][field] = e.target.value;
    }
    if (!mspecRows[idx]._isNew) mspecRows[idx]._dirty = true;
    if (field === "Value" || field === "Spec") {
      syncMspecInfoPreview(mspecRows[idx]);
    }
    renderMspecTable();
  });
  mspecTbody.addEventListener("input", (e) => {
    const idx = Number(e.target.dataset.idx);
    const field = e.target.dataset.field;
    if (Number.isNaN(idx) || !field || !mspecRows[idx]) return;
    mspecRows[idx][field] = (field === "Min" || field === "Max") ? (Number(e.target.value) || 0) : e.target.value;
    if (field === "Value") {
      syncMspecInfoPreview(mspecRows[idx]);
    }
    if (!mspecRows[idx]._isNew && !mspecRows[idx]._dirty) {
      mspecRows[idx]._dirty = true;
      const tr = e.target.closest("tr");
      if (tr) tr.classList.add("row-dirty");
    }
  });

  bomSheet.bind();

  // 공장 관리 (dbo.Factory 스프레드시트) 이벤트
  document.getElementById("btn-factory-search").addEventListener("click", loadFactorySheet);
  document.getElementById("btn-factory-add").addEventListener("click", addFactoryRow);
  document.getElementById("btn-factory-save").addEventListener("click", saveFactorySheet);
  document.getElementById("btn-factory-delete").addEventListener("click", deleteSelectedFactories);
  document.getElementById("btn-factory-upload").addEventListener("click", () => {
    document.getElementById("factory-excel-input").click();
  });
  document.getElementById("factory-excel-input").addEventListener("change", handleFactoryExcelUpload);
  document.getElementById("factory-check-all").addEventListener("change", (e) => {
    const checked = e.target.checked;
    factorySheetRows.forEach((r) => { r._checked = checked; });
    renderFactorySheet();
  });
  document.getElementById("factory-sheet-tbody").addEventListener("change", (e) => {
    const idx = Number(e.target.dataset.idx);
    if (Number.isNaN(idx) || !factorySheetRows[idx]) return;
    if (e.target.classList.contains("factory-row-check")) {
      factorySheetRows[idx]._checked = e.target.checked;
      const tr = e.target.closest("tr");
      if (tr) tr.classList.toggle("row-selected", e.target.checked);
      document.getElementById("factory-check-all").checked =
        factorySheetRows.length > 0 && factorySheetRows.every((r) => r._checked);
      return;
    }
    const field = e.target.dataset.field;
    if (field) {
      factorySheetRows[idx][field] = field === "Factory" ? Number(e.target.value) : e.target.value;
      if (!factorySheetRows[idx]._isNew) factorySheetRows[idx]._dirty = true;
      renderFactorySheet();
    }
  });
  document.getElementById("factory-sheet-tbody").addEventListener("input", (e) => {
    const idx = Number(e.target.dataset.idx);
    const field = e.target.dataset.field;
    if (!Number.isNaN(idx) && field && factorySheetRows[idx]) {
      factorySheetRows[idx][field] = field === "Factory" ? Number(e.target.value) : e.target.value;
      if (!factorySheetRows[idx]._isNew && !factorySheetRows[idx]._dirty) {
        factorySheetRows[idx]._dirty = true;
        const tr = e.target.closest("tr");
        if (tr) tr.classList.add("row-dirty");
      }
    }
  });

  // 공정 관리 (dbo.Process 스프레드시트) 이벤트
  document.getElementById("proc-type-filter").addEventListener("change", loadProcessSheet);
  document.getElementById("btn-proc-search").addEventListener("click", loadProcessSheet);
  document.getElementById("btn-proc-add").addEventListener("click", addProcessRow);
  document.getElementById("btn-proc-save").addEventListener("click", saveProcessSheet);
  document.getElementById("btn-proc-delete").addEventListener("click", deleteSelectedProcesses);
  document.getElementById("btn-proc-upload").addEventListener("click", () => {
    document.getElementById("proc-excel-input").click();
  });
  document.getElementById("proc-excel-input").addEventListener("change", handleProcessExcelUpload);
  document.getElementById("proc-check-all").addEventListener("change", (e) => {
    const checked = e.target.checked;
    procSheetRows.forEach((r) => { r._checked = checked; });
    renderProcessSheet();
  });
  document.getElementById("proc-sheet-tbody").addEventListener("change", (e) => {
    const idx = Number(e.target.dataset.idx);
    if (Number.isNaN(idx) || !procSheetRows[idx]) return;
    if (e.target.classList.contains("proc-row-check")) {
      procSheetRows[idx]._checked = e.target.checked;
      const tr = e.target.closest("tr");
      if (tr) tr.classList.toggle("row-selected", e.target.checked);
      document.getElementById("proc-check-all").checked =
        procSheetRows.length > 0 && procSheetRows.every((r) => r._checked);
      return;
    }
    const field = e.target.dataset.field;
    if (field) {
      procSheetRows[idx][field] = field === "Process" ? Number(e.target.value) : e.target.value;
      if (!procSheetRows[idx]._isNew) procSheetRows[idx]._dirty = true;
      renderProcessSheet();
    }
  });
  document.getElementById("proc-sheet-tbody").addEventListener("input", (e) => {
    const idx = Number(e.target.dataset.idx);
    const field = e.target.dataset.field;
    if (!Number.isNaN(idx) && field && procSheetRows[idx]) {
      procSheetRows[idx][field] = field === "Process" ? Number(e.target.value) : e.target.value;
      if (!procSheetRows[idx]._isNew && !procSheetRows[idx]._dirty) {
        procSheetRows[idx]._dirty = true;
        const tr = e.target.closest("tr");
        if (tr) tr.classList.add("row-dirty");
      }
    }
  });

  // 관리번호 / 불량코드 / 알람코드 스프레드시트 이벤트 바인딩
  managementSheet.bind();
  employeeSheet.bind();
  lineSheet.bind();
  routingSheet.bind();
  routingProcessSheet.bind();
  specSheet.bind();
  document.getElementById("btn-mgmt-bom").addEventListener("click", async () => {
    const checked = managementSheet.getCheckedRows();
    let targetRow = null;
    if (checked.length > 1) {
      toast("BOM을 조회할 기종(관리번호)을 1건만 선택하세요.", "error");
      return;
    }
    if (checked.length === 1) {
      targetRow = checked[0];
    } else {
      targetRow = managementSheet.getActiveRow();
    }

    let mgmtCode = targetRow?.Management ? String(targetRow.Management).trim() : "";
    if (!mgmtCode) {
      const filterVal = document.getElementById("mgmt-code-filter").value;
      if (filterVal && filterVal !== "전체") mgmtCode = filterVal;
    }

    if (!mgmtCode) {
      toast("BOM을 조회할 기종(관리번호)을 선택하세요.", "error");
      if (typeof appLogger !== "undefined") appLogger.warn("BOM이동", "선택된 관리번호가 없습니다.");
      return;
    }
    if (targetRow?._isNew) {
      toast("먼저 관리번호를 저장한 후 BOM을 조회하세요.", "error");
      return;
    }

    await openTab("bom", {
      initialFilters: { "bom-mgmt-filter": mgmtCode },
      customTitle: `BOM · ${mgmtCode}`,
      logKey: `Management=${mgmtCode}`,
    });
  });
  defectSheet.bind();
  alarmSheet.bind();

  document.getElementById("plan-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await api.saveInputPlan({
        PlanID: 0,
        PlanDate: document.getElementById("plan-date").value,
        Management: document.getElementById("plan-mgmt").value,
        PlanQty: Number(document.getElementById("plan-qty").value),
        EventUser: document.getElementById("plan-user").value,
      });
      closeModal("modal-plan");
      toast("투입계획이 저장되었습니다.", "success");
      await loadPlans();
    } catch (err) { toast(err.message, "error"); }
  });

  document.getElementById("lot-create-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      if (!document.getElementById("lc-plan-id").value) {
        toast("PlanID를 선택하세요.", "error");
        return;
      }
      const res = await api.createLots({
        PlanID: Number(document.getElementById("lc-plan-id").value),
        Factory: Number(document.getElementById("lc-factory").value),
        Line: Number(document.getElementById("lc-line").value),
        MaxLotQty: Number(document.getElementById("lc-max-qty").value),
        EventUser: document.getElementById("lc-user").value,
      });
      toast(res.message || "LOT 생성 완료", "success");
      await Promise.all([loadPlans(), loadLotCreationView()]);
    } catch (err) { toast(err.message, "error"); }
  });

  document.getElementById("btn-lr-save-spec").addEventListener("click", async () => {
    try {
      await saveLrSpecResultsOnly();
    } catch (err) {
      toast(`검사실적 저장 오류: ${err.message}`, "error");
    }
  });
  document.getElementById("lr-spec-body").addEventListener("input", (e) => {
    if (!e.target.classList.contains("lr-spec-result")) return;
    const idx = Number(e.target.dataset.idx);
    if (Number.isNaN(idx) || !lrSpecItems[idx]) return;
    lrSpecItems[idx].Result = e.target.value;
    const autoJ = _computeAutoJudgment(lrSpecItems[idx], e.target.value);
    lrSpecItems[idx].Judgment = autoJ;
    lrSpecDirty = true;
    const tr = e.target.closest("tr");
    const jSel = tr?.querySelector(".lr-spec-judgment");
    if (jSel) {
      jSel.value = autoJ;
      jSel.classList.remove("spec-judge-ok", "spec-judge-ng", "spec-judge-empty");
      jSel.classList.add(autoJ === "NG" ? "spec-judge-ng" : autoJ === "OK" ? "spec-judge-ok" : "spec-judge-empty");
    }
    updateLrSpecBadge();
  });
  document.getElementById("lr-spec-body").addEventListener("change", (e) => {
    const idx = Number(e.target.dataset.idx);
    if (Number.isNaN(idx) || !lrSpecItems[idx]) return;
    if (e.target.classList.contains("lr-spec-result")) {
      lrSpecItems[idx].Result = e.target.value;
      const autoJ = _computeAutoJudgment(lrSpecItems[idx], e.target.value);
      lrSpecItems[idx].Judgment = autoJ;
      lrSpecDirty = true;
      const tr = e.target.closest("tr");
      const jSel = tr?.querySelector(".lr-spec-judgment");
      if (jSel) {
        jSel.value = autoJ;
        jSel.classList.remove("spec-judge-ok", "spec-judge-ng", "spec-judge-empty");
        jSel.classList.add(autoJ === "NG" ? "spec-judge-ng" : autoJ === "OK" ? "spec-judge-ok" : "spec-judge-empty");
      }
      updateLrSpecBadge();
    } else if (e.target.classList.contains("lr-spec-judgment")) {
      lrSpecItems[idx].Judgment = e.target.value;
      lrSpecDirty = true;
      e.target.classList.remove("spec-judge-ok", "spec-judge-ng", "spec-judge-empty");
      e.target.classList.add(e.target.value === "NG" ? "spec-judge-ng" : e.target.value === "OK" ? "spec-judge-ok" : "spec-judge-empty");
      updateLrSpecBadge();
    }
  });

  document.getElementById("lr-defect-tbody").addEventListener("change", (e) => {
    const idx = Number(e.target.dataset.idx);
    if (Number.isNaN(idx) || !lrDefectRows[idx]) return;
    if (e.target.classList.contains("lr-defect-code")) {
      lrDefectRows[idx].Defect = e.target.value;
    } else if (e.target.classList.contains("lr-defect-qty")) {
      lrDefectRows[idx].Qty = Math.max(0, Math.trunc(Number(e.target.value) || 0));
    }
    updateLrDefectTotal();
    maybeAppendLrDefectRow();
  });
  document.getElementById("lr-defect-tbody").addEventListener("input", (e) => {
    if (!e.target.classList.contains("lr-defect-qty")) return;
    const idx = Number(e.target.dataset.idx);
    if (Number.isNaN(idx) || !lrDefectRows[idx]) return;
    lrDefectRows[idx].Qty = Math.max(0, Math.trunc(Number(e.target.value) || 0));
    updateLrDefectTotal();
    maybeAppendLrDefectRow();
  });

  document.getElementById("lot-run-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const processType = document.getElementById("lr-process-type").value;
    const isInspection = processType === "검사공정";

    try {
      // 검사공정이고 사양이 있으면 검사실적을 먼저 저장
      if (isInspection && lrSpecItems.length > 0 && (lrSpecDirty || !lrSpecSavedOnce)) {
        const specOk = await saveLrSpecResultsOnly();
        if (!specOk) return;
      }

      // 수량이 0인 항목 및 불량코드 미선택 항목은 저장하지 않음 (중복 코드는 수량 합산)
      const defectMap = new Map();
      for (const row of lrDefectRows) {
        const code = String(row.Defect || "").trim();
        const qty = Math.trunc(Number(row.Qty) || 0);
        if (!code || qty <= 0) continue;
        defectMap.set(code, (defectMap.get(code) || 0) + qty);
      }
      const defects = Array.from(defectMap.entries()).map(([Defect, Qty]) => ({ Defect, Qty }));

      const res = await api.runLotProcess({
        Lot: document.getElementById("lr-lot").value,
        RoutingNo: Number(document.getElementById("lr-routing-no").value),
        Machine: document.getElementById("lr-machine").value,
        Defects: defects,
        EventUser: document.getElementById("lr-user").value,
      });
      toast(res.message || "공정실적 처리 완료", "success");
      await lookupLotForProcess();
    } catch (err) { toast(err.message, "error"); }
  });

  document.getElementById("lot-stop-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const lotId = document.getElementById("ls-lot").value;
    const seq = Number(document.getElementById("ls-seq").value);
    const alarm = document.getElementById("ls-alarm").value;
    const reason = document.getElementById("ls-reason").value.trim();
    const user = document.getElementById("ls-user").value.trim();
    if (!lotId || !seq) {
      toast("먼저 Lot번호를 조회하세요.", "error");
      return;
    }
    if (!alarm) {
      toast("알람코드를 선택하세요.", "error");
      return;
    }
    if (!user) {
      toast("작업자를 선택하세요.", "error");
      return;
    }
    if (reason.length < 5) {
      toast("중지사유를 5글자 이상 입력하세요.", "error");
      return;
    }
    try {
      const res = await api.stopLot({
        Lot: lotId,
        Seq: seq,
        Alarm: alarm,
        StopReason: reason,
        EventUser: user,
      });
      toast(res.message || "LOT 중지 완료", "success");
      await lookupLotForStop();
    } catch (err) { toast(err.message, "error"); }
  });

  document.getElementById("machine-stop-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const res = await api.stopMachine({
        Machine: document.getElementById("ms-machine").value,
        StopCode: document.getElementById("ms-code").value,
        StopReason: document.getElementById("ms-reason").value,
        EventUser: document.getElementById("ms-user").value,
      });
      closeModal("modal-machine-stop");
      toast(res.message || "설비 중지 완료", "success");
      await loadMachines();
    } catch (err) { toast(err.message, "error"); }
  });
}

window.addEventListener("DOMContentLoaded", () => {
  if (typeof appLogger !== "undefined") {
    appLogger.init();
    appLogger.info("SYSTEM", "MESDB Core 화면이 초기화되었습니다.");
  }
  updateClock();
  setInterval(updateClock, 1000);
  bindEvents();
  openTab("dashboard");
});
