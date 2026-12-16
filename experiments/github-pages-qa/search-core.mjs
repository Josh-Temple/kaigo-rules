// Browser-compatible reproduction of /qa query/filter/pagination logic
// with upgraded Japanese phrase segmentation, expanded synonyms, BM25-inspired ranking,
// bigram typo tolerance, and Q&A deduplication.
// This module contains no corpus and does not publish any data.
const synonyms = [
  ["サ責", "サービス提供責任者"],
  ["身体拘束", "身体的拘束", "身体拘束廃止", "身体拘束廃止未実施減算"],
  ["処遇改善", "処遇改善加算", "介護職員等処遇改善加算", "処遇改善加算i", "処遇改善加算1"],
  ["bcp", "業務継続計画", "業務継続", "業務継続計画未策定減算"],
  ["デイ", "デイサービス", "通所介護"],
  ["デイケア", "通所リハビリテーション", "通所リハ"],
  ["特養", "介護老人福祉施設", "特別養護老人ホーム"],
  ["老健", "介護老人保健施設"],
  ["ケアマネ", "介護支援専門員", "ケアマネジャー", "ケアマネージャー"],
  ["グルホ", "認知症対応型共同生活介護", "グループホーム"],
  ["小多機", "小規模多機能型居宅介護"],
  ["看多機", "看護小規模多機能型居宅介護"],
  ["地密デイ", "地域密着型通所介護"],
  ["運営指導", "実地指導"],
  ["常勤換算", "常勤換算方法"],
  ["看護師", "看護職員", "准看護師"],
  ["相談員", "生活相談員"],
  ["計画書", "通所介護計画", "計画"],
  ["看取り", "看取り介護", "看取り介護加算", "ターミナルケア"],
  ["虐待", "虐待防止", "高齢者虐待", "高齢者虐待防止", "高齢者虐待防止措置未実施減算"],
  ["訪問介護", "ホームヘルプ", "ヘルパー", "訪問介護員"],
  ["人員不足", "人員基準欠如", "人員欠如", "人員欠如減算", "人員基準欠如減算"],
  ["保存期間", "記録の整備", "2年間", "二年間", "保存"],
  ["事故報告", "事故発生時の対応", "事故発生時", "事故"],
  ["ハンコ", "判子", "押印", "捺印", "印鑑"],
  ["サイン", "署名", "自署"],
  ["機能訓練室", "機能訓練", "機能訓練指導員"],
  ["重要事項説明書", "重要事項", "内容及び手続の説明及び同意"],
  ["感染症", "感染対策", "感染症対策"],
  ["life", "科学的介護", "科学的介護推進体制加算"],
  ["3要件", "三要件", "緊急やむを得ない", "切迫性"],
  ["認められる", "緊急やむを得ない", "例外"],
  ["開催頻度", "定期的", "委員会"],
  ["提出頻度", "提出", "データ提出"],
  ["義務化", "義務", "義務付け"],
  ["配置人数", "員数", "配置", "人員基準"],
  ["対象者", "対象", "受講"],
  ["要件", "算定要件", "基準"],
];

export const DAY_SERVICE_QA_CODES = Object.freeze(["01", "02", "06", "16"]);
export const QA_PAGE_SIZE = 30;

export function normalizeQa(value) {
  return String(value || "").normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

const synonymLookup = new Map();
for (const group of synonyms) {
  const normGroup = [...new Set(group.map(normalizeQa).filter(Boolean))];
  for (const term of normGroup) {
    const prev = synonymLookup.get(term);
    synonymLookup.set(term, prev ? [...new Set([...prev, ...normGroup])] : normGroup);
  }
}

const COMPOUND_VOCAB = [
  "高齢者虐待防止措置未実施減算", "看護小規模多機能型居宅介護", "小規模多機能型居宅介護",
  "認知症対応型共同生活介護", "介護職員等処遇改善加算", "身体拘束廃止未実施減算",
  "業務継続計画未策定減算", "通所リハビリテーション", "サービス提供責任者",
  "地域密着型通所介護", "認知症介護基礎研修", "特別養護老人ホーム",
  "介護老人福祉施設", "介護老人保健施設", "特定事業所加算", "重要事項説明書",
  "機能訓練指導員", "介護支援専門員", "看取り介護加算", "人員基準欠如",
  "協力医療機関", "処遇改善加算", "業務継続計画", "虐待防止委員会",
  "生活相談員", "居宅介護支援", "訪問介護員", "人員欠如減算", "常勤換算方法",
  "高齢者虐待", "身体拘束廃止", "身体的拘束", "身体拘束", "虐待防止",
  "処遇改善", "常勤換算", "人員基準", "設備基準", "運営基準", "人員不足",
  "人員欠如", "通所介護", "訪問介護", "訪問看護", "訪問入浴", "看護職員",
  "介護職員", "介護福祉士", "運営指導", "実地指導", "事故報告", "保存期間",
  "配置人数", "開催頻度", "提出頻度", "対象者", "義務化", "委員会", "感染症",
  "管理者", "看護師", "3要件", "三要件", "重要事項", "看取り", "life", "bcp",
  "減算", "加算", "兼務", "資格", "要件", "研修", "訓練", "記録", "保存", "同意", "計画", "策定",
].map(normalizeQa).sort((a, b) => b.length - a.length);

const TYPO_VOCAB = [
  "サービス提供責任者", "認知症介護基礎研修", "介護職員等処遇改善加算",
  "特定事業所加算", "重要事項説明書", "機能訓練指導員", "介護支援専門員",
  "協力医療機関", "看取り介護加算", "介護老人福祉施設", "介護老人保健施設",
  "業務継続計画", "処遇改善加算", "人員基準欠如", "生活相談員", "高齢者虐待",
  "身体拘束", "身体的拘束", "常勤換算", "運営指導", "通所介護", "訪問介護",
  "看護職員", "介護職員", "人員基準", "虐待防止",
].map(normalizeQa);

const STOPWORDS = new Set([
  "場合", "できるか", "できる", "ですか", "ますか", "について", "とは",
  "年何回", "何回", "何年", "しないと", "策定しないと", "どう", "いつ", "どこ", "なに", "何",
]);

function bigramDice(a, b) {
  if (a.length < 2 || b.length < 2) return 0;
  const ga = new Set();
  const gb = new Set();
  for (let i = 0; i < a.length - 1; i += 1) ga.add(a.slice(i, i + 2));
  for (let i = 0; i < b.length - 1; i += 1) gb.add(b.slice(i, i + 2));
  let overlap = 0;
  for (const g of ga) if (gb.has(g)) overlap += 1;
  return (2 * overlap) / (ga.size + gb.size);
}

function findTypoCorrection(token) {
  if (token.length < 4 || synonymLookup.has(token)) return null;
  let best = null;
  let bestScore = 0;
  for (const cand of TYPO_VOCAB) {
    if (Math.abs(token.length - cand.length) > 2) continue;
    const score = bigramDice(token, cand);
    if (score >= 0.6 && score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }
  return best;
}

function splitCompound(token) {
  if (token.length < 5 || synonymLookup.has(token)) return null;
  const parts = [];
  let i = 0;
  let matchedChars = 0;
  while (i < token.length) {
    let matched = "";
    for (const w of COMPOUND_VOCAB) {
      if (w.length < 2 || w.length === token.length) continue;
      if (token.startsWith(w, i)) { matched = w; break; }
    }
    if (matched) {
      parts.push(matched);
      matchedChars += matched.length;
      i += matched.length;
    } else {
      i += 1;
    }
  }
  return parts.length >= 2 && matchedChars / token.length >= 0.72 ? parts : null;
}

function segmentQaToken(rawToken) {
  const token = normalizeQa(rawToken);
  if (!token) return [];
  if (synonymLookup.has(token)) return [token];
  const cleaned = token
    .replace(/が認められる場合$/u, " 認められる")
    .replace(/はできるか$/u, "")
    .replace(/できるか$/u, "")
    .replace(/策定しないと/u, " ")
    .replace(/しないと/u, " ")
    .replace(/は年何回$/u, "")
    .replace(/年何回$/u, "")
    .replace(/は何年/u, " ")
    .replace(/何年/u, " ")
    .replace(/について$/u, "")
    .replace(/ですか$/u, "")
    .replace(/ますか$/u, "")
    .replace(/とは$/u, "")
    .replace(/の場合$/u, "")
    .trim();
  if (!cleaned) return [token];
  const coarse = cleaned
    .split(/[\s、。・「」『』（）()？?！!]+/u)
    .filter(Boolean)
    .flatMap((piece) => {
      if (synonymLookup.has(piece)) return [piece];
      if (piece.length >= 4 && /[のがはをにでと]/u.test(piece)) {
        const sub = piece.split(/[のがはをにでと]+/u).filter((s) => s.length >= 2);
        if (sub.length >= 1) return sub;
      }
      return [piece];
    });
  const out = [];
  for (const piece of coarse) {
    if (!piece || STOPWORDS.has(piece)) continue;
    if (synonymLookup.has(piece)) { out.push(piece); continue; }
    const comp = splitCompound(piece);
    if (comp) {
      for (const c of comp) if (!STOPWORDS.has(c)) out.push(c);
    } else {
      out.push(piece);
    }
  }
  return out.length ? [...new Set(out)] : [token];
}

export function expandQaTerm(term) {
  const normalized = normalizeQa(term);
  const group = synonymLookup.get(normalized);
  if (group) return group;
  const corrected = findTypoCorrection(normalized);
  if (corrected) {
    const correctedGroup = synonymLookup.get(corrected) || [corrected];
    return [...new Set([normalized, ...correctedGroup])];
  }
  return [normalized];
}

export function qaQueryTerms(query) {
  const normalized = normalizeQa(query);
  if (!normalized) return [];
  const raw = normalized.split(" ").filter(Boolean);
  const segmented = [...new Set(raw.flatMap(segmentQaToken))].filter(Boolean);
  return segmented.map(expandQaTerm);
}

function scoreQaItem(item, expanded, fullQuery) {
  const qText = normalizeQa(item.question || "");
  const aText = normalizeQa(item.answer || "");
  const tText = normalizeQa(item.topic || "");
  const mText = normalizeQa([
    item.scope, item.service_label, item.current_service_scope,
    item.standard_label, item.issued_source, item.number,
  ].join(" "));
  let score = 0;
  for (const alts of expanded) {
    let best = 0;
    for (const alt of alts) {
      if (!alt) continue;
      if (qText.includes(alt)) best = Math.max(best, qText.startsWith(alt) ? 16 : 10);
      if (tText.includes(alt)) best = Math.max(best, 8);
      if (aText.includes(alt)) best = Math.max(best, 7);
      if (mText.includes(alt)) best = Math.max(best, 4);
    }
    if (!best) return 0;
    score += best;
  }
  if (fullQuery && (qText.includes(fullQuery) || aText.includes(fullQuery))) {
    score += 12;
  }
  return score;
}

function normalizeFullQaText(value) {
  return normalizeQa(value).replace(/[\s「」『』（）()、。・.,:;!?？！]/gu, "");
}

function normalizeQaNumber(value) {
  return normalizeQa(value).replace(/[‐‑–—―−]/gu, "-").replace(/\s+/gu, "");
}

function isContinuationQaRow(question, answer) {
  const a = normalizeQa(answer);
  const q = normalizeQa(question);
  return (
    /^[（(]?\s*(上の行の続き|前の行の続き|続き|前項の続き)\s*[）)]?/u.test(a) ||
    /^[（(]?\s*(上の行の続き|前の行の続き)\s*[）)]?/u.test(q)
  );
}

function isDeletedQaRow(row, answer) {
  if (row.isDeleted === true || row.is_deleted === true) return true;
  const a = normalizeQa(answer);
  if (!a) return false;
  if (/^[（(]?\s*削除(済み?)?\s*[）)]?$/u.test(a)) return true;
  if (/^(※\s*)?(本(問|q&a|qa)は)?[^\n。]{0,80}により削除/u.test(a)) return true;
  if (/本(問|q&a|qa)は[^\n。]{0,80}(により削除|削除され|廃止され)/u.test(a)) return true;
  if (
    /(により削除(され|済み?|しました)?|削除済み)[。.\s]*$/u.test(a) &&
    !/問\s*\d+[^\n。]{0,30}により削除されたが/u.test(a)
  ) {
    return true;
  }
  return false;
}

function extractIssuedRecency(issuedSource) {
  const s = normalizeQa(issuedSource);
  let dateNum = 0;
  let m = s.match(/令和\s*(元|\d+)\s*年\s*(\d+)\s*月\s*(\d+)\s*日/u);
  if (m) {
    const y = m[1] === "元" ? 1 : Number(m[1]);
    dateNum = (2018 + y) * 10000 + Number(m[2]) * 100 + Number(m[3]);
  } else if ((m = s.match(/平成\s*(元|\d+)\s*年\s*(\d+)\s*月\s*(\d+)\s*日/u))) {
    const y = m[1] === "元" ? 1 : Number(m[1]);
    dateNum = (1988 + y) * 10000 + Number(m[2]) * 100 + Number(m[3]);
  } else if ((m = s.match(/(20\d{2})\s*[年./-]\s*(\d{1,2})\s*[月./-]\s*(\d{1,2})/u))) {
    dateNum = Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]);
  } else if ((m = s.match(/^(元|\d{1,2})\s*\.\s*(\d{1,2})\s*\.\s*(\d{1,2})/u))) {
    const y = m[1] === "元" ? 1 : Number(m[1]);
    const year = m[1] === "元" || y <= 11 ? 2018 + y : 1988 + y;
    dateNum = year * 10000 + Number(m[2]) * 100 + Number(m[3]);
  } else if ((m = s.match(/令和\s*(元|\d+)\s*年度/u))) {
    const y = m[1] === "元" ? 1 : Number(m[1]);
    dateNum = (2018 + y) * 10000;
  } else if ((m = s.match(/平成\s*(元|\d+)\s*年度/u))) {
    const y = m[1] === "元" ? 1 : Number(m[1]);
    dateNum = (1988 + y) * 10000;
  } else if ((m = s.match(/(20\d{2})\s*年度/u))) {
    dateNum = Number(m[1]) * 10000;
  }
  const vm = s.match(/(?:vol|voi)[.,\s]*(\d+)/u);
  return { dateNum, volNum: vm ? Number(vm[1]) : 0 };
}

function qaServiceLabel(item) {
  return String(
    item.service_label || item.serviceLabel || item.scope ||
    item.current_service_scope || item.currentServiceScope ||
    item.service_code || item.serviceCode || "",
  ).trim();
}

function qaIdList(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((x) => String(x || "").trim()).filter(Boolean);
}

export function dedupeQaEntries(records) {
  if (!Array.isArray(records) || records.length <= 1) {
    return Array.isArray(records) ? [...records] : [];
  }

  const seenExactIds = new Set();
  const tierAGroups = [];
  const tierAIndexByKey = new Map();

  for (let idx = 0; idx < records.length; idx += 1) {
    const row = records[idx];
    const rowId = String(row.id || "").trim();
    if (rowId) {
      if (seenExactIds.has(rowId)) continue;
      seenExactIds.add(rowId);
    }
    const question = String(row.question ?? row.title ?? "");
    const answer = String(row.answer ?? "");
    const issuedSource = String(row.issued_source ?? row.issuedSource ?? "");
    const number = String(row.number ?? "");
    const continuation = isContinuationQaRow(question, answer);
    const qNorm = normalizeFullQaText(question);
    const aNorm = normalizeFullQaText(answer);
    const srcNorm = normalizeFullQaText(issuedSource);
    const numNorm = normalizeQaNumber(number);

    if (!continuation && qNorm && aNorm) {
      const key = `${srcNorm}\u0000${numNorm}\u0000${qNorm}\u0000${aNorm}`;
      const existingIdx = tierAIndexByKey.get(key);
      if (existingIdx !== undefined) {
        tierAGroups[existingIdx].items.push(row);
        continue;
      }
      tierAIndexByKey.set(key, tierAGroups.length);
    }

    tierAGroups.push({
      rep: row,
      items: [row],
      firstIndex: idx,
      continuation,
      qNorm,
      aNorm,
      srcNorm,
      numNorm,
      isDeleted: isDeletedQaRow(row, answer),
      recency: extractIssuedRecency(issuedSource),
    });
  }

  const parent = tierAGroups.map((_, i) => i);
  const find = (x) => {
    let cur = x;
    while (parent[cur] !== cur) {
      parent[cur] = parent[parent[cur]];
      cur = parent[cur];
    }
    return cur;
  };
  const union = (x, y) => {
    const rx = find(x);
    const ry = find(y);
    if (rx !== ry) parent[ry] = rx;
  };

  const groupIndexById = new Map();
  for (let gi = 0; gi < tierAGroups.length; gi += 1) {
    for (const item of tierAGroups[gi].items) {
      const id = String(item.id || "").trim();
      if (id) groupIndexById.set(id, gi);
    }
  }

  const supersededGroupIndices = new Set();
  const amendedGroupIndices = new Set();

  for (let gi = 0; gi < tierAGroups.length; gi += 1) {
    const g = tierAGroups[gi];
    if (g.continuation) continue;
    for (const item of g.items) {
      for (const tid of [...qaIdList(item.supersedes_qa_ids), ...qaIdList(item.supersedesQaIds)]) {
        const targetGi = groupIndexById.get(tid);
        if (targetGi !== undefined && targetGi !== gi && !tierAGroups[targetGi].continuation) {
          union(gi, targetGi);
          supersededGroupIndices.add(targetGi);
        }
      }
      for (const tid of [...qaIdList(item.amends_qa_ids), ...qaIdList(item.amendsQaIds)]) {
        const targetGi = groupIndexById.get(tid);
        if (targetGi !== undefined && targetGi !== gi && !tierAGroups[targetGi].continuation) {
          union(gi, targetGi);
          amendedGroupIndices.add(targetGi);
        }
      }
    }
  }

  const groupsByFullQuestion = new Map();
  for (let gi = 0; gi < tierAGroups.length; gi += 1) {
    const g = tierAGroups[gi];
    if (g.continuation || !g.qNorm) continue;
    const list = groupsByFullQuestion.get(g.qNorm);
    if (list) list.push(gi);
    else groupsByFullQuestion.set(g.qNorm, [gi]);
  }

  for (const indices of groupsByFullQuestion.values()) {
    if (indices.length <= 1) continue;
    for (let i = 0; i < indices.length; i += 1) {
      for (let j = i + 1; j < indices.length; j += 1) {
        const g1 = tierAGroups[indices[i]];
        const g2 = tierAGroups[indices[j]];
        if (g1.srcNorm === g2.srcNorm && g1.numNorm && g2.numNorm && g1.numNorm !== g2.numNorm) {
          continue;
        }
        union(indices[i], indices[j]);
      }
    }
  }

  const components = new Map();
  for (let gi = 0; gi < tierAGroups.length; gi += 1) {
    const root = find(gi);
    const list = components.get(root);
    if (list) list.push(gi);
    else components.set(root, [gi]);
  }

  const compareRepresentative = (aIdx, bIdx) => {
    const a = tierAGroups[aIdx];
    const b = tierAGroups[bIdx];
    if (a.isDeleted !== b.isDeleted) return a.isDeleted ? 1 : -1;
    const aSup = supersededGroupIndices.has(aIdx);
    const bSup = supersededGroupIndices.has(bIdx);
    if (aSup !== bSup) return aSup ? 1 : -1;
    if (a.recency.dateNum !== b.recency.dateNum) return b.recency.dateNum - a.recency.dateNum;
    if (a.recency.volNum !== b.recency.volNum) return b.recency.volNum - a.recency.volNum;
    return a.firstIndex - b.firstIndex;
  };

  const assembled = [];
  for (const memberIndices of components.values()) {
    const sortedMembers = [...memberIndices].sort(compareRepresentative);
    const repGroupIdx = sortedMembers[0];
    const repGroup = tierAGroups[repGroupIdx];
    const minFirstIndex = Math.min(...memberIndices.map((gi) => tierAGroups[gi].firstIndex));

    const otherTierAItems = repGroup.items.slice(1).map((item) => ({
      id: String(item.id || ""),
      href: item.id ? "/qa/" + encodeURIComponent(item.id) : "",
      serviceCode: String(item.service_code ?? item.serviceCode ?? ""),
      serviceLabel: qaServiceLabel(item),
      scope: String(item.scope || ""),
      issuedSource: String(item.issued_source ?? item.issuedSource ?? ""),
      number: String(item.number || ""),
    }));
    const groupedServices = [...new Set(otherTierAItems.map((x) => x.serviceLabel).filter(Boolean))];
    const mergedServiceLabels = [...new Set(repGroup.items.map(qaServiceLabel).filter(Boolean))];

    const relatedRevisions = sortedMembers.slice(1).map((gi) => {
      const g = tierAGroups[gi];
      const itemServices = [...new Set(g.items.map(qaServiceLabel).filter(Boolean))];
      const revGroupedItems = g.items.slice(1).map((item) => ({
        id: String(item.id || ""),
        href: item.id ? "/qa/" + encodeURIComponent(item.id) : "",
        serviceCode: String(item.service_code ?? item.serviceCode ?? ""),
        serviceLabel: qaServiceLabel(item),
        scope: String(item.scope || ""),
        issuedSource: String(item.issued_source ?? item.issuedSource ?? ""),
        number: String(item.number || ""),
      }));
      let relation;
      if (g.isDeleted) relation = "deleted";
      else if (supersededGroupIndices.has(gi)) relation = "superseded";
      else if (amendedGroupIndices.has(gi)) relation = "amended";
      else if (g.srcNorm !== repGroup.srcNorm) relation = "older_revision";
      else relation = "different_answer";
      return {
        id: String(g.rep.id || ""),
        href: g.rep.id ? "/qa/" + encodeURIComponent(g.rep.id) : "",
        title: String(g.rep.question ?? g.rep.title ?? ""),
        answer: String(g.rep.answer ?? ""),
        serviceCode: String(g.rep.service_code ?? g.rep.serviceCode ?? ""),
        serviceLabel: qaServiceLabel(g.rep),
        scope: String(g.rep.scope || ""),
        issuedSource: String(g.rep.issued_source ?? g.rep.issuedSource ?? ""),
        number: String(g.rep.number || ""),
        relation,
        ...(g.isDeleted ? { isDeleted: true } : {}),
        ...(itemServices.length > 1 ? { groupedServices: itemServices } : {}),
        ...(revGroupedItems.length > 0 ? { groupedItems: revGroupedItems } : {}),
      };
    });

    if (otherTierAItems.length === 0 && relatedRevisions.length === 0) {
      assembled.push({ order: minFirstIndex, row: repGroup.rep });
    } else {
      const enriched = { ...repGroup.rep };
      if (otherTierAItems.length > 0) {
        enriched.groupedItems = otherTierAItems;
        enriched.groupedDuplicates = otherTierAItems;
        enriched.groupedServices = groupedServices;
        enriched.mergedServiceLabels = mergedServiceLabels;
      }
      if (relatedRevisions.length > 0) {
        enriched.relatedRevisions = relatedRevisions;
        enriched.relatedVersions = relatedRevisions;
      }
      assembled.push({ order: minFirstIndex, row: enriched });
    }
  }

  assembled.sort((a, b) => a.order - b.order);
  return assembled.map((entry) => entry.row);
}

export function searchQaEntries(entries, params = {}) {
  const q = String(params.q || "").trim();
  const service = String(params.service || "");
  const standard = String(params.standard || "");
  const requestedPage = Math.max(1, Number.parseInt(String(params.page || "1"), 10) || 1);
  const expanded = qaQueryTerms(q);
  const fullQuery = normalizeQa(q);

  let filtered;
  if (!expanded.length) {
    filtered = entries.filter((item) => {
      if (service && item.service_code !== service) return false;
      if (standard && item.standard_label !== standard) return false;
      return true;
    });
  } else {
    const scored = [];
    for (let idx = 0; idx < entries.length; idx += 1) {
      const item = entries[idx];
      if (service && item.service_code !== service) continue;
      if (standard && item.standard_label !== standard) continue;
      const score = scoreQaItem(item, expanded, fullQuery);
      if (score > 0) scored.push({ item, score, idx });
    }
    scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
    // Safe tier-based grouping (no 50-char truncation; preserves services and revisions)
    filtered = dedupeQaEntries(scored.map((row) => row.item));
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / QA_PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);
  return {
    total: filtered.length,
    page,
    totalPages,
    visible: filtered.slice((page - 1) * QA_PAGE_SIZE, page * QA_PAGE_SIZE),
  };
}
