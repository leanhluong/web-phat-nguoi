import { normalizePlate } from "./plate";

type AnalyticsProperties = Record<string, string | number | boolean | undefined>;

export type AnalyticsPayload = {
  eventName: string;
  properties: AnalyticsProperties;
  timestamp: string;
};

export function maskPlateNumber(plateNumber: string): string {
  const normalized = normalizePlate(plateNumber);
  const [prefix, serial = ""] = normalized.split("-");
  return `${prefix}-***${serial.slice(-2)}`;
}

export function toAnalyticsPayload(
  eventName: string,
  properties: AnalyticsProperties & { plateNumber?: string }
): AnalyticsPayload {
  const { plateNumber, ...safeProperties } = properties;

  return {
    eventName,
    properties: {
      ...safeProperties,
      ...(plateNumber ? { bienso_masked: maskPlateNumber(plateNumber) } : {})
    },
    timestamp: new Date().toISOString()
  };
}

export const Analytics = {
  track(eventName: string, properties: AnalyticsProperties = {}) {
    if (typeof window === "undefined") {
      return;
    }

    const gtag = (window as typeof window & {
      gtag?: (command: string, event: string, params: AnalyticsProperties) => void;
    }).gtag;

    gtag?.("event", eventName, properties);
  }
};
