// Messages thrown by app/actions.ts and the database functions that are safe to show to users.
// Anything else is logged on the server and shown as a generic error.
export const USER_ERRORS = [
  "Only active collectors can check in.",
  "This schedule is not open for check-in.",
  "This floor collection has already been checked in.",
  "This check-in can no longer be undone.",
  "This collection is not marked as collected.",
  "Choose a valid collection date.",
  "Collection date cannot be in the past.",
  "Choose a valid collection time.",
  "Collection end time must follow the start time.",
  "Choose an active floor.",
  "Only scheduled collections can be changed.",
  "Only scheduled collections can be cancelled.",
  "Enter a message to send.",
  "Choose all residents or selected floors.",
  "Choose at least one floor.",
  "No active residents with phone numbers match that audience.",
  "Reminder lead time must be between 1 and 10080 minutes.",
  "Messages must be 1000 characters or fewer.",
  "Resolution notes are too long.",
  "Schedule notes are too long.",
  "Enter a name.",
  "Names must be 100 characters or fewer.",
  "Enter a Malaysian mobile number, like 012-345 6789.",
  "Residents need a mobile number.",
  "This phone number is already registered.",
  "This person is no longer listed.",
  "Type a reply first.",
  "Replies must be 160 characters or fewer.",
  "Too many tries. Wait a minute and try again.",
  "The demo is full for today.",
] as const;

export type UserError = (typeof USER_ERRORS)[number] | "GENERIC";

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: UserError };

export function toUserError(error: unknown): UserError {
  const message = error instanceof Error ? error.message : "";
  return (USER_ERRORS as readonly string[]).includes(message) ? (message as UserError) : "GENERIC";
}
