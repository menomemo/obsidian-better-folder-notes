import { test } from "node:test";
import assert from "node:assert/strict";
import { compareFileNames, parseChineseNumber } from "./sort";

test("parses Chinese numerals", () => {
	assert.equal(parseChineseNumber("十"), 10);
	assert.equal(parseChineseNumber("十二"), 12);
	assert.equal(parseChineseNumber("二十"), 20);
	assert.equal(parseChineseNumber("一百零五"), 105);
	assert.equal(parseChineseNumber("三千二百"), 3200);
	assert.equal(parseChineseNumber("一万二千"), 12000);
	assert.equal(parseChineseNumber("二〇二四"), 2024);
});

const sorted = (xs: string[]) => [...xs].sort(compareFileNames);

test("sorts Arabic numbers naturally", () => {
	assert.deepEqual(sorted(["10.md", "2.md", "1.md"]), ["1.md", "2.md", "10.md"]);
});

test("sorts Chinese chapter numbers naturally", () => {
	assert.deepEqual(
		sorted(["第十章.md", "第二章.md", "第十一章.md", "第一章.md"]),
		["第一章.md", "第二章.md", "第十章.md", "第十一章.md"],
	);
});

test("mixes Arabic and Chinese numbers", () => {
	assert.deepEqual(sorted(["第3章.md", "第二章.md", "第1章.md"]), ["第1章.md", "第二章.md", "第3章.md"]);
});

test("stem compares before extension", () => {
	assert.deepEqual(sorted(["a b.md", "a.md", "a.canvas"]), ["a.canvas", "a.md", "a b.md"]);
});
