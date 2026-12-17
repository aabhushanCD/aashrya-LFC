import { describe, expect, it } from "vitest";
import { validatePassword, validatePhone } from "./validators";

describe("signup validators", () => {
  it("accepts Nepal mobile formats", () => {
    expect(validatePhone("9812345678")).toBe("");
    expect(validatePhone("+9779812345678")).toBe("");
  });

  it("rejects invalid phone numbers and weak passwords", () => {
    expect(validatePhone("12345")).toBeTruthy();
    expect(validatePassword("short")).toBeTruthy();
    expect(validatePassword("Password@123")).toBeFalsy();
  });
});
