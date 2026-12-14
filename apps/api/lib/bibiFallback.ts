import { getProducts } from "@/lib/dbactions/products";
import { getRecipes } from "@/lib/dbactions/recipes";

const INTERNAL_OR_TECHNICAL_PATTERNS = [
  /^calling\s+[a-z0-9_.:-]+/i,
  /^calling\s+tools?:/i,
  /\bwith\s+input\s*:/i,
  /^(?:tool|action|action\s+input|thought|observation)\s*:/i,
  /\b(?:intermediateSteps|toolInput|toolName|tool_calls?|function_call)\b/i,
  /\bchatbot_[a-z0-9_]+\b/i,
  /\bSelect rows from a table in Postgres\b/i,
  /^\s*(?:SELECT|INSERT|UPDATE|DELETE)\b[\s\S]+\b(?:FROM|INTO|SET)\b/i,
  /\b(?:ECONNREFUSED|ENOTFOUND|ETIMEDOUT|ECONNRESET|AbortError|SyntaxError|TypeError|ReferenceError)\b/i,
  /\b(?:n8n|webhook|internal tool log|stack trace|pg_catalog)\b/i,
  /\n\s*at\s+\S+\s*\(/,
];

const BUSY_FALLBACK_PATTERNS = [
  /system is a bit busy right now/i,
  /try again in a little while/i,
  /unable to process your request at the moment/i,
];

const GREETING_PATTERN =
  /^(?:hi|hello|hey|good morning|good afternoon|good evening|salaam|salam|assalam\w*|namaste|hola|howdy)[!.?\s]*$/i;

const BROAD_PRODUCT_PROMPT_PATTERN =
  /^(?:i want )?(?:help )?(?:finding|find|looking for|search|show me|browse)\s+products?[!.?\s]*$/i;

const BROAD_RECIPE_PROMPT_PATTERN =
  /^(?:i want )?(?:help )?(?:finding|find|making|build(?:ing)?|shop(?:ping)? for)\s+(?:a\s+)?(?:recipe|recipes|dish|my dish)[!.?\s]*$/i;

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "i",
  "me",
  "my",
  "we",
  "you",
  "want",
  "need",
  "help",
  "find",
  "finding",
  "search",
  "looking",
  "look",
  "for",
  "show",
  "tell",
  "about",
  "give",
  "get",
  "buy",
  "order",
  "shop",
  "any",
  "some",
  "do",
  "have",
  "is",
  "are",
  "there",
  "what",
  "which",
  "with",
  "in",
  "on",
  "of",
  "to",
  "please",
  "pls",
  "can",
  "could",
  "would",
  "like",
  "product",
  "products",
  "item",
  "items",
  "recipe",
  "recipes",
  "dish",
  "dishes",
  "cook",
  "cooking",
  "make",
  "making",
  "price",
  "available",
]);

/** Returns true when a reply looks like an internal tool log, SQL query, JSON blob, or system error. */
export function isInternalOrTechnicalText(value: string): boolean {
  const normalized = value.trim();
  if (!normalized) return false;
  if (/^\s*[\[{][\s\S]*[\]}]\s*$/.test(normalized)) return true;
  return INTERNAL_OR_TECHNICAL_PATTERNS.some((pattern) => pattern.test(normalized));
}

/** Returns true when n8n returns its generic busy/fallback placeholder instead of an answer. */
export function isBusyFallbackReply(value: string): boolean {
  const normalized = value.trim();
  return BUSY_FALLBACK_PATTERNS.some((pattern) => pattern.test(normalized));
}

function extractSearchTerms(message: string): string {
  const words = message
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((word) => word && !STOP_WORDS.has(word));

  return words.join(" ").trim();
}

function formatPrice(value: unknown): string | null {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return `€${parsed.toFixed(2)}`;
}

function formatProductMatches(rows: Array<Record<string, unknown>>, query: string): string {
  const lines = rows.slice(0, 5).map((row) => {
    const name = typeof row.name === "string" ? row.name.trim() : "Product";
    const weight = typeof row.weight === "string" && row.weight.trim() ? ` (${row.weight.trim()})` : "";
    const price =
      formatPrice(row.min_offered_price) ??
      formatPrice(row.sale_price) ??
      formatPrice(row.base_price);
    return price ? `• ${name}${weight} — ${price}` : `• ${name}${weight}`;
  });

  return [
    `Here ${rows.length === 1 ? "is a product" : "are some products"} we carry for "${query}":`,
    "",
    ...lines,
    "",
    `You can search for "${query}" in the Shop or Categories tab to view full details and add items to your cart.`,
  ].join("\n");
}

function formatRecipeMatches(rows: Array<Record<string, unknown>>, query: string): string {
  const lines = rows.slice(0, 4).map((row) => {
    const title = typeof row.title === "string" ? row.title.trim() : "Recipe";
    const summary =
      typeof row.short_description === "string" && row.short_description.trim()
        ? ` — ${row.short_description.trim()}`
        : "";
    return `• ${title}${summary}`;
  });

  return [
    `Here ${rows.length === 1 ? "is a recipe idea" : "are some recipes"} for "${query}":`,
    "",
    ...lines,
    "",
    `Open the Recipes section to view full ingredients, cooking steps, and videos.`,
  ].join("\n");
}

export const FRIENDLY_CHAT_UNAVAILABLE_REPLY =
  "Sorry, I couldn't process your request right now. Please try asking about a spice, product, or recipe, or try again in a moment.";

/** Generates a safe, customer-facing response from the store catalog when n8n returns a tool trace or error. */
export async function generateCatalogFallbackReply(
  message: string,
  rawOutput?: string | null,
): Promise<string> {
  const trimmed = message.trim();

  if (GREETING_PATTERN.test(trimmed)) {
    return "Hi there! I'm Bibi from Asian Spices. Ask me about spices, rice, dal, sauces, or recipes you'd like to cook today!";
  }

  if (BROAD_PRODUCT_PROMPT_PATTERN.test(trimmed)) {
    return "What kind of products or ingredients are you looking for today? (For example: spices, rice, sauces, or dal?)";
  }

  if (BROAD_RECIPE_PROMPT_PATTERN.test(trimmed)) {
    return "What kind of dish or ingredients would you like to cook with today? (For example: chicken curry, biryani, paneer, or dal?)";
  }

  const query = extractSearchTerms(trimmed);
  const rawLower = (rawOutput ?? "").toLowerCase();
  const msgLower = trimmed.toLowerCase();
  const prefersRecipe =
    /\b(?:recipe|recipes|cook|cooking|dish|make|prepare)\b/.test(msgLower) ||
    rawLower.includes("recipe");

  if (query.length >= 2) {
    try {
      if (prefersRecipe) {
        const recipes = await getRecipes({ search: query });
        if (recipes.items.length > 0) {
          return formatRecipeMatches(recipes.items, query);
        }
      }

      const products = await getProducts({ search: query, limit: 5 });
      if (products.length > 0) {
        return formatProductMatches(products, query);
      }

      if (!prefersRecipe) {
        const recipes = await getRecipes({ search: query });
        if (recipes.items.length > 0) {
          return formatRecipeMatches(recipes.items, query);
        }
      }

      return `I couldn't find any products or recipes matching "${query}" right now. Try a different ingredient or spice name (like basmati rice, garam masala, or turmeric), or browse the Categories tab.`;
    } catch {
      return FRIENDLY_CHAT_UNAVAILABLE_REPLY;
    }
  }

  return FRIENDLY_CHAT_UNAVAILABLE_REPLY;
}
