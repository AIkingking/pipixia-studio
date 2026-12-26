import type { Locale } from "../config";
import en, { type Dictionary } from "./en";
import ms from "./ms";
import th from "./th";
import vi from "./vi";
import zh from "./zh";

// All dictionaries are small, so they are bundled statically and shared by server and client code.
export const dictionaries: Record<Locale, Dictionary> = { zh, en, vi, th, ms };
export type { Dictionary };
