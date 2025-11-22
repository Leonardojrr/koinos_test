// tests/items.routes.test.js
const express = require("express");
const request = require("supertest");

// mock fs/promises and initial-path BEFORE requiring the router
jest.mock("fs/promises", () => ({
  readFile: jest.fn(),
  writeFile: jest.fn(),
}));

jest.mock("initial-path", () => jest.fn());

const fs = require("fs/promises");
const initialPath = require("initial-path");
const itemsRouter = require("../routes/items");

function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/items", itemsRouter);

  // simple error handler so we can assert status/message
  app.use((err, req, res, next) => {
    const status = err.status || 500;
    res.status(status).json({ error: err.message });
  });

  return app;
}

describe("/api/items routes", () => {
  const mockItems = [
    { id: 1, name: "Monitor 144Hz", category: "Screens", price: 100.5 },
    { id: 2, name: "GTA 6", category: "Videogames", price: 70 },
    { id: 3, name: "PS5 Controller", category: "Electronics", price: 50 },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ---------- GET /api/items ----------

  test("GET /api/items returns all items", async () => {
    fs.readFile.mockResolvedValue(JSON.stringify(mockItems));

    const app = createApp();

    const res = await request(app).get("/api/items").expect(200);

    expect(fs.readFile).toHaveBeenCalledTimes(1);
    expect(res.body).toHaveLength(3);
    expect(res.body[0].name).toBe("Monitor 144Hz");
    expect(initialPath).toHaveBeenCalled(); // route calls this
  });

  test("GET /api/items supports query filter and limit", async () => {
    fs.readFile.mockResolvedValue(JSON.stringify(mockItems));

    const app = createApp();

    const res = await request(app)
      .get("/api/items")
      .query({ query: "PS5 Controller", limit: 1 })
      .expect(200);

    expect(res.body).toHaveLength(1);
    expect(res.body[0].name).toBe("PS5 Controller");
  });

  test("GET /api/items returns 500 when readFile fails", async () => {
    fs.readFile.mockRejectedValue(new Error("Disk error"));

    const app = createApp();

    const res = await request(app).get("/api/items").expect(500);

    expect(res.body.error).toBe("There was a problem reading the data file");
  });

  // ---------- GET /api/items/:id ----------

  test("GET /api/items/:id returns a single item", async () => {
    fs.readFile.mockResolvedValue(JSON.stringify(mockItems));

    const app = createApp();

    const res = await request(app).get("/api/items/2").expect(200);

    expect(res.body.id).toBe(2);
    expect(res.body.name).toBe("GTA 6");
  });

  test("GET /api/items/:id returns 404 when item does not exist", async () => {
    fs.readFile.mockResolvedValue(JSON.stringify(mockItems));

    const app = createApp();

    const res = await request(app).get("/api/items/999").expect(404);

    expect(res.body.error).toBe("Item not found");
  });

  // ---------- POST /api/items ----------

  test("POST /api/items creates a new item (happy path)", async () => {
    fs.readFile.mockResolvedValue(JSON.stringify(mockItems));
    fs.writeFile.mockResolvedValue();

    const app = createApp();

    const newItem = {
      name: "Orange",
      category: "Fruit",
      price: 1.8,
    };

    const res = await request(app).post("/api/items").send(newItem).expect(201);

    expect(fs.readFile).toHaveBeenCalledTimes(1);
    expect(fs.writeFile).toHaveBeenCalledTimes(1);

    // written data should contain old + new
    const writtenJson = JSON.parse(fs.writeFile.mock.calls[0][1]);
    expect(writtenJson).toHaveLength(mockItems.length + 1);

    // response should contain id
    expect(res.body.name).toBe("Orange");
    expect(res.body.id).toBeDefined();
  });

  test("POST /api/items returns 500 when validation fails (missing name)", async () => {
    fs.readFile.mockResolvedValue(JSON.stringify(mockItems));

    const app = createApp();

    const invalidItem = {
      category: "Fruit",
      price: 1.8,
    };

    const res = await request(app)
      .post("/api/items")
      .send(invalidItem)
      .expect(500);

    expect(res.body.error).toBe("Field 'name' is missing");
    expect(fs.writeFile).not.toHaveBeenCalled();
  });

  test("POST /api/items returns 500 when saving fails", async () => {
    fs.readFile.mockResolvedValue(JSON.stringify(mockItems));
    fs.writeFile.mockRejectedValue(new Error("Write failed"));

    const app = createApp();

    const newItem = {
      name: "Orange",
      category: "Fruit",
      price: 1.8,
    };

    const res = await request(app).post("/api/items").send(newItem).expect(500);

    expect(res.body.error).toBe("Write failed");
  });
});
