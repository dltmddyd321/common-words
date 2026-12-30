// 편의 스크립트: data 빌드 → 페이지 빌드. (collect는 GENRANK_API_KEY가 있어야 실행)
import { spawnSync } from "node:child_process";

for (const script of ["scripts/build-data.mjs", "scripts/build-pages.mjs"]) {
  const result = spawnSync(process.execPath, [script], { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
