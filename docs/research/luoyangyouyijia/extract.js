const fs = require("fs");
const path = require("path");
const vm = require("vm");

const dir = __dirname;
const sandbox = { window: {}, console };
vm.createContext(sandbox);

for (const file of [
  "data_products.js",
  "data_variants.js",
  "data_i18n.js",
  "data_en.js",
]) {
  const code = fs.readFileSync(path.join(dir, file), "utf8");
  vm.runInContext(code, sandbox, { filename: file });
}

const w = sandbox.window;

const products = w.PRODUCTS.map((p) => ({
  id: p.id,
  cat: p.cat,
  name: p.name,
  price_base: p.price_base,
  image: p.images && p.images[0] ? p.images[0] : "assets/img/placeholder.svg",
  tag: p.tag || "",
  hot: p.hot || 0,
  desc: p.desc || "",
  specs: p.specs || [],
}));

const dataDir = path.join(dir, "generated");
fs.mkdirSync(dataDir, { recursive: true });

fs.writeFileSync(
  path.join(dataDir, "products.json"),
  JSON.stringify(
    {
      config: w.SITE_CONFIG,
      categories: w.CATEGORIES,
      products,
    },
    null,
    2,
  ),
);

fs.writeFileSync(
  path.join(dataDir, "en.json"),
  JSON.stringify(
    {
      ui: w.LQ_EN,
      products: w.LQ_EN_P,
      policy: w.LQ_EN_POLICY,
      dock: w.LQ_EN_DOCK,
      peek: w.LQ_EN_PEEK,
      categories: w.LQ_EN_CAT,
      currencies: w.LQ_EN_CUR,
    },
    null,
    2,
  ),
);

fs.writeFileSync(
  path.join(dataDir, "variants.json"),
  JSON.stringify({ toHans: w.LQ_VARIANTS, toHant: w.LQ_VARIANTS_R }),
);

const assets = [...new Set(products.map((p) => p.image))];
fs.writeFileSync(
  path.join(dataDir, "assets.json"),
  JSON.stringify(assets, null, 2),
);

console.log(
  JSON.stringify(
    {
      products: products.length,
      categories: w.CATEGORIES.length,
      assets: assets.length,
      enProducts: Object.keys(w.LQ_EN_P || {}).length,
      first: products[0],
      last: products[products.length - 1],
    },
    null,
    2,
  ),
);
