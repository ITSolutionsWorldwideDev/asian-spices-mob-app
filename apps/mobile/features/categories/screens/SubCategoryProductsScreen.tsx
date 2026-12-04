import ComingSoonCategory from "@/features/categories/components/ComingSoonCategory";
import ProductListCard from "@/features/categories/components/ProductListCard";
import {
  applyProductFilter,
  cacheDbProducts,
  CATEGORY_PRODUCTS_PAGE_SIZE,
  enrichProductsWithRatings,
  getProductRatingStats,
  getSubCategoryProducts,
} from "@/features/categories/services/categoryService";
import type { CategoryProduct, ProductFilter, SubCategoryProductsData } from "@/features/categories/types/category";
import { Ionicons } from "@expo/vector-icons";
import { useIsFocused } from "@react-navigation/native";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  DeviceEventEmitter,
  FlatList,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const FILTERS: { key: NonNullable<ProductFilter>; label: string }[] = [
  { key: "popular", label: "Popular" },
  { key: "lowToHigh", label: "Price: Low to High" },
  { key: "highToLow", label: "Price: High to Low" },
  { key: "topRated", label: "Top Rated" },
];

const PRICE_PRESETS = [
  { label: "All", min: "", max: "" },
  { label: "Under €5", min: "0", max: "5" },
  { label: "€5 - €15", min: "5", max: "15" },
  { label: "€15 - €30", min: "15", max: "30" },
  { label: "€30+", min: "30", max: "" },
];

const FILTER_DROPDOWN_MAX_HEIGHT = 220;

function formatCategoryTitle(title: string) {
  return title.replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function SubCategoryProductsScreen() {
  const { id, subId } = useLocalSearchParams<{ id: string; subId: string }>();
  const router = useRouter();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<SubCategoryProductsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<ProductFilter>(null);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [selectedSubcategoryIds, setSelectedSubcategoryIds] = useState<string[]>([]);
  const [selectedBrandIds, setSelectedBrandIds] = useState<string[]>([]);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showSortModal, setShowSortModal] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const prefetchedRef = useRef<{
    page: number;
    products: CategoryProduct[];
    hasMore: boolean;
  } | null>(null);
  const prefetchingRef = useRef(false);
  const enrichedProductIdsRef = useRef<Set<string>>(new Set());
  const enrichingProductIdsRef = useRef<Set<string>>(new Set());
  const wasBlurredRef = useRef(false);
  const forceRefreshRatingsRef = useRef(false);

  const isAllView = subId === "all";

  const productQueryOptions = (pageNum: number) => ({
    search: searchTerm,
    minPrice,
    maxPrice,
    brandIds: selectedBrandIds,
    subcategoryIds: selectedSubcategoryIds,
    limit: CATEGORY_PRODUCTS_PAGE_SIZE,
    page: pageNum,
  });

  const prefetchNextPage = (currentPage: number) => {
    if (!id || !subId || prefetchingRef.current) return;

    const nextPage = currentPage + 1;
    if (prefetchedRef.current?.page === nextPage) return;

    prefetchingRef.current = true;
    getSubCategoryProducts(id, subId, productQueryOptions(nextPage))
      .then((result) => {
        if (result?.products.length) {
          prefetchedRef.current = {
            page: nextPage,
            products: result.products,
            hasMore: result.hasMore ?? false,
          };
        }
      })
      .catch(() => {})
      .finally(() => {
        prefetchingRef.current = false;
      });
  };

  const applyFilters = () => {
    setSearchTerm(searchInput.trim());
    setMinPrice(minPriceInput.trim());
    setMaxPrice(maxPriceInput.trim());
  };

  const activeFilterCount =
    (selectedSubcategoryIds.length > 0 ? 1 : 0) +
    (selectedBrandIds.length > 0 ? 1 : 0) +
    (minPrice.length > 0 || maxPrice.length > 0 ? 1 : 0) +
    (searchTerm.length > 0 ? 1 : 0);

  const handleApplyFilterModal = () => {
    applyFilters();
    setShowFilterModal(false);
  };

  const handleResetAll = () => {
    setSearchInput("");
    setSearchTerm("");
    setMinPriceInput("");
    setMaxPriceInput("");
    setMinPrice("");
    setMaxPrice("");
    setSelectedBrandIds([]);
    setSelectedSubcategoryIds([]);
    setFilter(null);
    setShowFilterModal(false);
    setShowSortModal(false);
  };

  // Live product search as the user types (debounced).
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(searchInput.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!id || !subId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setPage(1);
    prefetchedRef.current = null;
    enrichedProductIdsRef.current.clear();
    enrichingProductIdsRef.current.clear();
    getSubCategoryProducts(id, subId, productQueryOptions(1))
      .then((result) => {
        setData(result);
        const nextHasMore = result?.hasMore ?? false;
        setHasMore(nextHasMore);
        if (nextHasMore) {
          prefetchNextPage(1);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id, subId, searchTerm, minPrice, maxPrice, selectedBrandIds, selectedSubcategoryIds]);

  // When returning to screen from blur (e.g. back from ProductDetail), allow re-enrichment
  useEffect(() => {
    if (!isFocused) {
      wasBlurredRef.current = true;
      return;
    }

    if (wasBlurredRef.current) {
      wasBlurredRef.current = false;
      forceRefreshRatingsRef.current = true;
      enrichedProductIdsRef.current.clear();
    }
  }, [isFocused]);

  // Live listener for review updates submitted anywhere in the app
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(
      "product_review_updated",
      async ({ productId }: { productId: string }) => {
        if (!productId) return;
        try {
          const stats = await getProductRatingStats(productId, true);
          setData((current) => {
            if (!current) return current;
            return {
              ...current,
              products: current.products.map((p) =>
                p.id === productId
                  ? {
                      ...p,
                      rating: stats.reviewCount > 0 ? stats.rating : 0,
                      reviewCount: stats.reviewCount,
                    }
                  : p,
              ),
            };
          });
        } catch {
          // Keep existing stats on fetch error
        }
      },
    );
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!isFocused || loading || !data?.products.length) return;

    const productsToEnrich = data.products.filter(
      (product) =>
        !enrichedProductIdsRef.current.has(product.id) &&
        !enrichingProductIdsRef.current.has(product.id),
    );
    if (productsToEnrich.length === 0) return;

    const forceRefresh = forceRefreshRatingsRef.current;
    forceRefreshRatingsRef.current = false;

    productsToEnrich.forEach((product) => {
      enrichingProductIdsRef.current.add(product.id);
    });

    let cancelled = false;

    enrichProductsWithRatings(productsToEnrich, forceRefresh)
      .then((enrichedProducts) => {
        if (cancelled) return;

        enrichedProducts.forEach((product) => {
          enrichedProductIdsRef.current.add(product.id);
        });
        cacheDbProducts(enrichedProducts);

        const enrichedById = new Map(
          enrichedProducts.map((product) => [product.id, product]),
        );

        setData((current) => {
          if (!current) return current;

          return {
            ...current,
            products: current.products.map(
              (product) => enrichedById.get(product.id) ?? product,
            ),
          };
        });
      })
      .catch((error) => {
        console.error(error);
      })
      .finally(() => {
        productsToEnrich.forEach((product) => {
          enrichingProductIdsRef.current.delete(product.id);
        });
      });

    return () => {
      cancelled = true;
      productsToEnrich.forEach((product) => {
        enrichingProductIdsRef.current.delete(product.id);
      });
    };
  }, [isFocused, loading, data?.products]);

  const loadMore = async () => {
    if (!id || !subId || loadingMore || !hasMore) return;

    const nextPage = page + 1;
    const cached = prefetchedRef.current?.page === nextPage ? prefetchedRef.current : null;

    if (cached) {
      prefetchedRef.current = null;
      setData((current) =>
        current
          ? { ...current, products: [...current.products, ...cached.products] }
          : null,
      );
      setPage(nextPage);
      setHasMore(cached.hasMore);
      if (cached.hasMore) {
        prefetchNextPage(nextPage);
      }
      return;
    }

    setLoadingMore(true);
    try {
      const result = await getSubCategoryProducts(id, subId, productQueryOptions(nextPage));

      if (result) {
        setData((current) =>
          current
            ? { ...current, products: [...current.products, ...result.products] }
            : result,
        );
        setPage(nextPage);
        const nextHasMore = result.hasMore ?? false;
        setHasMore(nextHasMore);
        if (nextHasMore) {
          prefetchNextPage(nextPage);
        }
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingMore(false);
    }
  };

  const showLess = () => {
    prefetchedRef.current = null;
    setData((current) => {
      if (!current) return current;

      setHasMore(
        current.category.productCount > CATEGORY_PRODUCTS_PAGE_SIZE ||
          current.products.length > CATEGORY_PRODUCTS_PAGE_SIZE,
      );

      return {
        ...current,
        products: current.products.slice(0, CATEGORY_PRODUCTS_PAGE_SIZE),
      };
    });
    setPage(1);
    prefetchNextPage(1);
  };

  useEffect(() => {
    setSelectedBrandIds([]);
  }, [selectedSubcategoryIds, id, subId]);

  const filteredProducts = useMemo(() => {
    if (!data) return [];
    return applyProductFilter(data.products, filter);
  }, [data, filter]);

  const productGridData = useMemo(() => {
    if (filteredProducts.length % 2 !== 0) {
      return [
        ...filteredProducts,
        { id: "__empty_column_placeholder__", isEmptyPlaceholder: true } as any,
      ];
    }
    return filteredProducts;
  }, [filteredProducts]);

  const selectedSubcategoriesLabel =
    selectedSubcategoryIds.length === 0
      ? "All subcategories"
      : `${selectedSubcategoryIds.length} selected`;
  const selectedBrandsLabel =
    selectedBrandIds.length === 0 ? "All brands" : `${selectedBrandIds.length} selected`;

  if (loading) {
    return (
      <View className="flex-1 bg-[#F5F5F5] justify-center items-center">
        <ActivityIndicator size="large" color="#FF9800" />
      </View>
    );
  }

  if (!data) {
    return (
      <View className="flex-1 bg-[#F5F5F5] justify-center items-center px-8">
        <Text className="text-[#9CA3AF] text-center mb-4">Subcategory not found</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text className="text-[#FF9800] font-medium">Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const hasActiveFilters =
    searchTerm.length > 0 ||
    minPrice.length > 0 ||
    maxPrice.length > 0 ||
    selectedBrandIds.length > 0 ||
    selectedSubcategoryIds.length > 0;
  const isEmptyCategory = data.products.length === 0 && !hasActiveFilters;

  if (isEmptyCategory) {
    return (
      <View className="flex-1 bg-[#F5F5F5]">
        <View
          className="bg-white border-b border-[#EAEAEA]"
          style={{ paddingTop: insets.top + 8, paddingBottom: 12 }}
        >
          <View className="flex-row items-center px-4">
            <TouchableOpacity
              onPress={() => router.back()}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="w-9 h-9 justify-center items-center"
            >
              <Ionicons name="chevron-back" size={26} color="#333333" />
            </TouchableOpacity>
            <Text className="flex-1 text-center text-[20px] font-bold text-black mr-9">
              {formatCategoryTitle(data.category.title)}
            </Text>
          </View>
        </View>

        <ComingSoonCategory
          category={data.category}
          subcategoryTitle={isAllView ? undefined : data.subcategory.title}
        />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-[#F5F5F5]">
      <View
        className="bg-white border-b border-[#EAEAEA]"
        style={{ paddingTop: insets.top + 8, paddingBottom: 12 }}
      >
        <View className="flex-row items-center px-4">
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            className="w-9 h-9 justify-center items-center"
          >
            <Ionicons name="chevron-back" size={26} color="#333333" />
          </TouchableOpacity>
          <Text className="flex-1 text-center text-[20px] font-bold text-black mr-9">
            {formatCategoryTitle(data.subcategory.title)}
          </Text>
          <TouchableOpacity
            className="absolute right-4 w-9 h-9 justify-center items-center"
            activeOpacity={0.8}
            onPress={handleResetAll}
          >
            <Ionicons name="refresh-outline" size={20} color="#333333" />
          </TouchableOpacity>
        </View>

        {/* Search input with live clear */}
        <View className="px-4 mt-2">
          <View className="flex-row items-center bg-[#F3F4F6] rounded-xl px-3 py-2">
            <Ionicons name="search" size={17} color="#9CA3AF" />
            <TextInput
              value={searchInput}
              onChangeText={setSearchInput}
              placeholder="Search products..."
              placeholderTextColor="#9CA3AF"
              className="flex-1 ml-2 text-[14px] text-black"
              returnKeyType="search"
              onSubmitEditing={applyFilters}
            />
            {searchInput.length > 0 ? (
              <TouchableOpacity
                onPress={() => {
                  setSearchInput("");
                  setSearchTerm("");
                }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close-circle" size={16} color="#9CA3AF" />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* Quick Horizontal Subcategory Chips (One-Thumb Swipeable) */}
        {isAllView && (data.availableSubcategories?.length ?? 0) > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-2.5"
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          >
            <TouchableOpacity
              onPress={() => setSelectedSubcategoryIds([])}
              className={`px-3.5 py-1.5 rounded-full border ${
                selectedSubcategoryIds.length === 0
                  ? "bg-[#FF9800] border-[#FF9800]"
                  : "bg-white border-[#E5E7EB]"
              }`}
              activeOpacity={0.8}
            >
              <Text
                className={`text-xs font-semibold ${
                  selectedSubcategoryIds.length === 0 ? "text-white" : "text-[#4B5563]"
                }`}
              >
                All ({data.category.productCount || data.products.length})
              </Text>
            </TouchableOpacity>

            {data.availableSubcategories?.map((sub) => {
              const isSelected = selectedSubcategoryIds.includes(sub.id);
              return (
                <TouchableOpacity
                  key={sub.id}
                  onPress={() =>
                    setSelectedSubcategoryIds((current) =>
                      isSelected ? current.filter((item) => item !== sub.id) : [...current, sub.id]
                    )
                  }
                  className={`px-3.5 py-1.5 rounded-full border ${
                    isSelected
                      ? "bg-[#FF9800] border-[#FF9800]"
                      : "bg-white border-[#E5E7EB]"
                  }`}
                  activeOpacity={0.8}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      isSelected ? "text-white" : "text-[#4B5563]"
                    }`}
                  >
                    {sub.title} ({sub.productCount})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : null}

        {/* Quick Horizontal Sort & Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mt-2"
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
        >
          {/* Quick Filter pill */}
          <TouchableOpacity
            onPress={() => setShowFilterModal(true)}
            className={`px-3.5 py-1.5 rounded-full border flex-row items-center gap-1.5 ${
              activeFilterCount > 0
                ? "bg-[#FFF3E0] border-[#FF9800]"
                : "bg-white border-[#E5E7EB]"
            }`}
            activeOpacity={0.8}
          >
            <Ionicons
              name="options-outline"
              size={14}
              color={activeFilterCount > 0 ? "#FF9800" : "#4B5563"}
            />
            <Text
              className={`text-xs font-semibold ${
                activeFilterCount > 0 ? "text-[#FF9800]" : "text-[#4B5563]"
              }`}
            >
              Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}
            </Text>
          </TouchableOpacity>

          {/* Quick Sort pills */}
          {FILTERS.map((item) => {
            const active = filter === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => setFilter(active ? null : item.key)}
                className={`px-3.5 py-1.5 rounded-full border ${
                  active ? "bg-[#1F2937] border-[#1F2937]" : "bg-white border-[#E5E7EB]"
                }`}
                activeOpacity={0.8}
              >
                <Text
                  className={`text-xs font-medium ${
                    active ? "text-white font-semibold" : "text-[#4B5563]"
                  }`}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <Text className="text-[#6B7280] text-[15px] px-4 pt-3 pb-2">
        {data.category.productCount > 0 ? data.category.productCount : filteredProducts.length}{" "}
        products found
      </Text>

      {filteredProducts.length === 0 ? (
        <View className="flex-1 justify-center items-center px-8">
          <Text className="text-[#9CA3AF] text-[16px] text-center">
            No products match your filters. Try adjusting your search or price range.
          </Text>
          <TouchableOpacity
            onPress={handleResetAll}
            className="mt-4 px-4 py-2 bg-[#FF9800] rounded-xl"
            activeOpacity={0.8}
          >
            <Text className="text-white font-semibold text-sm">Reset Filters</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={productGridData}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={{ gap: 12 }}
          renderItem={({ item }) => {
            if ((item as any).isEmptyPlaceholder) {
              return <View className="flex-1" pointerEvents="none" />;
            }
            return (
              <View className="flex-1">
                <ProductListCard
                  product={item}
                  onPress={() =>
                    router.push({ pathname: "/product/[id]", params: { id: item.id } })
                  }
                />
              </View>
            );
          }}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingBottom: Math.max(insets.bottom, 12) + 88,
          }}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            hasMore || (data.products.length ?? 0) > CATEGORY_PRODUCTS_PAGE_SIZE ? (
              <View className="py-4 gap-2 items-center">
                {hasMore ? (
                  <TouchableOpacity
                    onPress={loadMore}
                    disabled={loadingMore}
                    className="bg-[#FF5A1F] rounded-xl px-6 py-3 min-w-[160px] items-center"
                    activeOpacity={0.8}
                  >
                    {loadingMore ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text className="text-white text-sm font-semibold">Load more</Text>
                    )}
                  </TouchableOpacity>
                ) : null}
                {(data.products.length ?? 0) > CATEGORY_PRODUCTS_PAGE_SIZE ? (
                  <TouchableOpacity
                    onPress={showLess}
                    className="border border-[#D1D5DB] rounded-xl px-6 py-3 min-w-[160px] items-center"
                    activeOpacity={0.8}
                  >
                    <Text className="text-[#374151] text-sm font-semibold">Show less</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null
          }
        />
      )}

      {/* Floating One-Thumb Action Bar */}
      <View
        pointerEvents="box-none"
        className="absolute left-0 right-0 items-center justify-center z-30"
        style={{ bottom: Math.max(insets.bottom, 12) + 8 }}
      >
        <View
          className="flex-row items-center bg-[#1F2937] rounded-full px-5 py-3 shadow-2xl border border-gray-700"
          style={{
            elevation: 10,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.25,
            shadowRadius: 8,
          }}
        >
          <TouchableOpacity
            onPress={() => setShowFilterModal(true)}
            className="flex-row items-center active:opacity-75"
            activeOpacity={0.8}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="options-outline" size={17} color="#FF9800" />
            <Text className="text-white font-bold text-sm ml-1.5">Filters</Text>
            {activeFilterCount > 0 ? (
              <View className="ml-1.5 bg-[#FF9800] rounded-full w-5 h-5 items-center justify-center">
                <Text className="text-white text-[10px] font-bold">{activeFilterCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>

          <View className="w-[1px] h-4 bg-gray-600 mx-4" />

          <TouchableOpacity
            onPress={() => setShowSortModal(true)}
            className="flex-row items-center active:opacity-75"
            activeOpacity={0.8}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="swap-vertical" size={17} color="#FF9800" />
            <Text className="text-white font-bold text-sm ml-1.5">
              {filter ? (FILTERS.find((f) => f.key === filter)?.label.replace("Price: ", "") ?? "Sort") : "Sort"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Mobile One-Thumb Bottom Sheet Filter Modal */}
      <Modal
        visible={showFilterModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowFilterModal(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <TouchableOpacity
            className="flex-1"
            activeOpacity={1}
            onPress={() => setShowFilterModal(false)}
          />
          <View
            className="bg-white rounded-t-3xl border-t border-[#E5E7EB] overflow-hidden"
            style={{ maxHeight: "85%", paddingBottom: Math.max(insets.bottom, 16) }}
          >
            {/* Header Handle & Title */}
            <View className="items-center pt-3 pb-1">
              <View className="w-12 h-1.5 bg-[#D1D5DB] rounded-full" />
            </View>
            <View className="flex-row items-center justify-between px-5 py-3 border-b border-[#F0F0F0]">
              <View className="flex-row items-center">
                <Ionicons name="options" size={20} color="#FF9800" />
                <Text className="text-[18px] font-bold text-black ml-2">Filters</Text>
                {activeFilterCount > 0 ? (
                  <View className="ml-2 bg-[#FF9800] rounded-full px-2 py-0.5">
                    <Text className="text-white text-xs font-bold">{activeFilterCount}</Text>
                  </View>
                ) : null}
              </View>
              <TouchableOpacity
                onPress={() => setShowFilterModal(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                className="w-8 h-8 rounded-full bg-[#F3F4F6] items-center justify-center"
              >
                <Ionicons name="close" size={18} color="#4B5563" />
              </TouchableOpacity>
            </View>

            <ScrollView className="px-5 py-3" showsVerticalScrollIndicator={false}>
              {/* Price Range */}
              <View className="mb-5">
                <Text className="text-[15px] font-bold text-black mb-2.5">Price Range</Text>
                <View className="flex-row flex-wrap gap-2 mb-3">
                  {PRICE_PRESETS.map((preset) => {
                    const isSelected = minPriceInput === preset.min && maxPriceInput === preset.max;
                    return (
                      <TouchableOpacity
                        key={preset.label}
                        onPress={() => {
                          setMinPriceInput(preset.min);
                          setMaxPriceInput(preset.max);
                        }}
                        className={`px-3.5 py-2 rounded-xl border ${
                          isSelected
                            ? "bg-[#FF9800] border-[#FF9800]"
                            : "bg-[#F9FAFB] border-[#E5E7EB]"
                        }`}
                        activeOpacity={0.8}
                      >
                        <Text
                          className={`text-xs font-semibold ${
                            isSelected ? "text-white" : "text-[#4B5563]"
                          }`}
                        >
                          {preset.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <View className="flex-row items-center gap-2">
                  <TextInput
                    value={minPriceInput}
                    onChangeText={setMinPriceInput}
                    placeholder="Min €"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="numeric"
                    className="flex-1 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl px-3 py-2.5 text-sm text-black"
                  />
                  <Text className="text-[#9CA3AF] font-bold">-</Text>
                  <TextInput
                    value={maxPriceInput}
                    onChangeText={setMaxPriceInput}
                    placeholder="Max €"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="numeric"
                    className="flex-1 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl px-3 py-2.5 text-sm text-black"
                  />
                </View>
              </View>

              {/* Subcategories (if available) */}
              {isAllView && (data.availableSubcategories?.length ?? 0) > 0 ? (
                <View className="mb-5">
                  <Text className="text-[15px] font-bold text-black mb-2.5">Subcategories</Text>
                  <View className="flex-row flex-wrap gap-2">
                    {data.availableSubcategories?.map((sub) => {
                      const active = selectedSubcategoryIds.includes(sub.id);
                      return (
                        <TouchableOpacity
                          key={sub.id}
                          onPress={() =>
                            setSelectedSubcategoryIds((current) =>
                              active ? current.filter((item) => item !== sub.id) : [...current, sub.id]
                            )
                          }
                          className={`px-3.5 py-2.5 rounded-xl border flex-row items-center gap-1.5 ${
                            active
                              ? "bg-[#FFF3E0] border-[#FF9800]"
                              : "bg-[#F9FAFB] border-[#E5E7EB]"
                          }`}
                          activeOpacity={0.8}
                        >
                          <Ionicons
                            name={active ? "checkbox" : "square-outline"}
                            size={16}
                            color={active ? "#FF9800" : "#9CA3AF"}
                          />
                          <Text
                            className={`text-xs font-semibold ${
                              active ? "text-[#FF9800]" : "text-[#374151]"
                            }`}
                          >
                            {sub.title} ({sub.productCount})
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              {/* Brands (if available) */}
              {(data.availableBrands?.length ?? 0) > 0 ? (
                <View className="mb-5">
                  <Text className="text-[15px] font-bold text-black mb-2.5">Brands</Text>
                  <View className="flex-row flex-wrap gap-2">
                    {data.availableBrands?.map((brand) => {
                      const active = selectedBrandIds.includes(brand.id);
                      return (
                        <TouchableOpacity
                          key={brand.id}
                          onPress={() =>
                            setSelectedBrandIds((current) =>
                              active ? current.filter((item) => item !== brand.id) : [...current, brand.id]
                            )
                          }
                          className={`px-3.5 py-2.5 rounded-xl border flex-row items-center gap-1.5 ${
                            active
                              ? "bg-[#FFF3E0] border-[#FF9800]"
                              : "bg-[#F9FAFB] border-[#E5E7EB]"
                          }`}
                          activeOpacity={0.8}
                        >
                          <Ionicons
                            name={active ? "checkbox" : "square-outline"}
                            size={16}
                            color={active ? "#FF9800" : "#9CA3AF"}
                          />
                          <Text
                            className={`text-xs font-semibold ${
                              active ? "text-[#FF9800]" : "text-[#374151]"
                            }`}
                          >
                            {brand.name} ({brand.productCount})
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ) : null}
            </ScrollView>

            {/* Sticky Bottom Actions */}
            <View className="flex-row gap-3 px-5 pt-3 border-t border-[#F0F0F0]">
              <TouchableOpacity
                onPress={handleResetAll}
                className="flex-1 py-3.5 rounded-2xl border border-[#D1D5DB] items-center justify-center bg-white"
                activeOpacity={0.8}
              >
                <Text className="text-[#374151] font-semibold text-sm">Reset All</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleApplyFilterModal}
                className="flex-1 py-3.5 rounded-2xl bg-[#FF9800] items-center justify-center shadow-sm"
                activeOpacity={0.85}
              >
                <Text className="text-white font-bold text-sm">Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Mobile One-Thumb Bottom Sheet Sort Modal */}
      <Modal
        visible={showSortModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowSortModal(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <TouchableOpacity
            className="flex-1"
            activeOpacity={1}
            onPress={() => setShowSortModal(false)}
          />
          <View
            className="bg-white rounded-t-3xl border-t border-[#E5E7EB] px-5 pt-3 pb-6"
            style={{ paddingBottom: Math.max(insets.bottom, 20) }}
          >
            <View className="items-center pb-2">
              <View className="w-12 h-1.5 bg-[#D1D5DB] rounded-full" />
            </View>
            <View className="flex-row items-center justify-between py-2 border-b border-[#F0F0F0] mb-2">
              <Text className="text-[18px] font-bold text-black">Sort Products</Text>
              <TouchableOpacity
                onPress={() => setShowSortModal(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                className="w-8 h-8 rounded-full bg-[#F3F4F6] items-center justify-center"
              >
                <Ionicons name="close" size={18} color="#4B5563" />
              </TouchableOpacity>
            </View>

            {FILTERS.map((item) => {
              const active = filter === item.key;
              return (
                <TouchableOpacity
                  key={item.key}
                  onPress={() => {
                    setFilter(active ? null : item.key);
                    setShowSortModal(false);
                  }}
                  className="flex-row items-center justify-between py-3.5 border-b border-gray-100"
                  activeOpacity={0.7}
                >
                  <Text
                    className={`text-[15px] ${
                      active ? "text-[#FF9800] font-bold" : "text-[#374151] font-medium"
                    }`}
                  >
                    {item.label}
                  </Text>
                  <Ionicons
                    name={active ? "radio-button-on" : "radio-button-off"}
                    size={20}
                    color={active ? "#FF9800" : "#9CA3AF"}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Modal>
    </View>
  );
}
