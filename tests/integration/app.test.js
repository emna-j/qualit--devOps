import request from "supertest";
import app from "../../app.js";

describe("Integration - Application", () => {
  test("GET / doit retourner un message de bienvenue", async () => {
    const response = await request(app).get("/");

    expect(response.status).toBe(999);
    expect(response.body).toEqual({ message: "YES!" });
  });
});
