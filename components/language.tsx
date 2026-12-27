"use client";

import { createContext, useContext } from "react";
import type { Locale, Messages } from "@/lib/i18n";

export const Language = createContext<{ lang: Locale; t: Messages["common"] } | null>(null);
export const HomeMessages = createContext<Messages["home"] | null>(null);

export const useLanguage = () => useContext(Language)!;
export const useHome = () => useContext(HomeMessages)!;
