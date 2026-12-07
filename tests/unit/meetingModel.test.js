import { describe, test, expect } from "@jest/globals";
import mongoose from "mongoose";
import Meeting from "../../models/Meeting.js";

const baseMeeting = () => ({
  title: "Point hebdomadaire",
  agenda: "Avancement",
  datePlanned: new Date("2026-01-05T10:00:00Z"),
  createdBy: new mongoose.Types.ObjectId("64b7f0c2a1b2c3d4e5f60001"),
});

describe("Meeting model (validation state)", () => {
  test("keeps validationComment instead of silently dropping it", () => {
    const meeting = new Meeting({
      ...baseMeeting(),
      validatedBy: new mongoose.Types.ObjectId("64b7f0c2a1b2c3d4e5f60002"),
      validationComment: "Réunion productive",
      isValidated: true,
    });

    const plain = meeting.toObject();

    expect(plain.validationComment).toBe("Réunion productive");
    expect(plain.isValidated).toBe(true);
    expect(plain.validatedBy.toString()).toBe("64b7f0c2a1b2c3d4e5f60002");
  });

  test("defaults isValidated to false and validationComment to undefined", () => {
    const plain = new Meeting(baseMeeting()).toObject();

    expect(plain.isValidated).toBe(false);
    expect(plain.validationComment).toBeUndefined();
  });
});
