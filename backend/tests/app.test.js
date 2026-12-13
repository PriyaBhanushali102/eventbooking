import request from "supertest";
import app from "../src/app.js";
import { config } from "../src/config/env.config.js";

describe("GET /", () => {
  it("should return API running", async () => {
    const res = await request(app).get("/");

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("API Running");
  });

  describe("CORS", () => {
    it("allows requests from the configured frontend origin", async () => {
      const res = await request(app)
        .get("/")
        .set("Origin", config.CORS.origin);

      expect(res.headers["access-control-allow-origin"]).toBe(config.CORS.origin);
    });

    it("handles preflight requests from the configured frontend origin", async () => {
      const res = await request(app)
        .options("/api/auth/login")
        .set("Origin", config.CORS.origin)
        .set("Access-Control-Request-Method", "POST")
        .set("Access-Control-Request-Headers", "authorization,content-type");

      expect(res.statusCode).toBe(204);
      expect(res.headers["access-control-allow-origin"]).toBe(config.CORS.origin);
    });
  });
});
