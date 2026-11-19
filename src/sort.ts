// Natural ordering for file names, including Arabic and Chinese numerals.

const CN_DIGITS: Record<string, number> = {
	零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9,
};
const CN_UNITS: Record<string, number> = { 十: 10, 百: 100, 千: 1000, 万: 1e4, 亿: 1e8 };

const TOKEN = /(\d+)|([零〇一二两三四五六七八九十百千万亿]+)/g;

/** Parse a run of Chinese numerals: 十二 → 12, 一百零五 → 105, 二〇二四 → 2024. */
export function parseChineseNumber(s: string): number {
	if (!/[十百千万亿]/.test(s)) {
		// Positional digits such as 二〇二四.
		let n = 0;
		for (const c of s) n = n * 10 + (CN_DIGITS[c] ?? 0);
		return n;
	}
	let total = 0;
	let section = 0;
	let num = 0;
	for (const c of s) {
		if (c in CN_DIGITS) {
			num = CN_DIGITS[c];
			continue;
		}
		const unit = CN_UNITS[c];
		if (unit >= 1e4) {
			total += (section + num) * unit;
			section = 0;
		} else {
			// A bare unit (十 in 十二) means one of that unit.
			section += (num || 1) * unit;
		}
		num = 0;
	}
	return total + section + num;
}

type Token = string | number;

function tokenize(s: string): Token[] {
	const out: Token[] = [];
	let last = 0;
	for (const m of s.matchAll(TOKEN)) {
		const i = m.index ?? 0;
		if (i > last) out.push(s.slice(last, i));
		out.push(m[1] !== undefined ? Number(m[1]) : parseChineseNumber(m[2]));
		last = i + m[0].length;
	}
	if (last < s.length) out.push(s.slice(last));
	return out;
}

const collator = new Intl.Collator(["zh-Hans-CN", "en"], { numeric: true, sensitivity: "base" });

export function naturalCompare(a: string, b: string): number {
	const ta = tokenize(a);
	const tb = tokenize(b);
	const n = Math.min(ta.length, tb.length);
	for (let i = 0; i < n; i++) {
		const x = ta[i];
		const y = tb[i];
		if (typeof x === "number" && typeof y === "number") {
			if (x !== y) return x - y;
			continue;
		}
		// Numbers sort before text at the same position.
		if (typeof x === "number") return -1;
		if (typeof y === "number") return 1;
		const c = collator.compare(x, y);
		if (c !== 0) return c;
	}
	if (ta.length !== tb.length) return ta.length - tb.length;
	return collator.compare(a, b);
}

/** Compare file names by stem first, then by extension. */
export function compareFileNames(a: string, b: string): number {
	const [sa, ea] = splitExt(a);
	const [sb, eb] = splitExt(b);
	return naturalCompare(sa, sb) || naturalCompare(ea, eb);
}

function splitExt(name: string): [string, string] {
	const i = name.lastIndexOf(".");
	return i > 0 ? [name.slice(0, i), name.slice(i + 1)] : [name, ""];
}
