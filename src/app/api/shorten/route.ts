import { nanoid } from "nanoid";
import { prisma } from "@/lib/prisma";

const EXPIRY_DAYS = 101;

function getBaseUrl(request: Request) {
  return process.env.NEXT_PUBLIC_BASE_URL ?? new URL(request.url).origin;
}

async function verifyTurnstile(token: string, ip?: string | null) {
  if (process.env.NODE_ENV !== "production") {
    return true;
  }

  const secretKey = process.env.TURNSTILE_SECRET_KEY;

  if (!secretKey) {
    return false;
  }

  if (!token) {
    return false;
  }

  const formData = new FormData();
  formData.set("secret", secretKey);
  formData.set("response", token);

  if (ip) {
    formData.set("remoteip", ip);
  }

  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: formData,
  });

  const data = (await response.json()) as { success?: boolean };
  return Boolean(data.success);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      url?: string;
      turnstileToken?: string;
    };

    const rawUrl = body.url?.trim();
    if (!rawUrl) {
      return Response.json({ error: "URL is required" }, { status: 400 });
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(rawUrl);
    } catch {
      return Response.json({ error: "Enter a valid URL" }, { status: 400 });
    }

    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      return Response.json({ error: "Only http and https URLs are allowed" }, { status: 400 });
    }

    const tokenValid = await verifyTurnstile(body.turnstileToken ?? "", request.headers.get("x-forwarded-for"));
    if (!tokenValid) {
      return Response.json({ error: "Turnstile verification failed" }, { status: 400 });
    }

    const now = new Date();
    const expiresAt = new Date(now);
    expiresAt.setDate(expiresAt.getDate() + EXPIRY_DAYS);

    let shortCode = "";

    for (let attempt = 0; attempt < 5; attempt += 1) {
      shortCode = nanoid(8);

      try {
        await prisma.link.create({
          data: {
            code: shortCode,
            url: parsedUrl.toString(),
            expiresAt,
          },
        });
        break;
      } catch (error) {
        if (attempt === 4) {
          throw error;
        }
      }
    }

    return Response.json({
      shortUrl: `${getBaseUrl(request)}/${shortCode}`,
    });
  } catch {
    return Response.json({ error: "Failed to shorten URL" }, { status: 500 });
  }
}
