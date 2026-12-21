// Stable domain boundary. The pure payment policy remains the single source
// of truth and is re-exported here so handlers can depend on the Payments
// domain without duplicating or relocating the existing contract.
export * from "../payment-policy.js";
