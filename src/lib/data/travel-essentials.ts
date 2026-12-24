export interface TravelEssentialsInfo {
  plugTypes: string[];
  voltage: string;
  frequencyHz: string;
  emergency: {
    police: string | null;
    ambulance: string | null;
    fire: string | null;
    unified?: string | null;
  };
}

/**
 * Verified open-reference ISO-2 lookup for power plugs, mains voltage/frequency,
 * and emergency telephone numbers. Unlisted countries honestly return null.
 */
const TRAVEL_ESSENTIALS_MAP: Record<string, TravelEssentialsInfo> = {
  // Arab World & Levant & Gulf
  SY: {plugTypes: ['C', 'E', 'L'], voltage: '220V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '110', fire: '113'}},
  LB: {plugTypes: ['C', 'D', 'G'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '140', fire: '175'}},
  JO: {plugTypes: ['C', 'D', 'F', 'G', 'J'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '911', ambulance: '911', fire: '911', unified: '911'}},
  PS: {plugTypes: ['C', 'H'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '100', ambulance: '101', fire: '102'}},
  IQ: {plugTypes: ['C', 'D', 'G'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '104', ambulance: '122', fire: '115'}},
  EG: {plugTypes: ['C', 'F'], voltage: '220V', frequencyHz: '50 Hz', emergency: {police: '122', ambulance: '123', fire: '180'}},
  SA: {plugTypes: ['G'], voltage: '230V', frequencyHz: '60 Hz', emergency: {police: '999', ambulance: '997', fire: '998', unified: '911'}},
  AE: {plugTypes: ['G'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '999', ambulance: '998', fire: '997'}},
  QA: {plugTypes: ['G'], voltage: '240V', frequencyHz: '50 Hz', emergency: {police: '999', ambulance: '999', fire: '999', unified: '999'}},
  KW: {plugTypes: ['G'], voltage: '240V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '112', fire: '112', unified: '112'}},
  BH: {plugTypes: ['G'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '999', ambulance: '999', fire: '999', unified: '999'}},
  OM: {plugTypes: ['G'], voltage: '240V', frequencyHz: '50 Hz', emergency: {police: '9999', ambulance: '9999', fire: '9999', unified: '9999'}},
  YE: {plugTypes: ['A', 'D', 'G'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '199', ambulance: '191', fire: '191'}},
  MA: {plugTypes: ['C', 'E'], voltage: '220V', frequencyHz: '50 Hz', emergency: {police: '19', ambulance: '15', fire: '15'}},
  DZ: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '1548', ambulance: '14', fire: '14'}},
  TN: {plugTypes: ['C', 'E'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '197', ambulance: '190', fire: '198'}},
  LY: {plugTypes: ['C', 'L'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '1515', ambulance: '193', fire: '191'}},
  SD: {plugTypes: ['C', 'D'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '999', ambulance: '999', fire: '999', unified: '999'}},
  MR: {plugTypes: ['C'], voltage: '220V', frequencyHz: '50 Hz', emergency: {police: '117', ambulance: '101', fire: '118'}},
  SO: {plugTypes: ['C'], voltage: '220V', frequencyHz: '50 Hz', emergency: {police: '888', ambulance: '999', fire: '555'}},

  // Turkey, Iran & Regional Neighbors
  TR: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '112', fire: '112', unified: '112'}},
  IR: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '110', ambulance: '115', fire: '125'}},
  CY: {plugTypes: ['G'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '112', fire: '112', unified: '112'}},

  // Europe
  GB: {plugTypes: ['G'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '999', ambulance: '999', fire: '999', unified: '999'}},
  IE: {plugTypes: ['G'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '112', fire: '112', unified: '999'}},
  FR: {plugTypes: ['C', 'E'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '17', ambulance: '15', fire: '18', unified: '112'}},
  DE: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '110', ambulance: '112', fire: '112', unified: '112'}},
  IT: {plugTypes: ['C', 'F', 'L'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '118', fire: '115', unified: '112'}},
  ES: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '112', fire: '112', unified: '112'}},
  PT: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '112', fire: '112', unified: '112'}},
  NL: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '112', fire: '112', unified: '112'}},
  BE: {plugTypes: ['C', 'E'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '101', ambulance: '112', fire: '112', unified: '112'}},
  CH: {plugTypes: ['C', 'J'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '117', ambulance: '144', fire: '118', unified: '112'}},
  AT: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '133', ambulance: '144', fire: '122', unified: '112'}},
  SE: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '112', fire: '112', unified: '112'}},
  NO: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '113', fire: '110'}},
  DK: {plugTypes: ['C', 'E', 'F', 'K'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '112', fire: '112', unified: '112'}},
  FI: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '112', fire: '112', unified: '112'}},
  GR: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '100', ambulance: '166', fire: '199', unified: '112'}},
  PL: {plugTypes: ['C', 'E'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '997', ambulance: '999', fire: '998', unified: '112'}},
  CZ: {plugTypes: ['C', 'E'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '158', ambulance: '155', fire: '150', unified: '112'}},
  HU: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '107', ambulance: '104', fire: '105', unified: '112'}},
  RO: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '112', fire: '112', unified: '112'}},
  BG: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '112', fire: '112', unified: '112'}},
  HR: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '192', ambulance: '194', fire: '193', unified: '112'}},
  RS: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '192', ambulance: '194', fire: '193'}},
  UA: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '102', ambulance: '103', fire: '101', unified: '112'}},
  RU: {plugTypes: ['C', 'F'], voltage: '220V', frequencyHz: '50 Hz', emergency: {police: '102', ambulance: '103', fire: '101', unified: '112'}},
  IS: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '112', fire: '112', unified: '112'}},

  // Americas
  US: {plugTypes: ['A', 'B'], voltage: '120V', frequencyHz: '60 Hz', emergency: {police: '911', ambulance: '911', fire: '911', unified: '911'}},
  CA: {plugTypes: ['A', 'B'], voltage: '120V', frequencyHz: '60 Hz', emergency: {police: '911', ambulance: '911', fire: '911', unified: '911'}},
  MX: {plugTypes: ['A', 'B'], voltage: '127V', frequencyHz: '60 Hz', emergency: {police: '911', ambulance: '911', fire: '911', unified: '911'}},
  BR: {plugTypes: ['C', 'N'], voltage: '127V / 220V', frequencyHz: '60 Hz', emergency: {police: '190', ambulance: '192', fire: '193'}},
  AR: {plugTypes: ['C', 'I'], voltage: '220V', frequencyHz: '50 Hz', emergency: {police: '911', ambulance: '107', fire: '100', unified: '911'}},
  CL: {plugTypes: ['C', 'L'], voltage: '220V', frequencyHz: '50 Hz', emergency: {police: '133', ambulance: '131', fire: '132'}},
  CO: {plugTypes: ['A', 'B'], voltage: '110V', frequencyHz: '60 Hz', emergency: {police: '123', ambulance: '123', fire: '123', unified: '123'}},
  PE: {plugTypes: ['A', 'B', 'C'], voltage: '220V', frequencyHz: '60 Hz', emergency: {police: '105', ambulance: '106', fire: '116'}},
  CU: {plugTypes: ['A', 'B', 'C', 'L'], voltage: '110V / 220V', frequencyHz: '60 Hz', emergency: {police: '106', ambulance: '104', fire: '105'}},

  // Asia & Oceania
  JP: {plugTypes: ['A', 'B'], voltage: '100V', frequencyHz: '50 / 60 Hz', emergency: {police: '110', ambulance: '119', fire: '119'}},
  KR: {plugTypes: ['C', 'F'], voltage: '220V', frequencyHz: '60 Hz', emergency: {police: '112', ambulance: '119', fire: '119'}},
  CN: {plugTypes: ['A', 'C', 'I'], voltage: '220V', frequencyHz: '50 Hz', emergency: {police: '110', ambulance: '120', fire: '119'}},
  TW: {plugTypes: ['A', 'B'], voltage: '110V', frequencyHz: '60 Hz', emergency: {police: '110', ambulance: '119', fire: '119'}},
  IN: {plugTypes: ['C', 'D', 'M'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '100', ambulance: '108', fire: '101', unified: '112'}},
  PK: {plugTypes: ['C', 'D'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '15', ambulance: '115', fire: '16'}},
  BD: {plugTypes: ['C', 'D', 'G', 'K'], voltage: '220V', frequencyHz: '50 Hz', emergency: {police: '999', ambulance: '999', fire: '999', unified: '999'}},
  ID: {plugTypes: ['C', 'F'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '110', ambulance: '118', fire: '113', unified: '112'}},
  MY: {plugTypes: ['G'], voltage: '240V', frequencyHz: '50 Hz', emergency: {police: '999', ambulance: '999', fire: '999', unified: '999'}},
  SG: {plugTypes: ['G'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '999', ambulance: '995', fire: '995'}},
  TH: {plugTypes: ['A', 'B', 'C', 'O'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '191', ambulance: '1669', fire: '199'}},
  VN: {plugTypes: ['A', 'C', 'D'], voltage: '220V', frequencyHz: '50 Hz', emergency: {police: '113', ambulance: '115', fire: '114'}},
  PH: {plugTypes: ['A', 'B', 'C'], voltage: '220V', frequencyHz: '60 Hz', emergency: {police: '911', ambulance: '911', fire: '911', unified: '911'}},
  KZ: {plugTypes: ['C', 'F'], voltage: '220V', frequencyHz: '50 Hz', emergency: {police: '102', ambulance: '103', fire: '101', unified: '112'}},
  UZ: {plugTypes: ['C', 'F'], voltage: '220V', frequencyHz: '50 Hz', emergency: {police: '102', ambulance: '103', fire: '101'}},
  AU: {plugTypes: ['I'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '000', ambulance: '000', fire: '000', unified: '000'}},
  NZ: {plugTypes: ['I'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '111', ambulance: '111', fire: '111', unified: '111'}},

  // Sub-Saharan Africa
  ZA: {plugTypes: ['C', 'D', 'M', 'N'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '10111', ambulance: '10177', fire: '10177', unified: '112'}},
  NG: {plugTypes: ['D', 'G'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '112', fire: '112', unified: '112'}},
  KE: {plugTypes: ['G'], voltage: '240V', frequencyHz: '50 Hz', emergency: {police: '999', ambulance: '999', fire: '999', unified: '112'}},
  ET: {plugTypes: ['C', 'F'], voltage: '220V', frequencyHz: '50 Hz', emergency: {police: '991', ambulance: '907', fire: '939'}},
  GH: {plugTypes: ['D', 'G'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '191', ambulance: '193', fire: '192', unified: '112'}},
  TZ: {plugTypes: ['D', 'G'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '112', ambulance: '114', fire: '115'}},
  SN: {plugTypes: ['C', 'D', 'E', 'K'], voltage: '230V', frequencyHz: '50 Hz', emergency: {police: '17', ambulance: '15', fire: '18'}},
};

export function getTravelEssentials(iso2: string | null | undefined): TravelEssentialsInfo | null {
  if (!iso2) return null;
  return TRAVEL_ESSENTIALS_MAP[iso2.trim().toUpperCase()] ?? null;
}

export function buildVisaPolicyUrl(countryNameCommon: string): string {
  const normalized = countryNameCommon.trim().replace(/\s+/g, '_');
  return `https://en.wikipedia.org/wiki/Visa_policy_of_${encodeURIComponent(normalized)}`;
}
