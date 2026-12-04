import { describe, expect, it } from "vitest";
import { maskPlateNumber, toAnalyticsPayload } from "./analytics";

describe("analytics helpers", () => {
  it("masks plate numbers before analytics payloads leave the UI", () => {
    expect(maskPlateNumber("51A-12345")).toBe("51A-***45");
  });

  it("keeps analytics payloads free of full plate numbers", () => {
    const payload = toAnalyticsPayload("search_result", {
      plateNumber: "51A-12345",
      hasViolation: true,
      violationCount: 2
    });

    expect(payload.eventName).toBe("search_result");
    expect(payload.properties.plateNumber).toBeUndefined();
    expect(payload.properties.bienso_masked).toBe("51A-***45");
    expect(payload.properties.violationCount).toBe(2);
  });
});
