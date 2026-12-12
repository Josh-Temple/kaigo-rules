import test from "node:test";
import assert from "node:assert/strict";
import { readerExcerpt } from "../lib/handbook/national-reader.ts";
import { nationalChapterConfig, tier1StaffingConfigs } from "../lib/handbook/tier1-national-reader.ts";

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
