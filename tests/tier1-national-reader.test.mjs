import test from "node:test";
import assert from "node:assert/strict";
import { readerExcerpt } from "../lib/handbook/national-reader.ts";
import { nationalChapterConfig, tier1StaffingConfigs } from "../lib/handbook/tier1-national-reader.ts";
import { buildServiceNationalQaView } from "../lib/handbook/service-qa-reader.ts";

const ordinance37NonDayserviceIds = [
  "homevisit",
  "dayrehab",
  "homebath",
  "homenursing",
  "homerehab",
  "homecaremanagement",
  "shortstay-life",
  "shortstay-medical",
  "specific-facility",
  "welfare-equipment-rental",
  "specific-welfare-equipment-sale",
];

const nonOrdinance37ServiceIds = [
  "community-dayservice",
  "regular-round",
  "night-homevisit",
  "dementia-dayservice",
  "small-scale-multifunctional",
  "dementia-group-home",
  "community-specific-facility",
  "community-elderly-facility",
  "nursing-small-scale-multifunctional",
  "preventive-homebath",
  "preventive-homenursing",
  "preventive-homerehab",
  "preventive-homecaremanagement",
  "preventive-dayrehab",
  "preventive-shortstay-life",
  "preventive-shortstay-medical",
  "preventive-specific-facility",
  "preventive-welfare-equipment-rental",
  "specific-preventive-welfare-equipment-sale",
  "preventive-dementia-dayservice",
  "preventive-small-scale-multifunctional",
  "preventive-dementia-group-home",
  "care-management",
  "preventive-support",
  "elderly-welfare-facility",
  "elderly-health-facility",
  "care-medical-institution",
];

test("all 38 non-dayservice staffing configs resolve real excerpts", () => {
  const allIds = [...ordinance37NonDayserviceIds, ...nonOrdinance37ServiceIds];
  assert.equal(allIds.length, 38);
  for (const serviceId of allIds) {
    const config = tier1StaffingConfigs[serviceId];
    assert.ok(config, `missing staffing config for ${serviceId}`);
    assert.ok(config.topics.length >= 2, `${serviceId} should have at least 2 role topics`);
    for (const topic of config.topics) {
      assert.ok(topic.basis.length >= 1, `${topic.id} needs at least 1 basis reference`);
      for (const ref of topic.basis) {
        const excerpt = readerExcerpt(ref);
        assert.ok(excerpt.text.length > 5, `${ref.id} should resolve official text`);
        assert.ok(excerpt.links.length >= 1, `${ref.id} should have official link`);
      }
    }
  }
});

test("all 38 non-dayservice equipment and operations configs resolve real excerpts", () => {
  const allIds = [...ordinance37NonDayserviceIds, ...nonOrdinance37ServiceIds];
  assert.equal(allIds.length, 38);
  for (const serviceId of allIds) {
    for (const chapterId of ["equipment", "operations"]) {
      const config = nationalChapterConfig(serviceId, chapterId);
      assert.ok(config, `missing ${chapterId} config for ${serviceId}`);
      assert.ok(config.topics.length >= 1, `${serviceId}/${chapterId} needs at least 1 topic`);
      for (const topic of config.topics) {
        assert.ok(topic.basis.length >= 1, `${topic.id} needs at least 1 basis reference`);
        for (const ref of topic.basis) {
          const excerpt = readerExcerpt(ref);
          assert.ok(excerpt.text.length > 5, `${ref.id} should resolve official text`);
          assert.ok(excerpt.links.length >= 1, `${ref.id} should have official link`);
        }
      }
    }
  }
});

test("standardLocator resolves sub-items and multi-corpus prefixes", () => {
  const subItem = readerExcerpt({ family: "standard", id: "ordinance37.article.111.p.1.i.2.s1.2" });
  assert.equal(subItem.locator, "第111条第1項第2号ロ");
  const subSubItem = readerExcerpt({ family: "standard", id: "ordinance37.article.175.p.1.i.2.s1.2.s2.1" });
  assert.equal(subSubItem.locator, "第175条第1項第2号ロ(1)");
  const s34Item = readerExcerpt({ family: "standard", id: "standards34.article.3-4.p.1.i.1" });
  assert.equal(s34Item.locator, "第3条の4第1項第1号");
  const spsItem = readerExcerpt({ family: "standard", id: "standards-preventive-support.article.2.p.1" });
  assert.equal(spsItem.locator, "第2条第1項");
});

test("all 36 applicable non-dayservice remuneration configs resolve real delegated excerpts", () => {
  const excluded = new Set(["specific-welfare-equipment-sale", "specific-preventive-welfare-equipment-sale"]);
  const applicableIds = [...ordinance37NonDayserviceIds, ...nonOrdinance37ServiceIds].filter(id => !excluded.has(id));
  assert.equal(applicableIds.length, 36);
  for (const serviceId of applicableIds) {
    const config = nationalChapterConfig(serviceId, "remuneration");
    assert.ok(config, `missing remuneration config for ${serviceId}`);
    assert.ok(config.topics.length >= 1, `${serviceId}/remuneration needs at least 1 topic`);
    for (const topic of config.topics) {
      assert.ok(topic.basis.length >= 1, `${topic.id} needs at least 1 basis reference`);
      for (const ref of topic.basis) {
        const excerpt = readerExcerpt(ref);
        assert.ok(excerpt.text.length > 5, `${ref.id} should resolve official text`);
        assert.ok(excerpt.links.length >= 1, `${ref.id} should have official link`);
      }
    }
  }
  assert.equal(nationalChapterConfig("specific-welfare-equipment-sale", "remuneration"), undefined);
  assert.equal(nationalChapterConfig("specific-preventive-welfare-equipment-sale", "remuneration"), undefined);
});

test("buildServiceNationalQaView resolves all 39 services cleanly", () => {
  const all39 = ["dayservice", ...ordinance37NonDayserviceIds, ...nonOrdinance37ServiceIds];
  assert.equal(all39.length, 39);
  let directServices = 0;
  let preventiveNoDirect = 0;
  for (const serviceId of all39) {
    const view = buildServiceNationalQaView(serviceId);
    assert.ok(view, `missing QA view for ${serviceId}`);
    assert.ok(view.sharedCount > 0, `${serviceId} should have shared QA candidates`);
    assert.ok(view.caution.length > 10, `${serviceId} should have caution text`);
    if (view.hasDirectCode) {
      directServices += 1;
      assert.ok(view.directCount > 0, `${serviceId} should have direct QA items`);
    } else {
      preventiveNoDirect += 1;
      assert.ok(view.parentService, `${serviceId} should link to parent service`);
    }
  }
  assert.equal(directServices, 26);
  assert.equal(preventiveNoDirect, 13);
  assert.equal(buildServiceNationalQaView("nonexistent-service"), null);
});

test("all 38 non-dayservice records, incident_and_infection, and business_continuity configs resolve real excerpts", () => {
  const allIds = [...ordinance37NonDayserviceIds, ...nonOrdinance37ServiceIds];
  assert.equal(allIds.length, 38);
  for (const serviceId of allIds) {
    for (const chapterId of ["records", "incident_and_infection", "business_continuity"]) {
      const config = nationalChapterConfig(serviceId, chapterId);
      assert.ok(config, `missing ${chapterId} config for ${serviceId}`);
      assert.ok(config.topics.length >= 1, `${serviceId}/${chapterId} needs at least 1 topic`);
      for (const topic of config.topics) {
        assert.ok(topic.basis.length >= 1, `${topic.id} needs at least 1 basis reference`);
        for (const ref of topic.basis) {
          const excerpt = readerExcerpt(ref);
          assert.ok(excerpt.text.length > 5, `${ref.id} should resolve official text`);
          assert.ok(excerpt.links.length >= 1, `${ref.id} should have official link`);
        }
      }
    }
  }
});

test("all 38 non-dayservice applicability and safeguarding configs resolve real excerpts", () => {
  const allIds = [...ordinance37NonDayserviceIds, ...nonOrdinance37ServiceIds];
  assert.equal(allIds.length, 38);
  for (const serviceId of allIds) {
    for (const chapterId of ["applicability", "safeguarding"]) {
      const config = nationalChapterConfig(serviceId, chapterId);
      assert.ok(config, `missing ${chapterId} config for ${serviceId}`);
      assert.ok(config.topics.length >= 1, `${serviceId}/${chapterId} needs at least 1 topic`);
      for (const topic of config.topics) {
        assert.ok(topic.basis.length >= 1, `${topic.id} needs at least 1 basis reference`);
        for (const ref of topic.basis) {
          const excerpt = readerExcerpt(ref);
          assert.ok(excerpt.text.length > 5, `${ref.id} should resolve official text`);
          assert.ok(excerpt.links.length >= 1, `${ref.id} should have official link`);
        }
      }
    }
  }
});

test("deductions and additions delegated-notice configs resolve real excerpts for applicable services", () => {
  const allIds = [...ordinance37NonDayserviceIds, ...nonOrdinance37ServiceIds];
  let deductionsCount = 0;
  let additionsCount = 0;
  for (const serviceId of allIds) {
    for (const chapterId of ["deductions", "additions"]) {
      const config = nationalChapterConfig(serviceId, chapterId);
      if (!config) continue;
      if (chapterId === "deductions") deductionsCount += 1;
      if (chapterId === "additions") additionsCount += 1;
      assert.ok(config.topics.length >= 1, `${serviceId}/${chapterId} needs at least 1 topic`);
      for (const topic of config.topics) {
        assert.ok(topic.basis.length >= 1, `${topic.id} needs at least 1 basis reference`);
        for (const ref of topic.basis) {
          const excerpt = readerExcerpt(ref);
          assert.ok(excerpt.text.length > 5, `${ref.id} should resolve official text`);
          assert.ok(excerpt.links.length >= 1, `${ref.id} should have official link`);
        }
      }
    }
  }
  assert.equal(deductionsCount, 34);
  assert.equal(additionsCount, 36);
});

test("all 38 non-dayservice designation, notifications, and sources_and_history configs resolve real excerpts", () => {
  const allIds = [...ordinance37NonDayserviceIds, ...nonOrdinance37ServiceIds];
  assert.equal(allIds.length, 38);
  for (const serviceId of allIds) {
    for (const chapterId of ["designation", "notifications", "sources_and_history"]) {
      const config = nationalChapterConfig(serviceId, chapterId);
      assert.ok(config, `missing ${chapterId} config for ${serviceId}`);
      assert.ok(config.topics.length >= 2, `${serviceId}/${chapterId} needs at least 2 topics`);
      for (const topic of config.topics) {
        assert.ok(topic.basis.length >= 1, `${topic.id} needs at least 1 basis reference`);
        for (const ref of topic.basis) {
          const excerpt = readerExcerpt(ref);
          assert.ok(excerpt.text.length > 5, `${ref.id} should resolve official text`);
          assert.ok(excerpt.links.length >= 1, `${ref.id} should have official link`);
        }
      }
    }
  }
});
