export function verifyQRPayload(
  payload: string,
  seed: string,
  ticketId: string,
  allowedWindowDrift = 1
): { valid: boolean; windowDrift: number } {
  void payload;
  void seed;
  void ticketId;
  void allowedWindowDrift;
  throw new Error('Not implemented');
}
