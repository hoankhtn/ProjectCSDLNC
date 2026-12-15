import { describe, expect, it } from "vitest";
import { seedBranches } from "../data/seedBranches";
import type { BranchInput } from "../types/branch";
import { nextBranchCode } from "./nextBranchCode";
import { removeDiacritics } from "./removeDiacritics";
import { getTimeBarPosition } from "./time";
import { validateBranch } from "./validateBranch";

describe("removeDiacritics", () => {
  it("normalizes Vietnamese accents and both forms of đ", () => {
    expect(removeDiacritics("Gò Vấp, Đường Đặng")).toBe("go vap, duong dang");
  });
});

describe("nextBranchCode", () => {
  it("returns the next code using the largest numeric suffix", () => {
    expect(nextBranchCode(seedBranches)).toBe("CN08");
    expect(nextBranchCode([{ ...seedBranches[0], code: "CN109" }])).toBe("CN110");
  });
});

describe("getTimeBarPosition", () => {
  it("calculates the opening interval as a percentage of a full day", () => {
    expect(getTimeBarPosition("06:00", "18:00")).toEqual({ left: 25, width: 50 });
  });
});

describe("validateBranch", () => {
  const validInput: BranchInput = {
    code: "CN08",
    name: "FitLife Quận 10",
    address: "10 Đường Thành Thái, TP.HCM",
    phone: "02838221008",
    openTime: "06:00",
    closeTime: "22:00",
    services: ["Gym"],
  };

  it("accepts valid input and permits the existing code when editing", () => {
    expect(validateBranch(validInput, seedBranches)).toEqual({});
    expect(validateBranch({ ...validInput, code: "CN01" }, seedBranches, "CN01")).toEqual({});
  });

  it("reports invalid code, duplicate, phone, hours and missing services", () => {
    const errors = validateBranch({
      ...validInput,
      code: "cn1",
      phone: "123",
      closeTime: "05:00",
      services: [],
    }, seedBranches);
    expect(errors).toMatchObject({
      code: "Mã chi nhánh phải có dạng CN01.",
      phone: "Số điện thoại phải gồm 9–11 chữ số.",
      closeTime: "Giờ đóng cửa phải sau giờ mở cửa.",
      services: "Vui lòng chọn ít nhất một dịch vụ.",
    });

    expect(validateBranch({ ...validInput, code: "CN01" }, seedBranches).code).toBe("Mã chi nhánh này đã tồn tại.");
  });
});
