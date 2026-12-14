// Lossless Sharded V2 codec for GitHub Pages search datasets.
// Compatible with Node 18/22/24 and modern browsers (ES2022+, zero dependencies).

export const SHARD_VERSION = 2;
export const CORE_GROUPS = ["law", "ordinance", "unitPrice", "delegated", "notice"];
export const QA_GROUPS = ["qa"];
export const ALL_GROUPS = [...CORE_GROUPS, ...QA_GROUPS];

const UNIT_PRICE_STATIC_FIELD = "地域区分 一単位単価 単価";
const WEIGHTS = {
  law: [10, 9, 5, 2],
  ordinance: [10, 9, 5, 2],
  unitPrice: [10, 8, 4, 1],
  delegated: [10, 9, 5, 2],
  notice: [10, 9, 5, 2],
  qa: [10, 8, 6, 5, 3, 1],
};
const EXPECTED_KEYS = {
  law: ["id", "title", "href", "excerpt", "sourceUrl", "fields"],
  ordinance: ["id", "title", "href", "excerpt", "sourceUrl", "fields"],
  unitPrice: [
    "id", "title", "href", "excerpt", "sourceUrl",
    "serviceId", "serviceLabel", "regionClass", "unitPrice", "checkedAt", "fields",
  ],
  delegated: ["id", "title", "href", "excerptField", "sourceUrl", "fields"],
  notice: ["id", "title", "href", "excerptField", "sourceUrl", "statusText", "fields"],
  qa: [
    "id", "title", "href", "excerptField", "sourceUrl",
    "serviceCode", "serviceLabel", "scope", "currentServiceScope",
    "issuedSource", "number", "fields",
  ],
};

function joinNonEmpty(parts) {
  return parts.filter(Boolean).join(" ");
}

function hasExactKeys(row, expected) {
  const keys = Object.keys(row);
  if (keys.length !== expected.length) return false;
  for (const key of expected) {
    if (!Object.prototype.hasOwnProperty.call(row, key)) return false;
  }
  return true;
}

function hasWeights(fields, expected) {
  if (!Array.isArray(fields) || fields.length !== expected.length) return false;
  for (let i = 0; i < expected.length; i += 1) {
    const f = fields[i];
    if (!f || typeof f.value !== "string" || f.weight !== expected[i]) return false;
  }
  return true;
}

function encodeRow(group, row, intern) {
  const expectedKeys = EXPECTED_KEYS[group];
  const expectedWeights = WEIGHTS[group];
  if (!expectedKeys || !hasExactKeys(row, expectedKeys) || !hasWeights(row.fields, expectedWeights)) {
    return row;
  }
  const f = row.fields;
  if (group === "law" || group === "ordinance") {
    if (row.excerpt === "" && row.sourceUrl === "" && row.title === (f[1].value || "条文")) {
      return [row.id, row.href, f[0].value, f[1].value, intern(f[2].value), intern(f[3].value)];
    }
    return row;
  }
  if (group === "unitPrice") {
    if (
      typeof row.unitPrice === "number" &&
      Number.isFinite(row.unitPrice) &&
      row.title === row.serviceLabel + " / " + row.regionClass &&
      row.href === "/fees/unit-price?service=" + encodeURIComponent(row.serviceId) &&
      row.excerpt === row.regionClass + "：" + row.unitPrice.toFixed(2) + "円" &&
      f[0].value === row.regionClass + " " + row.serviceLabel &&
      f[2].value === UNIT_PRICE_STATIC_FIELD
    ) {
      return [
        row.id,
        intern(row.serviceId),
        intern(row.serviceLabel),
        intern(row.regionClass),
        row.unitPrice,
        intern(row.checkedAt),
        intern(row.sourceUrl),
        intern(f[1].value),
        intern(f[3].value),
      ];
    }
    return row;
  }
  if (group === "notice") {
    if (row.excerptField === 0 && row.sourceUrl === "" && row.title === f[1].value) {
      return [
        row.id,
        row.href,
        intern(row.statusText),
        f[0].value,
        row.title,
        intern(f[2].value),
        f[3].value,
      ];
    }
    return row;
  }
  if (group === "delegated") {
    if (row.excerptField === 0) {
      return [
        row.id,
        row.title,
        row.href,
        intern(row.sourceUrl),
        f[0].value,
        f[1].value,
        intern(f[2].value),
        intern(f[3].value),
      ];
    }
    return row;
  }
  if (group === "qa") {
    if (
      row.excerptField === 1 &&
      row.sourceUrl === "" &&
      row.href === "/qa/" + encodeURIComponent(row.id) &&
      row.title === f[0].value &&
      f[3].value === joinNonEmpty([row.scope, row.serviceLabel, row.currentServiceScope]) &&
      f[5].value === joinNonEmpty([row.issuedSource, row.number])
    ) {
      return [
        row.id,
        f[0].value,
        f[1].value,
        f[2].value,
        intern(f[4].value),
        intern(row.serviceCode),
        intern(row.serviceLabel),
        intern(row.scope),
        intern(row.currentServiceScope),
        intern(row.issuedSource),
        row.number,
      ];
    }
    return row;
  }
  return row;
}

export function encodeSearchShard(groupsObj) {
  if (!groupsObj || typeof groupsObj !== "object" || Array.isArray(groupsObj)) {
    throw new Error("Invalid search shard input");
  }
  const table = [];
  const index = new Map();
  const intern = (value) => {
    const str = String(value);
    let idx = index.get(str);
    if (idx === undefined) {
      idx = table.length;
      table.push(str);
      index.set(str, idx);
    }
    return idx;
  };
  const encoded = { v: SHARD_VERSION, s: table };
  for (const [group, rows] of Object.entries(groupsObj)) {
    if (!ALL_GROUPS.includes(group) || !Array.isArray(rows)) {
      throw new Error("Invalid search shard group: " + group);
    }
    encoded[group] = rows.map((row) => encodeRow(group, row, intern));
  }
  return encoded;
}

function lookup(table, idx) {
  if (!Number.isInteger(idx) || idx < 0 || idx >= table.length) {
    throw new Error("Invalid string table index in search shard");
  }
  return table[idx];
}

function decodeRow(group, entry, table) {
  if (!Array.isArray(entry)) {
    if (!entry || typeof entry !== "object") {
      throw new Error("Invalid row entry in search shard: " + group);
    }
    return entry;
  }
  if (group === "law" || group === "ordinance") {
    if (entry.length !== 6) throw new Error("Invalid article tuple in search shard");
    const [id, href, f0, f1, f2Idx, f3Idx] = entry;
    return {
      id,
      title: f1 || "条文",
      href,
      excerpt: "",
      sourceUrl: "",
      fields: [
        { value: f0, weight: 10 },
        { value: f1, weight: 9 },
        { value: lookup(table, f2Idx), weight: 5 },
        { value: lookup(table, f3Idx), weight: 2 },
      ],
    };
  }
  if (group === "unitPrice") {
    if (entry.length !== 9) throw new Error("Invalid unitPrice tuple in search shard");
    const [id, sidIdx, slIdx, rcIdx, unitPrice, checkedIdx, srcIdx, f1Idx, f3Idx] = entry;
    const serviceId = lookup(table, sidIdx);
    const serviceLabel = lookup(table, slIdx);
    const regionClass = lookup(table, rcIdx);
    return {
      id,
      title: serviceLabel + " / " + regionClass,
      href: "/fees/unit-price?service=" + encodeURIComponent(serviceId),
      excerpt: regionClass + "：" + unitPrice.toFixed(2) + "円",
      sourceUrl: lookup(table, srcIdx),
      serviceId,
      serviceLabel,
      regionClass,
      unitPrice,
      checkedAt: lookup(table, checkedIdx),
      fields: [
        { value: regionClass + " " + serviceLabel, weight: 10 },
        { value: lookup(table, f1Idx), weight: 8 },
        { value: UNIT_PRICE_STATIC_FIELD, weight: 4 },
        { value: lookup(table, f3Idx), weight: 1 },
      ],
    };
  }
  if (group === "notice") {
    if (entry.length !== 7) throw new Error("Invalid notice tuple in search shard");
    const [id, href, statusIdx, f0, title, f2Idx, f3] = entry;
    return {
      id,
      title,
      href,
      excerptField: 0,
      sourceUrl: "",
      statusText: lookup(table, statusIdx),
      fields: [
        { value: f0, weight: 10 },
        { value: title, weight: 9 },
        { value: lookup(table, f2Idx), weight: 5 },
        { value: f3, weight: 2 },
      ],
    };
  }
  if (group === "delegated") {
    if (entry.length !== 8) throw new Error("Invalid delegated tuple in search shard");
    const [id, title, href, srcIdx, f0, f1, f2Idx, f3Idx] = entry;
    return {
      id,
      title,
      href,
      excerptField: 0,
      sourceUrl: lookup(table, srcIdx),
      fields: [
        { value: f0, weight: 10 },
        { value: f1, weight: 9 },
        { value: lookup(table, f2Idx), weight: 5 },
        { value: lookup(table, f3Idx), weight: 2 },
      ],
    };
  }
  if (group === "qa") {
    if (entry.length !== 11) throw new Error("Invalid qa tuple in search shard");
    const [id, q, a, topic, stdIdx, scIdx, slIdx, scopeIdx, cssIdx, isIdx, number] = entry;
    const serviceCode = lookup(table, scIdx);
    const serviceLabel = lookup(table, slIdx);
    const scope = lookup(table, scopeIdx);
    const currentServiceScope = lookup(table, cssIdx);
    const issuedSource = lookup(table, isIdx);
    return {
      id,
      title: q,
      href: "/qa/" + encodeURIComponent(id),
      excerptField: 1,
      sourceUrl: "",
      serviceCode,
      serviceLabel,
      scope,
      currentServiceScope,
      issuedSource,
      number,
      fields: [
        { value: q, weight: 10 },
        { value: a, weight: 8 },
        { value: topic, weight: 6 },
        { value: joinNonEmpty([scope, serviceLabel, currentServiceScope]), weight: 5 },
        { value: lookup(table, stdIdx), weight: 3 },
        { value: joinNonEmpty([issuedSource, number]), weight: 1 },
      ],
    };
  }
  throw new Error("Unknown search shard group: " + group);
}

export function decodeSearchDataset(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return payload;
  }
  if (payload.v === undefined) {
    return payload;
  }
  if (payload.v !== SHARD_VERSION || !Array.isArray(payload.s) ||
      payload.s.some((item) => typeof item !== "string")) {
    throw new Error("Unsupported or invalid search shard format");
  }
  const table = payload.s;
  const decoded = {};
  for (const [key, value] of Object.entries(payload)) {
    if (key === "v" || key === "s") continue;
    if (!ALL_GROUPS.includes(key) || !Array.isArray(value)) {
      throw new Error("Invalid search shard group: " + key);
    }
    decoded[key] = value.map((entry) => decodeRow(key, entry, table));
  }
  return decoded;
}
