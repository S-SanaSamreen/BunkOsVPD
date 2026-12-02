import {
  LubricantCategory,
  LubricantPackOption,
  LubricantProduct,
  LubricantSaleEntry,
} from "@/types/lubricants";

export const LUBRICANT_CATEGORIES: LubricantCategory[] = [
  "Engine Oils",
  "Gear & Transmission Fluids",
  "Coolants & Brake Fluids",
  "Grease",
  "Emission & Maintenance Fluids",
];

function liquidPacks(
  options: Array<{
    id: string;
    label: string;
    unitKind: LubricantPackOption["unitKind"];
    unitLabel: string;
    ml: number;
    defaultRate: number;
  }>,
  looseRatePerMl?: number
): LubricantPackOption[] {
  const mapped: LubricantPackOption[] = options.map((opt) => ({
    id: opt.id,
    label: opt.label,
    unitKind: opt.unitKind,
    unitLabel: opt.unitLabel,
    netQuantity: opt.ml >= 1000 ? Number((opt.ml / 1000).toFixed(2)) : opt.ml,
    netUnit: opt.ml >= 1000 ? "L" : "ml",
    baseQuantity: opt.ml,
    baseUnit: "ml",
    defaultRate: opt.defaultRate,
  }));

  if (looseRatePerMl !== undefined) {
    mapped.push({
      id: "loose-ml",
      label: "Loose (ml)",
      unitKind: "ml",
      unitLabel: "ml",
      netQuantity: 1,
      netUnit: "ml",
      baseQuantity: 1,
      baseUnit: "ml",
      defaultRate: looseRatePerMl,
    });
  }

  return mapped;
}

export const LUBRICANT_SUGGESTIONS: LubricantProduct[] = [
  // =========================================================
  // 1. ENGINE OILS
  // =========================================================
  // 2-Wheeler Engine Oil (4T)
  {
    id: "lub-4t-10w30",
    name: "2-Wheeler Engine Oil (4T) 10W-30",
    category: "Engine Oils",
    subCategory: "2-Wheeler Engine Oil (4T)",
    gradeOrVariant: "10W-30",
    vehicleApplication: "Bikes & Scooters",
    defaultPackId: "pack-900ml",
    packOptions: liquidPacks(
      [
        { id: "pack-800ml", label: "800ml Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 800, defaultRate: 340 },
        { id: "pack-900ml", label: "900ml Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 900, defaultRate: 380 },
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 420 },
      ],
      0.42
    ),
  },
  {
    id: "lub-4t-20w40",
    name: "2-Wheeler Engine Oil (4T) 20W-40",
    category: "Engine Oils",
    subCategory: "2-Wheeler Engine Oil (4T)",
    gradeOrVariant: "20W-40",
    vehicleApplication: "Bikes & Scooters",
    defaultPackId: "pack-900ml",
    packOptions: liquidPacks(
      [
        { id: "pack-900ml", label: "900ml Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 900, defaultRate: 360 },
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 400 },
      ],
      0.4
    ),
  },
  {
    id: "lub-4t-20w50",
    name: "2-Wheeler Engine Oil (4T) 20W-50",
    category: "Engine Oils",
    subCategory: "2-Wheeler Engine Oil (4T)",
    gradeOrVariant: "20W-50",
    vehicleApplication: "Bikes & Scooters",
    defaultPackId: "pack-1l",
    packOptions: liquidPacks(
      [
        { id: "pack-900ml", label: "900ml Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 900, defaultRate: 390 },
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 435 },
      ],
      0.44
    ),
  },

  // Passenger Car Motor Oil (PCMO): 5W-30, 15W-40, 0W-20 (Mineral, Semi-Synthetic, Full Synthetic)
  {
    id: "lub-pcmo-5w30-mineral",
    name: "Passenger Car Motor Oil (PCMO) 5W-30 Mineral",
    category: "Engine Oils",
    subCategory: "Passenger Car Motor Oil (PCMO)",
    gradeOrVariant: "5W-30 • Mineral",
    baseType: "Mineral",
    vehicleApplication: "Passenger Cars (Petrol / CNG)",
    defaultPackId: "pack-1l",
    packOptions: liquidPacks(
      [
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 460 },
        { id: "pack-3.5l", label: "3.5L Can", unitKind: "cans", unitLabel: "Cans", ml: 3500, defaultRate: 1550 },
        { id: "pack-4l", label: "4L Can", unitKind: "cans", unitLabel: "Cans", ml: 4000, defaultRate: 1750 },
      ],
      0.46
    ),
  },
  {
    id: "lub-pcmo-5w30-semi",
    name: "Passenger Car Motor Oil (PCMO) 5W-30 Semi-Synthetic",
    category: "Engine Oils",
    subCategory: "Passenger Car Motor Oil (PCMO)",
    gradeOrVariant: "5W-30 • Semi-Synthetic",
    baseType: "Semi-Synthetic",
    vehicleApplication: "Passenger Cars & SUVs",
    defaultPackId: "pack-1l",
    packOptions: liquidPacks(
      [
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 580 },
        { id: "pack-3.5l", label: "3.5L Can", unitKind: "cans", unitLabel: "Cans", ml: 3500, defaultRate: 1950 },
        { id: "pack-4l", label: "4L Can", unitKind: "cans", unitLabel: "Cans", ml: 4000, defaultRate: 2200 },
      ],
      0.58
    ),
  },
  {
    id: "lub-pcmo-5w30-full",
    name: "Passenger Car Motor Oil (PCMO) 5W-30 Full Synthetic",
    category: "Engine Oils",
    subCategory: "Passenger Car Motor Oil (PCMO)",
    gradeOrVariant: "5W-30 • Full Synthetic",
    baseType: "Full Synthetic",
    vehicleApplication: "Modern Passenger Cars & Turbo Engines",
    defaultPackId: "pack-1l",
    packOptions: liquidPacks(
      [
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 850 },
        { id: "pack-3.5l", label: "3.5L Can", unitKind: "cans", unitLabel: "Cans", ml: 3500, defaultRate: 2850 },
        { id: "pack-4l", label: "4L Can", unitKind: "cans", unitLabel: "Cans", ml: 4000, defaultRate: 3200 },
      ],
      0.85
    ),
  },
  {
    id: "lub-pcmo-15w40-mineral",
    name: "Passenger Car Motor Oil (PCMO) 15W-40 Mineral",
    category: "Engine Oils",
    subCategory: "Passenger Car Motor Oil (PCMO)",
    gradeOrVariant: "15W-40 • Mineral",
    baseType: "Mineral",
    vehicleApplication: "Passenger Cars (Petrol / Diesel)",
    defaultPackId: "pack-1l",
    packOptions: liquidPacks(
      [
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 440 },
        { id: "pack-3.5l", label: "3.5L Can", unitKind: "cans", unitLabel: "Cans", ml: 3500, defaultRate: 1480 },
        { id: "pack-4l", label: "4L Can", unitKind: "cans", unitLabel: "Cans", ml: 4000, defaultRate: 1680 },
      ],
      0.44
    ),
  },
  {
    id: "lub-pcmo-15w40-semi",
    name: "Passenger Car Motor Oil (PCMO) 15W-40 Semi-Synthetic",
    category: "Engine Oils",
    subCategory: "Passenger Car Motor Oil (PCMO)",
    gradeOrVariant: "15W-40 • Semi-Synthetic",
    baseType: "Semi-Synthetic",
    vehicleApplication: "Passenger Cars & MPVs",
    defaultPackId: "pack-1l",
    packOptions: liquidPacks(
      [
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 540 },
        { id: "pack-3.5l", label: "3.5L Can", unitKind: "cans", unitLabel: "Cans", ml: 3500, defaultRate: 1820 },
        { id: "pack-4l", label: "4L Can", unitKind: "cans", unitLabel: "Cans", ml: 4000, defaultRate: 2050 },
      ],
      0.54
    ),
  },
  {
    id: "lub-pcmo-15w40-full",
    name: "Passenger Car Motor Oil (PCMO) 15W-40 Full Synthetic",
    category: "Engine Oils",
    subCategory: "Passenger Car Motor Oil (PCMO)",
    gradeOrVariant: "15W-40 • Full Synthetic",
    baseType: "Full Synthetic",
    vehicleApplication: "High-Performance Passenger Cars",
    defaultPackId: "pack-1l",
    packOptions: liquidPacks(
      [
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 790 },
        { id: "pack-4l", label: "4L Can", unitKind: "cans", unitLabel: "Cans", ml: 4000, defaultRate: 2980 },
      ],
      0.79
    ),
  },
  {
    id: "lub-pcmo-0w20-mineral",
    name: "Passenger Car Motor Oil (PCMO) 0W-20 Mineral",
    category: "Engine Oils",
    subCategory: "Passenger Car Motor Oil (PCMO)",
    gradeOrVariant: "0W-20 • Mineral",
    baseType: "Mineral",
    vehicleApplication: "Compact Petrol Cars",
    defaultPackId: "pack-1l",
    packOptions: liquidPacks(
      [
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 520 },
        { id: "pack-3.5l", label: "3.5L Can", unitKind: "cans", unitLabel: "Cans", ml: 3500, defaultRate: 1750 },
      ],
      0.52
    ),
  },
  {
    id: "lub-pcmo-0w20-semi",
    name: "Passenger Car Motor Oil (PCMO) 0W-20 Semi-Synthetic",
    category: "Engine Oils",
    subCategory: "Passenger Car Motor Oil (PCMO)",
    gradeOrVariant: "0W-20 • Semi-Synthetic",
    baseType: "Semi-Synthetic",
    vehicleApplication: "Fuel-Efficient Passenger Cars",
    defaultPackId: "pack-1l",
    packOptions: liquidPacks(
      [
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 680 },
        { id: "pack-3.5l", label: "3.5L Can", unitKind: "cans", unitLabel: "Cans", ml: 3500, defaultRate: 2290 },
      ],
      0.68
    ),
  },
  {
    id: "lub-pcmo-0w20-full",
    name: "Passenger Car Motor Oil (PCMO) 0W-20 Full Synthetic",
    category: "Engine Oils",
    subCategory: "Passenger Car Motor Oil (PCMO)",
    gradeOrVariant: "0W-20 • Full Synthetic",
    baseType: "Full Synthetic",
    vehicleApplication: "BS6 / Hybrid Passenger Cars",
    defaultPackId: "pack-1l",
    packOptions: liquidPacks(
      [
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 920 },
        { id: "pack-3.5l", label: "3.5L Can", unitKind: "cans", unitLabel: "Cans", ml: 3500, defaultRate: 3100 },
        { id: "pack-4l", label: "4L Can", unitKind: "cans", unitLabel: "Cans", ml: 4000, defaultRate: 3490 },
      ],
      0.92
    ),
  },

  // Heavy Duty Diesel Engine Oil (DEO)
  {
    id: "lub-deo-15w40",
    name: "Heavy Duty Diesel Engine Oil (DEO) 15W-40",
    category: "Engine Oils",
    subCategory: "Heavy Duty Diesel Engine Oil (DEO)",
    gradeOrVariant: "15W-40",
    vehicleApplication: "Trucks, Tractors, Buses & Autos",
    defaultPackId: "pack-5l",
    packOptions: liquidPacks(
      [
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 395 },
        { id: "pack-5l", label: "5L Can", unitKind: "cans", unitLabel: "Cans", ml: 5000, defaultRate: 1890 },
        { id: "pack-7.5l", label: "7.5L Bucket", unitKind: "buckets", unitLabel: "Buckets", ml: 7500, defaultRate: 2790 },
        { id: "pack-15l", label: "15L Bucket", unitKind: "buckets", unitLabel: "Buckets", ml: 15000, defaultRate: 5450 },
        { id: "pack-20l", label: "20L Bucket", unitKind: "buckets", unitLabel: "Buckets", ml: 20000, defaultRate: 7150 },
      ],
      0.4
    ),
  },
  {
    id: "lub-deo-20w40",
    name: "Heavy Duty Diesel Engine Oil (DEO) 20W-40",
    category: "Engine Oils",
    subCategory: "Heavy Duty Diesel Engine Oil (DEO)",
    gradeOrVariant: "20W-40",
    vehicleApplication: "Trucks, Tractors, Buses & Autos",
    defaultPackId: "pack-5l",
    packOptions: liquidPacks(
      [
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 375 },
        { id: "pack-5l", label: "5L Can", unitKind: "cans", unitLabel: "Cans", ml: 5000, defaultRate: 1790 },
        { id: "pack-7.5l", label: "7.5L Bucket", unitKind: "buckets", unitLabel: "Buckets", ml: 7500, defaultRate: 2650 },
        { id: "pack-15l", label: "15L Bucket", unitKind: "buckets", unitLabel: "Buckets", ml: 15000, defaultRate: 5150 },
        { id: "pack-20l", label: "20L Bucket", unitKind: "buckets", unitLabel: "Buckets", ml: 20000, defaultRate: 6800 },
      ],
      0.38
    ),
  },

  // 2T Engine Oil: 20ml, 40ml, 50ml pouches
  {
    id: "lub-2t-20ml",
    name: "2T Engine Oil (20ml Pouch)",
    category: "Engine Oils",
    subCategory: "2T Engine Oil",
    gradeOrVariant: "20ml Pouch",
    vehicleApplication: "Older 2-Stroke Autos & Bikes",
    defaultPackId: "pouch-20ml",
    packOptions: [
      {
        id: "pouch-20ml",
        label: "20ml Pouch (Packet)",
        unitKind: "packets",
        unitLabel: "Packets",
        netQuantity: 20,
        netUnit: "ml",
        baseQuantity: 20,
        baseUnit: "ml",
        defaultRate: 12,
      },
      {
        id: "loose-ml",
        label: "Loose (ml)",
        unitKind: "ml",
        unitLabel: "ml",
        netQuantity: 1,
        netUnit: "ml",
        baseQuantity: 1,
        baseUnit: "ml",
        defaultRate: 0.6,
      },
    ],
  },
  {
    id: "lub-2t-40ml",
    name: "2T Engine Oil (40ml Pouch)",
    category: "Engine Oils",
    subCategory: "2T Engine Oil",
    gradeOrVariant: "40ml Pouch",
    vehicleApplication: "Older 2-Stroke Autos & Bikes",
    defaultPackId: "pouch-40ml",
    packOptions: [
      {
        id: "pouch-40ml",
        label: "40ml Pouch (Packet)",
        unitKind: "packets",
        unitLabel: "Packets",
        netQuantity: 40,
        netUnit: "ml",
        baseQuantity: 40,
        baseUnit: "ml",
        defaultRate: 22,
      },
      {
        id: "loose-ml",
        label: "Loose (ml)",
        unitKind: "ml",
        unitLabel: "ml",
        netQuantity: 1,
        netUnit: "ml",
        baseQuantity: 1,
        baseUnit: "ml",
        defaultRate: 0.55,
      },
    ],
  },
  {
    id: "lub-2t-50ml",
    name: "2T Engine Oil (50ml Pouch)",
    category: "Engine Oils",
    subCategory: "2T Engine Oil",
    gradeOrVariant: "50ml Pouch",
    vehicleApplication: "Older 2-Stroke Autos & Bikes",
    defaultPackId: "pouch-50ml",
    packOptions: [
      {
        id: "pouch-50ml",
        label: "50ml Pouch (Packet)",
        unitKind: "packets",
        unitLabel: "Packets",
        netQuantity: 50,
        netUnit: "ml",
        baseQuantity: 50,
        baseUnit: "ml",
        defaultRate: 26,
      },
      {
        id: "loose-ml",
        label: "Loose (ml)",
        unitKind: "ml",
        unitLabel: "ml",
        netQuantity: 1,
        netUnit: "ml",
        baseQuantity: 1,
        baseUnit: "ml",
        defaultRate: 0.52,
      },
    ],
  },

  // =========================================================
  // 2. GEAR & TRANSMISSION FLUIDS
  // =========================================================
  {
    id: "lub-gear-ep90",
    name: "Manual Gear Oil EP-90",
    category: "Gear & Transmission Fluids",
    subCategory: "Manual Gear Oil",
    gradeOrVariant: "EP-90",
    vehicleApplication: "Manual Gearboxes & Differentials",
    defaultPackId: "pack-1l",
    packOptions: liquidPacks(
      [
        { id: "pack-500ml", label: "500ml Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 500, defaultRate: 210 },
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 390 },
        { id: "pack-5l", label: "5L Can", unitKind: "cans", unitLabel: "Cans", ml: 5000, defaultRate: 1850 },
      ],
      0.39
    ),
  },
  {
    id: "lub-gear-ep140",
    name: "Manual Gear Oil EP-140",
    category: "Gear & Transmission Fluids",
    subCategory: "Manual Gear Oil",
    gradeOrVariant: "EP-140",
    vehicleApplication: "Heavy Commercial Axles & Gearboxes",
    defaultPackId: "pack-1l",
    packOptions: liquidPacks(
      [
        { id: "pack-500ml", label: "500ml Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 500, defaultRate: 220 },
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 410 },
        { id: "pack-5l", label: "5L Can", unitKind: "cans", unitLabel: "Cans", ml: 5000, defaultRate: 1960 },
      ],
      0.41
    ),
  },
  {
    id: "lub-gear-80w90",
    name: "Manual Gear Oil 80W-90",
    category: "Gear & Transmission Fluids",
    subCategory: "Manual Gear Oil",
    gradeOrVariant: "80W-90",
    vehicleApplication: "Multi-Grade Manual Transmissions",
    defaultPackId: "pack-1l",
    packOptions: liquidPacks(
      [
        { id: "pack-500ml", label: "500ml Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 500, defaultRate: 235 },
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 440 },
        { id: "pack-5l", label: "5L Can", unitKind: "cans", unitLabel: "Cans", ml: 5000, defaultRate: 2100 },
      ],
      0.44
    ),
  },
  {
    id: "lub-atf-ps",
    name: "Automatic Transmission Fluid (ATF) & Power Steering Oil",
    category: "Gear & Transmission Fluids",
    subCategory: "ATF & Power Steering",
    gradeOrVariant: "ATF / Power Steering",
    vehicleApplication: "Automatic Transmissions & Hydraulic Steering",
    defaultPackId: "pack-500ml",
    packOptions: liquidPacks(
      [
        { id: "pack-500ml", label: "500ml Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 500, defaultRate: 260 },
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 495 },
      ],
      0.5
    ),
  },

  // =========================================================
  // 3. COOLANTS & BRAKE FLUIDS
  // =========================================================
  {
    id: "lub-coolant-green-conc",
    name: "Radiator Coolant — Green Concentrate",
    category: "Coolants & Brake Fluids",
    subCategory: "Radiator Coolant",
    gradeOrVariant: "Green • Concentrate",
    baseType: "Concentrate",
    vehicleApplication: "Cars, SUVs & Commercial Radiators",
    defaultPackId: "pack-1l",
    packOptions: liquidPacks(
      [
        { id: "pack-500ml", label: "500ml Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 500, defaultRate: 175 },
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 320 },
        { id: "pack-5l", label: "5L Can", unitKind: "cans", unitLabel: "Cans", ml: 5000, defaultRate: 1490 },
      ],
      0.32
    ),
  },
  {
    id: "lub-coolant-red-conc",
    name: "Radiator Coolant — Red Concentrate",
    category: "Coolants & Brake Fluids",
    subCategory: "Radiator Coolant",
    gradeOrVariant: "Red • Concentrate",
    baseType: "Concentrate",
    vehicleApplication: "Extended-Life Aluminium Radiators",
    defaultPackId: "pack-1l",
    packOptions: liquidPacks(
      [
        { id: "pack-500ml", label: "500ml Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 500, defaultRate: 195 },
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 360 },
        { id: "pack-5l", label: "5L Can", unitKind: "cans", unitLabel: "Cans", ml: 5000, defaultRate: 1650 },
      ],
      0.36
    ),
  },
  {
    id: "lub-coolant-green-premix",
    name: "Radiator Coolant — Green Ready-to-Use Premix",
    category: "Coolants & Brake Fluids",
    subCategory: "Radiator Coolant",
    gradeOrVariant: "Green • Ready-to-Use Premix",
    baseType: "Ready-to-Use Premix",
    vehicleApplication: "Direct Top-Up (No Dilution Required)",
    defaultPackId: "pack-1l",
    packOptions: liquidPacks(
      [
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 230 },
        { id: "pack-5l", label: "5L Can", unitKind: "cans", unitLabel: "Cans", ml: 5000, defaultRate: 1050 },
      ],
      0.23
    ),
  },
  {
    id: "lub-coolant-red-premix",
    name: "Radiator Coolant — Red Ready-to-Use Premix",
    category: "Coolants & Brake Fluids",
    subCategory: "Radiator Coolant",
    gradeOrVariant: "Red • Ready-to-Use Premix",
    baseType: "Ready-to-Use Premix",
    vehicleApplication: "Direct Top-Up (Modern Cars & Trucks)",
    defaultPackId: "pack-1l",
    packOptions: liquidPacks(
      [
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 250 },
        { id: "pack-5l", label: "5L Can", unitKind: "cans", unitLabel: "Cans", ml: 5000, defaultRate: 1150 },
      ],
      0.25
    ),
  },
  {
    id: "lub-brake-dot3",
    name: "Brake & Clutch Fluid DOT 3",
    category: "Coolants & Brake Fluids",
    subCategory: "Brake & Clutch Fluid",
    gradeOrVariant: "DOT 3",
    vehicleApplication: "Hydraulic Brakes & Clutches",
    defaultPackId: "pack-250ml",
    packOptions: liquidPacks(
      [
        { id: "pack-100ml", label: "100ml Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 100, defaultRate: 65 },
        { id: "pack-250ml", label: "250ml Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 250, defaultRate: 135 },
        { id: "pack-500ml", label: "500ml Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 500, defaultRate: 245 },
      ],
      0.55
    ),
  },
  {
    id: "lub-brake-dot4",
    name: "Brake & Clutch Fluid DOT 4",
    category: "Coolants & Brake Fluids",
    subCategory: "Brake & Clutch Fluid",
    gradeOrVariant: "DOT 4",
    vehicleApplication: "ABS / Disc Brake Vehicles",
    defaultPackId: "pack-250ml",
    packOptions: liquidPacks(
      [
        { id: "pack-100ml", label: "100ml Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 100, defaultRate: 85 },
        { id: "pack-250ml", label: "250ml Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 250, defaultRate: 175 },
        { id: "pack-500ml", label: "500ml Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 500, defaultRate: 325 },
      ],
      0.7
    ),
  },

  // =========================================================
  // 4. GREASE
  // =========================================================
  {
    id: "lub-grease-ap3",
    name: "Automotive Multi-Purpose Grease AP3",
    category: "Grease",
    subCategory: "Multi-Purpose Grease",
    gradeOrVariant: "AP3",
    vehicleApplication: "Wheel Bearings, Chassis & Joints",
    defaultPackId: "jar-500g",
    packOptions: [
      {
        id: "jar-100g",
        label: "100g Jar",
        unitKind: "jars",
        unitLabel: "Jars",
        netQuantity: 100,
        netUnit: "g",
        baseQuantity: 100,
        baseUnit: "g",
        defaultRate: 65,
      },
      {
        id: "jar-500g",
        label: "500g Jar",
        unitKind: "jars",
        unitLabel: "Jars",
        netQuantity: 500,
        netUnit: "g",
        baseQuantity: 500,
        baseUnit: "g",
        defaultRate: 245,
      },
      {
        id: "jar-1kg",
        label: "1kg Jar",
        unitKind: "jars",
        unitLabel: "Jars",
        netQuantity: 1,
        netUnit: "kg",
        baseQuantity: 1000,
        baseUnit: "g",
        defaultRate: 460,
      },
      {
        id: "bucket-18kg",
        label: "18kg Bucket",
        unitKind: "buckets",
        unitLabel: "Buckets",
        netQuantity: 18,
        netUnit: "kg",
        baseQuantity: 18000,
        baseUnit: "g",
        defaultRate: 7600,
      },
    ],
  },
  {
    id: "lub-grease-mp3",
    name: "Automotive Multi-Purpose Grease MP3",
    category: "Grease",
    subCategory: "Multi-Purpose Grease",
    gradeOrVariant: "MP3",
    vehicleApplication: "Heavy Bearings, Hubs & Suspension",
    defaultPackId: "jar-500g",
    packOptions: [
      {
        id: "jar-100g",
        label: "100g Jar",
        unitKind: "jars",
        unitLabel: "Jars",
        netQuantity: 100,
        netUnit: "g",
        baseQuantity: 100,
        baseUnit: "g",
        defaultRate: 70,
      },
      {
        id: "jar-500g",
        label: "500g Jar",
        unitKind: "jars",
        unitLabel: "Jars",
        netQuantity: 500,
        netUnit: "g",
        baseQuantity: 500,
        baseUnit: "g",
        defaultRate: 265,
      },
      {
        id: "jar-1kg",
        label: "1kg Jar",
        unitKind: "jars",
        unitLabel: "Jars",
        netQuantity: 1,
        netUnit: "kg",
        baseQuantity: 1000,
        baseUnit: "g",
        defaultRate: 495,
      },
      {
        id: "bucket-18kg",
        label: "18kg Bucket",
        unitKind: "buckets",
        unitLabel: "Buckets",
        netQuantity: 18,
        netUnit: "kg",
        baseQuantity: 18000,
        baseUnit: "g",
        defaultRate: 8100,
      },
    ],
  },

  // =========================================================
  // 5. EMISSION & MAINTENANCE FLUIDS
  // =========================================================
  {
    id: "lub-def-adblue",
    name: "DEF / AdBlue (Diesel Exhaust Fluid)",
    category: "Emission & Maintenance Fluids",
    subCategory: "DEF / AdBlue",
    gradeOrVariant: "ISO 22241 (BS6)",
    vehicleApplication: "BS6 Diesel Trucks, Buses & Cars",
    defaultPackId: "can-10l",
    packOptions: liquidPacks(
      [
        { id: "can-5l", label: "5L Can", unitKind: "cans", unitLabel: "Cans", ml: 5000, defaultRate: 420 },
        { id: "can-10l", label: "10L Can", unitKind: "cans", unitLabel: "Cans", ml: 10000, defaultRate: 780 },
        { id: "can-20l", label: "20L Can", unitKind: "cans", unitLabel: "Cans", ml: 20000, defaultRate: 1450 },
      ],
      0.08
    ),
  },
  {
    id: "lub-distilled-water",
    name: "Distilled Water (Battery Water)",
    category: "Emission & Maintenance Fluids",
    subCategory: "Distilled Water",
    gradeOrVariant: "De-Ionized Pure",
    vehicleApplication: "Lead-Acid Vehicle & Inverter Batteries",
    defaultPackId: "pack-1l",
    packOptions: liquidPacks(
      [
        { id: "pack-1l", label: "1L Bottle", unitKind: "bottles", unitLabel: "Bottles", ml: 1000, defaultRate: 35 },
        { id: "can-5l", label: "5L Can", unitKind: "cans", unitLabel: "Cans", ml: 5000, defaultRate: 150 },
      ],
      0.04
    ),
  },
];

export const DEFAULT_LUBRICANT_IDS = [
  "lub-4t-10w30",
  "lub-2t-20ml",
  "lub-gear-ep90",
  "lub-grease-ap3",
  "lub-def-adblue",
] as const;

export const DEFAULT_LUBRICANT_CATALOG: LubricantProduct[] = LUBRICANT_SUGGESTIONS.filter(
  (item) => (DEFAULT_LUBRICANT_IDS as readonly string[]).includes(item.id)
);

export const LUBRICANT_CATALOG: LubricantProduct[] = DEFAULT_LUBRICANT_CATALOG;

export function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export const INITIAL_LUBRICANT_SALES: LubricantSaleEntry[] = [
  {
    id: "lub-sale-seed-01",
    stationId: "stn-01",
    shiftId: "sh-01",
    shiftCode: "SH-20260930-M1",
    saleDate: getTodayDateString(),
    attendantId: "usr-attendant-01",
    attendantName: "Ramesh Kannan",
    productId: "lub-4t-10w30",
    productName: "2-Wheeler Engine Oil (4T) 10W-30",
    category: "Engine Oils",
    subCategory: "2-Wheeler Engine Oil (4T)",
    gradeOrVariant: "10W-30",
    packOptionId: "pack-900ml",
    packLabel: "900ml Bottle",
    unitKind: "bottles",
    unitLabel: "Bottles",
    openingQty: 12,
    closingQty: 5,
    soldQty: 7,
    basePerUnit: 900,
    baseUnit: "ml",
    totalBaseQuantity: 6300,
    unitRate: 380,
    totalAmount: 2660,
    status: "Submitted",
    createdAt: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 3600 * 1000 * 1).toISOString(),
    submittedAt: new Date(Date.now() - 3600 * 1000 * 1).toISOString(),
  },
  {
    id: "lub-sale-seed-02",
    stationId: "stn-01",
    shiftId: "sh-01",
    shiftCode: "SH-20260930-M1",
    saleDate: getTodayDateString(),
    attendantId: "usr-attendant-01",
    attendantName: "Ramesh Kannan",
    productId: "lub-2t-20ml",
    productName: "2T Engine Oil (20ml Pouch)",
    category: "Engine Oils",
    subCategory: "2T Engine Oil",
    gradeOrVariant: "20ml Pouch",
    packOptionId: "pouch-20ml",
    packLabel: "20ml Pouch (Packet)",
    unitKind: "packets",
    unitLabel: "Packets",
    openingQty: 50,
    closingQty: 20,
    soldQty: 30,
    basePerUnit: 20,
    baseUnit: "ml",
    totalBaseQuantity: 600,
    unitRate: 12,
    totalAmount: 360,
    notes: "2-stroke auto drivers rack count",
    status: "Submitted",
    createdAt: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
    updatedAt: new Date(Date.now() - 3600 * 1000 * 1).toISOString(),
    submittedAt: new Date(Date.now() - 3600 * 1000 * 1).toISOString(),
  },
  {
    id: "lub-sale-seed-03",
    stationId: "stn-01",
    shiftId: "sh-01",
    shiftCode: "SH-20260930-M1",
    saleDate: getTodayDateString(),
    attendantId: "usr-attendant-01",
    attendantName: "Ramesh Kannan",
    productId: "lub-gear-ep90",
    productName: "Manual Gear Oil EP-90",
    category: "Gear & Transmission Fluids",
    subCategory: "Manual Gear Oil",
    gradeOrVariant: "EP-90",
    packOptionId: "pack-1l",
    packLabel: "1L Bottle",
    unitKind: "bottles",
    unitLabel: "Bottles",
    openingQty: 10,
    closingQty: 7,
    soldQty: 3,
    basePerUnit: 1000,
    baseUnit: "ml",
    totalBaseQuantity: 3000,
    unitRate: 390,
    totalAmount: 1170,
    status: "Draft",
    createdAt: new Date(Date.now() - 3600 * 1000 * 3).toISOString(),
    updatedAt: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
  },
  {
    id: "lub-sale-seed-04",
    stationId: "stn-01",
    shiftId: "sh-01",
    shiftCode: "SH-20260930-M1",
    saleDate: getTodayDateString(),
    attendantId: "usr-attendant-01",
    attendantName: "Ramesh Kannan",
    productId: "lub-grease-ap3",
    productName: "Automotive Multi-Purpose Grease AP3",
    category: "Grease",
    subCategory: "Multi-Purpose Grease",
    gradeOrVariant: "AP3",
    packOptionId: "jar-500g",
    packLabel: "500g Jar",
    unitKind: "jars",
    unitLabel: "Jars",
    openingQty: 8,
    closingQty: 5,
    soldQty: 3,
    basePerUnit: 500,
    baseUnit: "g",
    totalBaseQuantity: 1500,
    unitRate: 245,
    totalAmount: 735,
    status: "Draft",
    createdAt: new Date(Date.now() - 3600 * 1000 * 3).toISOString(),
    updatedAt: new Date(Date.now() - 3600 * 1000 * 1).toISOString(),
  },
  {
    id: "lub-sale-seed-05",
    stationId: "stn-01",
    shiftId: "sh-01",
    shiftCode: "SH-20260930-M1",
    saleDate: getTodayDateString(),
    attendantId: "usr-attendant-01",
    attendantName: "Ramesh Kannan",
    productId: "lub-def-adblue",
    productName: "DEF / AdBlue (Diesel Exhaust Fluid)",
    category: "Emission & Maintenance Fluids",
    subCategory: "DEF / AdBlue",
    gradeOrVariant: "ISO 22241 (BS6)",
    packOptionId: "can-10l",
    packLabel: "10L Can",
    unitKind: "cans",
    unitLabel: "Cans",
    openingQty: 10,
    closingQty: 6,
    soldQty: 4,
    basePerUnit: 10000,
    baseUnit: "ml",
    totalBaseQuantity: 40000,
    unitRate: 780,
    totalAmount: 3120,
    notes: "BS6 highway fleet trucks",
    status: "Submitted",
    createdAt: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 3600 * 1000 * 1).toISOString(),
    submittedAt: new Date(Date.now() - 3600 * 1000 * 1).toISOString(),
  },
];
