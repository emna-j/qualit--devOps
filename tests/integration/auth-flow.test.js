import { expect } from "@jest/globals";
import request from "supertest";
import app from "../../app.js";

describe("Flux d'authentification et accès projets", () => {
  test("Accès sans jeton → 401", async () => {
    // Act - Tentative d'accès sans authentification
    const res = await request(app).get("/api/project");

    // Assert - Doit retourner 401 non authentifié
    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty("message");
  });

  test("Requête POST /api/auth/signin sans données → 400", async () => {
    // Act - Connexion sans données
    const res = await request(app).post("/api/auth/signin").send();

    // Assert - Doit retourner 400 validation error
    expect(res.status).toBe(400);
  });
});