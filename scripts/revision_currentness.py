#!/usr/bin/env python3
"""Revision currentness classification (Phase 3 Priority B).

Separates two orthogonal axes for every amendment/revision event:
  1. event_timing: enacted_past / scheduled_future / timing_unknown
  2. provision_status: current_verified / current_unverified / transition_active /
     transition_expired / upcoming / superseded / repealed / ended /
     non_normative_note

Design guarantees:
  - No hardcoded 2024-04-01 cutoff.
  - Fail-closed: date arithmetic alone NEVER promotes an item to current_verified.
  - 100% logic parity between Python and browser-side vanilla JS returned by
    render_client_currentness_js().
"""

from __future__ import annotations

import datetime
import json
import re
from pathlib import Path
from typing import Any

AMENDMENT_SOURCES: tuple[tuple[str, str], ...] = (
    ("data/remuneration-amendment-events.json", "介護報酬告示"),
    ("data/fee-guidance-amendment-events.json", "算定上の留意事項"),
    ("data/notice-amendment-events.json", "基準解釈通知"),
)

METADATA_REL_PATH = "data/revision-currentness-metadata.json"

STALE_WARNING_DAYS = 60

NON_NORMATIVE_OPERATIONS: frozenset[str] = frozenset(
    {
        "unchanged_in_comparison",
        "document_scope_observation",
    }
)

TIMING_LABELS: dict[str, str] = {
    "enacted_past": "施行済",
    "scheduled_future": "施行予定",
    "timing_unknown": "施行日不明",
}

PROVISION_STATUS_LABELS: dict[str, str] = {
    "current_verified": "現行有効（確認済）",
    "current_unverified": "現行性未確認",
    "transition_active": "経過措置中",
    "transition_expired": "経過措置終了",
    "upcoming": "将来適用予定",
    "superseded": "後続改正により置換済",
    "repealed": "廃止済",
    "ended": "適用期間終了",
    "non_normative_note": "範囲・変更なし確認記録",
}

STATUS_GROUP_MAP: dict[str, str] = {
    "current_verified": "current",
    "current_unverified": "unverified",
    "transition_active": "transition",
    "transition_expired": "past",
    "upcoming": "upcoming",
    "superseded": "past",
    "repealed": "past",
    "ended": "past",
    "non_normative_note": "note",
}

STATUS_GROUP_LABELS: dict[str, str] = {
    "all": "すべて",
    "current": "現行有効（確認済）",
    "unverified": "現行性未確認",
    "transition": "経過措置中",
    "upcoming": "将来適用予定",
    "past": "終了・置換・廃止",
    "note": "確認記録",
}

_ISO_DATE_RE = re.compile(r"^(\d{4})-(\d{2})-(\d{2})$")
_JST = datetime.timezone(datetime.timedelta(hours=9))


def _normalize_iso_date(value: Any) -> str | None:
    if not isinstance(value, str):
        return None
    s = value.strip()
    m = _ISO_DATE_RE.match(s)
    if not m:
        return None
    y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
    try:
        datetime.date(y, mo, d)
    except ValueError:
        return None
    return s


def _days_between(older_iso: str, newer_iso: str) -> int:
    y1, m1, d1 = (int(x) for x in older_iso.split("-"))
    y2, m2, d2 = (int(x) for x in newer_iso.split("-"))
    return (datetime.date(y2, m2, d2) - datetime.date(y1, m1, d1)).days


def get_jst_today_iso(now: datetime.datetime | None = None) -> str:
    dt = now.astimezone(_JST) if now is not None else datetime.datetime.now(_JST)
    return dt.strftime("%Y-%m-%d")


def _build_transition_text(
    *,
    is_transition_only: bool,
    trans_from: str | None,
    trans_to: str | None,
    as_of_date: str,
    summary: str,
) -> str:
    if is_transition_only or trans_from or trans_to:
        if trans_to and as_of_date > trans_to:
            return f"経過措置終了（{trans_to}まで）"
        if trans_from and as_of_date < trans_from:
            if trans_to:
                return f"経過措置予定（{trans_from}〜{trans_to}）"
            return f"経過措置予定（{trans_from}から）"
        if trans_from and trans_to:
            return f"経過措置中（{trans_from}〜{trans_to}）"
        if trans_to:
            return f"経過措置中（{trans_to}まで）"
        return "経過措置あり（詳細は原典にて確認）"
    if "経過措置" in summary:
        return "経過措置の記載あり（詳細は原典にて確認）"
    return "原典にて確認"


def classify_revision_provision(
    event: dict[str, Any],
    meta: dict[str, Any] | None,
    as_of_date: str,
) -> dict[str, Any]:
    """Classify a single revision/amendment event as of `as_of_date` (YYYY-MM-DD)."""
    as_of = _normalize_iso_date(as_of_date)
    if as_of is None:
        raise ValueError(f"Invalid as_of_date (expected YYYY-MM-DD): {as_of_date!r}")

    ev = event if isinstance(event, dict) else {}
    m = meta if isinstance(meta, dict) else {}

    eff_period = m.get("effective_period") if isinstance(m.get("effective_period"), dict) else {}
    trans_period = m.get("transition_period") if isinstance(m.get("transition_period"), dict) else {}
    lifecycle = m.get("lifecycle") if isinstance(m.get("lifecycle"), dict) else {}
    evidence = m.get("currentness_evidence") if isinstance(m.get("currentness_evidence"), dict) else {}

    operation = str(ev.get("operation") or "").strip()
    summary = str(ev.get("summary") or "").strip()

    eff_from = _normalize_iso_date(eff_period.get("from")) or _normalize_iso_date(ev.get("effective_from"))
    eff_to = _normalize_iso_date(eff_period.get("to")) or _normalize_iso_date(ev.get("effective_to"))

    if "is_transition_only" in trans_period:
        is_transition_only = bool(trans_period.get("is_transition_only"))
    else:
        is_transition_only = operation == "temporary_transition"

    trans_from = _normalize_iso_date(trans_period.get("from"))
    trans_to = _normalize_iso_date(trans_period.get("to"))
    if is_transition_only:
        if trans_from is None:
            trans_from = eff_from
        if trans_to is None:
            trans_to = eff_to

    repealed_on = _normalize_iso_date(lifecycle.get("repealed_on"))
    raw_superseded_by = lifecycle.get("superseded_by")
    superseded_by = (
        [str(x).strip() for x in raw_superseded_by if isinstance(x, str) and x.strip()]
        if isinstance(raw_superseded_by, list)
        else []
    )
    superseded_on = _normalize_iso_date(lifecycle.get("superseded_on"))

    raw_ver_state = str(evidence.get("verification_state") or "").strip().upper()
    verification_state = raw_ver_state if raw_ver_state in {"VERIFIED_CURRENT", "HOLD", "PARTIAL", "UNVERIFIED"} else "UNVERIFIED"
    verified_flag = evidence.get("verified_current") is True
    # Fail-closed: if verification_state is explicitly HOLD/PARTIAL/UNVERIFIED, never treat as verified_current.
    if raw_ver_state in {"HOLD", "PARTIAL", "UNVERIFIED"}:
        is_verified_current = False
    else:
        is_verified_current = verified_flag

    checked_at = _normalize_iso_date(evidence.get("checked_at"))

    # Axis 1: event_timing
    if eff_from is None:
        event_timing = "timing_unknown"
    elif as_of < eff_from:
        event_timing = "scheduled_future"
    else:
        event_timing = "enacted_past"

    # Axis 2: provision_status
    if operation in NON_NORMATIVE_OPERATIONS:
        provision_status = "non_normative_note"
        reason_code = f"NON_NORMATIVE_{operation.upper()}"
    elif eff_from is None:
        if repealed_on is not None and repealed_on <= as_of:
            provision_status = "repealed"
            reason_code = "REPEALED_ON_OR_BEFORE_AS_OF"
        elif superseded_by and superseded_on is not None and superseded_on <= as_of:
            provision_status = "superseded"
            reason_code = "SUPERSEDED_BY_LATER_REVISION"
        else:
            provision_status = "current_unverified"
            reason_code = "EFFECTIVE_PERIOD_UNKNOWN"
    elif as_of < eff_from:
        provision_status = "upcoming"
        reason_code = "BEFORE_EFFECTIVE_FROM"
    elif repealed_on is not None and repealed_on <= as_of:
        provision_status = "repealed"
        reason_code = "REPEALED_ON_OR_BEFORE_AS_OF"
    elif superseded_by and superseded_on is not None and superseded_on <= as_of:
        provision_status = "superseded"
        reason_code = "SUPERSEDED_BY_LATER_REVISION"
    elif is_transition_only:
        t_start = trans_from or eff_from
        t_end = trans_to or eff_to
        if t_end is not None and as_of > t_end:
            provision_status = "transition_expired"
            reason_code = "TRANSITION_PERIOD_EXPIRED"
        elif t_start is not None and as_of < t_start:
            provision_status = "upcoming"
            reason_code = "BEFORE_TRANSITION_FROM"
        else:
            provision_status = "transition_active"
            reason_code = "WITHIN_TRANSITION_PERIOD"
    elif (trans_to is not None) and (trans_from is None or as_of >= trans_from) and (as_of <= trans_to):
        provision_status = "transition_active"
        reason_code = "WITHIN_TRANSITION_PERIOD"
    elif eff_to is not None and as_of > eff_to:
        provision_status = "ended"
        reason_code = "EFFECTIVE_TO_PASSED"
    elif is_verified_current:
        provision_status = "current_verified"
        reason_code = "VERIFIED_CURRENT_ACTIVE"
    else:
        provision_status = "current_unverified"
        reason_code = f"CURRENTNESS_{verification_state}"

    transition_text = _build_transition_text(
        is_transition_only=is_transition_only,
        trans_from=trans_from,
        trans_to=trans_to,
        as_of_date=as_of,
        summary=summary,
    )

    days_since_check: int | None
    stale_warning: str | None
    if checked_at is None:
        days_since_check = None
        stale_warning = "現行性の最終確認日が未記録です。最新の厚労省告示・通知・介護保険最新情報を原典でご確認ください。"
    else:
        days_since_check = _days_between(checked_at, as_of)
        if days_since_check > STALE_WARNING_DAYS:
            stale_warning = (
                f"データ確認日（{checked_at}）から{days_since_check}日経過しています。"
                "最新の改正・通知は厚労省原典でご確認ください。"
            )
        else:
            stale_warning = None

    return {
        "event_timing": event_timing,
        "event_timing_label": TIMING_LABELS[event_timing],
        "provision_status": provision_status,
        "provision_status_label": PROVISION_STATUS_LABELS[provision_status],
        "status_group": STATUS_GROUP_MAP[provision_status],
        "reason_code": reason_code,
        "transition_text": transition_text,
        "as_of_date": as_of,
        "checked_at": checked_at,
        "days_since_check": days_since_check,
        "stale_warning": stale_warning,
    }


def load_currentness_metadata(repo_root: Path | str) -> dict[str, Any]:
    root = Path(repo_root)
    meta_path = root / METADATA_REL_PATH
    if not meta_path.is_file():
        return {"events": {}}
    data = json.loads(meta_path.read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        return {"events": {}}
    return data


def build_client_row_payload(event: dict[str, Any], meta: dict[str, Any] | None) -> dict[str, Any]:
    """Build a sanitized JSON payload for HTML `data-rev-payload` without raw developer IDs."""
    ev = event if isinstance(event, dict) else {}
    m = meta if isinstance(meta, dict) else {}
    eff_period = m.get("effective_period") if isinstance(m.get("effective_period"), dict) else {}
    trans_period = m.get("transition_period") if isinstance(m.get("transition_period"), dict) else {}
    lifecycle = m.get("lifecycle") if isinstance(m.get("lifecycle"), dict) else {}
    evidence = m.get("currentness_evidence") if isinstance(m.get("currentness_evidence"), dict) else {}

    raw_superseded_by = lifecycle.get("superseded_by")
    has_superseded = isinstance(raw_superseded_by, list) and any(
        isinstance(x, str) and x.strip() for x in raw_superseded_by
    )

    return {
        "event": {
            "operation": str(ev.get("operation") or "").strip(),
            "effective_from": _normalize_iso_date(ev.get("effective_from")),
            "effective_to": _normalize_iso_date(ev.get("effective_to")),
            "summary": str(ev.get("summary") or "").strip(),
        },
        "meta": {
            "effective_period": {
                "from": _normalize_iso_date(eff_period.get("from")),
                "to": _normalize_iso_date(eff_period.get("to")),
            },
            "transition_period": {
                "from": _normalize_iso_date(trans_period.get("from")),
                "to": _normalize_iso_date(trans_period.get("to")),
                "is_transition_only": bool(trans_period.get("is_transition_only", False)),
            },
            "lifecycle": {
                "repealed_on": _normalize_iso_date(lifecycle.get("repealed_on")),
                "superseded_by": ["later_revision"] if has_superseded else [],
                "superseded_on": _normalize_iso_date(lifecycle.get("superseded_on")),
            },
            "currentness_evidence": {
                "verification_state": str(evidence.get("verification_state") or "UNVERIFIED").strip().upper(),
                "verified_current": evidence.get("verified_current") is True,
                "checked_at": _normalize_iso_date(evidence.get("checked_at")),
            },
        },
    }


def evaluate_all_revisions(repo_root: Path | str, as_of_date: str) -> dict[str, Any]:
    """Evaluate all 26 revision events in the repository as of `as_of_date`."""
    root = Path(repo_root)
    metadata_doc = load_currentness_metadata(root)
    meta_by_id = metadata_doc.get("events", {}) if isinstance(metadata_doc.get("events"), dict) else {}

    items: list[dict[str, Any]] = []
    by_id: dict[str, dict[str, Any]] = {}
    status_counts: dict[str, int] = {k: 0 for k in PROVISION_STATUS_LABELS}
    group_counts: dict[str, int] = {"all": 0, "current": 0, "unverified": 0, "transition": 0, "upcoming": 0, "past": 0, "note": 0}
    timing_counts: dict[str, int] = {k: 0 for k in TIMING_LABELS}
    checked_dates: list[str] = []

    for rel_path, category_label in AMENDMENT_SOURCES:
        event_file = root / rel_path
        if not event_file.is_file():
            continue
        raw_events = json.loads(event_file.read_text(encoding="utf-8"))
        if not isinstance(raw_events, list):
            continue
        for ev in raw_events:
            if not isinstance(ev, dict):
                continue
            eid = str(ev.get("id") or "").strip()
            meta = meta_by_id.get(eid)
            classification = classify_revision_provision(ev, meta, as_of_date)

            status_counts[classification["provision_status"]] += 1
            group_counts["all"] += 1
            group_counts[classification["status_group"]] += 1
            timing_counts[classification["event_timing"]] += 1
            if classification["checked_at"]:
                checked_dates.append(classification["checked_at"])

            record = {
                "id": eid,
                "category_label": category_label,
                "source_file": rel_path,
                "event": ev,
                "meta": meta,
                "classification": classification,
                "client_payload": build_client_row_payload(ev, meta),
            }
            items.append(record)
            if eid:
                by_id[eid] = classification

    return {
        "as_of_date": _normalize_iso_date(as_of_date),
        "total": len(items),
        "latest_checked_at": max(checked_dates) if checked_dates else None,
        "oldest_checked_at": min(checked_dates) if checked_dates else None,
        "status_counts": status_counts,
        "group_counts": group_counts,
        "timing_counts": timing_counts,
        "items": items,
        "by_id": by_id,
    }


def render_client_currentness_js() -> str:
    """Return vanilla JS that mirrors classify_revision_provision 100% and updates DOM on load."""
    return r"""(function(root){
"use strict";

var STALE_WARNING_DAYS = 60;
var NON_NORMATIVE_OPERATIONS = {
  "unchanged_in_comparison": true,
  "document_scope_observation": true
};
var TIMING_LABELS = {
  "enacted_past": "施行済",
  "scheduled_future": "施行予定",
  "timing_unknown": "施行日不明"
};
var PROVISION_STATUS_LABELS = {
  "current_verified": "現行有効（確認済）",
  "current_unverified": "現行性未確認",
  "transition_active": "経過措置中",
  "transition_expired": "経過措置終了",
  "upcoming": "将来適用予定",
  "superseded": "後続改正により置換済",
  "repealed": "廃止済",
  "ended": "適用期間終了",
  "non_normative_note": "範囲・変更なし確認記録"
};
var STATUS_GROUP_MAP = {
  "current_verified": "current",
  "current_unverified": "unverified",
  "transition_active": "transition",
  "transition_expired": "past",
  "upcoming": "upcoming",
  "superseded": "past",
  "repealed": "past",
  "ended": "past",
  "non_normative_note": "note"
};
var STATUS_GROUP_LABELS = {
  "all": "すべて",
  "current": "現行有効（確認済）",
  "unverified": "現行性未確認",
  "transition": "経過措置中",
  "upcoming": "将来適用予定",
  "past": "終了・置換・廃止",
  "note": "確認記録"
};

function normalizeIsoDate(value) {
  if (typeof value !== "string") return null;
  var s = value.trim();
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  var y = Number(m[1]);
  var mo = Number(m[2]);
  var d = Number(m[3]);
  var dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    return null;
  }
  return s;
}

function daysBetween(olderIso, newerIso) {
  var a = olderIso.split("-").map(Number);
  var b = newerIso.split("-").map(Number);
  var t1 = Date.UTC(a[0], a[1] - 1, a[2]);
  var t2 = Date.UTC(b[0], b[1] - 1, b[2]);
  return Math.round((t2 - t1) / 86400000);
}

function getJstTodayIso(now) {
  var d = now instanceof Date ? now : new Date();
  try {
    var parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(d);
    var map = {};
    for (var i = 0; i < parts.length; i++) {
      map[parts[i].type] = parts[i].value;
    }
    var iso = map.year + "-" + map.month + "-" + map.day;
    if (normalizeIsoDate(iso)) return iso;
  } catch (e) {}
  var jst = new Date(d.getTime() + 9 * 3600000);
  var yy = jst.getUTCFullYear();
  var mm = String(jst.getUTCMonth() + 1).padStart(2, "0");
  var dd = String(jst.getUTCDate()).padStart(2, "0");
  return yy + "-" + mm + "-" + dd;
}

function buildTransitionText(isTransitionOnly, transFrom, transTo, asOfDate, summary) {
  if (isTransitionOnly || transFrom || transTo) {
    if (transTo && asOfDate > transTo) {
      return "経過措置終了（" + transTo + "まで）";
    }
    if (transFrom && asOfDate < transFrom) {
      if (transTo) {
        return "経過措置予定（" + transFrom + "〜" + transTo + "）";
      }
      return "経過措置予定（" + transFrom + "から）";
    }
    if (transFrom && transTo) {
      return "経過措置中（" + transFrom + "〜" + transTo + "）";
    }
    if (transTo) {
      return "経過措置中（" + transTo + "まで）";
    }
    return "経過措置あり（詳細は原典にて確認）";
  }
  if (summary && summary.indexOf("経過措置") !== -1) {
    return "経過措置の記載あり（詳細は原典にて確認）";
  }
  return "原典にて確認";
}

function classifyRevisionProvision(event, meta, asOfDate) {
  var asOf = normalizeIsoDate(asOfDate);
  if (!asOf) {
    throw new Error("Invalid asOfDate (expected YYYY-MM-DD): " + String(asOfDate));
  }

  var ev = event && typeof event === "object" ? event : {};
  var m = meta && typeof meta === "object" ? meta : {};
  var effPeriod = m.effective_period && typeof m.effective_period === "object" ? m.effective_period : {};
  var transPeriod = m.transition_period && typeof m.transition_period === "object" ? m.transition_period : {};
  var lifecycle = m.lifecycle && typeof m.lifecycle === "object" ? m.lifecycle : {};
  var evidence = m.currentness_evidence && typeof m.currentness_evidence === "object" ? m.currentness_evidence : {};

  var operation = typeof ev.operation === "string" ? ev.operation.trim() : "";
  var summary = typeof ev.summary === "string" ? ev.summary.trim() : "";

  var effFrom = normalizeIsoDate(effPeriod.from) || normalizeIsoDate(ev.effective_from);
  var effTo = normalizeIsoDate(effPeriod.to) || normalizeIsoDate(ev.effective_to);

  var isTransitionOnly = Object.prototype.hasOwnProperty.call(transPeriod, "is_transition_only")
    ? Boolean(transPeriod.is_transition_only)
    : (operation === "temporary_transition");

  var transFrom = normalizeIsoDate(transPeriod.from);
  var transTo = normalizeIsoDate(transPeriod.to);
  if (isTransitionOnly) {
    if (!transFrom) transFrom = effFrom;
    if (!transTo) transTo = effTo;
  }

  var repealedOn = normalizeIsoDate(lifecycle.repealed_on);
  var rawSupersededBy = Array.isArray(lifecycle.superseded_by) ? lifecycle.superseded_by : [];
  var supersededBy = [];
  for (var i = 0; i < rawSupersededBy.length; i++) {
    if (typeof rawSupersededBy[i] === "string" && rawSupersededBy[i].trim()) {
      supersededBy.push(rawSupersededBy[i].trim());
    }
  }
  var supersededOn = normalizeIsoDate(lifecycle.superseded_on);

  var rawVerState = typeof evidence.verification_state === "string" ? evidence.verification_state.trim().toUpperCase() : "";
  var verificationState = (rawVerState === "VERIFIED_CURRENT" || rawVerState === "HOLD" || rawVerState === "PARTIAL" || rawVerState === "UNVERIFIED")
    ? rawVerState
    : "UNVERIFIED";
  var verifiedFlag = evidence.verified_current === true;
  var isVerifiedCurrent = (rawVerState === "HOLD" || rawVerState === "PARTIAL" || rawVerState === "UNVERIFIED")
    ? false
    : verifiedFlag;

  var checkedAt = normalizeIsoDate(evidence.checked_at);

  var eventTiming;
  if (effFrom === null) {
    eventTiming = "timing_unknown";
  } else if (asOf < effFrom) {
    eventTiming = "scheduled_future";
  } else {
    eventTiming = "enacted_past";
  }

  var provisionStatus;
  var reasonCode;
  if (NON_NORMATIVE_OPERATIONS[operation]) {
    provisionStatus = "non_normative_note";
    reasonCode = "NON_NORMATIVE_" + operation.toUpperCase();
  } else if (effFrom === null) {
    if (repealedOn !== null && repealedOn <= asOf) {
      provisionStatus = "repealed";
      reasonCode = "REPEALED_ON_OR_BEFORE_AS_OF";
    } else if (supersededBy.length > 0 && supersededOn !== null && supersededOn <= asOf) {
      provisionStatus = "superseded";
      reasonCode = "SUPERSEDED_BY_LATER_REVISION";
    } else {
      provisionStatus = "current_unverified";
      reasonCode = "EFFECTIVE_PERIOD_UNKNOWN";
    }
  } else if (asOf < effFrom) {
    provisionStatus = "upcoming";
    reasonCode = "BEFORE_EFFECTIVE_FROM";
  } else if (repealedOn !== null && repealedOn <= asOf) {
    provisionStatus = "repealed";
    reasonCode = "REPEALED_ON_OR_BEFORE_AS_OF";
  } else if (supersededBy.length > 0 && supersededOn !== null && supersededOn <= asOf) {
    provisionStatus = "superseded";
    reasonCode = "SUPERSEDED_BY_LATER_REVISION";
  } else if (isTransitionOnly) {
    var tStart = transFrom || effFrom;
    var tEnd = transTo || effTo;
    if (tEnd !== null && asOf > tEnd) {
      provisionStatus = "transition_expired";
      reasonCode = "TRANSITION_PERIOD_EXPIRED";
    } else if (tStart !== null && asOf < tStart) {
      provisionStatus = "upcoming";
      reasonCode = "BEFORE_TRANSITION_FROM";
    } else {
      provisionStatus = "transition_active";
      reasonCode = "WITHIN_TRANSITION_PERIOD";
    }
  } else if (transTo !== null && (transFrom === null || asOf >= transFrom) && asOf <= transTo) {
    provisionStatus = "transition_active";
    reasonCode = "WITHIN_TRANSITION_PERIOD";
  } else if (effTo !== null && asOf > effTo) {
    provisionStatus = "ended";
    reasonCode = "EFFECTIVE_TO_PASSED";
  } else if (isVerifiedCurrent) {
    provisionStatus = "current_verified";
    reasonCode = "VERIFIED_CURRENT_ACTIVE";
  } else {
    provisionStatus = "current_unverified";
    reasonCode = "CURRENTNESS_" + verificationState;
  }

  var transitionText = buildTransitionText(isTransitionOnly, transFrom, transTo, asOf, summary);

  var daysSinceCheck = null;
  var staleWarning = null;
  if (checkedAt === null) {
    staleWarning = "現行性の最終確認日が未記録です。最新の厚労省告示・通知・介護保険最新情報を原典でご確認ください。";
  } else {
    daysSinceCheck = daysBetween(checkedAt, asOf);
    if (daysSinceCheck > STALE_WARNING_DAYS) {
      staleWarning = "データ確認日（" + checkedAt + "）から" + daysSinceCheck + "日経過しています。最新の改正・通知は厚労省原典でご確認ください。";
    }
  }

  return {
    event_timing: eventTiming,
    event_timing_label: TIMING_LABELS[eventTiming],
    provision_status: provisionStatus,
    provision_status_label: PROVISION_STATUS_LABELS[provisionStatus],
    status_group: STATUS_GROUP_MAP[provisionStatus],
    reason_code: reasonCode,
    transition_text: transitionText,
    as_of_date: asOf,
    checked_at: checkedAt,
    days_since_check: daysSinceCheck,
    stale_warning: staleWarning
  };
}

function initRevisionCurrentnessUi() {
  if (typeof document === "undefined") return;
  var tbody = document.getElementById("revisions-tbody");
  if (!tbody) return;
  var section = document.getElementById("revisions");
  var overrideDate = section && section.dataset ? normalizeIsoDate(section.dataset.asOfOverride) : null;
  var asOfDate = overrideDate || getJstTodayIso();

  var rows = Array.prototype.slice.call(tbody.querySelectorAll("tr[data-rev-payload]"));
  var counts = { all: 0, current: 0, unverified: 0, transition: 0, upcoming: 0, past: 0, note: 0 };
  var checkedDates = [];
  var staleMessages = [];

  for (var i = 0; i < rows.length; i++) {
    var tr = rows[i];
    var raw = tr.getAttribute("data-rev-payload");
    if (!raw) continue;
    var parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      continue;
    }
    var res = classifyRevisionProvision(parsed.event, parsed.meta, asOfDate);
    tr.dataset.revStatus = res.status_group;
    tr.dataset.revProvisionStatus = res.provision_status;
    tr.dataset.revTiming = res.event_timing;

    var statusBadge = tr.querySelector(".rev-badge");
    if (statusBadge) {
      statusBadge.textContent = res.provision_status_label;
      statusBadge.className = "rev-badge rev-badge-" + res.status_group + " rev-status-" + res.provision_status;
    }
    var timingBadge = tr.querySelector(".rev-timing-badge");
    if (timingBadge) {
      timingBadge.textContent = res.event_timing_label;
      timingBadge.className = "rev-timing-badge rev-timing-" + res.event_timing;
    }
    var transEl = tr.querySelector(".rev-transition-value");
    if (transEl) {
      transEl.textContent = res.transition_text;
    }

    counts.all += 1;
    if (Object.prototype.hasOwnProperty.call(counts, res.status_group)) {
      counts[res.status_group] += 1;
    }
    if (res.checked_at) checkedDates.push(res.checked_at);
    if (res.stale_warning) staleMessages.push(res.stale_warning);
  }

  var asOfEl = document.getElementById("revisions-as-of-date");
  if (asOfEl) asOfEl.textContent = asOfDate;

  var checkedAtEl = document.getElementById("revisions-checked-at");
  var latestChecked = checkedDates.length ? checkedDates.slice().sort()[checkedDates.length - 1] : null;
  var oldestChecked = checkedDates.length ? checkedDates.slice().sort()[0] : null;
  if (checkedAtEl && latestChecked) {
    checkedAtEl.textContent = (oldestChecked && oldestChecked !== latestChecked)
      ? (oldestChecked + "〜" + latestChecked)
      : latestChecked;
  }

  var staleBanner = document.getElementById("revisions-stale-banner");
  if (staleBanner) {
    if (oldestChecked && daysBetween(oldestChecked, asOfDate) > STALE_WARNING_DAYS) {
      var daysOld = daysBetween(oldestChecked, asOfDate);
      staleBanner.textContent = "注意：現行性データの確認日（" + (oldestChecked !== latestChecked ? oldestChecked + "〜" + latestChecked : oldestChecked) + "）から最大" + daysOld + "日経過しています（判定基準日：" + asOfDate + "）。最新の告示・通知は厚生労働省原典でご確認ください。";
      staleBanner.hidden = false;
    } else if (staleMessages.length > 0 && !oldestChecked) {
      staleBanner.textContent = staleMessages[0];
      staleBanner.hidden = false;
    } else {
      staleBanner.hidden = true;
    }
  }

  var filterBtns = Array.prototype.slice.call(document.querySelectorAll(".rev-filter-btn[data-rev-filter]"));
  var activeFilter = "all";
  for (var j = 0; j < filterBtns.length; j++) {
    var btn = filterBtns[j];
    var key = btn.dataset.revFilter || "all";
    var label = STATUS_GROUP_LABELS[key] || key;
    if (Object.prototype.hasOwnProperty.call(counts, key)) {
      btn.textContent = label + "（" + counts[key] + "件）";
    }
    if (btn.getAttribute("aria-pressed") === "true") {
      activeFilter = key;
    }
  }

  var visible = 0;
  for (var k = 0; k < rows.length; k++) {
    var ok = activeFilter === "all" || rows[k].dataset.revStatus === activeFilter;
    rows[k].hidden = !ok;
    if (ok) visible += 1;
  }
  var revStatus = document.getElementById("revisions-filter-status");
  if (revStatus && rows.length > 0) {
    revStatus.textContent = visible + "件の改正イベントを表示中（判定基準日：" + asOfDate + "）。";
  }
}

var api = {
  STALE_WARNING_DAYS: STALE_WARNING_DAYS,
  TIMING_LABELS: TIMING_LABELS,
  PROVISION_STATUS_LABELS: PROVISION_STATUS_LABELS,
  STATUS_GROUP_MAP: STATUS_GROUP_MAP,
  STATUS_GROUP_LABELS: STATUS_GROUP_LABELS,
  getJstTodayIso: getJstTodayIso,
  classifyRevisionProvision: classifyRevisionProvision,
  initRevisionCurrentnessUi: initRevisionCurrentnessUi
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = api;
} else if (root) {
  root.KaigoRevisionCurrentness = api;
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initRevisionCurrentnessUi);
  } else {
    initRevisionCurrentnessUi();
  }
}
})(typeof globalThis !== "undefined" ? globalThis : this);
"""


if __name__ == "__main__":
    import sys

    repo = Path(__file__).resolve().parent.parent
    as_of = sys.argv[1] if len(sys.argv) > 1 else get_jst_today_iso()
    report = evaluate_all_revisions(repo, as_of)
    print(
        json.dumps(
            {
                "as_of_date": report["as_of_date"],
                "total": report["total"],
                "latest_checked_at": report["latest_checked_at"],
                "oldest_checked_at": report["oldest_checked_at"],
                "status_counts": report["status_counts"],
                "group_counts": report["group_counts"],
                "timing_counts": report["timing_counts"],
            },
            ensure_ascii=False,
            indent=2,
        )
    )
