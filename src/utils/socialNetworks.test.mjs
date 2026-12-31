import test from "node:test";
import assert from "node:assert/strict";
import { NETWORKS, hostOf, networkOf } from "./socialNetworks.js";

const nameOf = (url) => networkOf(url)?.name;

test("a network is recognised by its host, with www or a subdomain", () => {
  assert.equal(nameOf("https://instagram.com/sketchshaper"), "Instagram");
  assert.equal(nameOf("https://www.instagram.com/sketchshaper"), "Instagram");
  assert.equal(nameOf("https://help.instagram.com/"), "Instagram");
  assert.equal(nameOf("https://youtu.be/abc"), "YouTube");
  assert.equal(nameOf("https://twitter.com/sketchshaper"), "X");
});

test("look-alike hosts, http and junk are no network", () => {
  const others = [
    "https://evil-instagram.com/a",
    "https://instagram.com.evil.com/a",
    "https://evil.com/instagram.com",
    "http://instagram.com/a",
    "instagram.com",
    "junk",
    "",
    undefined,
    null,
  ];
  for (const url of others) assert.equal(networkOf(url), undefined, String(url));
});

test("hostOf drops www and is empty for what is not an address", () => {
  assert.equal(hostOf("https://www.youtube.com/@sketchshaper"), "youtube.com");
  assert.equal(hostOf("junk"), "");
  assert.equal(hostOf(undefined), "");
});

test("every network is complete and no host is listed twice", () => {
  for (const { name, color, hosts, box, path } of NETWORKS) {
    assert.ok(name && path && hosts.length, name);
    assert.match(color, /^#[0-9a-f]{6}$/, name);
    assert.match(box, /^0 0 \d+ \d+$/, name);
  }
  const hosts = NETWORKS.flatMap((network) => network.hosts);
  assert.equal(new Set(hosts).size, hosts.length);
});
