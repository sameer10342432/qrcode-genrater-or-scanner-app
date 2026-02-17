import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import sharp from "sharp";
import jsQR from "jsqr";

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/scan-image", async (req: Request, res: Response) => {
    try {
      const { imageBase64 } = req.body;

      if (!imageBase64) {
        return res.status(400).json({ error: "No image data provided" });
      }

      const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");
      const imageBuffer = Buffer.from(base64Data, "base64");

      const { data, info } = await sharp(imageBuffer)
        .resize(1024, 1024, { fit: "inside", withoutEnlargement: true })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      const imageData = new Uint8ClampedArray(data.buffer);
      const code = jsQR(imageData, info.width, info.height);

      if (code) {
        return res.json({ success: true, data: code.data });
      } else {
        return res.json({ success: false, error: "No QR code found in image" });
      }
    } catch (error: any) {
      console.error("Image scan error:", error);
      return res
        .status(500)
        .json({ error: "Failed to process image", details: error.message });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
