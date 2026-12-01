import regularFont from "../assets/fonts/Figtree-Regular.ttf?url";
import mediumFont from "../assets/fonts/Figtree-Medium.ttf?url";
import semiBoldFont from "../assets/fonts/Figtree-SemiBold.ttf?url";
import boldFont from "../assets/fonts/Figtree-Bold.ttf?url";
import extraBoldFont from "../assets/fonts/Figtree-ExtraBold.ttf?url";
import blackFont from "../assets/fonts/Figtree-Black.ttf?url";

import italicFont from "../assets/fonts/Figtree-Italic.ttf?url";
import mediumItalicFont from "../assets/fonts/Figtree-MediumItalic.ttf?url";
import semiBoldItalicFont from "../assets/fonts/Figtree-SemiBoldItalic.ttf?url";
import boldItalicFont from "../assets/fonts/Figtree-BoldItalic.ttf?url";
import extraBoldItalicFont from "../assets/fonts/Figtree-ExtraBoldItalic.ttf?url";
import blackItalicFont from "../assets/fonts/Figtree-BlackItalic.ttf?url";
import lightItalicFont from "../assets/fonts/Figtree-LightItalic.ttf?url";

const fontFiles = [
  { url: regularFont, file: "Figtree-Regular.ttf", family: "Figtree-Regular" },
  { url: mediumFont, file: "Figtree-Medium.ttf", family: "Figtree-Medium" },
  {
    url: semiBoldFont,
    file: "Figtree-SemiBold.ttf",
    family: "Figtree-SemiBold",
  },
  { url: boldFont, file: "Figtree-Bold.ttf", family: "Figtree-Bold" },
  {
    url: extraBoldFont,
    file: "Figtree-ExtraBold.ttf",
    family: "Figtree-ExtraBold",
  },
  { url: blackFont, file: "Figtree-Black.ttf", family: "Figtree-Black" },

  { url: italicFont, file: "Figtree-Italic.ttf", family: "Figtree-Italic" },
  {
    url: lightItalicFont,
    file: "Figtree-LightItalic.ttf",
    family: "Figtree-LightItalic",
  },
  {
    url: mediumItalicFont,
    file: "Figtree-MediumItalic.ttf",
    family: "Figtree-MediumItalic",
  },
  {
    url: semiBoldItalicFont,
    file: "Figtree-SemiBoldItalic.ttf",
    family: "Figtree-SemiBoldItalic",
  },
  {
    url: boldItalicFont,
    file: "Figtree-BoldItalic.ttf",
    family: "Figtree-BoldItalic",
  },
  {
    url: extraBoldItalicFont,
    file: "Figtree-ExtraBoldItalic.ttf",
    family: "Figtree-ExtraBoldItalic",
  },
  {
    url: blackItalicFont,
    file: "Figtree-BlackItalic.ttf",
    family: "Figtree-BlackItalic",
  },
];

export async function registerPDFonts(doc) {
  for (const font of fontFiles) {
    const response = await fetch(font.url);

    if (!response.ok) {
      throw new Error(`Failed to load ${font.file}`);
    }

    const buffer = await response.arrayBuffer();
    const bytes = new Uint8Array(buffer);

    let binary = "";

    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }

    const base64 = btoa(binary);

    doc.addFileToVFS(font.file, base64);
    doc.addFont(font.file, font.family, "normal");
  }
}
