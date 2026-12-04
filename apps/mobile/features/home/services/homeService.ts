import homeJson from "@/features/home/data/home.json";
import { API_BASE } from "@/shared/services/api/apiBase";
import { apiRequest } from "@/shared/services/api/httpClient";
import { setProductMetaFromApiRow } from "@/shared/services/api/productMetaCache";
import {
    extractYouTubeVideoId,
    formatCompactCount,
    formatVideoClock,
    getYouTubeStatsMap,
    getYouTubeThumbnail,
} from "@/shared/services/api/recipeVideo";
import { enrichProductsWithRatings } from "@/features/categories/services/categoryService";
import { resolveProductPricing } from "@/features/products/services/productPricing";
import { enrichRecipesWithRatings } from "@/features/recipes/services/recipeService";
import { ensureTaxRulesLoaded } from "@/shared/services/tax/taxService";
import type { HomeData } from "@/features/home/types/home";

const PRODUCT_IMAGE_FALLBACK =
  "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80";

function resolveProductImage(image?: string | null) {
  const trimmed = image?.trim();
  if (!trimmed) return PRODUCT_IMAGE_FALLBACK;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const path = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${API_BASE}${path}`;
}

type ApiCategoryItem = {
  id: string;
  name: string;
  slug: string;
};

type CategoriesResponse = {
  categories?: ApiCategoryItem[];
};

type ApiRecipeItem = {
  id: string;
  title: string;
  slug?: string | null;
  short_description?: string | null;
  thumbnail_url?: string | null;
  youtube_url?: string | null;
  preparation_time?: number | null;
  cooking_time?: number | null;
  servings?: number | null;
  difficulty?: string | null;
  category_name?: string | null;
};

type RecipesResponse = {
  success: boolean;
  items: ApiRecipeItem[];
};

type ApiProductItem = {
  id: string;
  category_id?: string | null;
  name?: string | null;
  image?: string | null;
  description?: string | null;
  base_price?: string | number | null;
  sale_price?: string | number | null;
  min_offered_price?: string | number | null;
  discount_type?: string | null;
  discount_value?: string | number | null;
  brand_id?: string | null;
  quantity?: number | null;
  rank?: number | null;
  rating?: string | number | null;
  review_count?: number | string | null;
  reviewCount?: number | string | null;
};

function resolveProductStats(item: ApiProductItem) {
  const rawReviewCount = Number(item.review_count ?? item.reviewCount ?? 0);
  const rawRating = Number(item.rating ?? 0);
  const reviewCount =
    Number.isFinite(rawReviewCount) && rawReviewCount > 0 ? rawReviewCount : 0;
  const rating =
    reviewCount > 0 && Number.isFinite(rawRating) ? rawRating : 0;
  return { rating, reviewCount };
}

type ProductsResponse = {
  data?: ApiProductItem[];
};

const apiSpecialDiscountCache = new Map<string, ApiProductItem>();

export function getCachedApiSpecialDiscountProduct(id: string): ApiProductItem | null {
  return apiSpecialDiscountCache.get(id) ?? null;
}

function formatReelDuration(minutes?: number | null) {
  if (!minutes || minutes <= 0) return "";
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs <= 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

function formatRecipeCardTime(minutes?: number | null) {
  if (!minutes || minutes <= 0) return "";
  if (minutes < 60) return `${minutes}min`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

function mapRecipeToHomeReel(
  recipe: ApiRecipeItem,
  index: number,
  stats?: { likes: number; views: number; durationSeconds?: number },
): HomeData["reels"][number] {
  const totalMinutes = (recipe.preparation_time ?? 0) + (recipe.cooking_time ?? 0);
  const videoDuration = formatVideoClock(stats?.durationSeconds ?? 0);

  return {
    id: String(recipe.id),
    title: recipe.title || `Recipe ${index + 1}`,
    chefName: recipe.category_name || "Asian Spices",
    chefAvatar: `https://i.pravatar.cc/100?img=${(index % 50) + 10}`,
    thumbnail: recipe.thumbnail_url || getYouTubeThumbnail(recipe.youtube_url),
    duration: videoDuration || formatReelDuration(totalMinutes),
    views: formatCompactCount(stats?.views ?? 0),
    likes: formatCompactCount(stats?.likes ?? 0),
  };
}

function mapRecipeToHomeCard(
  recipe: ApiRecipeItem,
  index: number,
): HomeData["featuredRecipes"][number] {
  const totalMinutes = (recipe.preparation_time ?? 0) + (recipe.cooking_time ?? 0);

  return {
    id: String(recipe.id),
    slug: recipe.slug ?? undefined,
    title: recipe.title || `Recipe ${index + 1}`,
    description: recipe.short_description?.trim() || "",
    image:
      recipe.thumbnail_url ||
      getYouTubeThumbnail(recipe.youtube_url) ||
      "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80",
    time: formatRecipeCardTime(totalMinutes) || undefined,
    difficulty: recipe.difficulty?.trim() || undefined,
    rating: 0,
    reviews: 0,
    servings:
      recipe.servings != null && Number.isFinite(Number(recipe.servings)) && Number(recipe.servings) > 0
        ? Number(recipe.servings)
        : undefined,
    price: 0,
  };
}

async function fetchFeaturedRecipeItems(): Promise<ApiRecipeItem[]> {
  const featured = await apiRequest<RecipesResponse>("/api/recipes?featured=true&limit=6");
  if ((featured.items ?? []).length > 0) {
    return featured.items;
  }

  const latest = await apiRequest<RecipesResponse>("/api/recipes?limit=6");
  return latest.items ?? [];
}

function mapApiDiscountProduct(
  item: ApiProductItem,
  _fallbackProduct: HomeData["specialDiscounts"][number] | undefined,
  index: number,
): HomeData["specialDiscounts"][number] {
  const pricing = resolveProductPricing(item);
  const stats = resolveProductStats(item);

  return {
    id: String(item.id),
    name: item.name || `Discounted Product ${index + 1}`,
    image: resolveProductImage(item.image),
    rating: stats.rating,
    reviewCount: stats.reviewCount,
    price: pricing.price,
    originalPrice: pricing.originalPrice,
    discount: pricing.discount,
    discountType: pricing.discountType,
  };
}

function mapApiTopProduct(
  item: ApiProductItem,
  fallbackProduct: HomeData["topProducts"][number] | undefined,
  index: number,
): HomeData["topProducts"][number] {
  const pricing = resolveProductPricing(item);
  const stats = resolveProductStats(item);

  return {
    id: String(item.id),
    name: item.name || `Top Product ${index + 1}`,
    image: resolveProductImage(item.image),
    rating: stats.rating,
    reviewCount: stats.reviewCount,
    price: pricing.price,
    discount:
      pricing.discountType === "percentage" && pricing.discount && pricing.discount > 0
        ? pricing.discount
        : undefined,
  };
}

async function enrichWithRatings<T extends { id: string; rating: number; reviewCount: number }>(
  products: T[],
): Promise<T[]> {
  return enrichProductsWithRatings(products);
}

function mapApiHerbalProduct(
  item: ApiProductItem,
  fallbackProduct: HomeData["herbalProducts"][number] | undefined,
  index: number,
): HomeData["herbalProducts"][number] {
  const pricing = resolveProductPricing(item);
  const stats = resolveProductStats(item);

  return {
    id: String(item.id),
    name: item.name || fallbackProduct?.name || `Herbal Product ${index + 1}`,
    image:
      item.image ||
      fallbackProduct?.image ||
      "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&q=80",
    rating: stats.reviewCount > 0 ? stats.rating : fallbackProduct?.rating ?? 0,
    reviewCount: stats.reviewCount > 0 ? stats.reviewCount : fallbackProduct?.reviewCount ?? 0,
    price: pricing.price,
    originalPrice: pricing.originalPrice ?? fallbackProduct?.originalPrice,
    discount:
      pricing.discount && pricing.discount > 0 ? pricing.discount : fallbackProduct?.discount,
    discountType: pricing.discountType ?? fallbackProduct?.discountType,
  };
}

function mapApiKitchenProduct(
  item: ApiProductItem,
  fallbackProduct: HomeData["kitchenAppliances"][number] | undefined,
  index: number,
): HomeData["kitchenAppliances"][number] {
  const pricing = resolveProductPricing(item);
  const stats = resolveProductStats(item);

  return {
    id: String(item.id),
    name: item.name || fallbackProduct?.name || `Kitchen Product ${index + 1}`,
    image:
      item.image ||
      fallbackProduct?.image ||
      "https://images.unsplash.com/photo-1556911220-bff31c812dba?w=400&q=80",
    rating: stats.reviewCount > 0 ? stats.rating : fallbackProduct?.rating ?? 0,
    reviewCount: stats.reviewCount > 0 ? stats.reviewCount : fallbackProduct?.reviewCount ?? 0,
    price: pricing.price,
    originalPrice: pricing.originalPrice ?? fallbackProduct?.originalPrice,
    discount:
      pricing.discount && pricing.discount > 0 ? pricing.discount : fallbackProduct?.discount,
    discountType: pricing.discountType ?? fallbackProduct?.discountType,
    brand: fallbackProduct?.brand || "Kitchen",
  };
}

function mapApiNewArrivalProduct(
  item: ApiProductItem,
  fallbackProduct: HomeData["newArrivals"][number] | undefined,
  index: number,
): HomeData["newArrivals"][number] {
  const pricing = resolveProductPricing(item);
  const stats = resolveProductStats(item);

  return {
    id: String(item.id),
    name: item.name || `New Arrival ${index + 1}`,
    image: resolveProductImage(item.image),
    rating: stats.rating,
    reviewCount: stats.reviewCount,
    price: pricing.price,
    isNew: true,
  };
}

function pickCategoryIcon(slug: string, name: string) {
  const text = `${slug} ${name}`.toLowerCase();
  if (text.includes("spice") || text.includes("season")) return "flame-outline";
  if (text.includes("beverage") || text.includes("tea") || text.includes("coffee") || text.includes("drink")) return "cafe-outline";
  if (text.includes("biscuit") || text.includes("cookie") || text.includes("snack") || text.includes("sweet")) return "fast-food-outline";
  if (text.includes("flour") || text.includes("atta") || text.includes("grain")) return "nutrition-outline";
  if (text.includes("household") || text.includes("care") || text.includes("clean")) return "sparkles-outline";
  if (text.includes("instant") || text.includes("noodle") || text.includes("food")) return "restaurant-outline";
  if (text.includes("lentil") || text.includes("bean") || text.includes("dal")) return "leaf-outline";
  if (text.includes("oil") || text.includes("ghee")) return "water-outline";
  if (text.includes("sauce") || text.includes("pickle") || text.includes("chutney")) return "flask-outline";
  if (text.includes("rice") || text.includes("basmati")) return "cube-outline";
  if (text.includes("kitchen") || text.includes("appliance") || text.includes("cook")) return "restaurant-outline";
  if (text.includes("religious") || text.includes("pooja")) return "flower-outline";
  if (text.includes("herb") || text.includes("health") || text.includes("supplement")) return "leaf-outline";
  return "grid-outline";
}

function mapDbCategories(items: ApiCategoryItem[]): HomeData["categories"] {
  return items.map((item) => ({
    id: String(item.id),
    name: item.name,
    icon: pickCategoryIcon(item.slug, item.name),
    routeId: item.slug,
  }));
}

const fallbackHome = homeJson as HomeData;

export function getHomeHero(): HomeData["hero"] {
  return fallbackHome.hero;
}

function cacheProductItem(item: ApiProductItem) {
  if (!item.id) return;
  apiSpecialDiscountCache.set(String(item.id), item);
  setProductMetaFromApiRow(String(item.id), item);
}

export async function getHomeCategories(): Promise<HomeData["categories"]> {
  try {
    const response = await apiRequest<CategoriesResponse>("/api/categories");
    const mapped = mapDbCategories(response.categories ?? []);
    return mapped.length > 0 ? mapped : fallbackHome.categories;
  } catch {
    return fallbackHome.categories;
  }
}

export async function getHomeReels(): Promise<HomeData["reels"]> {
  try {
    const response = await apiRequest<RecipesResponse>("/api/recipes?limit=12");
    const reelRecipes = (response.items ?? []).filter((item) =>
      Boolean(item.youtube_url || item.thumbnail_url),
    );
    const reels = reelRecipes.map((item, index) => mapRecipeToHomeReel(item, index));
    return reels.length > 0 ? reels : fallbackHome.reels;
  } catch {
    return fallbackHome.reels;
  }
}

let cachedTopProducts: HomeData["topProducts"] | null = null;
let cachedNewArrivals: HomeData["newArrivals"] | null = null;
let cachedSpecialDiscounts: HomeData["specialDiscounts"] | null = null;

function patchCachedReviewList<T extends { id: string; rating: number; reviewCount: number }>(
  list: T[] | null,
  productId: string,
  rating: number,
  reviewCount: number,
): T[] | null {
  if (!list) return null;
  return list.map((item) =>
    item.id === productId
      ? { ...item, rating: reviewCount > 0 ? rating : 0, reviewCount }
      : item,
  );
}

export function updateHomeCachedProductReview(
  productId: string,
  rating: number,
  reviewCount: number,
) {
  cachedTopProducts = patchCachedReviewList(cachedTopProducts, productId, rating, reviewCount);
  cachedNewArrivals = patchCachedReviewList(cachedNewArrivals, productId, rating, reviewCount);
  cachedSpecialDiscounts = patchCachedReviewList(
    cachedSpecialDiscounts,
    productId,
    rating,
    reviewCount,
  );
}

async function ensureHomeProductsHaveRatings<
  T extends { id: string; rating: number; reviewCount: number },
>(rawItems: ApiProductItem[], mapped: T[]): Promise<T[]> {
  const missingBackendStats = rawItems.some(
    (item) => item.review_count === undefined && item.reviewCount === undefined,
  );
  if (!missingBackendStats) {
    return mapped;
  }
  return enrichProductsWithRatings(mapped);
}

export async function getHomeTopProducts(): Promise<HomeData["topProducts"]> {
  // Don't block product render on tax — apply VAT when rules are ready next time.
  void ensureTaxRulesLoaded();
  try {
    const response = await apiRequest<ProductsResponse>(
      "/api/products?category=all&sort=popular&limit=6",
    );
    const rawItems = (response.data ?? []).slice(0, 6);
    const mapped = rawItems.map((item, index) => {
      cacheProductItem(item);
      return mapApiTopProduct(item, fallbackHome.topProducts[index], index);
    });
    const products = await ensureHomeProductsHaveRatings(rawItems, mapped);
    if (products.length > 0) {
      cachedTopProducts = products;
      return products;
    }
    return cachedTopProducts ?? fallbackHome.topProducts;
  } catch {
    return cachedTopProducts ?? fallbackHome.topProducts;
  }
}

export async function getHomeNewArrivals(): Promise<HomeData["newArrivals"]> {
  void ensureTaxRulesLoaded();
  try {
    const response = await apiRequest<ProductsResponse>(
      "/api/products?category=all&sort=newest&limit=6",
    );
    const rawItems = (response.data ?? []).slice(0, 6);
    const mapped = rawItems.map((item, index) => {
      cacheProductItem(item);
      return mapApiNewArrivalProduct(item, fallbackHome.newArrivals[index], index);
    });
    const products = await ensureHomeProductsHaveRatings(rawItems, mapped);
    if (products.length > 0) {
      cachedNewArrivals = products;
      return products;
    }
    return cachedNewArrivals ?? fallbackHome.newArrivals;
  } catch {
    return cachedNewArrivals ?? fallbackHome.newArrivals;
  }
}

export async function getHomeFeaturedRecipes(): Promise<HomeData["featuredRecipes"]> {
  try {
    const items = await fetchFeaturedRecipeItems();
    return items.map(mapRecipeToHomeCard);
  } catch {
    return [];
  }
}

export async function getHomeSpecialDiscounts(): Promise<HomeData["specialDiscounts"]> {
  void ensureTaxRulesLoaded();
  try {
    const response = await apiRequest<ProductsResponse>(
      "/api/products?category=all&sale_only=true&sort=newest&limit=5",
    );
    const rawItems = (response.data ?? []).slice(0, 5);
    const mapped = rawItems.map((item, index) => {
      cacheProductItem(item);
      return mapApiDiscountProduct(item, fallbackHome.specialDiscounts[index], index);
    });
    const products = await ensureHomeProductsHaveRatings(rawItems, mapped);
    if (products.length > 0) {
      cachedSpecialDiscounts = products;
      return products;
    }
    return cachedSpecialDiscounts ?? fallbackHome.specialDiscounts;
  } catch {
    return cachedSpecialDiscounts ?? fallbackHome.specialDiscounts;
  }
}

export async function getHomeData(): Promise<HomeData> {
  await ensureTaxRulesLoaded();
  const fallback = fallbackHome;

  try {
    const [
      categoriesResult,
      recipesResult,
      featuredRecipesResult,
      discountsResult,
      topProductsResult,
      newArrivalsResult,
      herbalProductsResult,
      kitchenProductsResult,
    ] = await Promise.allSettled([
      apiRequest<CategoriesResponse>("/api/categories"),
      apiRequest<RecipesResponse>("/api/recipes?limit=12"),
      fetchFeaturedRecipeItems(),
      apiRequest<ProductsResponse>("/api/products?category=all&sale_only=true&sort=newest&limit=5"),
      apiRequest<ProductsResponse>("/api/products?category=all&sort=popular&limit=6"),
      apiRequest<ProductsResponse>("/api/products?category=all&sort=newest&limit=6"),
      apiRequest<ProductsResponse>("/api/products?search=herbal&sort=newest&limit=6"),
      apiRequest<ProductsResponse>("/api/products?category=kitchen-appliances&sort=newest&limit=6"),
    ]);

    const apiCategories =
      categoriesResult.status === "fulfilled"
        ? mapDbCategories(categoriesResult.value.categories ?? [])
        : [];
    const recipeItems =
      recipesResult.status === "fulfilled" ? (recipesResult.value.items ?? []) : [];
    const featuredRecipeItems =
      featuredRecipesResult.status === "fulfilled" ? featuredRecipesResult.value : [];
    const reelRecipes = recipeItems.filter((item) =>
      Boolean(item.youtube_url || item.thumbnail_url),
    );
    // Skip slow external YouTube calls on initial home load.
    const reelStats: Awaited<ReturnType<typeof getYouTubeStatsMap>> = {};
    const discountItems =
      discountsResult.status === "fulfilled" ? (discountsResult.value.data ?? []) : [];
    const topProductItems =
      topProductsResult.status === "fulfilled" ? (topProductsResult.value.data ?? []) : [];
    const newArrivalItems =
      newArrivalsResult.status === "fulfilled" ? (newArrivalsResult.value.data ?? []) : [];
    const herbalItems =
      herbalProductsResult.status === "fulfilled" ? (herbalProductsResult.value.data ?? []) : [];
    const kitchenItems =
      kitchenProductsResult.status === "fulfilled" ? (kitchenProductsResult.value.data ?? []) : [];

    const apiReels = reelRecipes.map((item, index) => {
      const videoId = extractYouTubeVideoId(item.youtube_url);
      return mapRecipeToHomeReel(item, index, videoId ? reelStats[videoId] : undefined);
    });
    const apiFeaturedRecipes =
      featuredRecipeItems.length > 0
        ? await enrichRecipesWithRatings(featuredRecipeItems.map(mapRecipeToHomeCard))
        : [];
    const apiSpecialDiscounts = discountItems
      .slice(0, 5)
      .map((item, index) => {
        if (item.id) {
          apiSpecialDiscountCache.set(String(item.id), item);
          setProductMetaFromApiRow(String(item.id), item);
        }
        return mapApiDiscountProduct(item, fallback.specialDiscounts[index], index);
      });
    const apiTopProducts = topProductItems
      .slice(0, 6)
      .map((item, index) => {
        if (item.id) {
          apiSpecialDiscountCache.set(String(item.id), item);
          setProductMetaFromApiRow(String(item.id), item);
        }
        return mapApiTopProduct(item, fallback.topProducts[index], index);
      });
    const apiNewArrivals = newArrivalItems
      .slice(0, 6)
      .map((item, index) => {
        if (item.id) {
          apiSpecialDiscountCache.set(String(item.id), item);
          setProductMetaFromApiRow(String(item.id), item);
        }
        return mapApiNewArrivalProduct(item, fallback.newArrivals[index], index);
      });
    const apiHerbalProducts = herbalItems
      .slice(0, 6)
      .map((item, index) => {
        if (item.id) {
          apiSpecialDiscountCache.set(String(item.id), item);
          setProductMetaFromApiRow(String(item.id), item);
        }
        return mapApiHerbalProduct(item, fallback.herbalProducts[index], index);
      });
    const apiKitchenProducts = kitchenItems
      .slice(0, 6)
      .map((item, index) => {
        if (item.id) {
          apiSpecialDiscountCache.set(String(item.id), item);
          setProductMetaFromApiRow(String(item.id), item);
        }
        return mapApiKitchenProduct(item, fallback.kitchenAppliances[index], index);
      });

    if (
      apiReels.length === 0 &&
      apiFeaturedRecipes.length === 0 &&
      apiSpecialDiscounts.length === 0 &&
      apiTopProducts.length === 0 &&
      apiNewArrivals.length === 0 &&
      apiHerbalProducts.length === 0 &&
      apiKitchenProducts.length === 0
    ) {
      return fallback;
    }

    const topProductsWithRatings =
      apiTopProducts.length > 0 ? await enrichWithRatings(apiTopProducts) : [];
    const newArrivalsWithRatings =
      apiNewArrivals.length > 0 ? await enrichWithRatings(apiNewArrivals) : [];
    const specialDiscountsWithRatings =
      apiSpecialDiscounts.length > 0 ? await enrichWithRatings(apiSpecialDiscounts) : [];

    return {
      ...fallback,
      categories: apiCategories.length > 0 ? apiCategories : fallback.categories,
      reels: apiReels.length > 0 ? apiReels : fallback.reels,
      topProducts: topProductsWithRatings,
      newArrivals: newArrivalsWithRatings,
      herbalProducts: apiHerbalProducts,
      kitchenAppliances: apiKitchenProducts,
      featuredRecipes: apiFeaturedRecipes,
      specialDiscounts: specialDiscountsWithRatings,
    };
  } catch {
    return fallback;
  }
}
