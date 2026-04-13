export type VehicleType = "oto" | "xemay";

const PROVINCE_PREFIXES: Record<string, string> = {
  "29": "Hà Nội",
  "30": "Hà Nội",
  "31": "Hà Nội",
  "32": "Hà Nội",
  "33": "Hà Nội",
  "43": "Đà Nẵng",
  "50": "TP.HCM",
  "51": "TP.HCM",
  "52": "TP.HCM",
  "53": "TP.HCM",
  "54": "TP.HCM",
  "59": "TP.HCM",
  "60": "Đồng Nai",
  "61": "Bình Dương"
};

export function normalizePlate(value: string): string {
  const compact = value.toUpperCase().replace(/[^0-9A-Z]/g, "");

  const dashed = value.toUpperCase().match(/^\s*([0-9]{2}[A-Z0-9]{1,3})\s*-\s*([0-9]{4,5})\s*$/);
  if (dashed) {
    return `${dashed[1]}-${dashed[2]}`;
  }

  const carWithTwoLetters = compact.match(/^(\d{2}[A-Z]{2})(\d{4,5})$/);
  if (carWithTwoLetters) {
    return `${carWithTwoLetters[1]}-${carWithTwoLetters[2]}`;
  }

  const carWithOneLetter = compact.match(/^(\d{2}[A-Z])(\d{4,5})$/);
  if (carWithOneLetter) {
    return `${carWithOneLetter[1]}-${carWithOneLetter[2]}`;
  }

  const motorbike = compact.match(/^(\d{2}[A-Z]\d)(\d{4,5})$/);
  if (motorbike) {
    return `${motorbike[1]}-${motorbike[2]}`;
  }

  return value.trim().toUpperCase().replace(/\s+/g, "");
}

export function isValidPlate(value: string): boolean {
  const plate = normalizePlate(value);
  return /^(\d{2}[A-Z]{1,2}|\d{2}[A-Z]\d)-\d{4,5}$/.test(plate);
}

export function detectVehicleType(value: string): VehicleType {
  const plate = normalizePlate(value);
  return /^\d{2}[A-Z]\d-/.test(plate) ? "xemay" : "oto";
}

export function provinceFromPlate(value: string): string {
  const prefix = normalizePlate(value).slice(0, 2);
  return PROVINCE_PREFIXES[prefix] ?? "Chưa xác định";
}

export function plateSlug(value: string): string {
  return encodeURIComponent(normalizePlate(value));
}
