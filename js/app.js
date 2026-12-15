/**
 * Attendance-tracker — Interactive Application Controller
 * Connects live check-in ledger, KPI telemetry, SVG chart, policy simulator,
 * CSV export, modal, mobile drawer, and localStorage persistence.
 */
(function () {
  "use strict";

  const STORAGE_KEY = "attendance_tracker_entries_v1";
  const PLEDGE_KEY = "attendance_tracker_pledge_v1";
  const {
    COMMUTE_MODES,
    INITIAL_ENTRIES,
    WEEKLY_BASELINE,
    calculateCo2SavedKg
  } = window.AttendanceData;

  const state = {
    entries: loadEntries(),
    search: "",
    filterMode: "all",
    filterDept: "all",
    sortBy: "newest"
  };

  // Cached DOM references
  const dom = {
    liveClock: document.getElementById("live-clock"),
    navLinks: document.querySelectorAll(".primary-nav .nav-link"),
    navToggle: document.getElementById("nav-toggle"),
    mobileDrawer: document.getElementById("mobile-drawer"),
    closeDrawer: document.getElementById("close-drawer"),
    mobileNavLinks: document.querySelectorAll(".mobile-nav-link, .mobile-cta-close"),

    kpiTotalPresent: document.getElementById("kpi-total-present"),
    kpiBreakdown: document.getElementById("kpi-present-breakdown"),
    kpiCo2Saved: document.getElementById("kpi-co2-saved"),
    kpiGreenRate: document.getElementById("kpi-green-rate"),
    kpiStreak: document.getElementById("kpi-streak"),

    heroLiveList: document.getElementById("hero-live-list"),
    heroOnlineCount: document.getElementById("hero-online-count"),
    heroMiniRate: document.getElementById("hero-mini-rate"),
    heroMiniCo2: document.getElementById("hero-mini-co2"),

    checkinForm: document.getElementById("checkin-form"),
    memberName: document.getElementById("member-name"),
    nameError: document.getElementById("name-error"),
    memberDept: document.getElementById("member-dept"),
    presenceStatus: document.getElementById("presence-status"),
    commuteMode: document.getElementById("commute-mode"),
    commuteDistance: document.getElementById("commute-distance"),
    distanceHint: document.getElementById("distance-hint"),
    distanceError: document.getElementById("distance-error"),
    previewImpact: document.getElementById("preview-co2-impact"),
    previewBadge: document.getElementById("preview-badge"),
    presetChips: document.querySelectorAll(".chip[data-preset-name]"),

    searchInput: document.getElementById("search-input"),
    segButtons: document.querySelectorAll(".seg-btn[data-filter-mode]"),
    filterDept: document.getElementById("filter-dept"),
    sortBy: document.getElementById("sort-by"),
    ledgerCount: document.getElementById("ledger-count"),
    rosterList: document.getElementById("roster-list"),
    rosterEmpty: document.getElementById("roster-empty"),
    clearFiltersBtn: document.getElementById("clear-filters-btn"),
    exportCsvBtn: document.getElementById("export-csv-btn"),
    resetDataBtn: document.getElementById("reset-data-btn"),

    weeklyChartSvg: document.getElementById("weekly-chart-svg"),
    weeklyTotalBadge: document.getElementById("weekly-total-badge"),
    chartTooltip: document.getElementById("chart-tooltip"),

    syncSimBtn: document.getElementById("sync-sim-btn"),
    simTeamSize: document.getElementById("sim-team-size"),
    simTeamOut: document.getElementById("sim-team-out"),
    simRemoteDays: document.getElementById("sim-remote-days"),
    simRemoteOut: document.getElementById("sim-remote-out"),
    simActivePct: document.getElementById("sim-active-pct"),
    simActiveOut: document.getElementById("sim-active-out"),
    simAnnualCo2: document.getElementById("sim-annual-co2"),
    simProgressBar: document.getElementById("sim-progress-bar"),
    simTrees: document.getElementById("sim-trees"),
    simKwh: document.getElementById("sim-kwh"),

    pledgeForm: document.getElementById("pledge-form"),
    pledgeEmail: document.getElementById("pledge-email"),
    pledgeCommitment: document.getElementById("pledge-commitment"),
    pledgeFeedback: document.getElementById("pledge-feedback"),

    modal: document.getElementById("methodology-modal"),
    modalBackdrop: document.getElementById("modal-backdrop"),
    modalClose: document.getElementById("modal-close"),
    factorTableBody: document.getElementById("factor-table-body"),
    modalTriggers: [
      document.getElementById("open-methodology-header"),
      document.getElementById("mobile-methodology-btn"),
      document.getElementById("open-methodology-btn"),
      document.getElementById("manifesto-factors-btn"),
      document.getElementById("footer-methodology-btn")
    ].filter(Boolean),
    footerExportBtn: document.getElementById("footer-export-btn"),
    whatsappLinks: [
      document.getElementById("whatsapp-fab"),
      document.getElementById("footer-whatsapp-link")
    ].filter(Boolean),
    toastContainer: document.getElementById("toast-container")
  };

  /* ------------------------------------------------------------------------
     Storage Helpers
     ------------------------------------------------------------------------ */
  function loadEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneInitialEntries();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length ? parsed : cloneInitialEntries();
    } catch (_) {
      return cloneInitialEntries();
    }
  }

  function cloneInitialEntries() {
    return INITIAL_ENTRIES.map((item) => Object.assign({}, item));
  }

  function saveEntries() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.entries));
    } catch (_) {
      // Ignore storage quota errors gracefully
    }
  }

  /* ------------------------------------------------------------------------
     Live Clock & Scrollspy
     ------------------------------------------------------------------------ */
  function updateClock() {
    if (!dom.liveClock) return;
    const now = new Date();
    const formatted = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    });
    dom.liveClock.textContent = formatted;
    dom.liveClock.setAttribute("datetime", now.toISOString());
  }

  function initScrollSpyAndReveal() {
    const sections = ["features", "how-it-works", "tracker", "impact"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if ("IntersectionObserver" in window) {
      const navObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const id = entry.target.id;
            dom.navLinks.forEach((link) => {
              link.classList.toggle("is-active", link.dataset.section === id);
            });
          });
        },
        { rootMargin: "-35% 0px -55% 0px" }
      );
      sections.forEach((sec) => navObserver.observe(sec));

      const revealEls = document.querySelectorAll(".reveal");
      const revealObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.14 }
      );
      revealEls.forEach((el) => revealObserver.observe(el));
    } else {
      document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-visible"));
    }
  }

  /* ------------------------------------------------------------------------
     KPI & Telemetry Calculations
     ------------------------------------------------------------------------ */
  function computeSummaryStats() {
    const activeEntries = state.entries.filter((e) => e.status !== "Away");
    const totalActive = activeEntries.length;
    const onSiteCount = activeEntries.filter((e) => e.status === "On-Site" || e.status === "Field").length;
    const remoteCount = activeEntries.filter((e) => e.status === "Remote").length;

    let totalCo2Saved = 0;
    let greenCount = 0;

    activeEntries.forEach((entry) => {
      totalCo2Saved += calculateCo2SavedKg(entry.mode, entry.distance);
      const modeObj = COMMUTE_MODES[entry.mode];
      if (modeObj && modeObj.isGreen) greenCount += 1;
    });

    const greenRate = totalActive > 0 ? Math.round((greenCount / totalActive) * 100) : 0;
    const streakDays = greenRate >= 75 ? 15 : 14;

    return {
      totalActive,
      onSiteCount,
      remoteCount,
      totalCo2Saved: Number(totalCo2Saved.toFixed(1)),
      greenRate,
      streakDays
    };
  }

  function renderKpis() {
    const stats = computeSummaryStats();
    dom.kpiTotalPresent.textContent = String(stats.totalActive);
    dom.kpiBreakdown.textContent = `${stats.onSiteCount} on-site · ${stats.remoteCount} remote`;
    dom.kpiCo2Saved.textContent = stats.totalCo2Saved.toFixed(1);
    dom.kpiGreenRate.textContent = String(stats.greenRate);
    dom.kpiStreak.textContent = String(stats.streakDays);
    return stats;
  }

  /* ------------------------------------------------------------------------
     Check-In Form & Live Carbon Preview
     ------------------------------------------------------------------------ */
  function syncFormModeState() {
    const mode = dom.commuteMode.value;
    const isRemote = mode === "remote";
    if (isRemote) {
      dom.commuteDistance.value = "0";
      dom.commuteDistance.disabled = true;
      dom.presenceStatus.value = "Remote";
      dom.distanceHint.textContent = "Avoided avg: 14 km";
    } else {
      dom.commuteDistance.disabled = false;
      if (Number(dom.commuteDistance.value) === 0) {
        dom.commuteDistance.value = "14";
      }
      if (dom.presenceStatus.value === "Remote") {
        dom.presenceStatus.value = "On-Site";
      }
      dom.distanceHint.textContent = "Baseline: 14 km";
    }
    updateImpactPreview();
  }

  function updateImpactPreview() {
    const modeId = dom.commuteMode.value;
    const dist = Number(dom.commuteDistance.value) || 0;
    const saved = calculateCo2SavedKg(modeId, dist);
    const modeObj = COMMUTE_MODES[modeId] || COMMUTE_MODES.car;

    dom.previewImpact.textContent = saved > 0 ? `+${saved.toFixed(2)} kg CO₂` : "0.00 kg CO₂";
    dom.previewBadge.textContent = modeObj.tierLabel;
  }

  function handleCheckinSubmit(event) {
    event.preventDefault();
    dom.nameError.textContent = "";
    dom.distanceError.textContent = "";

    const name = dom.memberName.value.trim();
    const mode = dom.commuteMode.value;
    const distance = mode === "remote" ? 0 : Number(dom.commuteDistance.value);

    let hasError = false;
    if (name.length < 2) {
      dom.nameError.textContent = "Please enter at least 2 characters.";
      hasError = true;
    }
    if (mode !== "remote" && (Number.isNaN(distance) || distance < 0 || distance > 250)) {
      dom.distanceError.textContent = "Enter a distance between 0 and 250 km.";
      hasError = true;
    }
    if (hasError) return;

    const now = new Date();
    const timestamp = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    });

    const newEntry = {
      id: "att-" + Date.now(),
      name,
      department: dom.memberDept.value,
      status: dom.presenceStatus.value,
      mode,
      distance,
      timestamp
    };

    state.entries.unshift(newEntry);
    saveEntries();
    renderAll();

    const saved = calculateCo2SavedKg(mode, distance);
    showToast(`${name} checked in (${saved.toFixed(2)} kg CO₂ avoided).`);

    dom.memberName.value = "";
    dom.memberName.focus();
  }

  /* ------------------------------------------------------------------------
     Roster Filtering, Sorting & Safe DOM Rendering
     ------------------------------------------------------------------------ */
  function getFilteredEntries() {
    const query = state.search.trim().toLowerCase();

    const filtered = state.entries.filter((entry) => {
      const modeObj = COMMUTE_MODES[entry.mode] || COMMUTE_MODES.car;
      if (query) {
        const matchName = entry.name.toLowerCase().includes(query);
        const matchDept = entry.department.toLowerCase().includes(query);
        const matchMode = modeObj.label.toLowerCase().includes(query);
        if (!matchName && !matchDept && !matchMode) return false;
      }

      if (state.filterDept !== "all" && entry.department !== state.filterDept) {
        return false;
      }

      if (state.filterMode === "zero" && modeObj.tier !== "zero") return false;
      if (state.filterMode === "transit" && modeObj.tier !== "transit") return false;
      if (state.filterMode === "remote" && entry.mode !== "remote" && entry.status !== "Remote") {
        return false;
      }

      return true;
    });

    if (state.sortBy === "co2-desc") {
      filtered.sort(
        (a, b) => calculateCo2SavedKg(b.mode, b.distance) - calculateCo2SavedKg(a.mode, a.distance)
      );
    } else if (state.sortBy === "name-asc") {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    }

    return filtered;
  }

  function createLedgerRow(entry) {
    const modeObj = COMMUTE_MODES[entry.mode] || COMMUTE_MODES.car;
    const saved = entry.status === "Away" ? 0 : calculateCo2SavedKg(entry.mode, entry.distance);

    const row = document.createElement("article");
    row.className = "ledger-row";
    row.dataset.id = entry.id;

    // Left block
    const main = document.createElement("div");
    main.className = "ledger-main";

    const topLine = document.createElement("div");
    topLine.className = "ledger-top-line";

    const nameEl = document.createElement("span");
    nameEl.className = "member-name";
    nameEl.textContent = entry.name;

    const unitEl = document.createElement("span");
    unitEl.className = "unit-pill";
    unitEl.textContent = entry.department;

    const modeEl = document.createElement("span");
    modeEl.className = "mode-pill " + (modeObj.isGreen ? "is-green" : "is-high");
    modeEl.textContent = modeObj.shortLabel;

    topLine.append(nameEl, unitEl, modeEl);

    const subLine = document.createElement("div");
    subLine.className = "ledger-sub";

    const distSpan = document.createElement("span");
    distSpan.textContent = entry.mode === "remote" ? "Zero commute" : `${entry.distance} km round-trip`;

    const timeSpan = document.createElement("span");
    timeSpan.textContent = `Logged ${entry.timestamp}`;

    subLine.append(distSpan, timeSpan);
    main.append(topLine, subLine);

    // Right block
    const right = document.createElement("div");
    right.className = "ledger-right";

    const deltaEl = document.createElement("span");
    deltaEl.className = "co2-delta" + (saved <= 0 ? " is-zero" : "");
    deltaEl.textContent = saved > 0 ? `+${saved.toFixed(2)} kg CO₂` : "0.00 kg CO₂";

    const actions = document.createElement("div");
    actions.className = "row-actions";

    const statusBtn = document.createElement("button");
    statusBtn.type = "button";
    statusBtn.className = "status-toggle";
    statusBtn.dataset.action = "cycle-status";
    statusBtn.dataset.id = entry.id;
    statusBtn.title = "Click to cycle attendance status";
    statusBtn.textContent = entry.status;

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "delete-btn";
    delBtn.dataset.action = "delete";
    delBtn.dataset.id = entry.id;
    delBtn.setAttribute("aria-label", `Remove ${entry.name} from ledger`);
    delBtn.innerHTML = "&times;";

    actions.append(statusBtn, delBtn);
    right.append(deltaEl, actions);

    row.append(main, right);
    return row;
  }

  function renderLedger() {
    const items = getFilteredEntries();
    dom.rosterList.innerHTML = "";

    const total = state.entries.length;
    dom.ledgerCount.textContent = `SHOWING ${items.length} OF ${total} ENTRIES`;

    if (items.length === 0) {
      dom.rosterEmpty.hidden = false;
      return;
    }

    dom.rosterEmpty.hidden = true;
    const fragment = document.createDocumentFragment();
    items.forEach((entry) => fragment.appendChild(createLedgerRow(entry)));
    dom.rosterList.appendChild(fragment);
  }

  function handleRosterClick(event) {
    const btn = event.target.closest("button[data-action]");
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;

    if (action === "delete") {
      const target = state.entries.find((e) => e.id === id);
      state.entries = state.entries.filter((e) => e.id !== id);
      saveEntries();
      renderAll();
      if (target) showToast(`Removed ${target.name} from ledger.`);
    } else if (action === "cycle-status") {
      const cycle = ["On-Site", "Remote", "Field", "Away"];
      const entry = state.entries.find((e) => e.id === id);
      if (!entry) return;
      const nextIdx = (cycle.indexOf(entry.status) + 1) % cycle.length;
      entry.status = cycle[nextIdx];
      saveEntries();
      renderAll();
    }
  }

  /* ------------------------------------------------------------------------
     Weekly Telemetry SVG Chart (Interactive Tooltips)
     ------------------------------------------------------------------------ */
  function renderWeeklyChart(stats) {
    const svg = dom.weeklyChartSvg;
    if (!svg) return;

    const data = WEEKLY_BASELINE.map((d) =>
      d.isLive ? { day: d.day, co2Kg: stats.totalCo2Saved, greenPct: stats.greenRate } : d
    );

    const weeklySum = data.reduce((acc, d) => acc + d.co2Kg, 0);
    dom.weeklyTotalBadge.textContent = `${weeklySum.toFixed(1)} kg / wk`;

    const W = 640;
    const H = 280;
    const padL = 44;
    const padR = 24;
    const padT = 26;
    const padB = 40;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxCo2 = Math.max(30, ...data.map((d) => d.co2Kg)) * 1.15;

    const ns = "http://www.w3.org/2000/svg";
    svg.innerHTML = "";

    // Horizontal gridlines
    [0, 0.25, 0.5, 0.75, 1].forEach((ratio) => {
      const y = padT + plotH * (1 - ratio);
      const line = document.createElementNS(ns, "line");
      line.setAttribute("x1", String(padL));
      line.setAttribute("x2", String(W - padR));
      line.setAttribute("y1", String(y));
      line.setAttribute("y2", String(y));
      line.setAttribute("stroke", "rgba(244,243,238,0.12)");
      line.setAttribute("stroke-dasharray", ratio === 0 ? "none" : "3 3");
      svg.appendChild(line);

      const label = document.createElementNS(ns, "text");
      label.setAttribute("x", String(padL - 8));
      label.setAttribute("y", String(y + 4));
      label.setAttribute("text-anchor", "end");
      label.setAttribute("fill", "#A2ABA2");
      label.setAttribute("font-family", "JetBrains Mono, monospace");
      label.setAttribute("font-size", "10");
      label.textContent = `${Math.round(maxCo2 * ratio)}kg`;
      svg.appendChild(label);
    });

    const stepX = plotW / data.length;
    const barW = Math.min(54, stepX * 0.46);
    const polylinePoints = [];

    data.forEach((d, idx) => {
      const centerX = padL + stepX * idx + stepX / 2;
      const barH = (d.co2Kg / maxCo2) * plotH;
      const barY = padT + plotH - barH;
      const barX = centerX - barW / 2;

      // Green rate polyline coordinate
      const rateY = padT + plotH - (d.greenPct / 100) * plotH;
      polylinePoints.push(`${centerX},${rateY}`);

      // Interactive group
      const g = document.createElementNS(ns, "g");
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", `${d.day}: ${d.co2Kg.toFixed(1)} kg CO2 avoided, ${d.greenPct}% green rate`);
      g.style.cursor = "pointer";

      const rect = document.createElementNS(ns, "rect");
      rect.setAttribute("x", String(barX));
      rect.setAttribute("y", String(barY));
      rect.setAttribute("width", String(barW));
      rect.setAttribute("height", String(Math.max(2, barH)));
      rect.setAttribute("rx", "4");
      rect.setAttribute("fill", d.day === "TODAY" ? "#34D399" : "rgba(52, 211, 153, 0.72)");
      g.appendChild(rect);

      const dayTxt = document.createElementNS(ns, "text");
      dayTxt.setAttribute("x", String(centerX));
      dayTxt.setAttribute("y", String(H - 14));
      dayTxt.setAttribute("text-anchor", "middle");
      dayTxt.setAttribute("fill", d.day === "TODAY" ? "#34D399" : "#FFFFFF");
      dayTxt.setAttribute("font-family", "JetBrains Mono, monospace");
      dayTxt.setAttribute("font-size", "11");
      dayTxt.setAttribute("font-weight", d.day === "TODAY" ? "700" : "500");
      dayTxt.textContent = d.day;
      g.appendChild(dayTxt);

      const showTip = () => {
        dom.chartTooltip.hidden = false;
        dom.chartTooltip.textContent = `${d.day} · ${d.co2Kg.toFixed(1)} kg CO₂ · ${d.greenPct}% Green`;
        rect.setAttribute("fill", "#FFFFFF");
      };

      const hideTip = () => {
        dom.chartTooltip.hidden = true;
        rect.setAttribute("fill", d.day === "TODAY" ? "#34D399" : "rgba(52, 211, 153, 0.72)");
      };

      g.addEventListener("mouseenter", showTip);
      g.addEventListener("focus", showTip);
      g.addEventListener("mouseleave", hideTip);
      g.addEventListener("blur", hideTip);

      svg.appendChild(g);
    });

    // Overlay Green Rate % trend line
    const linePath = document.createElementNS(ns, "polyline");
    linePath.setAttribute("points", polylinePoints.join(" "));
    linePath.setAttribute("fill", "none");
    linePath.setAttribute("stroke", "#F4F3EE");
    linePath.setAttribute("stroke-width", "2");
    linePath.setAttribute("pointer-events", "none");
    svg.appendChild(linePath);

    polylinePoints.forEach((pt) => {
      const [cx, cy] = pt.split(",");
      const dot = document.createElementNS(ns, "circle");
      dot.setAttribute("cx", cx);
      dot.setAttribute("cy", cy);
      dot.setAttribute("r", "4");
      dot.setAttribute("fill", "#111512");
      dot.setAttribute("stroke", "#F4F3EE");
      dot.setAttribute("stroke-width", "2");
      dot.setAttribute("pointer-events", "none");
      svg.appendChild(dot);
    });
  }

  /* ------------------------------------------------------------------------
     Hybrid Policy Simulator
     ------------------------------------------------------------------------ */
  function updateSimulator() {
    const team = Number(dom.simTeamSize.value);
    const remoteDays = Number(dom.simRemoteDays.value);
    const activePct = Number(dom.simActivePct.value) / 100;

    dom.simTeamOut.textContent = `${team} members`;
    dom.simRemoteOut.textContent = `${remoteDays} day${remoteDays === 1 ? "" : "s"}`;
    dom.simActiveOut.textContent = `${Math.round(activePct * 100)}%`;

    // 48 working weeks/yr; avg 14 km round-trip baseline (2.39 kg gross - 0.29 home overhead = 2.10 kg remote net)
    const weeksPerYear = 48;
    const onSiteDays = 5 - remoteDays;
    const annualRemoteCo2Kg = team * remoteDays * weeksPerYear * 2.1;
    const annualActiveTransitKg = team * onSiteDays * weeksPerYear * activePct * 1.92;
    const totalTonnes = (annualRemoteCo2Kg + annualActiveTransitKg) / 1000;

    const trees = Math.round(totalTonnes * 45.9); // ~21.8 kg CO2 / mature tree / yr
    const officeKwhSaved = Math.round(team * remoteDays * weeksPerYear * 3.4);

    dom.simAnnualCo2.textContent = totalTonnes.toFixed(1);
    dom.simTrees.textContent = `${trees.toLocaleString()} trees`;
    dom.simKwh.textContent = `${officeKwhSaved.toLocaleString()} kWh`;

    // Progress bar relative to theoretical max for chosen team size
    const maxTonnes = (team * 5 * weeksPerYear * 2.1) / 1000;
    const fillPct = maxTonnes > 0 ? Math.min(100, Math.round((totalTonnes / maxTonnes) * 100)) : 0;
    dom.simProgressBar.style.width = `${fillPct}%`;
  }

  function syncSimulatorWithRoster() {
    const stats = computeSummaryStats();
    const teamSize = Math.max(5, Math.min(500, Math.round(stats.totalActive / 5) * 5 || 10));
    const remoteRatio = stats.totalActive > 0 ? stats.remoteCount / stats.totalActive : 0.4;
    const remoteDays = Math.min(5, Math.max(0, Math.round(remoteRatio * 5)));

    dom.simTeamSize.value = String(teamSize);
    dom.simRemoteDays.value = String(remoteDays);
    dom.simActivePct.value = String(Math.round(stats.greenRate / 5) * 5);
    updateSimulator();
    showToast("Simulator synced with live roster telemetry.");
  }

  /* ------------------------------------------------------------------------
     CSV Export, Reset & Studio Pledge
     ------------------------------------------------------------------------ */
  function exportCsv() {
    const header = ["ID", "Name", "Department", "Status", "CommuteMode", "DistanceKm", "CO2SavedKg", "LoggedTime"];
    const rows = state.entries.map((e) => {
      const modeLabel = (COMMUTE_MODES[e.mode] && COMMUTE_MODES[e.mode].label) || e.mode;
      const saved = e.status === "Away" ? 0 : calculateCo2SavedKg(e.mode, e.distance);
      return [e.id, e.name, e.department, e.status, modeLabel, e.distance, saved.toFixed(2), e.timestamp]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(",");
    });

    const csvContent = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `attendance-tracker-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast("CSV sustainability ledger downloaded.");
  }

  function resetDemoData() {
    state.entries = cloneInitialEntries();
    state.search = "";
    state.filterMode = "all";
    state.filterDept = "all";
    state.sortBy = "newest";

    dom.searchInput.value = "";
    dom.filterDept.value = "all";
    dom.sortBy.value = "newest";
    dom.segButtons.forEach((b) => b.classList.toggle("is-active", b.dataset.filterMode === "all"));

    saveEntries();
    renderAll();
    showToast("Demo ledger restored.");
  }

  function handlePledgeSubmit(event) {
    event.preventDefault();
    const email = dom.pledgeEmail.value.trim();
    const commitment = dom.pledgeCommitment.value;
    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!isValid) {
      dom.pledgeFeedback.classList.add("is-error");
      dom.pledgeFeedback.textContent = "Please enter a valid organization email address.";
      return;
    }

    dom.pledgeFeedback.classList.remove("is-error");
    dom.pledgeFeedback.textContent = `Confirmed: ${email} registered for "${commitment}".`;
    try {
      localStorage.setItem(PLEDGE_KEY, JSON.stringify({ email, commitment, date: new Date().toISOString() }));
    } catch (_) {}
    dom.pledgeEmail.value = "";
    showToast("Studio sustainability pledge recorded.");
  }

  /* ------------------------------------------------------------------------
     Modal, Mobile Drawer & Toast Helpers
     ------------------------------------------------------------------------ */
  function populateFactorTable() {
    if (!dom.factorTableBody) return;
    dom.factorTableBody.innerHTML = "";
    Object.values(COMMUTE_MODES).forEach((m) => {
      const tr = document.createElement("tr");
      const td1 = document.createElement("td");
      td1.textContent = m.label;
      const td2 = document.createElement("td");
      td2.textContent = `${m.factorGPerKm} g CO₂e/km`;
      const td3 = document.createElement("td");
      td3.textContent = m.tierLabel;
      tr.append(td1, td2, td3);
      dom.factorTableBody.appendChild(tr);
    });
  }

  function openModal() {
    dom.modal.hidden = false;
    document.body.style.overflow = "hidden";
    dom.modalClose.focus();
  }

  function closeModal() {
    dom.modal.hidden = true;
    document.body.style.overflow = "";
  }

  function openDrawer() {
    dom.mobileDrawer.classList.add("is-open");
    dom.mobileDrawer.setAttribute("aria-hidden", "false");
    dom.navToggle.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
  }

  function closeDrawer() {
    dom.mobileDrawer.classList.remove("is-open");
    dom.mobileDrawer.setAttribute("aria-hidden", "true");
    dom.navToggle.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  }

  function showToast(message) {
    if (!dom.toastContainer) return;
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    dom.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3400);
  }

  /* ------------------------------------------------------------------------
     Render Orchestration & Event Wiring
     ------------------------------------------------------------------------ */
  function renderHeroControlCard(stats) {
    if (dom.heroOnlineCount) {
      dom.heroOnlineCount.textContent = `${stats.totalActive} team members logged`;
    }
    if (dom.heroMiniRate) {
      dom.heroMiniRate.textContent = `${stats.greenRate}% GREEN`;
    }
    if (dom.heroMiniCo2) {
      dom.heroMiniCo2.textContent = `${stats.totalCo2Saved.toFixed(1)} kg`;
    }
    if (!dom.heroLiveList) return;

    const ranked = state.entries
      .filter((e) => e.status !== "Away")
      .map((e) => ({
        name: e.name,
        saved: calculateCo2SavedKg(e.mode, e.distance)
      }))
      .sort((a, b) => b.saved - a.saved)
      .slice(0, 3);

    dom.heroLiveList.innerHTML = "";
    const ranks = ["1st", "2nd", "3rd"];
    const classes = ["rank-1", "rank-2", "rank-3"];

    ranked.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = `leader-row ${classes[index] || "rank-3"}`;

      const badge = document.createElement("span");
      badge.className = "leader-rank-badge";
      badge.textContent = ranks[index] || `${index + 1}`;

      const name = document.createElement("span");
      name.className = "leader-name";
      name.textContent = item.name;

      const co2 = document.createElement("span");
      co2.className = "leader-co2";
      co2.textContent = `+${item.saved.toFixed(1)} kg`;

      li.append(badge, name, co2);
      dom.heroLiveList.appendChild(li);
    });
  }

  function updateWhatsappLinks(stats) {
    if (!dom.whatsappLinks.length) return;
    const summary = `Attendance-tracker Daily Update: ${stats.totalActive} check-ins (${stats.onSiteCount} on-site, ${stats.remoteCount} remote), ${stats.totalCo2Saved.toFixed(1)} kg CO2 avoided today (${stats.greenRate}% green transit).`;
    const href = `https://wa.me/?text=${encodeURIComponent(summary)}`;
    dom.whatsappLinks.forEach((link) => {
      link.setAttribute("href", href);
    });
  }

  function renderAll() {
    const stats = renderKpis();
    renderHeroControlCard(stats);
    renderLedger();
    renderWeeklyChart(stats);
    updateWhatsappLinks(stats);
  }

  function bindEvents() {
    // Check-in form
    dom.commuteMode.addEventListener("change", syncFormModeState);
    dom.commuteDistance.addEventListener("input", updateImpactPreview);
    dom.checkinForm.addEventListener("submit", handleCheckinSubmit);

    // Quick-fill preset chips
    dom.presetChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        dom.memberName.value = chip.dataset.presetName || "";
        dom.memberDept.value = chip.dataset.presetDept || "Architecture";
        dom.commuteMode.value = chip.dataset.presetMode || "bike";
        dom.commuteDistance.value = chip.dataset.presetDist || "10";
        syncFormModeState();
        dom.memberName.focus();
      });
    });

    // Ledger filters & actions
    dom.searchInput.addEventListener("input", (e) => {
      state.search = e.target.value;
      renderLedger();
    });

    dom.segButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filterMode = btn.dataset.filterMode;
        dom.segButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
        renderLedger();
      });
    });

    dom.filterDept.addEventListener("change", (e) => {
      state.filterDept = e.target.value;
      renderLedger();
    });

    dom.sortBy.addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      renderLedger();
    });

    dom.clearFiltersBtn.addEventListener("click", () => {
      state.search = "";
      state.filterMode = "all";
      state.filterDept = "all";
      dom.searchInput.value = "";
      dom.filterDept.value = "all";
      dom.segButtons.forEach((b) => b.classList.toggle("is-active", b.dataset.filterMode === "all"));
      renderLedger();
    });

    dom.rosterList.addEventListener("click", handleRosterClick);
    dom.exportCsvBtn.addEventListener("click", exportCsv);
    dom.footerExportBtn.addEventListener("click", exportCsv);
    dom.resetDataBtn.addEventListener("click", resetDemoData);

    // Simulator sliders
    [dom.simTeamSize, dom.simRemoteDays, dom.simActivePct].forEach((input) => {
      input.addEventListener("input", updateSimulator);
    });
    dom.syncSimBtn.addEventListener("click", syncSimulatorWithRoster);

    // Pledge form
    dom.pledgeForm.addEventListener("submit", handlePledgeSubmit);

    // Modal triggers & escape
    dom.modalTriggers.forEach((btn) =>
      btn.addEventListener("click", () => {
        closeDrawer();
        openModal();
      })
    );
    dom.modalClose.addEventListener("click", closeModal);
    dom.modalBackdrop.addEventListener("click", closeModal);

    // Mobile drawer
    dom.navToggle.addEventListener("click", openDrawer);
    dom.closeDrawer.addEventListener("click", closeDrawer);
    dom.mobileNavLinks.forEach((link) => link.addEventListener("click", closeDrawer));

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!dom.modal.hidden) closeModal();
        if (dom.mobileDrawer.classList.contains("is-open")) closeDrawer();
      }
    });
  }

  function init() {
    updateClock();
    setInterval(updateClock, 1000);
    populateFactorTable();
    syncFormModeState();
    updateSimulator();
    renderAll();
    bindEvents();
    initScrollSpyAndReveal();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
