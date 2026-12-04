import { getStoredAuthUser, refreshNextAuthSession } from "@/features/auth/services/authService";
import type { UserRecipeSubmission } from "@/features/recipes/types/userRecipe";
import { getYouTubeThumbnail } from "@/shared/services/api/recipeVideo";
import { ApiRequestError, apiRequest } from "@/shared/services/api/httpClient";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { DeviceEventEmitter } from "react-native";

const STORAGE_KEY = "@asian_spices_user_recipes";

type BackendAccountRecipe = {
  id: string | number;
  title: string;
  slug?: string | null;
  short_description?: string | null;
  thumbnail_url?: string | null;
  youtube_url?: string | null;
  status?: string | null;
  created_at?: string | null;
};

type AccountRecipesResponse = {
  success?: boolean;
  items?: BackendAccountRecipe[];
  error?: string;
};

function mapBackendRecipe(row: BackendAccountRecipe): UserRecipeSubmission {
  const thumb =
    row.thumbnail_url?.trim() ||
    getYouTubeThumbnail(row.youtube_url) ||
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80";

  return {
    id: String(row.id),
    title: row.title?.trim() || "Untitled Recipe",
    slug: row.slug ?? undefined,
    shortDescription: row.short_description?.trim() || undefined,
    thumbnailUrl: thumb,
    youtubeUrl: row.youtube_url?.trim() || undefined,
    status: row.status?.trim() || "pending",
    createdAt: row.created_at || new Date().toISOString(),
  };
}

async function getStoredLocalRecipes(): Promise<UserRecipeSubmission[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as UserRecipeSubmission[];
  } catch {
    return [];
  }
}

async function saveStoredLocalRecipes(recipes: UserRecipeSubmission[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
  } catch (error) {
    console.error("Failed to save local user recipes:", error);
  }
}

export async function getUserSubmittedRecipes(): Promise<UserRecipeSubmission[]> {
  const authUser = await getStoredAuthUser();
  const customerId = authUser?.id;

  const headers: Record<string, string> = {};
  if (customerId) {
    headers["x-customer-id"] = customerId;
  }

  try {
    const url = customerId
      ? `/api/account/recipes?page=1&limit=50&customerId=${encodeURIComponent(customerId)}`
      : `/api/account/recipes?page=1&limit=50`;

    let response: AccountRecipesResponse;
    try {
      response = await apiRequest<AccountRecipesResponse>(url, { headers });
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        const refreshed = await refreshNextAuthSession();
        if (refreshed) {
          response = await apiRequest<AccountRecipesResponse>(url, { headers });
        } else {
          throw err;
        }
      } else {
        throw err;
      }
    }

    if (response.success && Array.isArray(response.items)) {
      const apiRecipes = response.items.map(mapBackendRecipe);

      // Merge with any offline recipes created locally that may not be on the server yet
      const local = await getStoredLocalRecipes();
      const apiIds = new Set(apiRecipes.map((r) => r.id));
      const merged = [
        ...apiRecipes,
        ...local.filter((r) => !apiIds.has(r.id)),
      ].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );

      await saveStoredLocalRecipes(merged);
      return merged;
    }
  } catch (error) {
    console.log("Could not fetch remote user recipes, using local storage:", error);
  }

  // Fallback to local storage
  const localRecipes = await getStoredLocalRecipes();
  return localRecipes.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export async function saveUserSubmittedRecipe(
  recipe: UserRecipeSubmission,
): Promise<void> {
  const current = await getStoredLocalRecipes();
  const filtered = current.filter((item) => item.id !== recipe.id);
  const updated = [recipe, ...filtered];
  await saveStoredLocalRecipes(updated);
  DeviceEventEmitter.emit("user_recipe_submitted", recipe);
}
