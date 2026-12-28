import test from "node:test";
import assert from "node:assert/strict";
import { insSizeProps, sideAdSize, topBannerSize } from "./adSize.js";

test("a fixed size gives exact pixels and leaves out the responsive attributes", () => {
  const props = insSizeProps({ format: "auto", fullWidthResponsive: true, fixedSize: { width: 300, height: 250 } });

  assert.deepEqual(props.style, { display: "inline-block", verticalAlign: "top", width: "300px", height: "250px" });
  assert.ok(!("data-ad-format" in props));
  assert.ok(!("data-full-width-responsive" in props));
});

test("without a fixed size the ad stays responsive", () => {
  assert.deepEqual(insSizeProps({ format: "auto", fullWidthResponsive: true }), {
    style: { display: "block", width: "100%", minWidth: undefined },
    "data-ad-format": "auto",
    "data-full-width-responsive": "true",
  });
  const fluid = insSizeProps({ format: "fluid", fullWidthResponsive: false });
  assert.equal(fluid.style.minWidth, "250px");
  assert.equal(fluid["data-full-width-responsive"], "false");
});

test("top banners get an exact size that fits their box", () => {
  assert.deepEqual(topBannerSize(400, true), { width: 300, height: 250 });
  assert.deepEqual(topBannerSize(758, false), { width: 728, height: 90 });
  assert.deepEqual(topBannerSize(646, false), { width: 468, height: 60 });
  assert.equal(topBannerSize(400, false), null);
});

test("the side square shrinks when its column is narrower than 250px", () => {
  assert.deepEqual(sideAdSize(250), { width: 250, height: 250 });
  assert.deepEqual(sideAdSize(237), { width: 200, height: 200 });
});
