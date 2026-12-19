import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const wwwDir = path.join(root, "www");

if (fs.existsSync(wwwDir)) {
  fs.rmSync(wwwDir, { recursive: true, force: true });
}
fs.mkdirSync(wwwDir, { recursive: true });

const copyTargets = ["index.html", "Loading.jpg", "css", "js", "assets"];

for (const item of copyTargets) {
  const src = path.join(root, item);
  const dst = path.join(wwwDir, item);
  if (!fs.existsSync(src)) {
    throw new Error(`Item obrigatório não encontrado: ${item}`);
  }
  fs.cpSync(src, dst, { recursive: true });
}

console.log("Pasta www/ preparada com sucesso para o Capacitor!");
