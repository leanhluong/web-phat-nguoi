import { describe, expect, it } from "vitest";
import {
  detectVehicleType,
  isValidPlate,
  normalizePlate,
  provinceFromPlate
} from "./plate";

describe("plate helpers", () => {
  it("normalizes lowercase and unformatted car plates", () => {
    expect(normalizePlate("51a12345")).toBe("51A-12345");
    expect(normalizePlate("30 ab 1234")).toBe("30AB-1234");
  });

  it("accepts Vietnamese car and motorbike plate formats from the docs", () => {
    expect(isValidPlate("51A-12345")).toBe(true);
    expect(isValidPlate("30AB-1234")).toBe(true);
    expect(isValidPlate("51A1-23456")).toBe(true);
    expect(isValidPlate("ABC-12345")).toBe(false);
  });

  it("detects vehicle type from normalized plates", () => {
    expect(detectVehicleType("30AB-1234")).toBe("oto");
    expect(detectVehicleType("51A1-23456")).toBe("xemay");
  });

  it("maps common province prefixes used in SEO and result pages", () => {
    expect(provinceFromPlate("51A-12345")).toBe("TP.HCM");
    expect(provinceFromPlate("30AB-1234")).toBe("Hà Nội");
    expect(provinceFromPlate("43A-99999")).toBe("Đà Nẵng");
  });
});
