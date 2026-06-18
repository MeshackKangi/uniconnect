import { describe, expect, it } from "vitest";
import {
  normalizeRegNumber,
  parseRegNumber,
  validateRegNumberFormat,
} from "./regNumber";

describe("parseRegNumber", () => {
  it("parses the canonical example", () => {
    expect(parseRegNumber("CCS/000545/022")).toEqual({
      courseCode: "CCS",
      serial: "000545",
      year: 2022,
    });
  });

  it.each([
    ["BIT/123456/2024", { courseCode: "BIT", serial: "123456", year: 2024 }],
    ["MBchB/000001/22", { courseCode: "MBCHB", serial: "000001", year: 2022 }],
    ["IT/000999/05", { courseCode: "IT", serial: "000999", year: 2005 }],
    ["AGN/158/22", { courseCode: "AGN", serial: "158", year: 2022 }],
    ["EFR/0000052/22", { courseCode: "EFR", serial: "0000052", year: 2022 }],
  ])("parses %s", (input, expected) => {
    expect(parseRegNumber(input)).toEqual(expected);
  });

  it("uppercases the course code regardless of input case", () => {
    expect(parseRegNumber("ccs/000545/022")?.courseCode).toBe("CCS");
    expect(parseRegNumber("CcS/000545/022")?.courseCode).toBe("CCS");
  });

  it("preserves serial digit count (no padding, no trimming)", () => {
    expect(parseRegNumber("CCS/545/022")?.serial).toBe("545");
    expect(parseRegNumber("CCS/0000545/022")?.serial).toBe("0000545");
  });

  it("widens 2-digit years using a 70-pivot", () => {
    expect(parseRegNumber("CCS/000001/22")?.year).toBe(2022);
    expect(parseRegNumber("CCS/000001/00")?.year).toBe(2000);
    expect(parseRegNumber("CCS/000001/69")?.year).toBe(2069);
    expect(parseRegNumber("CCS/000001/70")?.year).toBe(1970);
    expect(parseRegNumber("CCS/000001/99")?.year).toBe(1999);
  });

  it("treats 3-digit years as 2-digit with a leading zero", () => {
    expect(parseRegNumber("CCS/000001/022")?.year).toBe(2022);
    expect(parseRegNumber("CCS/000001/099")?.year).toBe(1999);
    expect(parseRegNumber("CCS/000001/000")?.year).toBe(2000);
  });

  it("accepts 4-digit years inside the [1900, 2100] range", () => {
    expect(parseRegNumber("CCS/000001/2022")?.year).toBe(2022);
    expect(parseRegNumber("CCS/000001/1999")?.year).toBe(1999);
    expect(parseRegNumber("CCS/000001/2100")?.year).toBe(2100);
    expect(parseRegNumber("CCS/000001/1900")?.year).toBe(1900);
  });

  it("rejects 4-digit years outside [1900, 2100]", () => {
    expect(parseRegNumber("CCS/000001/1899")).toBeNull();
    expect(parseRegNumber("CCS/000001/2101")).toBeNull();
  });

  it("rejects 3-digit numbers that read as plain 3-digit years", () => {
    expect(parseRegNumber("CCS/000001/150")).toBeNull();
    expect(parseRegNumber("CCS/000001/999")).toBeNull();
  });

  it("tolerates leading and trailing whitespace and whitespace around slashes", () => {
    expect(parseRegNumber("  CCS/000545/022  ")).toEqual({
      courseCode: "CCS",
      serial: "000545",
      year: 2022,
    });
    expect(parseRegNumber("CCS / 000545 / 022")).toEqual({
      courseCode: "CCS",
      serial: "000545",
      year: 2022,
    });
  });

  it("rejects malformed inputs", () => {
    const bad = [
      "",
      "CCS",
      "CCS/000545",
      "CCS/000545/022/extra",
      "C/000545/022", // course too short
      "TOOLONG/000545/022", // course too long
      "CC1/000545/022", // course has digit
      "CCS/12/022", // serial too short
      "CCS/12345678/022", // serial too long
      "CCS/abcdef/022", // serial not digits
      "CCS/000545/2", // year too short
      "CCS/000545/20222", // year too long
      "CCS/000545/abc", // year not digits
      "CCS-000545-022", // wrong separator
      "/CCS/000545/022", // leading slash
    ];
    for (const input of bad) {
      expect(parseRegNumber(input), `should reject "${input}"`).toBeNull();
    }
  });

  it("rejects non-string input", () => {
    // @ts-expect-error - testing runtime behaviour
    expect(parseRegNumber(undefined)).toBeNull();
    // @ts-expect-error - testing runtime behaviour
    expect(parseRegNumber(null)).toBeNull();
    // @ts-expect-error - testing runtime behaviour
    expect(parseRegNumber(12345)).toBeNull();
  });
});

describe("validateRegNumberFormat", () => {
  it("returns true for valid input", () => {
    expect(validateRegNumberFormat("CCS/000545/022")).toBe(true);
    expect(validateRegNumberFormat("MBchB/12/2024")).toBe(false); // serial too short
    expect(validateRegNumberFormat("MBchB/123/2024")).toBe(true);
  });

  it("returns false for invalid input", () => {
    expect(validateRegNumberFormat("")).toBe(false);
    expect(validateRegNumberFormat("nonsense")).toBe(false);
  });
});

describe("normalizeRegNumber", () => {
  it("returns the canonical form", () => {
    expect(normalizeRegNumber("ccs/000545/022")).toBe("CCS/000545/2022");
    expect(normalizeRegNumber("  ccs / 000545 / 22 ")).toBe(
      "CCS/000545/2022",
    );
    expect(normalizeRegNumber("MBchB/000001/24")).toBe("MBCHB/000001/2024");
  });

  it("is idempotent", () => {
    const once = normalizeRegNumber("ccs/000545/22");
    expect(once).not.toBeNull();
    expect(normalizeRegNumber(once!)).toBe(once);
  });

  it("returns null when input is invalid", () => {
    expect(normalizeRegNumber("nope")).toBeNull();
    expect(normalizeRegNumber("CCS/000545")).toBeNull();
  });

  it("does not pad or trim the serial across different inputs", () => {
    // Different serial lengths produce DIFFERENT canonical forms — by design.
    expect(normalizeRegNumber("CCS/545/22")).toBe("CCS/545/2022");
    expect(normalizeRegNumber("CCS/000545/22")).toBe("CCS/000545/2022");
  });
});
