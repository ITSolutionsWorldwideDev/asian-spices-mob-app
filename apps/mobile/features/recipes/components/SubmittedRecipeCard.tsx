import React from "react";
import {
  Alert,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  type UserRecipeSubmission,
  getRecipeStatusDisplay,
} from "@/features/recipes/types/userRecipe";

type SubmittedRecipeCardProps = {
  recipe: UserRecipeSubmission;
  compact?: boolean;
};

function formatSubmissionDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "Recently submitted";
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "Recently submitted";
  }
}

export default function SubmittedRecipeCard({
  recipe,
  compact = false,
}: SubmittedRecipeCardProps) {
  const router = useRouter();
  const statusInfo = getRecipeStatusDisplay(recipe.status);
  const formattedDate = formatSubmissionDate(recipe.createdAt);
  const imageUri =
    recipe.thumbnailUrl?.trim() ||
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80";

  const handlePress = () => {
    const norm = (recipe.status || "").toLowerCase().trim();
    if (norm === "published" || norm === "approved") {
      router.push({ pathname: "/recipe/[id]", params: { id: recipe.id } });
      return;
    }

    if (norm === "rejected" || norm === "declined") {
      Alert.alert(
        "Recipe Submission Status",
        `"${recipe.title}" was not approved by our review team. Please ensure videos meet community guidelines and all required ingredients are included.`,
        [{ text: "OK" }],
      );
      return;
    }

    // Pending
    Alert.alert(
      "Recipe Under Review",
      `"${recipe.title}" is currently pending approval. Our team reviews all recipe submissions before publishing them to the catalog.`,
      [{ text: "Got it" }],
    );
  };

  if (compact) {
    return (
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.85}
        className="bg-white rounded-2xl border border-[#E5E7EB] p-3 mb-2.5 flex-row items-center overflow-hidden"
      >
        <Image
          source={{ uri: imageUri }}
          style={{ width: 64, height: 64, borderRadius: 12 }}
          contentFit="cover"
        />
        <View className="flex-1 ml-3 mr-2">
          <Text className="text-[14px] font-bold text-black" numberOfLines={1}>
            {recipe.title}
          </Text>
          <Text className="text-[11px] text-[#6B7280] mt-0.5">
            Submitted {formattedDate}
          </Text>
          <View className="flex-row items-center mt-1">
            <View
              className="flex-row items-center px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: statusInfo.badgeBg,
                borderColor: statusInfo.badgeBorderColor,
                borderWidth: 1,
              }}
            >
              <Ionicons
                name={statusInfo.icon}
                size={11}
                color={statusInfo.badgeTextColor}
              />
              <Text
                className="text-[10px] font-bold ml-1"
                style={{ color: statusInfo.badgeTextColor }}
              >
                {statusInfo.label}
              </Text>
            </View>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.88}
      className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden mb-3.5 shadow-xs"
    >
      <View className="relative h-[150px] w-full bg-[#F3F4F6]">
        <Image
          source={{ uri: imageUri }}
          style={{ width: "100%", height: "100%" }}
          contentFit="cover"
        />

        {/* Status Badge */}
        <View className="absolute top-2.5 right-2.5">
          <View
            className="flex-row items-center px-2.5 py-1 rounded-full shadow-sm"
            style={{
              backgroundColor: statusInfo.badgeBg,
              borderColor: statusInfo.badgeBorderColor,
              borderWidth: 1,
            }}
          >
            <Ionicons
              name={statusInfo.icon}
              size={12}
              color={statusInfo.badgeTextColor}
            />
            <Text
              className="text-[11px] font-bold ml-1 tracking-wide"
              style={{ color: statusInfo.badgeTextColor }}
            >
              {statusInfo.label.toUpperCase()}
            </Text>
          </View>
        </View>

        {recipe.youtubeUrl ? (
          <View className="absolute bottom-2.5 left-2.5 bg-black/60 rounded-full px-2 py-0.5 flex-row items-center">
            <Ionicons name="logo-youtube" size={12} color="#EF4444" />
            <Text className="text-white text-[10px] font-medium ml-1">Video Recipe</Text>
          </View>
        ) : null}
      </View>

      <View className="p-3.5">
        <View className="flex-row items-start justify-between">
          <Text className="text-[15px] font-bold text-black flex-1 mr-2" numberOfLines={1}>
            {recipe.title}
          </Text>
        </View>

        {recipe.shortDescription ? (
          <Text className="text-[12px] text-[#6B7280] mt-1 leading-[18px]" numberOfLines={2}>
            {recipe.shortDescription}
          </Text>
        ) : null}

        <View className="h-px bg-[#F3F4F6] my-2.5" />

        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <Ionicons name="calendar-outline" size={13} color="#9CA3AF" />
            <Text className="text-[11px] text-[#9CA3AF] ml-1">
              Submitted: {formattedDate}
            </Text>
          </View>

          <Text
            className="text-[11px] font-medium"
            style={{ color: statusInfo.badgeTextColor }}
          >
            {statusInfo.description}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}
