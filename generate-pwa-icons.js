
import sharp from "sharp";

const sizes = [192, 512];

for (const size of sizes) {
  const logo = await sharp("public/images/pwa-logo.png")
    .resize(size, size, {
      fit: "contain",
      background: { r: 17, g: 23, b: 34, alpha: 0 },
    })
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: "#111722",
    },
  })
    .composite([{ input: logo }])
    .png()
    .toFile(`public/pwa-${size}x${size}.png`);

  console.log(`Generated ${size}x${size} icon`);
}
