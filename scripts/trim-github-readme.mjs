#!/usr/bin/env node
/**
 * 裁剪 README，生成适合 GitHub 仓库首页的精简版。
 *
 * 规则：
 * 1. 删除 `<!-- github-trim:start -->` … `<!-- github-trim:end -->` 包裹的块
 * 2. 未加标记时，仍会去掉大图展示块（hero / 插件截图条），保留文案与表格
 * 3. 可选：把 `docs/public/...` 相对路径改成 GitHub raw 绝对地址（便于其它地方引用）
 *
 * 用法：
 *   node scripts/trim-github-readme.mjs              # 打印到 stdout
 *   node scripts/trim-github-readme.mjs --write      # 覆盖 README.md（先备份 .bak）
 *   node scripts/trim-github-readme.mjs --out README.github.md
 *   node scripts/trim-github-readme.mjs --raw-images # 图片改为 raw.githubusercontent.com
 *   node scripts/trim-github-readme.mjs --dry-run    # 只统计会裁掉多少，不输出全文
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DEFAULT_IN = path.join(ROOT, "README.md");

const REPO = "bridgehsu/chatcms";
const BRANCH = "main";
const RAW_BASE = `https://raw.githubusercontent.com/${REPO}/${BRANCH}/`;

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

const inputPath = path.resolve(opt("--in") ?? DEFAULT_IN);
const outPath = flag("--write")
  ? inputPath
  : opt("--out")
    ? path.resolve(opt("--out"))
    : null;
const useRawImages = flag("--raw-images");
const dryRun = flag("--dry-run");
const help = flag("--help") || flag("-h");

if (help) {
  console.log(`Usage: node scripts/trim-github-readme.mjs [options]

Options:
  --in <file>       源 README（默认仓库根 README.md）
  --out <file>      写入目标文件（不传则打印 stdout）
  --write           原地覆盖源文件（写入前备份为 *.bak）
  --raw-images      docs/public 相对路径 → GitHub raw URL
  --dry-run         只打印裁剪统计
  -h, --help        帮助
`);
  process.exit(0);
}

const TRIM_BLOCK =
  /<!--\s*github-trim:start\s*-->[\s\S]*?<!--\s*github-trim:end\s*-->/gi;

/** 未标记时的兜底：居中大图段落（hero / 插件三图） */
const HEAVY_IMAGE_BLOCK =
  /<p\s+align="center">\s*<img[\s\S]*?(?:hero-app|extension\/ext)\.png[\s\S]*?<\/p>\s*/gi;

/** 平台图标条：一长串 SVG，GitHub 首页可省略 */
const PLATFORM_ICON_ROW =
  /<p\s+align="center">\s*<img[^>]*platforms\/[\s\S]*?<\/p>\s*<p\s+align="center"><sub>[\s\S]*?<\/sub><\/p>\s*/gi;

const collapseBlank = (md) =>
  md
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/^\n+/, "")
    .replace(/\n+$/, "\n");

const toRawImages = (md) =>
  md.replace(
    /(?:src|href)=["'](\.?\/?docs\/public\/[^"']+)["']/g,
    (_m, rel) => {
      const clean = rel.replace(/^\.\//, "").replace(/^\//, "");
      return `src="${RAW_BASE}${clean}"`;
    },
  );

const trimReadme = (source) => {
  let out = source;
  const before = source.length;

  const markedMatches = source.match(TRIM_BLOCK) ?? [];
  out = out.replace(TRIM_BLOCK, "");

  const heavyMatches = out.match(HEAVY_IMAGE_BLOCK) ?? [];
  out = out.replace(HEAVY_IMAGE_BLOCK, "");

  const platformMatches = out.match(PLATFORM_ICON_ROW) ?? [];
  out = out.replace(PLATFORM_ICON_ROW, "");

  // 平台图标条被裁掉后，保留一行轻量说明
  if (!/覆盖图文\s*\/\s*短视频\s*\/\s*长文/.test(out)) {
    out = out.replace(
      /(\|\s*\*\*运营\*\*\s*\|[^\n]+\n)/,
      `$1\n<p align="center"><sub>覆盖图文 / 短视频 / 长文等常见创作者平台（更多见<a href="https://chatcms.org/">文档站</a>）</sub></p>\n`,
    );
  }

  if (useRawImages) out = toRawImages(out);
  out = collapseBlank(out);

  // 精简版脚注，避免误以为丢了内容
  if (!out.includes("<!-- trimmed-by: trim-github-readme -->")) {
    out = out.replace(
      /(<p align="center">\s*<sub>开源 · 本地优先 · 可私有化<\/sub>)/,
      "<!-- trimmed-by: trim-github-readme -->\n\n$1",
    );
  }

  return {
    out,
    stats: {
      before,
      after: out.length,
      saved: before - out.length,
      markedBlocks: markedMatches.length,
      heavyImageBlocks: heavyMatches.length,
      platformRows: platformMatches.length,
    },
  };
};

if (!fs.existsSync(inputPath)) {
  console.error(`找不到文件: ${inputPath}`);
  process.exit(1);
}

const source = fs.readFileSync(inputPath, "utf8");
const { out, stats } = trimReadme(source);

const summary = [
  `source: ${path.relative(ROOT, inputPath)}`,
  `bytes: ${stats.before} → ${stats.after} (−${stats.saved})`,
  `marked blocks: ${stats.markedBlocks}`,
  `heavy images: ${stats.heavyImageBlocks}`,
  `platform rows: ${stats.platformRows}`,
].join("\n");

if (dryRun) {
  console.log(summary);
  process.exit(0);
}

if (outPath) {
  if (flag("--write") && outPath === inputPath) {
    const bak = `${inputPath}.bak`;
    fs.copyFileSync(inputPath, bak);
    console.error(`backup: ${path.relative(ROOT, bak)}`);
  }
  fs.writeFileSync(outPath, out, "utf8");
  console.error(`wrote: ${path.relative(ROOT, outPath)}`);
  console.error(summary);
} else {
  process.stdout.write(out);
  console.error(`\n---\n${summary}`);
}
