#!/usr/bin/env python3
"""Lossless Sharded V2 search dataset decoder for GitHub Pages build/audit scripts."""
from __future__ import annotations

from urllib.parse import quote

SHARD_VERSION = 2
CORE_GROUPS = ("law", "ordinance", "unitPrice", "delegated", "notice")
QA_GROUPS = ("qa",)
ALL_GROUPS = frozenset((*CORE_GROUPS, *QA_GROUPS))
UNIT_PRICE_STATIC_FIELD = "地域区分 一単位単価 単価"


def _encode_uri_component(value: str) -> str:
    return quote(value, safe="-_.!~*'()")


def _join_non_empty(parts: list[str]) -> str:
    return " ".join(part for part in parts if part)


def _lookup(table: list[str], idx: object) -> str:
    if isinstance(idx, bool) or not isinstance(idx, int) or idx < 0 or idx >= len(table):
        raise RuntimeError("Invalid string table index in search shard")
    return table[idx]


def _decode_row(group: str, entry: object, table: list[str]) -> dict:
    if isinstance(entry, dict):
        return entry
    if not isinstance(entry, list):
        raise RuntimeError(f"Invalid row entry in search shard: {group}")
    if group in ("law", "ordinance"):
        if len(entry) != 6:
            raise RuntimeError("Invalid article tuple in search shard")
        row_id, href, f0, f1, f2_idx, f3_idx = entry
        return {
            "id": row_id,
            "title": f1 or "条文",
            "href": href,
            "excerpt": "",
            "sourceUrl": "",
            "fields": [
                {"value": f0, "weight": 10},
                {"value": f1, "weight": 9},
                {"value": _lookup(table, f2_idx), "weight": 5},
                {"value": _lookup(table, f3_idx), "weight": 2},
            ],
        }
    if group == "unitPrice":
        if len(entry) != 9:
            raise RuntimeError("Invalid unitPrice tuple in search shard")
        row_id, sid_idx, sl_idx, rc_idx, unit_price, checked_idx, src_idx, f1_idx, f3_idx = entry
        if isinstance(unit_price, bool) or not isinstance(unit_price, (int, float)):
            raise RuntimeError("Invalid unitPrice value in search shard")
        service_id = _lookup(table, sid_idx)
        service_label = _lookup(table, sl_idx)
        region_class = _lookup(table, rc_idx)
        return {
            "id": row_id,
            "title": f"{service_label} / {region_class}",
            "href": "/fees/unit-price?service=" + _encode_uri_component(service_id),
            "excerpt": f"{region_class}：{unit_price:.2f}円",
            "sourceUrl": _lookup(table, src_idx),
            "serviceId": service_id,
            "serviceLabel": service_label,
            "regionClass": region_class,
            "unitPrice": unit_price,
            "checkedAt": _lookup(table, checked_idx),
            "fields": [
                {"value": f"{region_class} {service_label}", "weight": 10},
                {"value": _lookup(table, f1_idx), "weight": 8},
                {"value": UNIT_PRICE_STATIC_FIELD, "weight": 4},
                {"value": _lookup(table, f3_idx), "weight": 1},
            ],
        }
    if group == "notice":
        if len(entry) != 7:
            raise RuntimeError("Invalid notice tuple in search shard")
        row_id, href, status_idx, f0, title, f2_idx, f3 = entry
        return {
            "id": row_id,
            "title": title,
            "href": href,
            "excerptField": 0,
            "sourceUrl": "",
            "statusText": _lookup(table, status_idx),
            "fields": [
                {"value": f0, "weight": 10},
                {"value": title, "weight": 9},
                {"value": _lookup(table, f2_idx), "weight": 5},
                {"value": f3, "weight": 2},
            ],
        }
    if group == "delegated":
        if len(entry) != 8:
            raise RuntimeError("Invalid delegated tuple in search shard")
        row_id, title, href, src_idx, f0, f1, f2_idx, f3_idx = entry
        return {
            "id": row_id,
            "title": title,
            "href": href,
            "excerptField": 0,
            "sourceUrl": _lookup(table, src_idx),
            "fields": [
                {"value": f0, "weight": 10},
                {"value": f1, "weight": 9},
                {"value": _lookup(table, f2_idx), "weight": 5},
                {"value": _lookup(table, f3_idx), "weight": 2},
            ],
        }
    if group == "qa":
        if len(entry) != 11:
            raise RuntimeError("Invalid qa tuple in search shard")
        row_id, q, a, topic, std_idx, sc_idx, sl_idx, scope_idx, css_idx, is_idx, number = entry
        service_code = _lookup(table, sc_idx)
        service_label = _lookup(table, sl_idx)
        scope = _lookup(table, scope_idx)
        current_service_scope = _lookup(table, css_idx)
        issued_source = _lookup(table, is_idx)
        return {
            "id": row_id,
            "title": q,
            "href": "/qa/" + _encode_uri_component(row_id),
            "excerptField": 1,
            "sourceUrl": "",
            "serviceCode": service_code,
            "serviceLabel": service_label,
            "scope": scope,
            "currentServiceScope": current_service_scope,
            "issuedSource": issued_source,
            "number": number,
            "fields": [
                {"value": q, "weight": 10},
                {"value": a, "weight": 8},
                {"value": topic, "weight": 6},
                {"value": _join_non_empty([scope, service_label, current_service_scope]), "weight": 5},
                {"value": _lookup(table, std_idx), "weight": 3},
                {"value": _join_non_empty([issued_source, number]), "weight": 1},
            ],
        }
    raise RuntimeError(f"Unknown search shard group: {group}")


def decode_search_dataset(payload: object) -> dict:
    if not isinstance(payload, dict):
        raise RuntimeError("Invalid search dataset")
    if "v" not in payload:
        return payload
    version = payload.get("v")
    table = payload.get("s")
    if isinstance(version, bool) or version != SHARD_VERSION or not isinstance(table, list) or any(
        not isinstance(item, str) for item in table
    ):
        raise RuntimeError("Unsupported or invalid search shard format")
    decoded = {}
    for key, value in payload.items():
        if key in ("v", "s"):
            continue
        if key not in ALL_GROUPS or not isinstance(value, list):
            raise RuntimeError(f"Invalid search shard group: {key}")
        decoded[key] = [_decode_row(key, entry, table) for entry in value]
    return decoded
