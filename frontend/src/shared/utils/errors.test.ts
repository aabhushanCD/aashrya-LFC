import { describe, expect, it } from "vitest";
import { getErrorCode, getErrorEmail, getErrorMessage, getFieldErrors } from "./errors";

describe("error helpers", () => {
  it("extracts DRF message and field errors", () => {
    const error = {
      response: {
        data: {
          error: "Not allowed",
        },
      },
    };
    expect(getErrorMessage(error)).toBe("Not allowed");
    expect(getErrorMessage({ response: { data: { phone: ["Already exists"] } } })).toBe("Already exists");
  });

  it("collects field errors without general keys", () => {
    const error = {
      response: {
        data: {
          error: "Invalid",
          phone: ["Phone already exists"],
          email: ["Email already exists"],
        },
      },
    };
    expect(getFieldErrors(error)).toEqual({
      phone: "Phone already exists",
      email: "Email already exists",
    });
  });

  it("extracts error code and email for unverified accounts", () => {
    const error = {
      response: {
        data: {
          error: "Please verify your email.",
          code: "email_not_verified",
          email: "user@example.com",
        },
      },
    };
    expect(getErrorCode(error)).toBe("email_not_verified");
    expect(getErrorEmail(error)).toBe("user@example.com");
    expect(getErrorCode({})).toBeUndefined();
  });
});
