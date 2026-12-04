"use client";

import { getDeviceHeaders } from "./device";

export interface AuditLogPayload {
  action: string;
  module?: string;
  stepName?: string;
  entityId?: string;
  details?: string;
  metadata?: Record<string, unknown>;
}

export async function logClientAudit(payload: AuditLogPayload): Promise<boolean> {
  if (typeof window === "undefined") return false;

  try {
    const deviceHeaders = getDeviceHeaders();
    const res = await fetch("/api/portal/audit/log", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...deviceHeaders,
      },
      body: JSON.stringify({
        action: payload.action,
        module: payload.module || "LOAN_PORTAL",
        step_name: payload.stepName,
        entity_id: payload.entityId,
        details: payload.details,
        metadata: payload.metadata,
      }),
    });

    return res.ok;
  } catch {
    // Non-blocking telemetry
    return false;
  }
}
