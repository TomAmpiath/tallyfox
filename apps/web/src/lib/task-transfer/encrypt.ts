import {
  decryptEnvelope,
  parseEnvelope,
  sealTaskTransferEnvelope,
  TASK_TRANSFER_ENVELOPE_FORMAT,
  TASK_TRANSFER_ENVELOPE_VERSION,
  type TaskTransferEnvelope,
} from "@/lib/crypto/envelope";
import type { TaskTransferDocument } from "./types";

/**
 * Seal the bare { project, tasks } document — exactly what the plain export
 * serializes — as an encrypted wrapper and return the file text. The
 * passphrase is used for this call only; it is never stored, logged, or
 * written into the file name.
 */
export async function sealTaskTransferDocument(
  document: TaskTransferDocument,
  passphrase: string,
): Promise<string> {
  return sealTaskTransferEnvelope(document, passphrase);
}

/**
 * Detect an encrypted task transfer by the presence of its `format`
 * identifier. Detection reads the header only; the payload stays sealed.
 * A non-JSON file or a JSON value without the identifier is not a wrapper.
 */
export function isTaskTransferEnvelope(text: string): boolean {
  try {
    const value: unknown = JSON.parse(text);
    return (
      typeof value === "object" &&
      value !== null &&
      !Array.isArray(value) &&
      ((value as Record<string, unknown>).format ===
        TASK_TRANSFER_ENVELOPE_FORMAT ||
        (value as Record<string, unknown>).format === "nanoboard-task-transfer")
    );
  } catch {
    return false;
  }
}

/**
 * Validate an encrypted wrapper without decrypting: header structure, the
 * encryption block, and the payload's presence — then the version gate. A
 * wrapper from a newer app is rejected with the update-the-app message
 * before any passphrase is asked for. Throws an Error with an English
 * diagnostic; the UI surfaces it at the boundary.
 */
export function readTaskTransferEnvelope(text: string): TaskTransferEnvelope {
  const envelope = parseEnvelope(text);
  if (
    envelope.format !== TASK_TRANSFER_ENVELOPE_FORMAT &&
    envelope.format !== "nanoboard-task-transfer"
  ) {
    throw new Error(
      "This doesn't look like an encrypted task transfer — the format identifier is wrong.",
    );
  }
  if (envelope.version > TASK_TRANSFER_ENVELOPE_VERSION) {
    throw new Error(
      "This task transfer was created by a newer version of tallyfox — update the app first.",
    );
  }
  if (envelope.version !== TASK_TRANSFER_ENVELOPE_VERSION) {
    // No older encrypted wrapper ever shipped — a lower number is not an
    // "old format", it's a corrupt or hand-made file.
    throw new Error(
      "This encrypted task transfer uses an unsupported format version.",
    );
  }
  return envelope;
}

/**
 * Thrown when decryption of a transfer payload fails authentication — wrong
 * passphrase, or a bit-flipped/truncated file. The UI must not tell the
 * causes apart: it shows one ambiguous message and allows unlimited
 * in-place retry. The message is an internal English diagnostic; the UI
 * translates at the boundary.
 */
export class TaskTransferDecryptError extends Error {
  constructor() {
    super("Wrong passphrase, or the file is damaged or incomplete.");
    this.name = "TaskTransferDecryptError";
  }
}

/**
 * Open an encrypted wrapper with the passphrase and return the bare
 * document as file text, ready for the existing parse → plan → preview →
 * import pipeline. Any authentication failure — wrong passphrase, tampered
 * or truncated ciphertext, a corrupt payload encoding — surfaces as
 * {@link TaskTransferDecryptError} (one ambiguous error, never
 * distinguishable). Either way, no import has happened at that point. The
 * returned text is freshly serialized and carries nothing but the bare
 * document.
 */
export async function openTaskTransferDocument(
  text: string,
  passphrase: string,
): Promise<string> {
  const envelope = readTaskTransferEnvelope(text);
  let payload: unknown;
  try {
    payload = await decryptEnvelope(envelope, passphrase);
  } catch {
    throw new TaskTransferDecryptError();
  }
  return JSON.stringify(payload);
}
