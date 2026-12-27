import { writeFileSync } from "node:fs";
const sha = process.env.GITHUB_SHA;
if (!/^[0-9a-f]{40}$/.test(sha ?? "")) throw Error("Missing GitHub revision");
writeFileSync("src/Online/release.ts", 'export const release = "' + sha + '"\n');
writeFileSync("public/revision.txt", sha + "\n");
