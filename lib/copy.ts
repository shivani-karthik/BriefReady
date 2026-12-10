export const EDITED_LABEL = "Edited by you - not confirmed by the client";

// Returns false if copying fails, so the screen can offer manual copying.
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}