import dotenv from "dotenv";
dotenv.config();

import express from "express";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

interface IncomingMessage {
  role: "user" | "model";
  text: string;
  imageData?: {
    base64: string;
    mimeType: string;
  };
}

const app = express();
const PORT = 3000;

// Set up large JSON body sizes so users can upload high-res images
app.use(express.json({ limit: "20mb" }));

// Initialize the Google GenAI SDK client on the server side
// Use User-Agent header for telemetry as instructed
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not defined.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// API Endpoint to handle AI Chatbot interactions (Streaming via SSE)
app.post("/api/chat", async (req: express.Request, res: express.Response): Promise<void> => {
  try {
    const { messages, systemInstruction } = req.body as {
      messages: IncomingMessage[];
      systemInstruction?: string;
    };

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: "Missing or invalid 'messages' array in request body." });
      return;
    }

    const ai = getGeminiClient();

    // Map client messages to `@google/genai` Content structure
    // Optimization: only include image data for the current active query (the last message)
    // to avoid sending extremely large base64 payloads repeatedly in history.
    const contents = messages.map((msg, idx) => {
      const parts: any[] = [];
      const isLastMessage = idx === messages.length - 1;

      if (isLastMessage && msg.imageData && msg.imageData.base64) {
        const base64Data = msg.imageData.base64.includes(",")
          ? msg.imageData.base64.split(",")[1]
          : msg.imageData.base64;

        parts.push({
          inlineData: {
            data: base64Data,
            mimeType: msg.imageData.mimeType,
          },
        });
      }

      parts.push({
        text: msg.text || " ",
      });

      return {
        role: msg.role === "user" ? "user" : "model",
        parts,
      };
    });

    // Set headers for Server-Sent Events (SSE)
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    let stream;
    let usedModel = "gemini-3.5-flash";

    try {
      stream = await ai.models.generateContentStream({
        model: "gemini-3.5-flash",
        contents,
        config: {
          systemInstruction: systemInstruction || "You are a helpful assistant.",
        },
      });
    } catch (apiError: any) {
      const errorStr = String(apiError.message || apiError);
      const isUnavailable = errorStr.includes("503") || 
                            errorStr.toLowerCase().includes("unavailable") || 
                            errorStr.toLowerCase().includes("high demand") ||
                            errorStr.toLowerCase().includes("overloaded");

      if (isUnavailable) {
        console.warn("gemini-3.5-flash high demand. Attempting fallback stream with gemini-3.1-flash-lite...");
        usedModel = "gemini-3.1-flash-lite";
        try {
          stream = await ai.models.generateContentStream({
            model: "gemini-3.1-flash-lite",
            contents,
            config: {
              systemInstruction: systemInstruction || "You are a helpful assistant.",
            },
          });
        } catch (fallbackError: any) {
          console.error("Fallback stream failed:", fallbackError);
          res.write(`data: ${JSON.stringify({ error: apiError.message || "Primary model and fallback are busy. Please try again." })}\n\n`);
          res.end();
          return;
        }
      } else {
        res.write(`data: ${JSON.stringify({ error: apiError.message || "Model error occurred." })}\n\n`);
        res.end();
        return;
      }
    }

    // Stream the content chunks back to the client
    try {
      for await (const chunk of stream) {
        const textChunk = chunk.text || "";
        res.write(`data: ${JSON.stringify({ text: textChunk, model: usedModel })}\n\n`);
      }
    } catch (streamIterError: any) {
      console.error("Error during active stream iteration:", streamIterError);
      res.write(`data: ${JSON.stringify({ error: "Stream interrupted." })}\n\n`);
    }

    res.end();
  } catch (error: any) {
    console.error("Error inside /api/chat endpoint:", error);
    // If headers haven't been sent yet, send a JSON error
    if (!res.headersSent) {
      res.status(500).json({
        error: error.message || "An error occurred during communication with Gemini.",
      });
    } else {
      res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
      res.end();
    }
  }
});

// Setup dev and production environments for Vite
async function initServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode with Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in production mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

initServer().catch((err) => {
  console.error("Failed to start server:", err);
});
