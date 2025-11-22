const fs = require("fs/promises");
const path = require("path");

//Two minutes to invalidate the catched data
const TIME_NULL_CATCH = 2 * 1000 * 60;
const DATA_PATH = path.join(__dirname, "../../../data/items.json");

let cacheStats = null;

async function getCacheStats() {
  try {
    const fileStat = await fs.stat(DATA_PATH);

    if (
      cacheStats &&
      cacheStats.modified_timestamp === fileStat.mtimeMs &&
      Date.now() - cacheStats.timestamp <= TIME_NULL_CATCH
    ) {
      return cacheStats.stats;
    }

    const raw = await fs.readFile(DATA_PATH);

    const items = JSON.parse(raw);
    const stats = {
      total: items.length,
      averagePrice: mean(items),
    };

    //catch the data
    cacheStats = {
      timestamp: Date.now(),
      modified_timestamp: fileStat.mtimeMs,
      stats,
    };

    return stats;
  } catch (err) {
    throw err;
  }
}

function mean(arr) {
  return arr.reduce((acc, item) => acc + item.price, 0) / arr.length;
}

module.exports = { getCacheStats };
