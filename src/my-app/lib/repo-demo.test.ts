import { describe, expect, it } from "vitest";
import { addDays, todayLocal } from "./util";
import { demoRepo } from "./repo-demo";

describe("demo receptionist branch scope", () => {
  it("does not expose a member's appointment at another branch", async () => {
    const day = addDays(todayLocal(), 6);
    const unscoped = await demoRepo.lichTrongNgay(105, 2, day);
    const scoped = await demoRepo.lichTrongNgay(105, 2, day, 1);

    expect(unscoped.hoiVien).toHaveLength(1);
    expect(scoped.hoiVien).toHaveLength(0);
  });
});
