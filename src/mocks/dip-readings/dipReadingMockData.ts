import { DipReading, DipVarianceStatus } from "@/types/dip-reading";
import { mockFuelTanks } from "@/mocks/tanks/tankMockData";

/**
 * Helper to determine variance severity status based on physical vs book stock difference.
 */
export function calculateDipVarianceStatus(
  varianceLitres: number,
  bookStockLitres: number
): DipVarianceStatus {
  const absLitres = Math.abs(varianceLitres);
  const absPct = bookStockLitres > 0 ? (absLitres / bookStockLitres) * 100 : 0;

  if (absLitres > 150 || absPct > 1.5) return "Critical";
  if (absLitres > 50 || absPct > 0.5) return "Warning";
  return "Normal";
}

function getRelativeDateString(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().split("T")[0];
}

const TODAY = getRelativeDateString(0);
const YESTERDAY = getRelativeDateString(-1);
const TWO_DAYS_AGO = getRelativeDateString(-2);

/**
 * Realistic mock dataset for Daily Dip Meter Readings across active stations.
 */
export const mockDipReadings: DipReading[] = [
  // ==========================================================
  // STATION 1: Highway Super Fuels (stn-01) - Today's Opening Dips (TK-01 & TK-02 logged, TK-03 & TK-04 pending)
  // ==========================================================
  {
    id: "dip-01-01",
    stationId: "stn-01",
    tankId: mockFuelTanks[0].id,
    tankNumber: mockFuelTanks[0].tankNumber,
    tankName: mockFuelTanks[0].name,
    fuelType: mockFuelTanks[0].fuelType,
    readingDate: TODAY,
    readingType: "OPENING",
    dipLevelCm: 184.2,
    waterLevelMm: 0.0,
    temperatureC: 28.4,
    densityObserved: 744.8,
    measuredVolumeLitres: 15285,
    bookStockLitres: 15300,
    varianceLitres: -15,
    variancePercent: -0.1,
    varianceStatus: "Normal",
    recordedBy: "usr-mgr-01",
    recordedByName: "Rajesh Kumar",
    recordedAt: `${TODAY}T06:05:00.000Z`,
    notes: "Morning opening dip rod & water-finding paste test clean.",
    createdAt: `${TODAY}T06:05:00.000Z`,
    updatedAt: `${TODAY}T06:05:00.000Z`,
  },
  {
    id: "dip-01-02",
    stationId: "stn-01",
    tankId: mockFuelTanks[1].id,
    tankNumber: mockFuelTanks[1].tankNumber,
    tankName: mockFuelTanks[1].name,
    fuelType: mockFuelTanks[1].fuelType,
    readingDate: TODAY,
    readingType: "OPENING",
    dipLevelCm: 48.5,
    waterLevelMm: 1.5,
    temperatureC: 27.9,
    densityObserved: 832.1,
    measuredVolumeLitres: 2040,
    bookStockLitres: 2100,
    varianceLitres: -60,
    variancePercent: -2.86,
    varianceStatus: "Critical",
    recordedBy: "usr-mgr-01",
    recordedByName: "Rajesh Kumar",
    recordedAt: `${TODAY}T06:12:00.000Z`,
    notes: "Low stock alert; trace water (1.5 mm) detected — schedule drain check & urgent tanker indent.",
    createdAt: `${TODAY}T06:12:00.000Z`,
    updatedAt: `${TODAY}T06:12:00.000Z`,
  },

  // Yesterday's Closing & Opening Dips for stn-01
  {
    id: "dip-01-03",
    stationId: "stn-01",
    tankId: mockFuelTanks[0].id,
    tankNumber: mockFuelTanks[0].tankNumber,
    tankName: mockFuelTanks[0].name,
    fuelType: mockFuelTanks[0].fuelType,
    readingDate: YESTERDAY,
    readingType: "CLOSING",
    dipLevelCm: 184.4,
    waterLevelMm: 0.0,
    temperatureC: 29.1,
    densityObserved: 744.2,
    measuredVolumeLitres: 15312,
    bookStockLitres: 15300,
    varianceLitres: 12,
    variancePercent: 0.08,
    varianceStatus: "Normal",
    recordedBy: "usr-mgr-01",
    recordedByName: "Rajesh Kumar",
    recordedAt: `${YESTERDAY}T22:05:00.000Z`,
    notes: "Closing dip reconciled against evening shift meter readings.",
    createdAt: `${YESTERDAY}T22:05:00.000Z`,
    updatedAt: `${YESTERDAY}T22:05:00.000Z`,
  },
  {
    id: "dip-01-04",
    stationId: "stn-01",
    tankId: mockFuelTanks[2].id,
    tankNumber: mockFuelTanks[2].tankNumber,
    tankName: mockFuelTanks[2].name,
    fuelType: mockFuelTanks[2].fuelType,
    readingDate: YESTERDAY,
    readingType: "CLOSING",
    dipLevelCm: 61.2,
    waterLevelMm: 0.0,
    temperatureC: 28.8,
    densityObserved: 752.4,
    measuredVolumeLitres: 2282,
    bookStockLitres: 2300,
    varianceLitres: -18,
    variancePercent: -0.78,
    varianceStatus: "Warning",
    recordedBy: "usr-mgr-01",
    recordedByName: "Rajesh Kumar",
    recordedAt: `${YESTERDAY}T22:10:00.000Z`,
    notes: "XP95 tank below 20% threshold; indent placed.",
    createdAt: `${YESTERDAY}T22:10:00.000Z`,
    updatedAt: `${YESTERDAY}T22:10:00.000Z`,
  },
  {
    id: "dip-01-05",
    stationId: "stn-01",
    tankId: mockFuelTanks[3].id,
    tankNumber: mockFuelTanks[3].tankNumber,
    tankName: mockFuelTanks[3].name,
    fuelType: mockFuelTanks[3].fuelType,
    readingDate: YESTERDAY,
    readingType: "CLOSING",
    dipLevelCm: 171.8,
    waterLevelMm: 0.0,
    temperatureC: 28.5,
    densityObserved: 831.6,
    measuredVolumeLitres: 13675,
    bookStockLitres: 13650,
    varianceLitres: 25,
    variancePercent: 0.18,
    varianceStatus: "Normal",
    recordedBy: "usr-mgr-01",
    recordedByName: "Rajesh Kumar",
    recordedAt: `${YESTERDAY}T22:15:00.000Z`,
    notes: "Commercial bay HSD tank within tolerance.",
    createdAt: `${YESTERDAY}T22:15:00.000Z`,
    updatedAt: `${YESTERDAY}T22:15:00.000Z`,
  },
  {
    id: "dip-01-06",
    stationId: "stn-01",
    tankId: mockFuelTanks[0].id,
    tankNumber: mockFuelTanks[0].tankNumber,
    tankName: mockFuelTanks[0].name,
    fuelType: mockFuelTanks[0].fuelType,
    readingDate: TWO_DAYS_AGO,
    readingType: "OPENING",
    dipLevelCm: 176.0,
    waterLevelMm: 0.0,
    temperatureC: 27.6,
    densityObserved: 745.0,
    measuredVolumeLitres: 14488,
    bookStockLitres: 14500,
    varianceLitres: -12,
    variancePercent: -0.08,
    varianceStatus: "Normal",
    recordedBy: "usr-mgr-01",
    recordedByName: "Rajesh Kumar",
    recordedAt: `${TWO_DAYS_AGO}T06:00:00.000Z`,
    notes: "Pre-decantation opening dip.",
    createdAt: `${TWO_DAYS_AGO}T06:00:00.000Z`,
    updatedAt: `${TWO_DAYS_AGO}T06:00:00.000Z`,
  },

  // ==========================================================
  // STATION 2: City Center Auto Care (stn-02)
  // ==========================================================
  {
    id: "dip-02-01",
    stationId: "stn-02",
    tankId: mockFuelTanks[4].id,
    tankNumber: mockFuelTanks[4].tankNumber,
    tankName: mockFuelTanks[4].name,
    fuelType: mockFuelTanks[4].fuelType,
    readingDate: TODAY,
    readingType: "OPENING",
    dipLevelCm: 162.4,
    waterLevelMm: 0.0,
    temperatureC: 26.2,
    densityObserved: 745.1,
    measuredVolumeLitres: 10190,
    bookStockLitres: 10200,
    varianceLitres: -10,
    variancePercent: -0.1,
    varianceStatus: "Normal",
    recordedBy: "usr-mgr-02",
    recordedByName: "Ananya Deshmukh",
    recordedAt: `${TODAY}T06:10:00.000Z`,
    notes: "Opening dip verified.",
    createdAt: `${TODAY}T06:10:00.000Z`,
    updatedAt: `${TODAY}T06:10:00.000Z`,
  },
];
