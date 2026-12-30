// data/*.json에서 정적 HTML(메인 + 업종별 페이지 6개)과 robots.txt·sitemap.xml을 만든다.
// 실행: npm run build:pages  (또는 npm run build)
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { pageHtml, SITE_URL } from "../src/pages.js";

const readJson = async (path) => JSON.parse(await readFile(path, "utf8"));
const index = await readJson("data/index.json");
const industries = index.industries;

const dataById = new Map();
for (const { id } of industries) dataById.set(id, await readJson(`data/${id}.json`));

// 메인 페이지: 카페 데이터를 첫 화면 예시로 쓴다.
const rootData = dataById.get("cafe");
await writeFile(
  "index.html",
  pageHtml({ data: rootData, industries, index, root: "", isRoot: true }),
);

// 업종별 페이지: /cafe/, /korean/, /hair/, /nail/, /pilates/, /florist/
for (const { id } of industries) {
  const dir = id;
  await mkdir(dir, { recursive: true });
  await writeFile(
    `${dir}/index.html`,
    pageHtml({ data: dataById.get(id), industries, index, root: "../", isRoot: false }),
  );
}

await writeFile(
  "robots.txt",
  ["User-agent: *", "Allow: /", "", `Sitemap: ${SITE_URL}sitemap.xml`, ""].join("\n"),
);

const lastmod = rootData.week;
const urls = [
  `<url><loc>${SITE_URL}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
  ...industries.map(
    ({ id }) =>
      `<url><loc>${SITE_URL}${id}/</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
  ),
];
await writeFile(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
);

console.log(
  `페이지 생성 완료: index.html + ${industries.map(({ id }) => `${id}/index.html`).join(", ")} + robots.txt + sitemap.xml`,
);
