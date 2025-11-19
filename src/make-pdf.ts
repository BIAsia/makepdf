import { getSelectedFinderItems, showToast, Toast } from "@raycast/api";
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import os from 'os';

export default async function main() {
  // Check dependencies
  try {
    require('pdf-lib');
    require('sharp');
  } catch (error) {
    await showToast({
      style: Toast.Style.Failure,
      title: "Missing Dependencies",
      message: "Run: npm install pdf-lib sharp",
    });
    return;
  }

  // Get selected images from Finder
  const files = await getSelectedFinderItems();
  if (files.length === 0) {
    await showToast({
      style: Toast.Style.Failure,
      title: "No Images Selected",
      message: "Please select image files in Finder first.",
    });
    return;
  }

  await showToast({
    style: Toast.Style.Animated,
    title: "Processing Images...",
  });

  // Create PDF
  const pdfDoc = await PDFDocument.create();

  for (const file of files) {
    const imageBuffer = fs.readFileSync(file.path);

    // Compress image
    const compressed = await sharp(imageBuffer)
      .resize({ width: 800, withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toBuffer();

    // Embed as JPEG
    const image = await pdfDoc.embedJpg(compressed);
    const page = pdfDoc.addPage();
    const { width, height } = image.scale(0.75);
    page.drawImage(image, {
      x: (page.getWidth() - width) / 2,
      y: (page.getHeight() - height) / 2,
      width,
      height,
    });
  }

  // Save PDF with compression
  const pdfBytes = await pdfDoc.save();
  const outputPath = path.join(os.homedir(), 'Desktop', `combined-${Date.now()}.pdf`);
  fs.writeFileSync(outputPath, pdfBytes);

  await showToast({
    style: Toast.Style.Success,
    title: "PDF Created",
    message: `Saved to Desktop as combined-${Date.now()}.pdf`,
  });
}
