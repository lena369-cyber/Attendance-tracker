/**
 * Attendance-tracker — Sustainability Reference Data & Emission Factors
 * Attaches to window.AttendanceData for zero-bundler local & server compatibility.
 */
(function (global) {
  "use strict";

  const BASELINE_CAR_G_PER_KM = 171;
  const REMOTE_AVOIDED_COMMUTE_KM = 14;
  const REMOTE_HOME_OVERHEAD_KG = 0.29; // Marginal home workstation energy draw

  const COMMUTE_MODES = {
    remote: {
      id: "remote",
      label: "Remote / Zero-Transit",
      shortLabel: "Remote",
      factorGPerKm: 0,
      tier: "zero",
      tierLabel: "ZERO-TRANSIT",
      isGreen: true
    },
    walk: {
      id: "walk",
      label: "Walking",
      shortLabel: "Walk",
      factorGPerKm: 0,
      tier: "zero",
      tierLabel: "ZERO-EMISSION",
      isGreen: true
    },
    bike: {
      id: "bike",
      label: "Bicycle / E-Bike",
      shortLabel: "Bicycle",
      factorGPerKm: 5,
      tier: "zero",
      tierLabel: "LOW-CARBON",
      isGreen: true
    },
    transit: {
      id: "transit",
      label: "Electric Rail / Transit",
      shortLabel: "Transit",
      factorGPerKm: 35,
      tier: "transit",
      tierLabel: "SHARED TRANSIT",
      isGreen: true
    },
    ev: {
      id: "ev",
      label: "Electric Vehicle",
      shortLabel: "EV",
      factorGPerKm: 52,
      tier: "transit",
      tierLabel: "ELECTRIFIED",
      isGreen: true
    },
    carpool: {
      id: "carpool",
      label: "Carpool (2+ Riders)",
      shortLabel: "Carpool",
      factorGPerKm: 85,
      tier: "transit",
      tierLabel: "SHARED RIDE",
      isGreen: true
    },
    car: {
      id: "car",
      label: "Solo Petrol Car",
      shortLabel: "Solo Car",
      factorGPerKm: 171,
      tier: "high",
      tierLabel: "BASELINE",
      isGreen: false
    }
  };

  /**
   * Computes net CO2 saved (kg) compared against a solo petrol commute.
   * @param {string} modeId
   * @param {number} distanceKm
   * @returns {number}
   */
  function calculateCo2SavedKg(modeId, distanceKm) {
    if (modeId === "remote") {
      const grossSaved = (BASELINE_CAR_G_PER_KM * REMOTE_AVOIDED_COMMUTE_KM) / 1000;
      return Math.max(0, Number((grossSaved - REMOTE_HOME_OVERHEAD_KG).toFixed(2)));
    }
    const mode = COMMUTE_MODES[modeId] || COMMUTE_MODES.car;
    const dist = Math.max(0, Number(distanceKm) || 0);
    const deltaG = Math.max(0, BASELINE_CAR_G_PER_KM - mode.factorGPerKm);
    return Number(((deltaG * dist) / 1000).toFixed(2));
  }

  const INITIAL_ENTRIES = [
    {
      id: "att-101",
      name: "Clara Lindqvist",
      department: "Architecture",
      status: "On-Site",
      mode: "bike",
      distance: 12,
      timestamp: "08:42"
    },
    {
      id: "att-102",
      name: "Marcus Thorne",
      department: "Engineering",
      status: "Remote",
      mode: "remote",
      distance: 0,
      timestamp: "08:55"
    },
    {
      id: "att-103",
      name: "Sora Takahashi",
      department: "Design",
      status: "On-Site",
      mode: "transit",
      distance: 22,
      timestamp: "09:04"
    },
    {
      id: "att-104",
      name: "Amara Diallo",
      department: "Research",
      status: "On-Site",
      mode: "walk",
      distance: 6,
      timestamp: "09:11"
    },
    {
      id: "att-105",
      name: "Jonas Weber",
      department: "Operations",
      status: "Field",
      mode: "ev",
      distance: 28,
      timestamp: "09:19"
    },
    {
      id: "att-106",
      name: "Priya Nair",
      department: "Engineering",
      status: "Remote",
      mode: "remote",
      distance: 0,
      timestamp: "09:27"
    },
    {
      id: "att-107",
      name: "Lucas Moreau",
      department: "Architecture",
      status: "On-Site",
      mode: "car",
      distance: 16,
      timestamp: "09:34"
    }
  ];

  // Historical Mon-Thu baseline; Friday (today) updates dynamically from live ledger
  const WEEKLY_BASELINE = [
    { day: "MON", co2Kg: 18.4, greenPct: 82 },
    { day: "TUE", co2Kg: 21.6, greenPct: 88 },
    { day: "WED", co2Kg: 19.2, greenPct: 84 },
    { day: "THU", co2Kg: 23.1, greenPct: 91 },
    { day: "TODAY", co2Kg: 0, greenPct: 0, isLive: true }
  ];

  global.AttendanceData = {
    BASELINE_CAR_G_PER_KM,
    COMMUTE_MODES,
    INITIAL_ENTRIES,
    WEEKLY_BASELINE,
    calculateCo2SavedKg
  };
})(window);
