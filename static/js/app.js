/**
 * MESDB Core Framework - Frontend Application (Vanilla JS)
 */
const VIEW_META = {
  dashboard: { title: "생산 대시보드", subtitle: "MESDB 투입계획, LOT 공정 진행, 설비 가동 현황 요약" },
  plans: { title: "투입계획 관리", subtitle: "InputPlan 수립 및 LOT 생성 (dbo.InputPlan_Save / dbo.Lot_Create)" },
  lots: { title: "LOT 추적 · 공정실적", subtitle: "LOT 상태, 공정실적 처리(Lot_Process_Run), 중지/해제" },
  machines: { title: "설비 모니터링", subtitle: "공장/상태별 설비 조회 및 중지/해제 (MachineStop_Stop/Release)" },
  inventory: { title: "창고별 자재재고 (dbo.MaterialInventory)", subtitle: "스프레드시트 편집 · 추가 / 저장 / 삭제 / Excel Upload" },
  bom: { title: "관리번호별 BOM (dbo.BillOfMaterial)", subtitle: "스프레드시트 편집 · 추가 / 저장 / 삭제 / Excel Upload (BillOfMaterial_Treeview / Save / Delete)" },
  factories: { title: "공장 관리 (dbo.Factory)", subtitle: "스프레드시트 편집 · 추가 / 저장 / 삭제 / Excel Upload" },
  processes: { title: "공정 관리 (dbo.Process)", subtitle: "스프레드시트 편집 · 추가 / 삭제 / Excel Upload (Process_Select / Save / Delete)" },
  managements: { title: "관리번호 (dbo.Management)", subtitle: "스프레드시트 편집 · 추가 / 삭제 / Excel Upload (Management_Select / Save / Delete)" },
  defects: { title: "불량코드 (dbo.Defect)", subtitle: "스프레드시트 편집 · 추가 / 삭제 / Excel Upload (Table: dbo.Defect)" },
  alarms: { title: "알람코드 (dbo.Alarm)", subtitle: "스프레드시트 편집 · 추가 / 삭제 / Excel Upload (Alarm_Save / Alarm_Delete)" },
};

let currentView = "dashboard";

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

async function switchView(viewName) {
  currentView = viewName;
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });
  document.querySelectorAll(".nav-group").forEach((group) => {
    const hasActive = Boolean(group.querySelector(`.nav-item[data-view="${viewName}"]`));
    group.classList.toggle("has-active", hasActive);
    if (hasActive) {
      group.classList.remove("collapsed");
      const toggle = group.querySelector(".nav-group-toggle");
      if (toggle) toggle.setAttribute("aria-expanded", "true");
    }
  });
  document.querySelectorAll(".view").forEach((sec) => {
    sec.classList.toggle("active", sec.id === `view-${viewName}`);
  });
  const meta = VIEW_META[viewName] || VIEW_META.dashboard;
  document.getElementById("page-title").textContent = meta.title;
  document.getElementById("page-subtitle").textContent = meta.subtitle;
  if (typeof appLogger !== "undefined") {
    appLogger.info("VIEW", `화면 전환 → ${meta.title} (${viewName})`);
  }
  await refreshCurrentView();
}

async function refreshCurrentView() {
  try {
    await checkHealth();
    if (currentView === "dashboard") await loadDashboard();
    if (currentView === "plans") await loadPlans();
    if (currentView === "lots") await loadLots();
    if (currentView === "machines") await loadMachines();
    if (currentView === "inventory") await loadInventorySheet();
    if (currentView === "bom") await loadBomSheet();
    if (currentView === "factories") await loadFactorySheet();
    if (currentView === "processes") await loadProcessSheet();
    if (currentView === "managements") await loadManagementSheet();
    if (currentView === "defects") await loadDefectSheet();
    if (currentView === "alarms") await loadAlarmSheet();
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

  document.getElementById("dash-lot-tbody").innerHTML = data.recent_lots.length
    ? data.recent_lots.map((l) => `
        <tr>
          <td class="mono">${escapeHtml(l.Lot)}</td>
          <td class="mono">${escapeHtml(l.Management)}</td>
          <td>${escapeHtml(l.CurrentProcess)}</td>
          <td>${l.CurrentQty}</td>
          <td>${badge(l.LotStatus)}</td>
        </tr>`).join("")
    : `<tr><td colspan="5" class="empty-state">LOT 데이터가 없습니다.</td></tr>`;

  document.getElementById("dash-result-tbody").innerHTML = data.recent_results.length
    ? data.recent_results.map((r) => `
        <tr>
          <td class="mono">${fmtTime(r.FinishTime)}</td>
          <td class="mono">${escapeHtml(r.Lot)}</td>
          <td>${escapeHtml(r.ProcessName)} (${escapeHtml(r.Work)})</td>
          <td class="mono">${escapeHtml(r.Machine)}</td>
          <td>${r.ResultQty} / <span style="color:var(--danger)">${r.DefectQty}</span></td>
        </tr>`).join("")
    : `<tr><td colspan="5" class="empty-state">공정실적이 없습니다.</td></tr>`;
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
          <td>
            ${p.RemainQty > 0
        ? `<button class="btn btn-primary btn-xs" onclick="openLotCreateModal(${p.PlanID}, '${escapeHtml(p.Management)}', ${p.RemainQty})">LOT 생성</button>`
        : "-"}
          </td>
        </tr>`).join("")
    : `<tr><td colspan="10" class="empty-state">등록된 투입계획이 없습니다.</td></tr>`;
}

/* ---------- 3. LOT 추적 / 공정실적 ---------- */
async function loadLots() {
  const status = document.getElementById("lot-status-filter").value;
  const [lots, results] = await Promise.all([api.getLots(status), api.getProcessResults(40)]);

  document.getElementById("lot-tbody").innerHTML = lots.length
    ? lots.map((l) => {
      const actions = [];
      if (["생성", "진행"].includes(l.LotStatus) && l.RoutingNo !== 99999) {
        actions.push(`<button class="btn btn-primary btn-xs" onclick="openLotRunModal('${escapeHtml(l.Lot)}', ${l.RoutingNo}, ${l.Process || 0}, '${escapeHtml(l.ProcessName)}', '${escapeHtml(l.Work)}')">실적처리</button>`);
        actions.push(`<button class="btn btn-secondary btn-xs" onclick="openLotStopModal('${escapeHtml(l.Lot)}', ${l.Seq})">중지</button>`);
      }
      if (l.LotStatus === "중지" && l.ActiveStopID) {
        actions.push(`<button class="btn btn-primary btn-xs" onclick="releaseLotAction(${l.ActiveStopID}, '${escapeHtml(l.Lot)}')">해제</button>`);
      }
      return `
          <tr>
            <td class="mono">${escapeHtml(l.Lot)}</td>
            <td>${l.Seq}</td>
            <td class="mono">${escapeHtml(l.Management)}</td>
            <td>${escapeHtml(l.FactoryName)} / ${escapeHtml(l.LineName)}</td>
            <td>${escapeHtml(l.ProcessName)} (${escapeHtml(l.Work)})</td>
            <td>${l.InputQty} / <span style="color:var(--danger)">${l.DefectQty}</span> / <strong>${l.CurrentQty}</strong></td>
            <td>${badge(l.LotStatus)}</td>
            <td>${actions.join(" ") || "-"}</td>
          </tr>`;
    }).join("")
    : `<tr><td colspan="8" class="empty-state">LOT가 없습니다.</td></tr>`;

  document.getElementById("result-tbody").innerHTML = results.length
    ? results.map((r) => `
        <tr>
          <td class="mono">${fmtTime(r.FinishTime)}</td>
          <td class="mono">${escapeHtml(r.Lot)}</td>
          <td>${r.Seq}</td>
          <td>${escapeHtml(r.ProcessName)} (${escapeHtml(r.Work)})</td>
          <td class="mono">${escapeHtml(r.Machine)}</td>
          <td>${r.InputQty} / <span style="color:var(--danger)">${r.DefectQty}</span> / <strong>${r.ResultQty}</strong></td>
          <td>${escapeHtml(r.EventUser)}</td>
        </tr>`).join("")
    : `<tr><td colspan="7" class="empty-state">공정실적 이력이 없습니다.</td></tr>`;
}

async function releaseLotAction(stopId, lotId) {
  const reason = window.prompt(`${lotId} 중지 해제 사유를 입력하세요:`, "조치 완료 후 해제");
  if (!reason) return;
  try {
    await api.releaseLot({ StopID: stopId, ReleaseReason: reason, EventUser: "이승훈" });
    toast(`${lotId} 중지가 해제되었습니다.`, "success");
    await loadLots();
  } catch (err) {
    toast(err.message, "error");
  }
}

/* ---------- 4. 설비 모니터링 ---------- */
async function loadMachines() {
  const fSel = document.getElementById("machine-factory-filter");
  if (fSel.options.length <= 1) {
    const factories = await api.getFactories();
    fSel.innerHTML = `<option value="">전체</option>` +
      factories.map((f) => `<option value="${f.Factory}">${escapeHtml(f.Name)}</option>`).join("");
  }
  const machines = await api.getMachines(fSel.value, document.getElementById("machine-status-filter").value);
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

async function loadBomSheet() {
  await bomSheet.load();
}

/* ---------- 6. 공장 관리 (dbo.Factory 스프레드시트) ---------- */
let factorySheetRows = [];

async function loadFactorySheet() {
  const rows = await api.getFactories();
  factorySheetRows = rows.map((r) => ({
    ...r,
    _isNew: false,
    _dirty: false,
    _checked: false,
  }));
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

  function render() {
    const tbody = document.getElementById(cfg.tbodyId);
    const countEl = document.getElementById(cfg.countId);
    const checkAllEl = document.getElementById(cfg.checkAllId);
    countEl.textContent = `${rows.length}건`;
    checkAllEl.checked = rows.length > 0 && rows.every((r) => r._checked);

    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="${cfg.colSpan}" class="empty-state">${escapeHtml(cfg.emptyText)}</td></tr>`;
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
  }

  async function load() {
    if (cfg.beforeLoad) await cfg.beforeLoad();
    const data = await cfg.fetchRows();
    rows = data.map((r) => ({ ...r, _isNew: false, _dirty: false, _checked: false }));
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
        if (!rows[idx]._isNew) rows[idx]._dirty = true;
        render();
      }
    });

    tbody.addEventListener("input", (e) => {
      const idx = Number(e.target.dataset.idx);
      const field = e.target.dataset.field;
      if (!Number.isNaN(idx) && field && rows[idx]) {
        rows[idx][field] = cfg.parseField ? cfg.parseField(field, e.target.value) : e.target.value;
        if (!rows[idx]._isNew && !rows[idx]._dirty) {
          rows[idx]._dirty = true;
          const tr = e.target.closest("tr");
          if (tr) tr.classList.add("row-dirty");
        }
      }
    });
  }

  return { load, bind };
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
  beforeLoad: async () => {
    const sel = document.getElementById("mgmt-code-filter");
    await syncManagementFilter(mgmtMetaLoaded ? sel.value : "전체");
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

async function loadManagementSheet() {
  await managementSheet.load();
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
        <td><input type="number" class="sheet-cell-input mono" data-idx="${idx}" data-field="Qty" value="${escapeHtml(row.Qty)}" /></td>
        <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="EventUser" value="${escapeHtml(row.EventUser || "SYSTEM")}" /></td>`;
    }
    return `
      <td class="sheet-cell-readonly mono">${escapeHtml(row.WhereHouse)} (${escapeHtml(row.WhereHouseName || "")})</td>
      <td class="sheet-cell-readonly mono">${escapeHtml(row.Material)} (${escapeHtml(row.MaterialName || "")})</td>
      <td class="sheet-cell-readonly">${escapeHtml(row.Status)}</td>
      <td><input type="number" class="sheet-cell-input mono" data-idx="${idx}" data-field="Qty" value="${escapeHtml(row.Qty)}" /></td>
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

/* ---------- 5-2. 관리번호별 BOM 시트 인스턴스 ---------- */
const bomSheet = createSimpleSheet({
  label: "dbo.BillOfMaterial",
  tbodyId: "bom-sheet-tbody",
  countId: "bom-row-count",
  checkAllId: "bom-check-all",
  filterId: "bom-mgmt-filter",
  searchBtnId: "btn-bom-search",
  addBtnId: "btn-bom-add",
  saveBtnId: "btn-bom-save",
  deleteBtnId: "btn-bom-delete",
  uploadBtnId: "btn-bom-upload",
  excelInputId: "bom-excel-input",
  colSpan: 12,
  emptyText: "조회된 BOM 데이터가 없습니다.",
  focusSelector: '[data-field="Parents"]',
  beforeLoad: async () => {
    const [mgmts, mats, procs] = await Promise.all([
      api.getManagements("전체"),
      api.getMaterials(),
      api.getProcesses("전체"),
    ]);
    bomManagementOptions = mgmts;
    bomMaterialOptions = mats;
    bomProcessOptions = procs;

    const sel = document.getElementById("bom-mgmt-filter");
    const prev = sel.value || "전체";
    sel.innerHTML =
      `<option value="전체">전체</option>` +
      mgmts.map((m) => `<option value="${escapeHtml(m.Management)}">${escapeHtml(m.Management)} · ${escapeHtml(m.Name)}</option>`).join("");
    sel.value = Array.from(sel.options).some((o) => o.value === prev) ? prev : "전체";
  },
  fetchRows: () => api.getBom(document.getElementById("bom-mgmt-filter").value || "전체"),
  parseField: (field, val) => (["Seq", "Level", "Process", "Qty"].includes(field) ? Number(val) : val),
  makeNewRow: (currentRows) => {
    const filterMgmt = document.getElementById("bom-mgmt-filter").value;
    const defaultMgmt =
      filterMgmt && filterMgmt !== "전체" ? filterMgmt : (bomManagementOptions[0]?.Management || "");
    const maxSeq = currentRows
      .filter((r) => r.Management === defaultMgmt)
      .reduce((m, r) => Math.max(m, Number(r.Seq) || 0), 0);
    return {
      Management: defaultMgmt,
      Seq: maxSeq + 1,
      Level: 1,
      Parents: defaultMgmt,
      Material: bomMaterialOptions[0]?.Material || defaultMgmt,
      Process: 0,
      Qty: 1,
      EventUser: "SYSTEM",
      EventTime: null,
    };
  },
  renderCells: (row, idx) => {
    const mgmtOpts = bomManagementOptions
      .map((m) => `<option value="${escapeHtml(m.Management)}" ${row.Management === m.Management ? "selected" : ""}>${escapeHtml(m.Management)} · ${escapeHtml(m.Name)}</option>`)
      .join("");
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

    const mgmtCell = row._isNew
      ? `<td><select class="sheet-cell-select" data-idx="${idx}" data-field="Management">${mgmtOpts}</select></td>`
      : `<td class="sheet-cell-readonly mono">${escapeHtml(row.Management)}</td>`;

    return `
      ${mgmtCell}
      <td><input type="number" min="1" class="sheet-cell-input mono" data-idx="${idx}" data-field="Seq" value="${escapeHtml(row.Seq)}" ${row._isNew ? "" : "readonly"} /></td>
      <td><input type="number" min="1" class="sheet-cell-input mono" data-idx="${idx}" data-field="Level" value="${escapeHtml(row.Level)}" /></td>
      <td><input type="text" maxlength="50" class="sheet-cell-input mono" data-idx="${idx}" data-field="Parents" value="${escapeHtml(row.Parents)}" placeholder="상위코드" /></td>
      <td><select class="sheet-cell-select" data-idx="${idx}" data-field="Material">${matOpts}</select></td>
      <td><select class="sheet-cell-select" data-idx="${idx}" data-field="Process">${procOpts}</select></td>
      <td><input type="number" min="0" class="sheet-cell-input mono" data-idx="${idx}" data-field="Qty" value="${escapeHtml(row.Qty)}" /></td>
      <td><input type="text" maxlength="50" class="sheet-cell-input" data-idx="${idx}" data-field="EventUser" value="${escapeHtml(row.EventUser || "SYSTEM")}" /></td>`;
  },
  validateAndBuild: (r) => {
    const mgmt = String(r.Management || "").trim();
    const seq = Number(r.Seq);
    const level = Number(r.Level);
    const parents = String(r.Parents || "").trim();
    const mat = String(r.Material || "").trim();
    const proc = Number(r.Process) || 0;
    const qty = Number(r.Qty);
    if (!mgmt) return { error: "관리번호(Management)를 선택하세요." };
    if (!seq || seq < 1) return { error: "Seq는 1 이상의 숫자여야 합니다." };
    if (!level || level < 1) return { error: "Level은 1 이상의 숫자여야 합니다." };
    if (!parents) return { error: "상위코드(Parents)를 입력하세요." };
    if (!mat) return { error: "자재코드(Material)를 선택하세요." };
    if (Number.isNaN(qty) || qty < 0) return { error: "소요량(Qty)은 0 이상이어야 합니다." };
    return {
      payload: {
        Management: mgmt,
        Seq: Math.trunc(seq),
        Level: Math.trunc(level),
        Parents: parents,
        Material: mat,
        Process: Math.trunc(proc),
        Qty: Math.trunc(qty),
        EventUser: String(r.EventUser || "SYSTEM").trim() || "SYSTEM",
      },
    };
  },
  saveBulk: (payloadRows) => api.saveBomBulk(payloadRows),
  deleteRow: (row) => api.deleteBom(row.Management, row.Seq),
  uploadExcel: (file) => api.uploadBomExcel(file, "SYSTEM"),
});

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

async function openLotCreateModal(planId, mgmt, remainQty) {
  const [factories, lines] = await Promise.all([api.getFactories(), api.getLines()]);
  document.getElementById("lc-plan-id").value = planId;
  document.getElementById("lc-plan-label").value = `PlanID #${planId} · ${mgmt} (잔량 ${remainQty})`;
  document.getElementById("lc-factory").innerHTML = factories.map((f) => `<option value="${f.Factory}">${escapeHtml(f.Name)}</option>`).join("");
  document.getElementById("lc-line").innerHTML = lines.map((l) => `<option value="${l.Line}">${escapeHtml(l.Name)}</option>`).join("");
  openModal("modal-lot-create");
}

async function openLotRunModal(lotId, routingNo, processCode, processName, work) {
  const [machines, defects] = await Promise.all([api.getMachines(), api.getDefects(processCode || undefined)]);
  document.getElementById("lr-lot").value = lotId;
  document.getElementById("lr-routing-no").value = routingNo;
  document.getElementById("lr-label").value = `${lotId} · ${processName} (${work})`;
  document.getElementById("lr-machine").innerHTML = `<option value="">미사용/공백</option>` +
    machines.map((m) => `<option value="${escapeHtml(m.Machine)}">${escapeHtml(m.Machine)} · ${escapeHtml(m.Name)}</option>`).join("");
  document.getElementById("lr-defect").innerHTML = `<option value="">없음</option>` +
    defects.map((d) => `<option value="${escapeHtml(d.Defect)}">${escapeHtml(d.Defect)} · ${escapeHtml(d.Name)}</option>`).join("");
  document.getElementById("lr-defect-qty").value = "0";
  openModal("modal-lot-run");
}

async function openLotStopModal(lotId, seq) {
  const alarms = await api.getAlarms();
  document.getElementById("ls-lot").value = lotId;
  document.getElementById("ls-seq").value = seq;
  document.getElementById("ls-alarm").innerHTML = alarms.map((a) => `<option value="${escapeHtml(a.Alarm)}">${escapeHtml(a.Alarm)} · ${escapeHtml(a.Name)}</option>`).join("");
  openModal("modal-lot-stop");
}

function openMachineStopModal(machineCode, name) {
  document.getElementById("ms-machine").value = machineCode;
  document.getElementById("ms-label").value = `${machineCode} · ${name}`;
  openModal("modal-machine-stop");
}

/* ---------- 이벤트 바인딩 ---------- */
function bindEvents() {
  document.querySelectorAll(".nav-group-toggle").forEach((toggle) => {
    toggle.addEventListener("click", () => {
      const group = toggle.closest(".nav-group");
      if (!group) return;
      const collapsed = group.classList.toggle("collapsed");
      toggle.setAttribute("aria-expanded", collapsed ? "false" : "true");
    });
  });
  document.querySelectorAll(".nav-item").forEach((btn) => btn.addEventListener("click", () => switchView(btn.dataset.view)));
  document.querySelectorAll("[data-goto]").forEach((btn) => btn.addEventListener("click", () => switchView(btn.dataset.goto)));
  document.querySelectorAll("[data-close]").forEach((btn) => btn.addEventListener("click", () => closeModal(btn.dataset.close)));

  document.getElementById("btn-refresh").addEventListener("click", refreshCurrentView);
  document.getElementById("btn-open-plan-modal").addEventListener("click", openPlanModal);
  document.getElementById("lot-status-filter").addEventListener("change", loadLots);
  document.getElementById("machine-factory-filter").addEventListener("change", loadMachines);
  document.getElementById("machine-status-filter").addEventListener("change", loadMachines);

  // 창고별 자재재고 / 관리번호별 BOM 스프레드시트 이벤트 바인딩
  inventorySheet.bind();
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
      const res = await api.createLots({
        PlanID: Number(document.getElementById("lc-plan-id").value),
        Factory: Number(document.getElementById("lc-factory").value),
        Line: Number(document.getElementById("lc-line").value),
        MaxLotQty: Number(document.getElementById("lc-max-qty").value),
        EventUser: document.getElementById("lc-user").value,
      });
      closeModal("modal-lot-create");
      toast(res.message || "LOT 생성 완료", "success");
      await loadPlans();
    } catch (err) { toast(err.message, "error"); }
  });

  document.getElementById("lot-run-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const dCode = document.getElementById("lr-defect").value;
    const dQty = Number(document.getElementById("lr-defect-qty").value || 0);
    const defects = dCode && dQty > 0 ? [{ Defect: dCode, Qty: dQty }] : [];
    try {
      const res = await api.runLotProcess({
        Lot: document.getElementById("lr-lot").value,
        RoutingNo: Number(document.getElementById("lr-routing-no").value),
        Machine: document.getElementById("lr-machine").value,
        Defects: defects,
        EventUser: document.getElementById("lr-user").value,
      });
      closeModal("modal-lot-run");
      toast(res.message || "공정실적 처리 완료", "success");
      await loadLots();
    } catch (err) { toast(err.message, "error"); }
  });

  document.getElementById("lot-stop-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const res = await api.stopLot({
        Lot: document.getElementById("ls-lot").value,
        Seq: Number(document.getElementById("ls-seq").value),
        Alarm: document.getElementById("ls-alarm").value,
        StopReason: document.getElementById("ls-reason").value,
        EventUser: document.getElementById("ls-user").value,
      });
      closeModal("modal-lot-stop");
      toast(res.message || "LOT 중지 완료", "success");
      await loadLots();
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
  refreshCurrentView();
});
