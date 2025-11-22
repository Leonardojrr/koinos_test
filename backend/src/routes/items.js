const express = require("express");
//changing the module so we can use Promises and therefore be able to use async/await
const fs = require("fs/promises");
const path = require("path");
const initialPath = require("initial-path");
const router = express.Router();
const DATA_PATH = path.join(__dirname, "../../../data/items.json");

function validateItem(item) {
  if (!item) {
    throw new Error("Item is required");
  }

  if (!item.name) {
    throw new Error("Field 'name' is missing");
  }

  if (!item.category) {
    throw new Error("Field 'category' is missing");
  }

  if (item.price === undefined || item.price === null) {
    throw new Error("Field 'price' is missing");
  }
}

async function readData() {
  try {
    const raw = await fs.readFile(DATA_PATH);
    return JSON.parse(raw);
  } catch (_) {
    let error = new Error("There was a problem reading the data file");
    error.status = 500;
    throw error;
  }
}

// GET /api/items
router.get("/", async (req, res, next) => {
  try {
    let results = await readData();
    const { limit, query } = req.query;

    if (query) {
      //We create an array of the words that we want to filter using regex to remove white spaces
      const keywords = query.toLowerCase().split(/\s+/);
      results = results.filter((item) =>
        keywords.every((kw) => item.name.toLowerCase().includes(kw))
      );
    }

    if (limit) {
      results = results.slice(0, parseInt(limit));
    }
    initialPath();
    res.json(results);
  } catch (err) {
    next(err);
  }
});

// GET /api/items/:id
router.get("/:id", async (req, res, next) => {
  try {
    const data = await readData();
    const item = data.find((i) => i.id === parseInt(req.params.id));
    if (!item) {
      const err = new Error("Item not found");
      err.status = 404;
      throw err;
    }
    res.json(item);
  } catch (err) {
    next(err);
  }
});

// POST /api/items
router.post("/", async (req, res, next) => {
  try {
    const item = req.body;
    validateItem(item);

    const data = await readData();
    item.id = Date.now();
    data.push(item);

    //changing write file to async/await
    await fs.writeFile(DATA_PATH, JSON.stringify(data, null, 2));

    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
