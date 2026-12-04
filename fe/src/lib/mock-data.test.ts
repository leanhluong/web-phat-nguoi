import { describe, expect, it } from "vitest";
import { getMockLookupResult, getRelatedSearches } from "./mock-data";

describe("mock lookup data", () => {
  it("returns a violation result for a seeded plate", () => {
    const result = getMockLookupResult("51A-12345");

    expect(result.vehicleInfo.plateNumber).toBe("51A-12345");
    expect(result.violations).toHaveLength(2);
    expect(result.violations[0].status).toBe("chua_nop");
  });

  it("returns a clean result for valid plates without seeded violations", () => {
    const result = getMockLookupResult("30K-56789");

    expect(result.vehicleInfo.plateNumber).toBe("30K-56789");
    expect(result.violations).toHaveLength(0);
    expect(result.fromCache).toBe(false);
  });

  it("builds related searches by province prefix", () => {
    expect(getRelatedSearches("51A-12345")).toEqual([
      "51A-67890",
      "51B-24680",
      "59C-11223"
    ]);
  });
});
