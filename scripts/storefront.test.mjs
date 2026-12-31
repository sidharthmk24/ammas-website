// Run with Node 24 using node --test scripts/storefront.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { products, packGrams, matchingPacks, productHref, selectPack } from "../app/shop/data.ts";

process.env.NEXT_PUBLIC_STOREFRONT_MODE = "preview";
const { changePack, checkDelivery, orderTotals } = await import("../app/shop/storefront.ts");

test("size and price constraints apply to the same pack", () => {
  assert.equal(packGrams("1 kg"), 1000);
  assert.equal(packGrams("250 g"), 250);
  const chilli = products.find(p => p.id === "byadagi-chilli-powder");
  const packs = matchingPacks(chilli, ["250 g"], "under-100");
  assert.deepEqual(packs, [{ label: "250 g", price: 65, grams: 250 }]);
  assert.deepEqual(matchingPacks(chilli, ["500 g"], "under-100"), []);
  assert.equal(selectPack(chilli.packSizes, "500 g").price, 125);
  const url = new URL(productHref(chilli, packs[0].label), "http://localhost");
  assert.equal(selectPack(chilli.packSizes, url.searchParams.get("pack")).price, 65);
  assert.equal(orderTotals(65).total, 100);
  assert.equal(orderTotals(40).total, 75);
});

test("changing a bag size preserves quantities and merges duplicate packs", () => {
  const small = { productId: "chilli", packSize: "250 g", quantity: 2 };
  const large = { ...small, packSize: "500 g", quantity: 1 };
  assert.deepEqual(changePack([small], "chilli", "250 g", "500 g"), [{ ...large, quantity: 2 }]);
  assert.deepEqual(changePack([small, large], "chilli", "250 g", "500 g"), [{ ...large, quantity: 3 }]);
});

test("free delivery starts at ₹499 after discounts, even after changing quantity", () => {
  const flat = { type: "flat", value: 50, min_order: 399 };
  for (const net of [498, 499, 500]) {
    const fee = net < 499 ? 35 : 0;
    assert.equal(orderTotals(net).shipping, fee);
    assert.equal(orderTotals(net + 50, flat).shipping, fee);
    assert.equal(orderTotals(net + 50, flat).total, net + fee);
  }
  const percent = { type: "percent", value: 10, min_order: 200 };
  assert.equal(orderTotals(500, percent).discount, 50);
  assert.equal(orderTotals(550, percent).shipping, 35);
  assert.equal(orderTotals(600, percent).shipping, 0);
  assert.equal(orderTotals(125, percent).discount, 0);
});

test("only supported PINs return dated slots, skipping weekend dispatch", () => {
  for (const pin of ["", "575", "000000", "123456", "999999"]) assert.equal(typeof checkDelivery(pin), "string");
  const friday = new Date("2026-12-18T10:00:00Z");
  const quote = checkDelivery("575001", friday);
  assert.match(quote.date, /22 Dec,? 2026/);
  assert.ok(quote.slots.length > 0 && quote.slots.every(slot => slot.startsWith(quote.date)));
  assert.notEqual(checkDelivery("560001", friday).date, quote.date);
});
