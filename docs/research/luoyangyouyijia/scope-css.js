const fs = require("fs");
const path = require("path");

const dir = __dirname;
const input = fs.readFileSync(path.join(dir, "style.css"), "utf8");
const outputPath = path.resolve(
  dir,
  "..",
  "..",
  "..",
  "src",
  "components",
  "sites",
  "luoyangyouyijia",
  "site.css",
);

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function prefixSelector(selector) {
  return selector
    .split(",")
    .map((part) => {
      const s = part.trim();
      if (!s) return s;
      if (s === "html") return "";
      if (s === "body") return ".lq-site";
      if (s.startsWith("body.")) return ".lq-site" + s.slice(4);
      if (s === "*") return ".lq-site, .lq-site *";
      return ".lq-site " + s;
    })
    .filter(Boolean)
    .join(", ");
}

function processBlock(css) {
  let out = "";
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf("{", i);
    if (open === -1) {
      out += css.slice(i);
      break;
    }
    const selector = css.slice(i, open).trim();
    let depth = 1;
    let j = open + 1;
    while (j < css.length && depth > 0) {
      if (css[j] === "{") depth++;
      else if (css[j] === "}") depth--;
      j++;
    }
    const body = css.slice(open + 1, j - 1);
    if (selector.startsWith("@keyframes") || selector.startsWith("@-webkit-keyframes")) {
      out += `${selector}{${body}}`;
    } else if (selector.startsWith("@media") || selector.startsWith("@supports")) {
      out += `${selector}{${processBlock(body)}}`;
    } else {
      const prefixed = prefixSelector(selector);
      if (prefixed) out += `${prefixed}{${body}}`;
    }
    i = j;
  }
  return out;
}

const scoped = processBlock(stripComments(input));
fs.writeFileSync(outputPath, `${scoped}\n`);
console.log(`Wrote ${outputPath} (${scoped.length} bytes)`);
