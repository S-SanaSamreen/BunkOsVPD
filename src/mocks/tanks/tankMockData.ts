import { FuelTank } from "@/types/tank";
import { MOCK_FUEL_TYPES } from "@/mocks/dispensers/dispenserMockData";

/**
 * Isolated development mock dataset for Fuel Tanks & Fuel Grade Configuration.
 * Demonstrates variable tank numbers, capacities, and fuel associations per station.
 */
export const mockFuelTanks: FuelTank[] = [
  // ==========================================
  // STATION 1: Highway Super Fuels (stn-01) - 4 Tanks (80,000 L total)
  // ==========================================
  {
    id: "tnk-01-01",
    stationId: "stn-01",
    tankNumber: "TK-01",
    name: "Underground Tank 01 (MS Petrol)",
    capacity: 20000,
    fuelType: MOCK_FUEL_TYPES[0], // MS
    operatingStatus: "Open",
    status: "Active",
    createdAt: "2024-03-15T08:30:00Z",
    updatedAt: "2026-09-28T14:20:00Z",
  },
  {
    id: "tnk-01-02",
    stationId: "stn-01",
    tankNumber: "TK-02",
    name: "Underground Tank 02 (HSD Diesel - Primary)",
    capacity: 25000,
    fuelType: MOCK_FUEL_TYPES[1], // HSD
    operatingStatus: "Open",
    status: "Active",
    createdAt: "2024-03-15T08:30:00Z",
    updatedAt: "2026-09-28T14:20:00Z",
  },
  {
    id: "tnk-01-03",
    stationId: "stn-01",
    tankNumber: "TK-03",
    name: "Underground Tank 03 (XP95 Premium Petrol)",
    capacity: 15000,
    fuelType: MOCK_FUEL_TYPES[2], // XP95
    operatingStatus: "Open",
    status: "Active",
    createdAt: "2024-03-15T08:30:00Z",
    updatedAt: "2026-09-28T14:20:00Z",
  },
  {
    id: "tnk-01-04",
    stationId: "stn-01",
    tankNumber: "TK-04",
    name: "Underground Tank 04 (HSD Diesel - Commercial Bay)",
    capacity: 20000,
    fuelType: MOCK_FUEL_TYPES[1], // HSD
    operatingStatus: "Open",
    status: "Active",
    createdAt: "2024-03-15T08:30:00Z",
    updatedAt: "2026-09-28T14:20:00Z",
  },

  // ==========================================
  // STATION 2: City Center Auto Care (stn-02) - 3 Tanks (45,000 L total)
  // ==========================================
  {
    id: "tnk-02-01",
    stationId: "stn-02",
    tankNumber: "TK-01",
    name: "Underground Tank 01 (MS Petrol)",
    capacity: 15000,
    fuelType: MOCK_FUEL_TYPES[0], // MS
    operatingStatus: "Open",
    status: "Active",
    createdAt: "2024-06-10T10:00:00Z",
    updatedAt: "2026-09-29T09:15:00Z",
  },
  {
    id: "tnk-02-02",
    stationId: "stn-02",
    tankNumber: "TK-02",
    name: "Underground Tank 02 (HSD Diesel)",
    capacity: 20000,
    fuelType: MOCK_FUEL_TYPES[1], // HSD
    operatingStatus: "Open",
    status: "Active",
    createdAt: "2024-06-10T10:00:00Z",
    updatedAt: "2026-09-29T09:15:00Z",
  },
  {
    id: "tnk-02-03",
    stationId: "stn-02",
    tankNumber: "TK-03",
    name: "Underground Tank 03 (XP95 Premium Petrol)",
    capacity: 10000,
    fuelType: MOCK_FUEL_TYPES[2], // XP95
    operatingStatus: "Open",
    status: "Active",
    createdAt: "2024-06-10T10:00:00Z",
    updatedAt: "2026-09-29T09:15:00Z",
  },

  // ==========================================
  // STATION 3: Expressway Fuel Hub (stn-03) - 6 Tanks (185,000 L total)
  // ==========================================
  {
    id: "tnk-03-01",
    stationId: "stn-03",
    tankNumber: "TK-01",
    name: "Underground Tank 01 (MS Petrol)",
    capacity: 30000,
    fuelType: MOCK_FUEL_TYPES[0], // MS
    operatingStatus: "Open",
    status: "Active",
    createdAt: "2024-09-01T11:45:00Z",
    updatedAt: "2026-09-30T07:45:00Z",
  },
  {
    id: "tnk-03-02",
    stationId: "stn-03",
    tankNumber: "TK-02",
    name: "Underground Tank 02 (MS Petrol Reserve)",
    capacity: 25000,
    fuelType: MOCK_FUEL_TYPES[0], // MS
    operatingStatus: "Open",
    status: "Active",
    createdAt: "2024-09-01T11:45:00Z",
    updatedAt: "2026-09-30T07:45:00Z",
  },
  {
    id: "tnk-03-03",
    stationId: "stn-03",
    tankNumber: "TK-03",
    name: "Underground Tank 03 (HSD Diesel - Main)",
    capacity: 40000,
    fuelType: MOCK_FUEL_TYPES[1], // HSD
    operatingStatus: "Open",
    status: "Active",
    createdAt: "2024-09-01T11:45:00Z",
    updatedAt: "2026-09-30T07:45:00Z",
  },
  {
    id: "tnk-03-04",
    stationId: "stn-03",
    tankNumber: "TK-04",
    name: "Underground Tank 04 (HSD Diesel - Highway)",
    capacity: 40000,
    fuelType: MOCK_FUEL_TYPES[1], // HSD
    operatingStatus: "Open",
    status: "Active",
    createdAt: "2024-09-01T11:45:00Z",
    updatedAt: "2026-09-30T07:45:00Z",
  },
  {
    id: "tnk-03-05",
    stationId: "stn-03",
    tankNumber: "TK-05",
    name: "Underground Tank 05 (XP95 Premium Petrol)",
    capacity: 20000,
    fuelType: MOCK_FUEL_TYPES[2], // XP95
    operatingStatus: "Open",
    status: "Active",
    createdAt: "2024-09-01T11:45:00Z",
    updatedAt: "2026-09-30T07:45:00Z",
  },
  {
    id: "tnk-03-06",
    stationId: "stn-03",
    tankNumber: "TK-06",
    name: "Underground Tank 06 (HSD Commercial Fleet)",
    capacity: 30000,
    fuelType: MOCK_FUEL_TYPES[1], // HSD
    operatingStatus: "Open",
    status: "Active",
    createdAt: "2024-09-01T11:45:00Z",
    updatedAt: "2026-09-30T07:45:00Z",
  },

  // ==========================================
  // STATION 4: Metro Junction Bunk (stn-04) - 3 Tanks (60,000 L total)
  // ==========================================
  {
    id: "tnk-04-01",
    stationId: "stn-04",
    tankNumber: "TK-01",
    name: "Underground Tank 01 (MS Petrol)",
    capacity: 20000,
    fuelType: MOCK_FUEL_TYPES[0], // MS
    operatingStatus: "Open",
    status: "Active",
    createdAt: "2025-01-20T09:00:00Z",
    updatedAt: "2026-09-25T16:30:00Z",
  },
  {
    id: "tnk-04-02",
    stationId: "stn-04",
    tankNumber: "TK-02",
    name: "Underground Tank 02 (HSD Diesel)",
    capacity: 25000,
    fuelType: MOCK_FUEL_TYPES[1], // HSD
    operatingStatus: "Open",
    status: "Active",
    createdAt: "2025-01-20T09:00:00Z",
    updatedAt: "2026-09-25T16:30:00Z",
  },
  {
    id: "tnk-04-03",
    stationId: "stn-04",
    tankNumber: "TK-03",
    name: "Underground Tank 03 (XP95 Premium Petrol)",
    capacity: 15000,
    fuelType: MOCK_FUEL_TYPES[2], // XP95
    operatingStatus: "Open",
    status: "Active",
    createdAt: "2025-01-20T09:00:00Z",
    updatedAt: "2026-09-25T16:30:00Z",
  },

  // ==========================================
  // STATION 5: Ring Road Petro Station (stn-05) - 3 Tanks (Inactive)
  // ==========================================
  {
    id: "tnk-05-01",
    stationId: "stn-05",
    tankNumber: "TK-01",
    name: "Underground Tank 01 (MS Petrol)",
    capacity: 15000,
    fuelType: MOCK_FUEL_TYPES[0], // MS
    operatingStatus: "Closed",
    status: "Inactive",
    createdAt: "2025-04-12T14:10:00Z",
    updatedAt: "2026-08-15T11:00:00Z",
  },
  {
    id: "tnk-05-02",
    stationId: "stn-05",
    tankNumber: "TK-02",
    name: "Underground Tank 02 (HSD Diesel)",
    capacity: 20000,
    fuelType: MOCK_FUEL_TYPES[1], // HSD
    operatingStatus: "Closed",
    status: "Inactive",
    createdAt: "2025-04-12T14:10:00Z",
    updatedAt: "2026-08-15T11:00:00Z",
  },
  {
    id: "tnk-05-03",
    stationId: "stn-05",
    tankNumber: "TK-03",
    name: "Underground Tank 03 (XP95 Premium Petrol)",
    capacity: 10000,
    fuelType: MOCK_FUEL_TYPES[2], // XP95
    operatingStatus: "Closed",
    status: "Inactive",
    createdAt: "2025-04-12T14:10:00Z",
    updatedAt: "2026-08-15T11:00:00Z",
  },

  // ==========================================
  // STATION 6: Coastal Highway Outpost (stn-06) - 2 Tanks (Maintenance)
  // ==========================================
  {
    id: "tnk-06-01",
    stationId: "stn-06",
    tankNumber: "TK-01",
    name: "Underground Tank 01 (MS Petrol)",
    capacity: 10000,
    fuelType: MOCK_FUEL_TYPES[0], // MS
    operatingStatus: "Maintenance",
    status: "Inactive",
    createdAt: "2025-08-05T12:00:00Z",
    updatedAt: "2026-09-10T10:30:00Z",
  },
  {
    id: "tnk-06-02",
    stationId: "stn-06",
    tankNumber: "TK-02",
    name: "Underground Tank 02 (HSD Diesel)",
    capacity: 15000,
    fuelType: MOCK_FUEL_TYPES[1], // HSD
    operatingStatus: "Maintenance",
    status: "Inactive",
    createdAt: "2025-08-05T12:00:00Z",
    updatedAt: "2026-09-10T10:30:00Z",
  },
];
