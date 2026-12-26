import "server-only";
import { SEED } from "../seed";
import { deriveState } from "../rules";
import type { AppState } from "../types";
/** The visitor's records, or the seed when the sandbox is new. */
export async function getState(): Promise<AppState> { return deriveState(SEED); }
