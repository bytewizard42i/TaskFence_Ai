import { z } from "zod";
import {
  TASKFENCE_SCHEMA_VERSION,
  isoTimestampSchema,
  nonNegativeIntegerStringSchema,
} from "../schema";

export const ledgerReservationStatusSchema = z.enum([
  "reserved",
  "settled",
  "released",
]);
export type LedgerReservationStatus = z.infer<
  typeof ledgerReservationStatusSchema
>;

/**
 * Money remains a base-10 integer string at the TypeScript boundary. JavaScript
 * converts it to BigInt only while enforcing arithmetic, which avoids floating
 * point money bugs and SQLite's signed 64-bit INTEGER ceiling.
 */
export const ledgerReservationSchema = z.object({
  schemaVersion: z.literal(TASKFENCE_SCHEMA_VERSION),
  reservationId: z.string().trim().min(1).max(180),
  fenceId: z.string().trim().min(1).max(120),
  actionId: z.string().trim().min(1).max(120),
  idempotencyKey: z.string().trim().min(12).max(240),
  contextNonce: z.string().trim().min(12).max(240),
  requestedAmountMinorUnits: nonNegativeIntegerStringSchema,
  settledAmountMinorUnits: nonNegativeIntegerStringSchema.optional(),
  reservedActionCount: z.literal(1),
  status: ledgerReservationStatusSchema,
  reservedAt: isoTimestampSchema,
  finalizedAt: isoTimestampSchema.optional(),
  finalizationReason: z.string().trim().min(1).max(500).optional(),
});
export type LedgerReservation = z.infer<typeof ledgerReservationSchema>;

export const ledgerReservationDenialReasonCodeSchema = z.enum([
  "DENY_LEDGER_FENCE_NOT_FOUND",
  "DENY_LEDGER_FENCE_NOT_ACTIVE",
  "DENY_LEDGER_FENCE_EXPIRED",
  "DENY_LEDGER_AMOUNT_CAPACITY",
  "DENY_LEDGER_ACTION_CAPACITY",
  "DENY_CONTEXT_NONCE_REPLAY",
  "DENY_LEDGER_INVALID_INPUT",
]);
export type LedgerReservationDenialReasonCode = z.infer<
  typeof ledgerReservationDenialReasonCodeSchema
>;

export const ledgerReservationResultSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("reserved"),
    reservation: ledgerReservationSchema,
  }),
  z.object({
    kind: z.literal("duplicate"),
    reservation: ledgerReservationSchema,
  }),
  z.object({
    kind: z.literal("denied"),
    reasonCode: ledgerReservationDenialReasonCodeSchema,
    humanReason: z.string().trim().min(1).max(1_000),
  }),
]);
export type LedgerReservationResult = z.infer<
  typeof ledgerReservationResultSchema
>;

export const ledgerReconciliationCommandSchema = z
  .object({
    reservationId: z.string().trim().min(1).max(180),
    disposition: z.enum(["settle", "release"]),
    settledAmountMinorUnits: nonNegativeIntegerStringSchema.optional(),
    reason: z.string().trim().min(1).max(500),
  })
  .superRefine((reconciliationCommand, refinementContext) => {
    if (
      reconciliationCommand.disposition === "release" &&
      reconciliationCommand.settledAmountMinorUnits !== undefined
    ) {
      refinementContext.addIssue({
        code: "custom",
        path: ["settledAmountMinorUnits"],
        message: "A released reservation cannot report settled spend.",
      });
    }
  });
export type LedgerReconciliationCommand = z.infer<
  typeof ledgerReconciliationCommandSchema
>;

export const ledgerEventTypeSchema = z.enum([
  "fence-registered",
  "fence-transitioned",
  "reservation-created",
  "reservation-settled",
  "reservation-released",
]);
export type LedgerEventType = z.infer<typeof ledgerEventTypeSchema>;

/**
 * Events contain normalized metering and lifecycle evidence only. Raw prompts,
 * credentials, provider output, and secrets never belong in this record.
 */
export const ledgerEventSchema = z.object({
  sequenceNumber: z.number().int().positive(),
  eventId: z.string().trim().min(1).max(180),
  fenceId: z.string().trim().min(1).max(120),
  reservationId: z.string().trim().min(1).max(180).optional(),
  eventType: ledgerEventTypeSchema,
  occurredAt: isoTimestampSchema,
  evidence: z.record(z.string(), z.string()).default({}),
});
export type LedgerEvent = z.infer<typeof ledgerEventSchema>;

export const fenceMeterSnapshotSchema = z.object({
  fenceId: z.string().trim().min(1).max(120),
  status: z.enum([
    "draft",
    "active",
    "suspended",
    "revoked",
    "expired",
    "exhausted",
  ]),
  cumulativeSpentMinorUnits: nonNegativeIntegerStringSchema,
  cumulativeReservedMinorUnits: nonNegativeIntegerStringSchema,
  settledActionCount: z.number().int().nonnegative(),
  reservedActionCount: z.number().int().nonnegative(),
});
export type FenceMeterSnapshot = z.infer<typeof fenceMeterSnapshotSchema>;
