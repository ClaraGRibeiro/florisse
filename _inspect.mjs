import sharp from "sharp";

const out = process.env.USERPROFILE + "/AppData/Local/Temp/opencode";

const response = await fetch("http://localhost:3000/api/folheto?format=png");
const buffer = Buffer.from(await response.arrayBuffer());
const file = out + "/folheto-45.png";
await sharp(buffer).png().toFile(file);
const meta = await sharp(file).metadata();
console.log("flyer", meta.width, "x", meta.height);

const svg = await (
  await fetch("http://localhost:3000/api/folheto?itens=0,1,2&format=svg")
).text();

console.log("card:", svg.match(/<rect x="36" y="150" width="\d+" height="\d+"/)[0]);
console.log(
  "photo:",
  svg.match(/<image href="data:image\/jpeg;base64,[^"]+" x="46" y="160" width="(\d+)" height="(\d+)"/)[0].slice(-40),
);

const cardHeight = Number(
  svg.match(/<rect x="36" y="150" width="\d+" height="(\d+)"/)[1],
);

await sharp(file)
  .extract({ left: 36, top: 150, width: 325, height: cardHeight })
  .png()
  .toFile(out + "/folheto-45-card.png");

const two = await (await fetch("http://localhost:3000/api/folheto?itens=0,1&format=png")).arrayBuffer();
const twoFile = out + "/folheto-45-2col.png";
await sharp(Buffer.from(two)).png().toFile(twoFile);
const twoMeta = await sharp(twoFile).metadata();
console.log("2-col flyer", twoMeta.width, "x", twoMeta.height);
