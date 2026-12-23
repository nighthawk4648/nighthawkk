import test from "node:test";
import assert from "node:assert/strict";
import { emailProblem, freePlaces, placesUsed, rowActions } from "./team.js";

test("the owner takes one of the places", () => {
  assert.equal(placesUsed({ seats: 5, members: [] }), 1);
  assert.equal(freePlaces({ seats: 5, members: [] }), 4);
  assert.equal(placesUsed({ seats: 5, members: [{}, {}, {}, {}] }), 5);
  assert.equal(freePlaces({ seats: 5, members: [{}, {}, {}, {}] }), 0);
  assert.equal(freePlaces({ seats: 5, members: [{}, {}, {}, {}, {}] }), 0);
});

test("a waiting invite can be sent again or removed", () => {
  assert.deepEqual(rowActions({ status: "waiting", changeableAt: null }), { resend: true, remove: true, lockedUntil: "" });
});

test("someone who joined can only be removed from the changeable day on", () => {
  const member = { status: "active", changeableAt: "2027-01-03T10:00:00Z" };
  assert.deepEqual(rowActions(member, Date.parse("2027-01-03T09:59:59Z")), { resend: false, remove: false, lockedUntil: "3 Jan 2027" });
  assert.deepEqual(rowActions(member, Date.parse("2027-01-03T10:00:00Z")), { resend: false, remove: true, lockedUntil: "" });
  assert.equal(rowActions({ status: "active", changeableAt: null }).remove, true);
});

test("empty and broken emails are caught before the confirm box", () => {
  assert.equal(emailProblem("   "), "Enter your teammate's email.");
  for (const bad of ["sara", "sara@", "sara@example", "sa ra@example.com"]) {
    assert.equal(emailProblem(bad), "Enter a valid email address.", bad);
  }
  assert.equal(emailProblem(" sara@example.com "), "");
});
