import request from "supertest";
import jwt from "jsonwebtoken";

// Secret factice defini AVANT l'import de app.js : dotenv.config() ne surcharge
// pas une variable deja presente, donc le secret reel du .env n'est jamais lu.
let app;

beforeAll(async () => {
  process.env.JWT_SECRET = "secret-de-test-p02";
  const mod = await import("../../app.js");
  app = mod.default;
});

describe("Integration - JWT errors (P02)", () => {
  const protectedUrl = "/api/dashboard";

  test("jeton absent -> 401", async () => {
    const res = await request(app).get(protectedUrl);

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty("status", "error");
    expect(typeof res.body.message).toBe("string");
  });

  test("jeton malforme -> 401", async () => {
    const res = await request(app)
      .get(protectedUrl)
      .set("Authorization", "Bearer not-a-valid-token");

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty("status", "error");
    expect(typeof res.body.message).toBe("string");
  });

  test("jeton expire -> 401", async () => {
    const expired = jwt.sign(
      {
        userId: "507f1f77bcf86cd799439011",
        role: "student",
        exp: Math.floor(Date.now() / 1000) - 3600,
      },
      process.env.JWT_SECRET
    );

    const res = await request(app)
      .get(protectedUrl)
      .set("Authorization", `Bearer ${expired}`);

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty("status", "error");
    expect(typeof res.body.message).toBe("string");
  });

  test("signature invalide -> 401", async () => {
    const badSig = jwt.sign(
      { userId: "507f1f77bcf86cd799439011", role: "student" },
      "autre-secret-invalide",
      { expiresIn: "1h" }
    );

    const res = await request(app)
      .get(protectedUrl)
      .set("Authorization", `Bearer ${badSig}`);

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty("status", "error");
    expect(typeof res.body.message).toBe("string");
  });
});
