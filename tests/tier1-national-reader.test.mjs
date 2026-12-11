import test from "node:test";
import assert from "node:assert/strict";
import { readerExcerpt } from "../lib/handbook/national-reader.ts";
import { tier1StaffingConfigs } from "../lib/handbook/tier1-national-reader.ts";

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

test("all 11 non-dayservice ordinance37 staffing configs resolve real excerpts", () => {
  for (const serviceId of ordinance37NonDayserviceIds) {
    const config = tier1StaffingConfigs[serviceId];
    assert.ok(config, `missing config for ${serviceId}`);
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
  const subItem = readerExcerpt({ family: "standard", id: "ordinance37.article.111.p.1.i.2.s1.2" });
  assert.equal(subItem.locator, "第111条第1項第2号ロ");
  const subSubItem = readerExcerpt({ family: "standard", id: "ordinance37.article.175.p.1.i.2.s1.2.s2.1" });
  assert.equal(subSubItem.locator, "第175条第1項第2号ロ(1)");
});
