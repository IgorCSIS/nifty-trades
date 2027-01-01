const SCORED_COLUMNS = [
  { key: "laborHours", label: "Labor hours", kind: "hours" },
  { key: "materials", label: "Materials", kind: "money" },
  { key: "parts", label: "Parts", kind: "money" },
  { key: "permits", label: "Permits", kind: "money" },
  { key: "driveMinutes", label: "Drive time", kind: "minutes" }
];
const DUPLICATE_CLOSE_SHARE = 0.5;
const MAD_TO_SIGMA = 1.4826;
const IQR_TO_SIGMA = 1.349;
const CLOSE_TOLERANCE = 0.05;
function median(values) {
  if (values.length === 0) {
    throw new Error("median of an empty list");
  }
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid];
  }
  return (sorted[mid - 1] + sorted[mid]) / 2;
}
function spread(values) {
  return Math.max(madSpread(values), iqrSpread(values));
}
function madSpread(values) {
  const mid = median(values);
  const absolute = values.map((value) => Math.abs(value - mid));
  const mad = median(absolute) * MAD_TO_SIGMA;
  if (mad > 1e-9) {
    return mad;
  }
  const mean = absolute.reduce((sum, value) => sum + value, 0) / absolute.length;
  return mean > 1e-9 ? mean * MAD_TO_SIGMA : 1;
}
function iqrSpread(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const at = (p) => {
    const i = (sorted.length - 1) * p;
    const lo = Math.floor(i);
    const hi = Math.ceil(i);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
  };
  const width = (at(0.75) - at(0.25)) / IQR_TO_SIGMA;
  return width > 1e-9 ? width : 1;
}
function ranks(values) {
  const order = values.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value);
  const result = new Array(values.length).fill(0);
  let i = 0;
  while (i < order.length) {
    let j = i;
    while (j + 1 < order.length && order[j + 1].value === order[i].value) {
      j += 1;
    }
    const shared = (i + j) / 2;
    for (let k = i; k <= j; k += 1) {
      result[order[k].index] = shared;
    }
    i = j + 1;
  }
  return result;
}
function correlate(rawLeft, rawRight) {
  const left = ranks(rawLeft);
  const right = ranks(rawRight);
  const n = left.length;
  const meanLeft = left.reduce((sum, value) => sum + value, 0) / n;
  const meanRight = right.reduce((sum, value) => sum + value, 0) / n;
  let covariance = 0;
  let varLeft = 0;
  let varRight = 0;
  for (let i = 0; i < n; i += 1) {
    const dl = left[i] - meanLeft;
    const dr = right[i] - meanRight;
    covariance += dl * dr;
    varLeft += dl * dl;
    varRight += dr * dr;
  }
  const denominator = Math.sqrt(varLeft * varRight);
  return denominator > 1e-12 ? covariance / denominator : 0;
}
function columnOf(jobs, key) {
  return jobs.map((job) => job[key]);
}
function normalBand(values) {
  return {
    normalLow: values.reduce((lowest, value) => Math.min(lowest, value), Infinity),
    normalHigh: values.reduce(
      (highest, value) => Math.max(highest, value),
      -Infinity
    )
  };
}
function findOddOne(jobs) {
  if (jobs.length < 4) {
    throw new Error("findOddOne needs at least four jobs to have a pattern");
  }
  const raw = /* @__PURE__ */ new Map();
  const scaled = /* @__PURE__ */ new Map();
  for (const column of SCORED_COLUMNS) {
    const values = columnOf(jobs, column.key);
    const mid = median(values);
    const width = spread(values);
    raw.set(column.key, values);
    scaled.set(
      column.key,
      values.map((value) => (value - mid) / width)
    );
  }
  const read = (key) => {
    const values = scaled.get(key);
    if (values === void 0) {
      throw new Error(`column ${key} was never scaled`);
    }
    return values;
  };
  let duplicate = null;
  const needed = Math.ceil(jobs.length * DUPLICATE_CLOSE_SHARE);
  for (let i = 0; i < SCORED_COLUMNS.length; i += 1) {
    for (let j = i + 1; j < SCORED_COLUMNS.length; j += 1) {
      const a = SCORED_COLUMNS[i];
      const b = SCORED_COLUMNS[j];
      const left = raw.get(a.key);
      const right = raw.get(b.key);
      let close = 0;
      for (let k = 0; k < jobs.length; k += 1) {
        const x = left[k];
        const y = right[k];
        const scale = Math.max(Math.abs(x), Math.abs(y), 1e-9);
        if (Math.abs(x - y) / scale <= CLOSE_TOLERANCE) {
          close += 1;
        }
      }
      if (close < needed) {
        continue;
      }
      const r = correlate(read(a.key), read(b.key));
      if (duplicate === null || close > duplicate.closeCount || close === duplicate.closeCount && Math.abs(r) > Math.abs(duplicate.correlation)) {
        duplicate = { a, b, correlation: r, closeCount: close, jobCount: jobs.length };
      }
    }
  }
  const folded = [];
  for (const column of SCORED_COLUMNS) {
    if (duplicate !== null && column.key === duplicate.b.key) {
      continue;
    }
    if (duplicate !== null && column.key === duplicate.a.key) {
      const left = read(duplicate.a.key);
      const right = read(duplicate.b.key);
      folded.push({
        columns: [duplicate.a, duplicate.b],
        label: `${duplicate.a.label.toLowerCase()} and ${duplicate.b.label.toLowerCase()}`,
        values: left.map((value, k) => (value + right[k]) / 2)
      });
      continue;
    }
    folded.push({
      columns: [column],
      label: column.label.toLowerCase(),
      values: read(column.key)
    });
  }
  const distances = jobs.map((_job, row) => {
    let sumOfSquares = 0;
    for (const group of folded) {
      const value = group.values[row];
      sumOfSquares += value * value;
    }
    return Math.sqrt(sumOfSquares);
  });
  let oddRow = 0;
  for (let row = 1; row < distances.length; row += 1) {
    if (distances[row] > distances[oddRow]) {
      oddRow = row;
    }
  }
  const runnerUp = distances.filter((_value, row) => row !== oddRow).reduce((highest, value) => Math.max(highest, value), 0);
  let worst = folded[0];
  for (const group of folded) {
    if (Math.abs(group.values[oddRow]) > Math.abs(worst.values[oddRow])) {
      worst = group;
    }
  }
  const oddJob = jobs[oddRow];
  const others = jobs.filter((_job, row) => row !== oddRow);
  const otherValues = worst.columns.flatMap(
    (column) => columnOf(others, column.key)
  );
  const ownValues = worst.columns.map((column) => oddJob[column.key]);
  const signed = worst.values[oddRow];
  return {
    job: oddJob,
    oddLine: {
      columns: worst.columns,
      label: worst.label,
      spreads: Math.abs(signed),
      direction: signed >= 0 ? "above" : "below",
      ...normalBand(otherValues),
      value: ownValues.reduce((sum, value) => sum + value, 0) / ownValues.length,
      otherMaxSpreads: worst.values.reduce(
        (highest, value, row) => row === oddRow ? highest : Math.max(highest, Math.abs(value)),
        0
      )
    },
    distance: distances[oddRow],
    runnerUpDistance: runnerUp,
    duplicate,
    scoredCount: folded.length,
    jobCount: jobs.length
  };
}
export {
  CLOSE_TOLERANCE,
  SCORED_COLUMNS,
  findOddOne
};
