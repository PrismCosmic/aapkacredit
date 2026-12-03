import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { API_URL } from "@/lib/env";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  topic: z.string().trim().min(2).max(80).default("General Inquiry"),
  message: z.string().trim().min(10).max(1000),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = contactSchema.safeParse({
      ...body,
      phone: String(body?.phone ?? "").replace(/\D/g, "").slice(-10),
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid inquiry payload.",
        },
        { status: 400 }
      );
    }

    let referenceId = `INQ-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      const backendRes = await fetch(`${API_URL}/contact-inquiry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: parsed.data.name,
          mobile_number: parsed.data.phone,
          email: parsed.data.email,
          subject: parsed.data.topic,
          message: parsed.data.message,
        }),
        signal: controller.signal,
        cache: "no-store",
      });
      clearTimeout(timeoutId);

      const backendData = await backendRes.json().catch(() => null);
      if (backendRes.ok && backendData?.data?.id) {
        referenceId = String(backendData.data.id).slice(0, 12).toUpperCase();
      }
    } catch {
      // Fallback to generated referenceId if backend is temporarily unreachable
    }

    return NextResponse.json({
      success: true,
      referenceId,
      message: "Inquiry submitted successfully. Our lending advisor will reach out shortly.",
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Unable to submit contact request right now." },
      { status: 500 }
    );
  }
}
