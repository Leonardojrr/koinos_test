const express = require("express");
const router = express.Router();
const utils = require("../utils/stats");

// GET /api/stats
router.get("/", async (req, res, next) => {
  try {
    const stats = await utils.getCacheStats();
    return res.status(200).json(stats);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
