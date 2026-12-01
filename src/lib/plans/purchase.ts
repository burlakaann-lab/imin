import { supabaseConfigured } from "@/lib/auth/mode";

/**
 * Чи можна зараз купити Premium. У живому режимі за замовчуванням ні: поки справжні гроші не беремо,
 * Premium дається лише акцією для перших людей. PREMIUM_PURCHASE=true відкриває покупку.
 * У мок-режимі (розробка й тести) покупка завжди відкрита.
 */
export const premiumPurchaseEnabled = () =>
  !supabaseConfigured || process.env.PREMIUM_PURCHASE === "true";
