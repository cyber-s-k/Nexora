import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-error";
import { getAIStatus } from "@/lib/ai-provider";
import fs from "fs/promises";
import path from "path";
import { z } from "zod";

const apiKeySchema = z.object({
  geminiApiKey: z.string().trim().min(10, "Введите корректный ключ API"),
});

export async function POST(req: Request) {
  try {
    await requireAuth();
    const body = await req.json();
    const { geminiApiKey } = apiKeySchema.parse(body);

    // Update in-memory process.env immediately so no restart is required
    process.env.GEMINI_API_KEY = geminiApiKey;

    // Also persist to .env.local if running locally
    try {
      const envPath = path.join(process.cwd(), ".env.local");
      let content = "";
      try {
        content = await fs.readFile(envPath, "utf-8");
      } catch {
        content = "";
      }

      if (/^GEMINI_API_KEY=/m.test(content)) {
        content = content.replace(
          /^GEMINI_API_KEY=.*$/m,
          `GEMINI_API_KEY="${geminiApiKey}"`
        );
      } else {
        content += `\nGEMINI_API_KEY="${geminiApiKey}"\n`;
      }
      await fs.writeFile(envPath, content, "utf-8");
    } catch {
      // Ignore fs write error on read-only serverless environments
    }

    return NextResponse.json({
      ok: true,
      aiStatus: getAIStatus(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
