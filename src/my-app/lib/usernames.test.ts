import { describe, expect, it } from "vitest";
import { normalizeUsername, usernameForRole } from "./usernames";

describe("role-based usernames", () => {
  it.each([
    ["QuanLy", "manager", "manager@QLCN"],
    ["HoiVien", "member", "member@HV"],
    ["PT", "coach", "coach@HLV"],
    ["LeTan", "frontdesk", "frontdesk@LT"],
    ["NVBH", "sales", "sales@NVBH"],
  ] as const)("adds the required suffix for %s", (role, base, expected) => {
    expect(usernameForRole(base, role)).toBe(expected);
  });

  it("normalizes the base and suffix without accepting a mismatched format", () => {
    expect(normalizeUsername("  Member@hv ")).toBe("member@HV");
    expect(normalizeUsername("bad name@HV")).toBeNull();
    expect(normalizeUsername("member")).toBeNull();
  });
});
