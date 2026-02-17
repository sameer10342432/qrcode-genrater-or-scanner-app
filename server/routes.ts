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
        return res.json({
          success: false,
          error: "No QR code found in image",
        });
      }
    } catch (error: any) {
      console.error("Image scan error:", error);
      return res
        .status(500)
        .json({ error: "Failed to process image", details: error.message });
    }
  });

  app.get(
    "/api/product/:barcode",
    async (req: Request, res: Response) => {
      try {
        const { barcode } = req.params;

        if (!barcode || !/^\d{8,14}$/.test(barcode)) {
          return res.status(400).json({ error: "Invalid barcode format" });
        }

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);

        try {
          const response = await fetch(
            `https://api.upcitemdb.com/prod/trial/lookup?upc=${barcode}`,
            {
              headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
              },
              signal: controller.signal,
            }
          );

          clearTimeout(timeout);

          if (!response.ok) {
            if (response.status === 429) {
              return res.json({
                found: false,
                barcode,
                error: "Rate limit reached. Try again later.",
              });
            }
            return res.json({ found: false, barcode });
          }

          const data = await response.json();

          if (
            !data.items ||
            data.items.length === 0 ||
            data.code === "INVALID"
          ) {
            return res.json({ found: false, barcode });
          }

          const item = data.items[0];

          const stores: {
            name: string;
            price: string;
            link: string;
            currency: string;
          }[] = [];
          if (item.offers && Array.isArray(item.offers)) {
            for (const offer of item.offers.slice(0, 8)) {
              if (offer.merchant && offer.link) {
                stores.push({
                  name: offer.merchant,
                  price: offer.price
                    ? `${offer.currency || "$"}${offer.price}`
                    : "",
                  link: offer.link,
                  currency: offer.currency || "USD",
                });
              }
            }
          }

          const images: string[] = [];
          if (item.images && Array.isArray(item.images)) {
            images.push(...item.images.slice(0, 5));
          }

          const product = {
            title: item.title || "Unknown Product",
            brand: item.brand || "",
            category: item.category || "",
            description: item.description || "",
            images,
            stores,
            barcode,
          };

          return res.json({ found: true, product });
        } catch (fetchErr: any) {
          clearTimeout(timeout);
          if (fetchErr.name === "AbortError") {
            return res.json({
              found: false,
              barcode,
              error: "Request timed out",
            });
          }
          throw fetchErr;
        }
      } catch (error: any) {
        console.error("Product lookup error:", error);
        return res.status(500).json({
          error: "Failed to lookup product",
          details: error.message,
        });
      }
    }
  );

  const httpServer = createServer(app);

  return httpServer;
}
