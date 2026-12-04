import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  DeviceEventEmitter,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import AppHeader from "@/shared/components/AppHeader";
import SubmittedRecipeCard from "@/features/recipes/components/SubmittedRecipeCard";
import UploadReelModal from "@/features/reels/components/UploadReelModal";
import { uploadReel } from "@/features/reels/services/reelService";
import { getUserSubmittedRecipes } from "@/features/recipes/services/userRecipeService";
import type {
  RecipeStatusType,
  UserRecipeSubmission,
} from "@/features/recipes/types/userRecipe";

const STATUS_TABS: { key: RecipeStatusType; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

export default function MyRecipesScreen() {
  const router = useRouter();
  const [recipes, setRecipes] = useState<UserRecipeSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<RecipeStatusType>("all");
  const [search, setSearch] = useState("");
  const [uploadVisible, setUploadVisible] = useState(false);

  const loadRecipes = useCallback(async () => {
    try {
      const data = await getUserSubmittedRecipes();
      setRecipes(data);
    } catch (error) {
      console.error("Failed to load user recipes:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadRecipes();
    }, [loadRecipes]),
  );

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener("user_recipe_submitted", () => {
      loadRecipes();
    });
    return () => sub.remove();
  }, [loadRecipes]);

  const handleUploadRecipe = async (input: Parameters<typeof uploadReel>[0]) => {
    await uploadReel(input);
    await loadRecipes();
  };

  const statusCounts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;

    recipes.forEach((r) => {
      const norm = (r.status || "").toLowerCase().trim();
      if (norm === "published" || norm === "approved") {
        approved += 1;
      } else if (norm === "rejected" || norm === "declined") {
        rejected += 1;
      } else {
        pending += 1;
      }
    });

    return { all: recipes.length, pending, approved, rejected };
  }, [recipes]);

  const filteredRecipes = useMemo(() => {
    return recipes.filter((recipe) => {
      const norm = (recipe.status || "").toLowerCase().trim();

      // Tab filter
      if (activeTab === "approved" && norm !== "published" && norm !== "approved") {
        return false;
      }
      if (activeTab === "rejected" && norm !== "rejected" && norm !== "declined") {
        return false;
      }
      if (
        activeTab === "pending" &&
        (norm === "published" || norm === "approved" || norm === "rejected" || norm === "declined")
      ) {
        return false;
      }

      // Search filter
      if (search.trim()) {
        const query = search.trim().toLowerCase();
        const titleMatch = recipe.title.toLowerCase().includes(query);
        const descMatch = (recipe.shortDescription || "").toLowerCase().includes(query);
        if (!titleMatch && !descMatch) return false;
      }

      return true;
    });
  }, [recipes, activeTab, search]);

  return (
    <View className="flex-1 bg-[#F5F5F5]">
      <AppHeader searchPlaceholder="Search spices, recipes..." />

      {/* Top Navigation Bar */}
      <View className="bg-white border-b border-[#EAEAEA] py-3">
        <View className="flex-row items-center px-4">
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            className="w-9 h-9 justify-center items-center"
          >
            <Ionicons name="chevron-back" size={26} color="#333333" />
          </TouchableOpacity>
          <Text className="flex-1 text-center text-[18px] font-bold text-black">
            My Submitted Recipes
          </Text>
          <TouchableOpacity
            onPress={() => setUploadVisible(true)}
            className="w-9 h-9 rounded-full bg-[#FF9800] justify-center items-center"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="add" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Status Summary Banner */}
      <View className="bg-white px-4 py-3 border-b border-[#EAEAEA] flex-row justify-around">
        <TouchableOpacity
          onPress={() => setActiveTab("all")}
          className={`items-center px-3 py-1.5 rounded-xl ${
            activeTab === "all" ? "bg-[#FFF7ED] border border-[#FF9800]" : ""
          }`}
        >
          <Text className="text-[18px] font-bold text-[#111827]">
            {statusCounts.all}
          </Text>
          <Text className="text-[11px] text-[#6B7280] font-medium mt-0.5">Total</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab("pending")}
          className={`items-center px-3 py-1.5 rounded-xl ${
            activeTab === "pending" ? "bg-[#FEF3C7] border border-[#F59E0B]" : ""
          }`}
        >
          <Text className="text-[18px] font-bold text-[#D97706]">
            {statusCounts.pending}
          </Text>
          <Text className="text-[11px] text-[#B45309] font-medium mt-0.5">Pending</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab("approved")}
          className={`items-center px-3 py-1.5 rounded-xl ${
            activeTab === "approved" ? "bg-[#DCFCE7] border border-[#22C55E]" : ""
          }`}
        >
          <Text className="text-[18px] font-bold text-[#16A34A]">
            {statusCounts.approved}
          </Text>
          <Text className="text-[11px] text-[#15803D] font-medium mt-0.5">Approved</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab("rejected")}
          className={`items-center px-3 py-1.5 rounded-xl ${
            activeTab === "rejected" ? "bg-[#FEE2E2] border border-[#EF4444]" : ""
          }`}
        >
          <Text className="text-[18px] font-bold text-[#DC2626]">
            {statusCounts.rejected}
          </Text>
          <Text className="text-[11px] text-[#B91C1C] font-medium mt-0.5">Rejected</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Tabs & Search Bar */}
      <View className="bg-white px-4 py-2 border-b border-[#EAEAEA]">
        <View className="flex-row gap-2 mb-2">
          {STATUS_TABS.map((tab) => {
            const isSelected = activeTab === tab.key;
            const count = statusCounts[tab.key];
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                className={`px-3 py-1.5 rounded-full flex-row items-center border ${
                  isSelected
                    ? "bg-[#FF9800] border-[#FF9800]"
                    : "bg-[#F9FAFB] border-[#E5E7EB]"
                }`}
              >
                <Text
                  className={`text-[12px] font-semibold ${
                    isSelected ? "text-white" : "text-[#4B5563]"
                  }`}
                >
                  {tab.label}
                </Text>
                <View
                  className={`ml-1.5 px-1.5 py-0.2 rounded-full ${
                    isSelected ? "bg-white/30" : "bg-[#E5E7EB]"
                  }`}
                >
                  <Text
                    className={`text-[10px] font-bold ${
                      isSelected ? "text-white" : "text-[#4B5563]"
                    }`}
                  >
                    {count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {recipes.length > 2 ? (
          <View className="h-10 flex-row items-center rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-3 my-1">
            <Ionicons name="search" size={16} color="#9CA3AF" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search by recipe title..."
              placeholderTextColor="#9CA3AF"
              className="ml-2 flex-1 text-[13px] text-black"
            />
            {search.length > 0 ? (
              <TouchableOpacity onPress={() => setSearch("")}>
                <Ionicons name="close-circle" size={16} color="#9CA3AF" />
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
      </View>

      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#FF9800" />
        </View>
      ) : filteredRecipes.length === 0 ? (
        <View className="flex-1 justify-center items-center px-8">
          <Ionicons name="restaurant-outline" size={54} color="#D1D5DB" />
          <Text className="text-[#111827] text-base font-bold text-center mt-4">
            {recipes.length === 0
              ? "No Recipes Uploaded Yet"
              : `No ${activeTab !== "all" ? activeTab : ""} Recipes Found`}
          </Text>
          <Text className="text-[#6B7280] text-sm text-center mt-1.5 leading-5 max-w-[280px]">
            {recipes.length === 0
              ? "Share your favorite culinary creations and spice blends with the Asian Spices community."
              : "Try switching tabs or adjusting your search term."}
          </Text>
          <TouchableOpacity
            onPress={() => setUploadVisible(true)}
            className="bg-[#FF9800] rounded-full px-6 py-3 mt-6 flex-row items-center shadow-xs"
            activeOpacity={0.85}
          >
            <Ionicons name="cloud-upload-outline" size={18} color="#FFFFFF" />
            <Text className="text-white text-[15px] font-semibold ml-2">
              Upload Recipe
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}
        >
          {filteredRecipes.map((recipe) => (
            <SubmittedRecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </ScrollView>
      )}

      <UploadReelModal
        visible={uploadVisible}
        onClose={() => setUploadVisible(false)}
        onSubmit={handleUploadRecipe}
      />
    </View>
  );
}
