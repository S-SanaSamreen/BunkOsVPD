import { FuelDispenser, FuelTypeRef } from "@/types/dispenser";

/**
 * Standard fuel type references for nozzle assignments.
 */
export const MOCK_FUEL_TYPES: FuelTypeRef[] = [
  {
    id: "ft-ms",
    name: "MS (Petrol)",
    code: "MS",
    badgeVariant: "petrol",
  },
  {
    id: "ft-hsd",
    name: "HSD (High Speed Diesel)",
    code: "HSD",
    badgeVariant: "diesel",
  },
  {
    id: "ft-xp95",
    name: "XP95 (Premium Petrol)",
    code: "XP95",
    badgeVariant: "premium",
  },
  {
    id: "ft-cng",
    name: "CNG (Compressed Natural Gas)",
    code: "CNG",
    badgeVariant: "cng",
  },
  {
    id: "ft-lpg",
    name: "Auto LPG",
    code: "LPG",
    badgeVariant: "lpg",
  },
  {
    id: "ft-power",
    name: "Power",
    code: "POWER",
    badgeVariant: "premium",
  },
];

/**
 * Isolated development mock dataset for Fuel Dispensers & Nozzles.
 * Demonstrates variable counts of dispensers per station and variable nozzles per dispenser.
 */
export const mockFuelDispensers: FuelDispenser[] = [
  // ==========================================
  // STATION 1: Highway Super Fuels (stn-01) - 1 Dispenser, 4 Nozzles
  // ==========================================
  {
    id: "dsp-01-01",
    stationId: "stn-01",
    dispenserNumber: "D-01",
    name: "Dispenser 1 (Bay A)",
    makeModel: "Tokheim Quantium 510 MPD",
    operatingStatus: "Open",
    status: "Active",
    nozzleCount: 4,
    nozzles: [
      {
        id: "nz-01-01-01",
        stationId: "stn-01",
        dispenserId: "dsp-01-01",
        nozzleNumber: "N-01",
        fuelType: MOCK_FUEL_TYPES[0], // MS
        status: "Active",
        createdAt: "2024-03-15T09:00:00Z",
        updatedAt: "2026-09-28T10:00:00Z",
      },
      {
        id: "nz-01-01-02",
        stationId: "stn-01",
        dispenserId: "dsp-01-01",
        nozzleNumber: "N-02",
        fuelType: MOCK_FUEL_TYPES[1], // HSD
        status: "Active",
        createdAt: "2024-03-15T09:00:00Z",
        updatedAt: "2026-09-28T10:00:00Z",
      },
      {
        id: "nz-01-01-03",
        stationId: "stn-01",
        dispenserId: "dsp-01-01",
        nozzleNumber: "N-03",
        fuelType: MOCK_FUEL_TYPES[2], // XP95
        status: "Active",
        createdAt: "2024-03-15T09:00:00Z",
        updatedAt: "2026-09-28T10:00:00Z",
      },
      {
        id: "nz-01-01-04",
        stationId: "stn-01",
        dispenserId: "dsp-01-01",
        nozzleNumber: "N-04",
        fuelType: MOCK_FUEL_TYPES[5], // Power
        status: "Active",
        createdAt: "2024-03-15T09:00:00Z",
        updatedAt: "2026-09-28T10:00:00Z",
      },
    ],
    createdAt: "2024-03-15T08:30:00Z",
    updatedAt: "2026-09-28T14:20:00Z",
  },
  // stn-02 dispensers removed per requirements
  /*
  {
    id: "dsp-01-02",
    stationId: "stn-01",
    dispenserNumber: "D-02",
    name: "Dispenser 02 (Bay B - Mixed Forecourt)",
    makeModel: "Tokheim Quantium 510 MPD",
    operatingStatus: "Open",
    status: "Active",
    nozzleCount: 3,
    nozzles: [
      {
        id: "nz-01-02-01",
        stationId: "stn-01",
        dispenserId: "dsp-01-02",
        nozzleNumber: "N-01",
        fuelType: MOCK_FUEL_TYPES[0], // MS
        status: "Active",
        createdAt: "2024-03-15T09:00:00Z",
        updatedAt: "2026-09-28T10:00:00Z",
      },
      {
        id: "nz-01-02-02",
        stationId: "stn-01",
        dispenserId: "dsp-01-02",
        nozzleNumber: "N-02",
        fuelType: MOCK_FUEL_TYPES[1], // HSD
        status: "Active",
        createdAt: "2024-03-15T09:00:00Z",
        updatedAt: "2026-09-28T10:00:00Z",
      },
      {
        id: "nz-01-02-03",
        stationId: "stn-01",
        dispenserId: "dsp-01-02",
        nozzleNumber: "N-03",
        fuelType: MOCK_FUEL_TYPES[3], // CNG
        status: "Active",
        createdAt: "2024-03-15T09:00:00Z",
        updatedAt: "2026-09-28T10:00:00Z",
      },
    ],
    createdAt: "2024-03-15T08:30:00Z",
    updatedAt: "2026-09-28T14:20:00Z",
  },
  {
    id: "dsp-01-03",
    stationId: "stn-01",
    dispenserNumber: "D-03",
    name: "Dispenser 03 (Bay C - High-Flow Truck Bay)",
    makeModel: "Gilbarco Encore 500S High Flow",
    operatingStatus: "Open",
    status: "Active",
    nozzleCount: 2,
    nozzles: [
      {
        id: "nz-01-03-01",
        stationId: "stn-01",
        dispenserId: "dsp-01-03",
        nozzleNumber: "N-01",
        fuelType: MOCK_FUEL_TYPES[1], // HSD
        status: "Active",
        createdAt: "2024-03-15T09:00:00Z",
        updatedAt: "2026-09-28T10:00:00Z",
      },
      {
        id: "nz-01-03-02",
        stationId: "stn-01",
        dispenserId: "dsp-01-03",
        nozzleNumber: "N-02",
        fuelType: MOCK_FUEL_TYPES[1], // HSD
        status: "Active",
        createdAt: "2024-03-15T09:00:00Z",
        updatedAt: "2026-09-28T10:00:00Z",
      },
    ],
    createdAt: "2024-03-15T08:30:00Z",
    updatedAt: "2026-09-28T14:20:00Z",
  },
  {
    id: "dsp-01-04",
    stationId: "stn-01",
    dispenserNumber: "D-04",
    name: "Dispenser 04 (Bay D - 4-Wheeler Passenger)",
    makeModel: "Wayne Helix 5000",
    operatingStatus: "Open",
    status: "Active",
    nozzleCount: 4,
    nozzles: [
      {
        id: "nz-01-04-01",
        stationId: "stn-01",
        dispenserId: "dsp-01-04",
        nozzleNumber: "N-01",
        fuelType: MOCK_FUEL_TYPES[0], // MS
        status: "Active",
        createdAt: "2024-03-15T09:00:00Z",
        updatedAt: "2026-09-28T10:00:00Z",
      },
      {
        id: "nz-01-04-02",
        stationId: "stn-01",
        dispenserId: "dsp-01-04",
        nozzleNumber: "N-02",
        fuelType: MOCK_FUEL_TYPES[1], // HSD
        status: "Active",
        createdAt: "2024-03-15T09:00:00Z",
        updatedAt: "2026-09-28T10:00:00Z",
      },
      {
        id: "nz-01-04-03",
        stationId: "stn-01",
        dispenserId: "dsp-01-04",
        nozzleNumber: "N-03",
        fuelType: MOCK_FUEL_TYPES[2], // XP95
        status: "Active",
        createdAt: "2024-03-15T09:00:00Z",
        updatedAt: "2026-09-28T10:00:00Z",
      },
      {
        id: "nz-01-04-04",
        stationId: "stn-01",
        dispenserId: "dsp-01-04",
        nozzleNumber: "N-04",
        fuelType: MOCK_FUEL_TYPES[0], // MS
        status: "Active",
        createdAt: "2024-03-15T09:00:00Z",
        updatedAt: "2026-09-28T10:00:00Z",
      },
    ],
    createdAt: "2024-03-15T08:30:00Z",
    updatedAt: "2026-09-28T14:20:00Z",
  },
  {
    id: "dsp-01-05",
    stationId: "stn-01",
    dispenserNumber: "D-05",
    name: "Dispenser 05 (Bay E - Alternative Fuels)",
    makeModel: "Midco SureFill AutoLPG",
    operatingStatus: "Open",
    status: "Active",
    nozzleCount: 2,
    nozzles: [
      {
        id: "nz-01-05-01",
        stationId: "stn-01",
        dispenserId: "dsp-01-05",
        nozzleNumber: "N-01",
        fuelType: MOCK_FUEL_TYPES[4], // LPG
        status: "Active",
        createdAt: "2024-03-15T09:00:00Z",
        updatedAt: "2026-09-28T10:00:00Z",
      },
      {
        id: "nz-01-05-02",
        stationId: "stn-01",
        dispenserId: "dsp-01-05",
        nozzleNumber: "N-02",
        fuelType: MOCK_FUEL_TYPES[4], // LPG
        status: "Active",
        createdAt: "2024-03-15T09:00:00Z",
        updatedAt: "2026-09-28T10:00:00Z",
      },
    ],
    createdAt: "2024-03-15T08:30:00Z",
    updatedAt: "2026-09-28T14:20:00Z",
  },
  {
    id: "dsp-01-06",
    stationId: "stn-01",
    dispenserNumber: "D-06",
    name: "Dispenser 06 (Bay F - Standby Unit)",
    makeModel: "Gilbarco Legacy Single",
    operatingStatus: "Maintenance",
    status: "Inactive",
    nozzleCount: 1,
    nozzles: [
      {
        id: "nz-01-06-01",
        stationId: "stn-01",
        dispenserId: "dsp-01-06",
        nozzleNumber: "N-01",
        fuelType: MOCK_FUEL_TYPES[1], // HSD
        status: "Inactive",
        createdAt: "2024-03-15T09:00:00Z",
        updatedAt: "2026-09-28T10:00:00Z",
      },
    ],
    createdAt: "2024-03-15T08:30:00Z",
    updatedAt: "2026-09-28T14:20:00Z",
  },

  // ==========================================
  // STATION 2: City Center Auto Care (stn-02) - 4 Dispensers, 12 Nozzles
  // ==========================================
  {
    id: "dsp-02-01",
    stationId: "stn-02",
    dispenserNumber: "D-01",
    name: "Dispenser 01 (City Lane A)",
    makeModel: "Tokheim Quantium 510",
    operatingStatus: "Open",
    status: "Active",
    nozzleCount: 3,
    nozzles: [
      {
        id: "nz-02-01-01",
        stationId: "stn-02",
        dispenserId: "dsp-02-01",
        nozzleNumber: "N-01",
        fuelType: MOCK_FUEL_TYPES[0], // MS
        status: "Active",
        createdAt: "2024-06-10T10:00:00Z",
        updatedAt: "2026-09-29T09:15:00Z",
      },
      {
        id: "nz-02-01-02",
        stationId: "stn-02",
        dispenserId: "dsp-02-01",
        nozzleNumber: "N-02",
        fuelType: MOCK_FUEL_TYPES[1], // HSD
        status: "Active",
        createdAt: "2024-06-10T10:00:00Z",
        updatedAt: "2026-09-29T09:15:00Z",
      },
      {
        id: "nz-02-01-03",
        stationId: "stn-02",
        dispenserId: "dsp-02-01",
        nozzleNumber: "N-03",
        fuelType: MOCK_FUEL_TYPES[2], // XP95
        status: "Active",
        createdAt: "2024-06-10T10:00:00Z",
        updatedAt: "2026-09-29T09:15:00Z",
      },
    ],
    createdAt: "2024-06-10T10:00:00Z",
    updatedAt: "2026-09-29T09:15:00Z",
  },
  {
    id: "dsp-02-02",
    stationId: "stn-02",
    dispenserNumber: "D-02",
    name: "Dispenser 02 (City Lane B)",
    makeModel: "Tokheim Quantium 510",
    operatingStatus: "Open",
    status: "Active",
    nozzleCount: 3,
    nozzles: [
      {
        id: "nz-02-02-01",
        stationId: "stn-02",
        dispenserId: "dsp-02-02",
        nozzleNumber: "N-01",
        fuelType: MOCK_FUEL_TYPES[0],
        status: "Active",
        createdAt: "2024-06-10T10:00:00Z",
        updatedAt: "2026-09-29T09:15:00Z",
      },
      {
        id: "nz-02-02-02",
        stationId: "stn-02",
        dispenserId: "dsp-02-02",
        nozzleNumber: "N-02",
        fuelType: MOCK_FUEL_TYPES[1],
        status: "Active",
        createdAt: "2024-06-10T10:00:00Z",
        updatedAt: "2026-09-29T09:15:00Z",
      },
      {
        id: "nz-02-02-03",
        stationId: "stn-02",
        dispenserId: "dsp-02-02",
        nozzleNumber: "N-03",
        fuelType: MOCK_FUEL_TYPES[2],
        status: "Active",
        createdAt: "2024-06-10T10:00:00Z",
        updatedAt: "2026-09-29T09:15:00Z",
      },
    ],
    createdAt: "2024-06-10T10:00:00Z",
    updatedAt: "2026-09-29T09:15:00Z",
  },
  {
    id: "dsp-02-03",
    stationId: "stn-02",
    dispenserNumber: "D-03",
    name: "Dispenser 03 (City Lane C)",
    makeModel: "Wayne Helix 5000",
    operatingStatus: "Open",
    status: "Active",
    nozzleCount: 4,
    nozzles: [
      {
        id: "nz-02-03-01",
        stationId: "stn-02",
        dispenserId: "dsp-02-03",
        nozzleNumber: "N-01",
        fuelType: MOCK_FUEL_TYPES[0],
        status: "Active",
        createdAt: "2024-06-10T10:00:00Z",
        updatedAt: "2026-09-29T09:15:00Z",
      },
      {
        id: "nz-02-03-02",
        stationId: "stn-02",
        dispenserId: "dsp-02-03",
        nozzleNumber: "N-02",
        fuelType: MOCK_FUEL_TYPES[0],
        status: "Active",
        createdAt: "2024-06-10T10:00:00Z",
        updatedAt: "2026-09-29T09:15:00Z",
      },
      {
        id: "nz-02-03-03",
        stationId: "stn-02",
        dispenserId: "dsp-02-03",
        nozzleNumber: "N-03",
        fuelType: MOCK_FUEL_TYPES[1],
        status: "Active",
        createdAt: "2024-06-10T10:00:00Z",
        updatedAt: "2026-09-29T09:15:00Z",
      },
      {
        id: "nz-02-03-04",
        stationId: "stn-02",
        dispenserId: "dsp-02-03",
        nozzleNumber: "N-04",
        fuelType: MOCK_FUEL_TYPES[1],
        status: "Active",
        createdAt: "2024-06-10T10:00:00Z",
        updatedAt: "2026-09-29T09:15:00Z",
      },
    ],
    createdAt: "2024-06-10T10:00:00Z",
    updatedAt: "2026-09-29T09:15:00Z",
  },
  {
    id: "dsp-02-04",
    stationId: "stn-02",
    dispenserNumber: "D-04",
    name: "Dispenser 04 (City Lane D)",
    makeModel: "Gilbarco Legacy Dual",
    operatingStatus: "Open",
    status: "Active",
    nozzleCount: 2,
    nozzles: [
      {
        id: "nz-02-04-01",
        stationId: "stn-02",
        dispenserId: "dsp-02-04",
        nozzleNumber: "N-01",
        fuelType: MOCK_FUEL_TYPES[0],
        status: "Active",
        createdAt: "2024-06-10T10:00:00Z",
        updatedAt: "2026-09-29T09:15:00Z",
      },
      {
        id: "nz-02-04-02",
        stationId: "stn-02",
        dispenserId: "dsp-02-04",
        nozzleNumber: "N-02",
        fuelType: MOCK_FUEL_TYPES[1],
        status: "Active",
        createdAt: "2024-06-10T10:00:00Z",
        updatedAt: "2026-09-29T09:15:00Z",
      },
    ],
    createdAt: "2024-06-10T10:00:00Z",
    updatedAt: "2026-09-29T09:15:00Z",
  },
  */
];
