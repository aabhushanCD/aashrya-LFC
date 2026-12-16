import { describe, expect, it } from "vitest";
import { getErrorMessage, getFieldErrors } from "./errors";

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
});
