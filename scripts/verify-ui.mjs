import fs from "node:fs";
const html=fs.readFileSync("index.html","utf8");
const game=fs.readFileSync("game.js","utf8");
const source=html+"\\n"+game;
const ids=new Set([...source.matchAll(/\\bid=["']([^"']+)["']/g)].map(m=>m[1]));
const refs=[...game.matchAll(/(?:el|document\\.getElementById)\\(["']([^"']+)["']\\)/g)].map(m=>m[1]);
const missing=[...new Set(refs)].filter(id=>!ids.has(id));
if(missing.length){console.error("Missing DOM ids:",missing.join(", "));process.exit(1)}
if(!html.includes('src="./boot.js"')){console.error("boot.js is not referenced by index.html");process.exit(1)}
console.log("UI contract passed:",new Set(refs).size,"DOM references checked.");
