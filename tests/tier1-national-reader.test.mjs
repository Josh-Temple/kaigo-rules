import test from "node:test";
import assert from "node:assert/strict";
import { readerExcerpt } from "../lib/handbook/national-reader.ts";
import { tier1StaffingConfigs } from "../lib/handbook/tier1-national-reader.ts";

test("homevisit and dayrehab tier1 staffing configs resolve real ordinance37 excerpts", () => {
  for (const serviceId of ["homevisit", "dayrehab"]) {
    const config = tier1StaffingConfigs[serviceId];
    assert.ok(config, `missing config for ${serviceId}`);
    assert.ok(config.topics.length >= 3, `${serviceId} should have at least 3 role topics`);
    for (const topic of config.topics) {
      assert.ok(topic.basis.length >= 1, `${topic.id} needs at least 1 basis reference`);
      for (const ref of topic.basis) {
        const excerpt = readerExcerpt(ref);
        assert.ok(excerpt.text.length > 10, `${ref.id} should resolve official text`);
        assert.ok(excerpt.links.length >= 1, `${ref.id} should have official link`);
      }
    }
  }
  const subItem = readerExcerpt({ family: "standard", id: "ordinance37.article.111.p.1.i.2.s1.2" });
  assert.equal(subItem.locator, "第111条第1項第2号ロ");
});
