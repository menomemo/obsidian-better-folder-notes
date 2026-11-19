import esbuild from "esbuild";

const mode = process.argv[2];

if (mode === "test") {
  await esbuild.build({
    entryPoints: ["src/sort.test.ts"],
    bundle: true,
    platform: "node",
    format: "esm",
    outfile: "test-dist/sort.test.mjs",
    logLevel: "info",
  });
} else {
  const prod = mode === "production";
  const ctx = await esbuild.context({
    entryPoints: ["src/main.ts"],
    bundle: true,
    external: ["obsidian", "electron", "@codemirror/*", "@lezer/*"],
    format: "cjs",
    target: "es2020",
    logLevel: "info",
    sourcemap: prod ? false : "inline",
    treeShaking: true,
    outfile: "main.js",
  });
  if (prod) {
    await ctx.rebuild();
    await ctx.dispose();
  } else {
    await ctx.watch();
  }
}
