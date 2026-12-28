import { describe, expect, it } from "vitest";
import { addMinutes, formatDate, isIsoDate, nowLocal, parseFrenchDate } from "@/lib/dates";
import { detectMime } from "@/lib/files";
import { centsToInput, formatEuros, parseEuros } from "@/lib/money";

describe("money", () => {
  it.each([
    ["1250", 125000],
    ["1 250,50 €", 125050],
    ["1\u202f250,5", 125050],
    ["0.1", 10],
    ["19,99", 1999],
  ])("reads %s", (text, cents) => expect(parseEuros(text)).toBe(cents));

  it.each(["", "abc", "-5", "1.250", "1,234", "1.250,00", "12,345"])("refuses %s", (text) =>
    expect(parseEuros(text)).toBeNull(),
  );

  it("survives a round trip through an input", () => {
    for (const cents of [1, 10, 99, 100, 125005, 125050]) {
      expect(parseEuros(centsToInput(cents))).toBe(cents);
    }
  });

  it("formats in French", () => {
    expect(formatEuros(125050).replace(/\s/g, " ")).toBe("1 250,50 €");
  });
});

describe("dates", () => {
  it("reads and writes DD/MM/YYYY", () => {
    expect(parseFrenchDate("9/3/2026")).toBe("2026-03-09");
    expect(formatDate("2026-03-09")).toBe("09/03/2026");
    expect(parseFrenchDate("31/02/2026")).toBeNull();
    expect(isIsoDate("2026-02-30")).toBe(false);
  });

  it("uses French time and ignores clock changes in arithmetic", () => {
    expect(nowLocal(new Date("2026-07-01T22:30:00Z"))).toBe("2026-07-02T00:30");
    expect(addMinutes("2026-03-28T08:00", 1440)).toBe("2026-03-29T08:00");
  });
});

it("recognises files by content, not by name", () => {
  const bytes = (s: string) => new TextEncoder().encode(s);
  expect(detectMime(bytes("%PDF-1.7"))).toBe("application/pdf");
  expect(detectMime(bytes("<html><script>"))).toBeNull();
});
