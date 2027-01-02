/**
 * MESDB REST API 통신 래퍼 (실행 이력 / 에러 로거 + Key 자동 표시 연동)
 */
const KEY_FIELDS = [
  "Management",
  "Lot",
  "PlanID",
  "Machine",
  "StopID",
  "Process",
  "Factory",
  "Defect",
  "Alarm",
  "RoutingNo",
  "Routing",
  "Seq",
  "WhereHouse",
  "Material",
];

const DELETE_PATH_KEY_MAP = [
  [/^\/api\/factories\/([^/?#]+)/, "Factory"],
  [/^\/api\/processes\/([^/?#]+)/, "Process"],
  [/^\/api\/managements\/([^/?#]+)/, "Management"],
  [/^\/api\/defects\/([^/?#]+)/, "Defect"],
  [/^\/api\/alarms\/([^/?#]+)/, "Alarm"],
  [/^\/api\/machines\/(?!(?:bulk|stop|release|excel-upload)(?:[/?#]|$))([^/?#]+)/, "Machine"],
];

function _extractCompositeDeleteKeys(path) {
  const mspecMatch = path.match(/^\/api\/management-specs\/([^/?#]+)\/([^/?#]+)\/([^/?#]+)/);
  if (mspecMatch) {
    return [
      `Management=${decodeURIComponent(mspecMatch[1])}`,
      `Process=${decodeURIComponent(mspecMatch[2])}`,
      `Spec=${decodeURIComponent(mspecMatch[3])}`,
    ];
  }
  const invMatch = path.match(/^\/api\/inventory\/([^/?#]+)\/([^/?#]+)\/([^/?#]+)/);
  if (invMatch) {
    return [
      `WhereHouse=${decodeURIComponent(invMatch[1])}`,
      `Material=${decodeURIComponent(invMatch[2])}`,
      `Status=${decodeURIComponent(invMatch[3])}`,
    ];
  }
  const bomMatch = path.match(/^\/api\/bom\/([^/?#]+)\/([^/?#]+)/);
  if (bomMatch) {
    return [
      `Management=${decodeURIComponent(bomMatch[1])}`,
      `Seq=${decodeURIComponent(bomMatch[2])}`,
    ];
  }
  return [];
}

const QUERY_KEY_MAP = {
  key_id: "KeyID",
  gubun: "Gubun",
  management: "Management",
  process: "Process",
  factory: "Factory",
  line: "Line",
  status: "Status",
  where_house: "WhereHouse",
  plan_id: "PlanID",
  lot: "Lot",
  routing: "Routing",
};

function _formatKeyList(name, values) {
  const unique = [...new Set(values.filter((v) => v !== undefined && v !== null && String(v).trim() !== "").map((v) => String(v)))];
  if (!unique.length) return "";
  if (unique.length === 1) return `${name}=${unique[0]}`;
  if (unique.length <= 5) return `${name}=[${unique.join(", ")}]`;
  return `${name}=[${unique.slice(0, 5).join(", ")} 외 ${unique.length - 5}건]`;
}

function _extractKeysFromObject(obj) {
  if (!obj || typeof obj !== "object") return [];
  const parts = [];
  for (const field of KEY_FIELDS) {
    if (obj[field] !== undefined && obj[field] !== null && String(obj[field]).trim() !== "") {
      parts.push(`${field}=${obj[field]}`);
      if (parts.length >= 3) break;
    }
  }
  return parts;
}

function _extractKeys(method, path, reqBody, resData) {
  const parts = [];

  // 1) DELETE 경로에서 PK 추출 (복합키 우선)
  const compositeKeys = _extractCompositeDeleteKeys(path);
  if (compositeKeys.length) {
    parts.push(...compositeKeys);
  } else {
    for (const [regex, keyName] of DELETE_PATH_KEY_MAP) {
      const m = path.match(regex);
      if (m) {
        parts.push(`${keyName}=${decodeURIComponent(m[1])}`);
        break;
      }
    }
  }

  // 2) 일괄 저장 (rows 배열) Key 요약 추출
  if (reqBody && Array.isArray(reqBody.items) && reqBody.items.length > 0 && reqBody.WhereHouse && reqBody.MoveHouse) {
    parts.push(`${reqBody.WhereHouse}→${reqBody.MoveHouse}`);
    parts.push(_formatKeyList("Material", reqBody.items.map((it) => `${it.Material}(${it.Qty})`)));
  } else if (reqBody && Array.isArray(reqBody.rows) && reqBody.rows.length > 0) {
    const sampleRow = reqBody.rows[0] || {};
    if ("WhereHouse" in sampleRow && "Material" in sampleRow && "Status" in sampleRow) {
      const vals = reqBody.rows.map((r) => `${r.WhereHouse}/${r.Material}/${r.Status}`);
      parts.push(_formatKeyList("Inventory", vals));
    } else if ("Management" in sampleRow && "Process" in sampleRow && "Spec" in sampleRow) {
      const vals = reqBody.rows.map((r) => `${r.Management}/P${r.Process}/S${r.Spec}`);
      parts.push(_formatKeyList("Spec", vals));
    } else if ("Management" in sampleRow && "Seq" in sampleRow) {
      const vals = reqBody.rows.map((r) => `${r.Management}#${r.Seq}`);
      parts.push(_formatKeyList("BOM", vals));
    } else {
      const matchedField = KEY_FIELDS.find((f) => reqBody.rows.some((r) => r && r[f] !== undefined && r[f] !== null));
      if (matchedField) {
        const vals = reqBody.rows.map((r) => {
          const v = r?.[matchedField];
          if (v === undefined || v === null || String(v).trim() === "") return "(자동채번)";
          return r?.Name ? `${v}(${r.Name})` : String(v);
        });
        parts.push(_formatKeyList(matchedField, vals));
      }
    }
  } else if (reqBody && typeof reqBody === "object") {
    // 3) 단건 POST/PATCH 요청 본문에서 Key 추출
    parts.push(..._extractKeysFromObject(reqBody));
  }

  // 4) 응답에 새로 생성된 Key가 있으면 보강
  if (!parts.length && resData && typeof resData === "object" && !Array.isArray(resData)) {
    if (Array.isArray(resData.created_lots) && resData.created_lots.length) {
      parts.push(_formatKeyList("Lot", resData.created_lots));
    } else {
      parts.push(..._extractKeysFromObject(resData));
    }
  }

  // 5) GET 조회 파라미터 Key 표시
  if (method === "GET" && path.includes("?")) {
    const qs = new URLSearchParams(path.split("?")[1]);
    for (const [param, val] of qs.entries()) {
      if (param === "limit" || param === "include_all") continue;
      if (val && QUERY_KEY_MAP[param]) {
        parts.push(`${QUERY_KEY_MAP[param]}=${val}`);
      }
    }
  }

  return [...new Set(parts)].join(" · ");
}

function _extractChangeSummary(method, path, reqBody, resData) {
  if (resData && typeof resData === "object" && Array.isArray(resData.errors) && resData.errors.length > 0) {
    const errItems = resData.errors
      .slice(0, 3)
      .map((e) => {
        const k = _extractKeysFromObject(e).join(",") || (e.row ? `row=${e.row}` : "");
        return k ? `${k}: ${e.error}` : e.error;
      })
      .join(" | ");
    return `성공 ${resData.saved}건 / 실패 ${resData.failed}건 (${errItems})`;
  }
  if (Array.isArray(resData)) return `${resData.length}건 조회`;
  if (resData && typeof resData === "object") {
    if (typeof resData.saved === "number" && typeof resData.failed === "number") {
      return `저장 성공 ${resData.saved}건 / 실패 ${resData.failed}건`;
    }
    if (resData.message) return resData.message;
    if (resData.database && typeof resData.database.connected === "boolean") {
      return resData.database.connected
        ? `DB 정상 (${resData.database.target})`
        : `DB 오류 (${resData.database.error || "연결 실패"})`;
    }
  }
  if (method === "DELETE") return "삭제 완료";
  return "응답 수신";
}

function _parseRequestBody(body) {
  if (!body || typeof body !== "string") return null;
  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
}

async function _uploadExcel(url, label, file) {
  const started = performance.now();
  const formData = new FormData();
  formData.append("file", file);
  const fileKey = `File=${file?.name || "unknown"}`;

  let res;
  try {
    res = await fetch(url, { method: "POST", body: formData });
  } catch (networkErr) {
    const ms = Math.round(performance.now() - started);
    if (typeof appLogger !== "undefined") {
      appLogger.error(label, `네트워크 오류: ${networkErr.message}`, {
        keys: fileKey,
        meta: `${ms}ms`,
        detail: { url, file: file?.name, error: networkErr.stack || networkErr.message },
      });
    }
    throw networkErr;
  }

  const ms = Math.round(performance.now() - started);
  const rawText = await res.text();
  let data = null;
  try {
    data = rawText ? JSON.parse(rawText) : null;
  } catch {
    data = rawText;
  }

  if (!res.ok) {
    const detail =
      data && typeof data === "object"
        ? (data.detail || JSON.stringify(data))
        : (rawText || `HTTP ${res.status}`);
    if (typeof appLogger !== "undefined") {
      appLogger.error(label, `HTTP ${res.status} - ${detail}`, {
        keys: fileKey,
        meta: `${ms}ms`,
        detail: { url, file: file?.name, status: res.status, response: data },
      });
    }
    throw new Error(detail);
  }

  if (typeof appLogger !== "undefined") {
    const hasFailures = data && typeof data.failed === "number" && data.failed > 0;
    const summary = _extractChangeSummary("POST", url, null, data);
    appLogger[hasFailures ? "warn" : "success"](label, summary, {
      keys: fileKey,
      meta: `HTTP ${res.status} · ${ms}ms`,
      detail: data,
      expand: hasFailures,
    });
  }
  return data;
}

const api = {
  getErd: () => api.request("/api/erd"),
  async request(path, options = {}) {
    const method = (options.method || "GET").toUpperCase();
    const cleanPath = path.split("?")[0];
    const label = `${method} ${cleanPath}`;
    const started = performance.now();
    const reqBody = _parseRequestBody(options.body);

    let res;
    try {
      res = await fetch(path, {
        headers: {
          "Content-Type": "application/json",
          ...(options.headers || {}),
        },
        ...options,
      });
    } catch (networkErr) {
      const ms = Math.round(performance.now() - started);
      if (typeof appLogger !== "undefined") {
        appLogger.error(label, `네트워크 오류: ${networkErr.message}`, {
          keys: _extractKeys(method, path, reqBody, null),
          meta: `${ms}ms`,
          detail: { method, path, request: reqBody, error: networkErr.stack || networkErr.message },
        });
      }
      throw networkErr;
    }

    const ms = Math.round(performance.now() - started);
    if (res.status === 204) {
      if (typeof appLogger !== "undefined") {
        appLogger.success(label, "처리 완료 (204 No Content)", {
          keys: _extractKeys(method, path, reqBody, null),
          meta: `HTTP 204 · ${ms}ms`,
        });
      }
      return null;
    }

    const rawText = await res.text();
    let data = null;
    try {
      data = rawText ? JSON.parse(rawText) : null;
    } catch {
      data = rawText;
    }

    const keys = _extractKeys(method, path, reqBody, data);

    if (!res.ok) {
      const detail =
        data && typeof data === "object"
          ? (data.detail || JSON.stringify(data))
          : (rawText || `HTTP ${res.status}`);
      if (typeof appLogger !== "undefined") {
        appLogger.error(label, `HTTP ${res.status} - ${detail}`, {
          keys,
          meta: `${ms}ms`,
          detail: {
            method,
            path,
            status: res.status,
            keys,
            request: reqBody,
            response: data,
          },
        });
      }
      throw new Error(detail);
    }

    // quiet: 주기적 상태 갱신처럼 반복되는 조회는 정상 응답을 로그에 남기지 않는다.
    if (typeof appLogger !== "undefined" && !options.quiet) {
      const isWrite = method !== "GET";
      const hasFailures = data && typeof data === "object" && typeof data.failed === "number" && data.failed > 0;
      const isDbDown = cleanPath === "/api/health" && data?.database?.connected === false;
      const level = hasFailures || isDbDown ? "error" : isWrite ? "success" : "info";
      appLogger[level](label, _extractChangeSummary(method, path, reqBody, data), {
        keys,
        meta: `HTTP ${res.status} · ${ms}ms`,
        detail: (isWrite || hasFailures || isDbDown) ? { keys, request: reqBody, response: data } : undefined,
        expand: hasFailures || isDbDown,
      });
    }
    return data;
  },

  getAutoProduction: (quiet = false) => api.request("/api/auto-production", { quiet }),
  startAutoProduction: (body) =>
    api.request("/api/auto-production/start", { method: "POST", body: JSON.stringify(body) }),
  stopAutoProduction: () => api.request("/api/auto-production/stop", { method: "POST" }),
  getHealth: () => api.request("/api/health"),
  getDashboard: () => api.request("/api/dashboard"),

  // 기준정보
  getCodes: (keyId, includeAll = false) =>
    api.request(`/api/codes?key_id=${encodeURIComponent(keyId)}&include_all=${includeAll ? "true" : "false"}`),
  getFactories: () => api.request("/api/factories"),
  saveFactory: (body) =>
    api.request("/api/factories", { method: "POST", body: JSON.stringify(body) }),
  saveFactoriesBulk: (rows) =>
    api.request("/api/factories/bulk", { method: "POST", body: JSON.stringify({ rows }) }),
  deleteFactory: (factoryCode) =>
    api.request(`/api/factories/${encodeURIComponent(factoryCode)}`, { method: "DELETE" }),
  uploadFactoryExcel: (file, eventUser = "SYSTEM") =>
    _uploadExcel(
      `/api/factories/excel-upload?event_user=${encodeURIComponent(eventUser)}`,
      "UPLOAD FACTORY",
      file
    ),
  getEmployees: () => api.request("/api/employees"),
  saveEmployeesBulk: (rows) =>
    api.request("/api/employees/bulk", { method: "POST", body: JSON.stringify({ rows }) }),
  deleteEmployee: (employeeCode) =>
    api.request(`/api/employees/${encodeURIComponent(employeeCode)}`, { method: "DELETE" }),
  uploadEmployeeExcel: (file, eventUser = "SYSTEM") =>
    _uploadExcel(
      `/api/employees/excel-upload?event_user=${encodeURIComponent(eventUser)}`,
      "UPLOAD EMPLOYEE",
      file
    ),
  getLines: (factory = "") => {
    const qs = factory ? `?factory=${encodeURIComponent(factory)}` : "";
    return api.request(`/api/lines${qs}`);
  },
  saveLinesBulk: (rows) =>
    api.request("/api/lines/bulk", { method: "POST", body: JSON.stringify({ rows }) }),
  deleteLine: (lineCode) =>
    api.request(`/api/lines/${encodeURIComponent(lineCode)}`, { method: "DELETE" }),
  uploadLineExcel: (file, eventUser = "SYSTEM") =>
    _uploadExcel(
      `/api/lines/excel-upload?event_user=${encodeURIComponent(eventUser)}`,
      "UPLOAD LINE",
      file
    ),
  getProcesses: (gubun = "전체") =>
    api.request(`/api/processes?gubun=${encodeURIComponent(gubun || "전체")}`),
  saveProcess: (body) =>
    api.request("/api/processes", { method: "POST", body: JSON.stringify(body) }),
  saveProcessesBulk: (rows) =>
    api.request("/api/processes/bulk", { method: "POST", body: JSON.stringify({ rows }) }),
  deleteProcess: (processCode) =>
    api.request(`/api/processes/${encodeURIComponent(processCode)}`, { method: "DELETE" }),
  uploadProcessExcel: (file, eventUser = "SYSTEM") =>
    _uploadExcel(
      `/api/processes/excel-upload?event_user=${encodeURIComponent(eventUser)}`,
      "UPLOAD PROCESS",
      file
    ),
  getRoutings: () => api.request("/api/routings"),
  getRoutingProcesses: (routing) =>
    api.request(`/api/routing-processes?routing=${encodeURIComponent(routing)}`),
  saveRoutingProcessesBulk: (rows) =>
    api.request("/api/routing-processes/bulk", { method: "POST", body: JSON.stringify({ rows }) }),
  deleteRoutingProcess: (routing, routingNo) =>
    api.request(`/api/routing-processes/${encodeURIComponent(routing)}/${encodeURIComponent(routingNo)}`, { method: "DELETE" }),
  uploadRoutingProcessExcel: (routing, file, eventUser = "SYSTEM") =>
    _uploadExcel(
      `/api/routing-processes/excel-upload?routing=${encodeURIComponent(routing)}&event_user=${encodeURIComponent(eventUser)}`,
      "UPLOAD ROUTING PROCESS",
      file
    ),
  saveRoutingsBulk: (rows) =>
    api.request("/api/routings/bulk", { method: "POST", body: JSON.stringify({ rows }) }),
  deleteRouting: (routing) =>
    api.request(`/api/routings/${encodeURIComponent(routing)}`, { method: "DELETE" }),
  uploadRoutingExcel: (file, eventUser = "SYSTEM") =>
    _uploadExcel(
      `/api/routings/excel-upload?event_user=${encodeURIComponent(eventUser)}`,
      "UPLOAD ROUTING",
      file
    ),
  getManagements: (management = "전체") =>
    api.request(`/api/managements?management=${encodeURIComponent(management || "전체")}`),
  saveManagementsBulk: (rows) =>
    api.request("/api/managements/bulk", { method: "POST", body: JSON.stringify({ rows }) }),
  deleteManagement: (code) =>
    api.request(`/api/managements/${encodeURIComponent(code)}`, { method: "DELETE" }),
  uploadManagementExcel: (file, eventUser = "SYSTEM") =>
    _uploadExcel(
      `/api/managements/excel-upload?event_user=${encodeURIComponent(eventUser)}`,
      "UPLOAD MANAGEMENT",
      file
    ),
  getDefects: (process) =>
    api.request(process ? `/api/defects?process=${encodeURIComponent(process)}` : "/api/defects"),
  saveDefectsBulk: (rows) =>
    api.request("/api/defects/bulk", { method: "POST", body: JSON.stringify({ rows }) }),
  deleteDefect: (code) =>
    api.request(`/api/defects/${encodeURIComponent(code)}`, { method: "DELETE" }),
  uploadDefectExcel: (file, eventUser = "SYSTEM") =>
    _uploadExcel(
      `/api/defects/excel-upload?event_user=${encodeURIComponent(eventUser)}`,
      "UPLOAD DEFECT",
      file
    ),
  getAlarms: () => api.request("/api/alarms"),
  saveAlarmsBulk: (rows) =>
    api.request("/api/alarms/bulk", { method: "POST", body: JSON.stringify({ rows }) }),
  deleteAlarm: (code) =>
    api.request(`/api/alarms/${encodeURIComponent(code)}`, { method: "DELETE" }),
  uploadAlarmExcel: (file, eventUser = "SYSTEM") =>
    _uploadExcel(
      `/api/alarms/excel-upload?event_user=${encodeURIComponent(eventUser)}`,
      "UPLOAD ALARM",
      file
    ),
  getMaterials: () => api.request("/api/materials"),
  saveMaterialsBulk: (rows) =>
    api.request("/api/materials/bulk", { method: "POST", body: JSON.stringify({ rows }) }),
  deleteMaterial: (material) =>
    api.request(`/api/materials/${encodeURIComponent(material)}`, { method: "DELETE" }),
  uploadMaterialExcel: (file, eventUser = "SYSTEM") =>
    _uploadExcel(
      `/api/materials/excel-upload?event_user=${encodeURIComponent(eventUser)}`,
      "UPLOAD MATERIAL",
      file
    ),
  getWarehouses: () => api.request("/api/warehouses"),
  saveWarehousesBulk: (rows) =>
    api.request("/api/warehouses/bulk", { method: "POST", body: JSON.stringify({ rows }) }),
  deleteWarehouse: (whereHouse) =>
    api.request(`/api/warehouses/${encodeURIComponent(whereHouse)}`, { method: "DELETE" }),
  uploadWarehouseExcel: (file, eventUser = "SYSTEM") =>
    _uploadExcel(
      `/api/warehouses/excel-upload?event_user=${encodeURIComponent(eventUser)}`,
      "UPLOAD WAREHOUSE",
      file
    ),
  getInventory: (wh = "전체") =>
    api.request(`/api/inventory?where_house=${encodeURIComponent(wh || "전체")}`),
  saveInventoryBulk: (rows) =>
    api.request("/api/inventory/bulk", { method: "POST", body: JSON.stringify({ rows }) }),
  deleteInventory: (whereHouse, material, status) =>
    api.request(
      `/api/inventory/${encodeURIComponent(whereHouse)}/${encodeURIComponent(material)}/${encodeURIComponent(status)}`,
      { method: "DELETE" }
    ),
  uploadInventoryExcel: (file, eventUser = "SYSTEM") =>
    _uploadExcel(
      `/api/inventory/excel-upload?event_user=${encodeURIComponent(eventUser)}`,
      "UPLOAD INVENTORY",
      file
    ),
  getBom: (management = "전체") =>
    api.request(`/api/bom?management=${encodeURIComponent(management || "전체")}`),
  saveBomBulk: (rows) =>
    api.request("/api/bom/bulk", { method: "POST", body: JSON.stringify({ rows }) }),
  deleteBom: (management, seq) =>
    api.request(`/api/bom/${encodeURIComponent(management)}/${encodeURIComponent(seq)}`, { method: "DELETE" }),
  uploadBomExcel: (file, eventUser = "SYSTEM") =>
    _uploadExcel(
      `/api/bom/excel-upload?event_user=${encodeURIComponent(eventUser)}`,
      "UPLOAD BOM",
      file
    ),
  getBomMaterialsForMove: (whereHouse, moveHouse, management) => {
    const qs = new URLSearchParams({
      where_house: whereHouse,
      move_house: moveHouse,
      management,
    });
    return api.request(`/api/material-moves/bom-materials?${qs.toString()}`);
  },
  executeMaterialMoves: (body) =>
    api.request("/api/material-moves/execute", { method: "POST", body: JSON.stringify(body) }),
  getReceiptMaterials: (management) =>
    api.request(`/api/material-receipts/bom-materials?management=${encodeURIComponent(management)}`),
  receiveMaterials: (body) =>
    api.request("/api/material-receipts", { method: "POST", body: JSON.stringify(body) }),
  getMaterialMoves: (limit = 50) => api.request(`/api/material-moves?limit=${limit}`),

  // 투입계획 / LOT
  getInputPlans: () => api.request("/api/input-plans"),
  saveInputPlan: (body) =>
    api.request("/api/input-plans", { method: "POST", body: JSON.stringify(body) }),
  createLots: (body) =>
    api.request("/api/lots/create", { method: "POST", body: JSON.stringify(body) }),
  getLots: (status = "", factory = "", line = "") => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (factory) params.set("factory", factory);
    if (line) params.set("line", line);
    const qs = params.toString();
    return api.request(`/api/lots${qs ? `?${qs}` : ""}`);
  },
  runLotProcess: (body) =>
    api.request("/api/lots/run", { method: "POST", body: JSON.stringify(body) }),
  stopLot: (body) =>
    api.request("/api/lots/stop", { method: "POST", body: JSON.stringify(body) }),
  releaseLot: (body) =>
    api.request("/api/lots/release", { method: "POST", body: JSON.stringify(body) }),
  getLotStops: (lotId) =>
    api.request(`/api/lots/${encodeURIComponent(lotId)}/stops`),
  getProcessResults: (limit = 50, lot = "") => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (lot) params.set("lot", lot);
    return api.request(`/api/process-results?${params.toString()}`);
  },
  getDefectRates: ({ startDate = "", endDate = "", factory = "", line = "", process = "", management = "" } = {}) => {
    const params = new URLSearchParams();
    if (startDate) params.set("start_date", startDate);
    if (endDate) params.set("end_date", endDate);
    if (factory) params.set("factory", String(factory));
    if (line) params.set("line", String(line));
    if (process) params.set("process", String(process));
    if (management) params.set("management", management);
    const qs = params.toString();
    return api.request(`/api/defect-rates${qs ? `?${qs}` : ""}`);
  },
  getSpecs: () => api.request("/api/specs"),
  saveSpecsBulk: (rows) =>
    api.request("/api/specs/bulk", { method: "POST", body: JSON.stringify({ rows }) }),
  deleteSpec: (spec) =>
    api.request(`/api/specs/${encodeURIComponent(spec)}`, { method: "DELETE" }),
  uploadSpecExcel: (file, eventUser = "SYSTEM") =>
    _uploadExcel(
      `/api/specs/excel-upload?event_user=${encodeURIComponent(eventUser)}`,
      "UPLOAD SPEC",
      file
    ),
  getManagementSpecs: (management, process, includeTemplate = false) => {
    const qs = new URLSearchParams({ management });
    if (process !== undefined && process !== null && process !== "") qs.set("process", String(process));
    if (includeTemplate) qs.set("include_template", "true");
    return api.request(`/api/management-specs?${qs.toString()}`);
  },
  saveManagementSpecsBulk: (rows) =>
    api.request("/api/management-specs/bulk", { method: "POST", body: JSON.stringify({ rows }) }),
  deleteManagementSpec: (management, process, spec) =>
    api.request(
      `/api/management-specs/${encodeURIComponent(management)}/${encodeURIComponent(process)}/${encodeURIComponent(spec)}`,
      { method: "DELETE" }
    ),
  getSpecResults: (lot, seq) => {
    const qs = new URLSearchParams({ lot });
    if (seq !== undefined && seq !== null && seq !== "") qs.set("seq", String(seq));
    return api.request(`/api/spec-results?${qs.toString()}`);
  },
  saveSpecResults: (body) =>
    api.request("/api/spec-results", { method: "POST", body: JSON.stringify(body) }),

  // 설비
  getMachines: (factory = "", status = "", line = "", process = "", limit = "") => {
    const params = new URLSearchParams();
    if (factory) params.set("factory", factory);
    if (status) params.set("status", status);
    if (line) params.set("line", line);
    if (process) params.set("process", process);
    if (limit) params.set("limit", limit);
    const qs = params.toString();
    return api.request(`/api/machines${qs ? `?${qs}` : ""}`);
  },
  saveMachinesBulk: (rows) =>
    api.request("/api/machines/bulk", { method: "POST", body: JSON.stringify({ rows }) }),
  deleteMachine: (machine) =>
    api.request(`/api/machines/${encodeURIComponent(machine)}`, { method: "DELETE" }),
  uploadMachineExcel: (file, eventUser = "SYSTEM") =>
    _uploadExcel(
      `/api/machines/excel-upload?event_user=${encodeURIComponent(eventUser)}`,
      "UPLOAD MACHINE",
      file
    ),
  getMachineStops: ({ startDate = "", endDate = "", factory = "", line = "", process = "", machine = "" } = {}) => {
    const params = new URLSearchParams();
    if (startDate) params.set("start_date", startDate);
    if (endDate) params.set("end_date", endDate);
    if (factory) params.set("factory", factory);
    if (line) params.set("line", line);
    if (process) params.set("process", process);
    if (machine) params.set("machine", machine);
    const qs = params.toString();
    return api.request(`/api/machine-stops${qs ? `?${qs}` : ""}`);
  },
  stopMachine: (body) =>
    api.request("/api/machines/stop", { method: "POST", body: JSON.stringify(body) }),
  releaseMachine: (body) =>
    api.request("/api/machines/release", { method: "POST", body: JSON.stringify(body) }),
};
