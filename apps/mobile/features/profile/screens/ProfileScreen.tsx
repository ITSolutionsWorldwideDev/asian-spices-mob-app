import AppHeader from "@/shared/components/AppHeader";
import ProfileMenuItem from "@/features/profile/components/ProfileMenuItem";
import ProfileMenuSection from "@/features/profile/components/ProfileMenuSection";
import ProfileStatCard from "@/features/profile/components/ProfileStatCard";
import SubmittedRecipeCard from "@/features/recipes/components/SubmittedRecipeCard";
import UploadReelModal from "@/features/reels/components/UploadReelModal";
import { uploadReel } from "@/features/reels/services/reelService";
import { getUserSubmittedRecipes } from "@/features/recipes/services/userRecipeService";
import type { UserRecipeSubmission } from "@/features/recipes/types/userRecipe";
import { useCart } from "@/features/cart/contexts/CartContext";
import { useWishlist } from "@/features/wishlist/contexts/WishlistContext";
import { logout } from "@/features/auth/services/authService";
import { getAddresses } from "@/features/profile/services/addressService";
import { getOrders } from "@/features/orders/services/orderService";
import { getProfileData } from "@/features/profile/services/profileService";
import type { UserProfile } from "@/features/profile/types/profile";
import {
  DELETE_ACCOUNT_URL,
  PRIVACY_POLICY_URL,
} from "@/shared/constants/legalUrls";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  DeviceEventEmitter,
  Linking,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

async function safeCount<T>(promise: Promise<T[]>, fallback = 0): Promise<number> {
  try {
    const data = await promise;
    return data.length;
  } catch {
    return fallback;
  }
}

function ProfileHeaderInfo({ user }: { user: UserProfile }) {
  return (
    <View className="flex-row items-center mt-5">
      <View className="relative mr-4">
        {user.avatar ? (
          <Image
            source={{ uri: user.avatar }}
            style={{ width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: "#FFFFFF" }}
            contentFit="cover"
          />
        ) : (
          <View
            className="justify-center items-center bg-white/20"
            style={{ width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: "#FFFFFF" }}
          >
            <Ionicons name="person" size={32} color="#FFFFFF" />
          </View>
        )}
        <TouchableOpacity
          activeOpacity={0.8}
          className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-[#FF9800] border-2 border-white justify-center items-center"
        >
          <Ionicons name="pencil" size={14} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
      <View className="flex-1">
        <Text className="text-white text-[20px] font-bold">{user.name}</Text>
        <Text className="text-white/90 text-[14px] mt-1">{user.email}</Text>
        <Text className="text-white/90 text-[14px] mt-0.5">{user.phone}</Text>
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const { items: wishlistItems, resetLocalWishlist } = useWishlist();
  const { resetLocalCart } = useCart();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reviewCount, setReviewCount] = useState(0);
  const [orderCount, setOrderCount] = useState(0);
  const [addressCount, setAddressCount] = useState(0);
  const [submittedRecipes, setSubmittedRecipes] = useState<UserRecipeSubmission[]>([]);
  const [uploadVisible, setUploadVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadProfile = useCallback(async () => {
    const profile = await getProfileData();
    const [ordersCount, addressesCount, userRecipes] = await Promise.all([
      safeCount(getOrders()),
      safeCount(getAddresses()),
      getUserSubmittedRecipes().catch(() => []),
    ]);

    setUser(profile.user);
    setReviewCount(profile.reviewCount);
    setOrderCount(ordersCount);
    setAddressCount(addressesCount);
    setSubmittedRecipes(userRecipes);
    setErrorMessage(null);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadProfile()
        .catch((error) => {
          console.error(error);
          setErrorMessage(error instanceof Error ? error.message : "Unable to load profile");
        })
        .finally(() => setLoading(false));
    }, [loadProfile])
  );

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener("user_recipe_submitted", () => {
      loadProfile().catch(console.error);
    });
    return () => sub.remove();
  }, [loadProfile]);

  const handleUploadRecipe = async (input: Parameters<typeof uploadReel>[0]) => {
    await uploadReel(input);
    await loadProfile();
  };

  const handleLogout = async () => {
    if (loggingOut) return;

    try {
      setLoggingOut(true);
      await logout();
      resetLocalWishlist();
      resetLocalCart();
      setUser(null);
      router.replace("/login");
    } catch (error) {
      console.error(error);
      Alert.alert("Logout failed", "Could not log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-[#F5F5F5] justify-center items-center">
        <ActivityIndicator size="large" color="#FF9800" />
      </View>
    );
  }

  if (!user) {
    return (
      <View className="flex-1 bg-[#F5F5F5] justify-center items-center px-6">
        <Text className="text-[#111827] text-base font-semibold text-center">Profile unavailable</Text>
        <Text className="text-[#6B7280] text-sm text-center mt-2">
          {errorMessage ?? "Please login again and try loading your profile."}
        </Text>
        <TouchableOpacity
          onPress={() => {
            setLoading(true);
            loadProfile()
              .catch((error) => {
                console.error(error);
                setErrorMessage(error instanceof Error ? error.message : "Unable to load profile");
              })
              .finally(() => setLoading(false));
          }}
          activeOpacity={0.85}
          className="bg-[#FF9800] h-[44px] px-5 rounded-xl justify-center items-center mt-5"
        >
          <Text className="text-white text-sm font-semibold">Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const addressSubtitle =
    addressCount === 0
      ? "No saved addresses"
      : `${addressCount} saved address${addressCount === 1 ? "" : "es"}`;

  // Payment Methods temporarily hidden from profile/settings.
  // const paymentSubtitle =
  //   paymentCount === 0
  //     ? "No payment methods saved"
  //     : `${paymentCount} payment method${paymentCount === 1 ? "" : "s"} saved`;

  return (
    <View className="flex-1 bg-[#F5F5F5]">
      <AppHeader searchPlaceholder="Search spices, recipes..." contentPaddingBottom={48}>
        <ProfileHeaderInfo user={user} />
      </AppHeader>

      <View className="flex-row px-4 -mt-7 mb-4 gap-2 z-10">
        <ProfileStatCard
          value={orderCount}
          label="Orders"
          onPress={() => router.push("/my-orders")}
        />
        <ProfileStatCard
          value={wishlistItems.length}
          label="Wishlist"
          onPress={() => router.push("/wishlist")}
        />
        <ProfileStatCard
          value={submittedRecipes.length}
          label="Recipes"
          onPress={() => router.push("/my-recipes")}
        />
        <ProfileStatCard value={reviewCount} label="Reviews" />
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 pb-6"
        showsVerticalScrollIndicator={false}
      >
        <ProfileMenuSection title="ACCOUNT">
          <ProfileMenuItem
            icon="person-outline"
            title="Edit Profile"
            onPress={() => router.push("/edit-profile")}
          />
          <ProfileMenuItem
            icon="location-outline"
            title="Addresses"
            subtitle={addressSubtitle}
            onPress={() => router.push("/my-addresses")}
            showDivider={false}
          />
        </ProfileMenuSection>

        <ProfileMenuSection title="ORDERS & ACTIVITY">
          <ProfileMenuItem
            icon="cube-outline"
            title="My Orders"
            subtitle="Track and manage orders"
            onPress={() => router.push("/my-orders")}
          />
          <ProfileMenuItem
            icon="restaurant-outline"
            title="My Recipes"
            subtitle={
              submittedRecipes.length === 0
                ? "No recipes submitted"
                : `${submittedRecipes.length} recipe${submittedRecipes.length === 1 ? "" : "s"} submitted`
            }
            onPress={() => router.push("/my-recipes")}
          />
          <ProfileMenuItem
            icon="heart-outline"
            title="Wishlist"
            subtitle="Your saved items"
            onPress={() => router.push("/wishlist")}
            showDivider={false}
          />
        </ProfileMenuSection>

        {/* My Submitted Recipes Section */}
        <ProfileMenuSection
          title="MY SUBMITTED RECIPES"
          headerRight={
            submittedRecipes.length > 0 ? (
              <TouchableOpacity
                onPress={() => router.push("/my-recipes")}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text className="text-[#FF9800] text-[12px] font-bold">
                  View All ({submittedRecipes.length}) →
                </Text>
              </TouchableOpacity>
            ) : undefined
          }
        >
          {submittedRecipes.length === 0 ? (
            <View className="py-5 px-4 items-center">
              <View className="w-12 h-12 rounded-full bg-[#FFF7ED] items-center justify-center mb-2">
                <Ionicons name="restaurant-outline" size={24} color="#FF9800" />
              </View>
              <Text className="text-[14px] font-bold text-black">
                No recipes submitted yet
              </Text>
              <Text className="text-[12px] text-[#6B7280] text-center mt-1 mb-3.5 leading-[18px]">
                Share your delicious recipes with our community and track their approval status here.
              </Text>
              <TouchableOpacity
                onPress={() => setUploadVisible(true)}
                className="bg-[#FF9800] px-5 py-2.5 rounded-full flex-row items-center shadow-xs"
                activeOpacity={0.85}
              >
                <Ionicons name="cloud-upload-outline" size={16} color="#FFFFFF" />
                <Text className="text-white text-[13px] font-bold ml-1.5">
                  Submit a Recipe
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="p-3">
              {submittedRecipes.slice(0, 3).map((recipe) => (
                <SubmittedRecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  compact={true}
                />
              ))}
              <View className="flex-row items-center justify-between pt-2 border-t border-[#F3F4F6] mt-1">
                <TouchableOpacity
                  onPress={() => setUploadVisible(true)}
                  className="flex-row items-center py-1"
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                >
                  <Ionicons name="add-circle-outline" size={18} color="#FF9800" />
                  <Text className="text-[#FF9800] text-[13px] font-semibold ml-1">
                    Upload New
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => router.push("/my-recipes")}
                  className="flex-row items-center py-1"
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                >
                  <Text className="text-[#4B5563] text-[12px] font-medium mr-0.5">
                    Manage & Track
                  </Text>
                  <Ionicons name="chevron-forward" size={14} color="#4B5563" />
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ProfileMenuSection>

        <ProfileMenuSection title="SUPPORT & SETTINGS">
          <ProfileMenuItem
            icon="help-circle-outline"
            title="Help & Support"
            onPress={() => router.push("/help-support")}
          />
          <ProfileMenuItem
            icon="settings-outline"
            title="Settings"
            onPress={() => router.push("/settings")}
          />
          <ProfileMenuItem
            icon="document-text-outline"
            title="Privacy Policy"
            onPress={() => {
              void Linking.openURL(PRIVACY_POLICY_URL);
            }}
          />
          <ProfileMenuItem
            icon="trash-outline"
            title="Delete Account"
            subtitle="Request account & data deletion"
            showDivider={false}
            onPress={() => {
              void Linking.openURL(DELETE_ACCOUNT_URL);
            }}
          />
        </ProfileMenuSection>

        <TouchableOpacity
          onPress={handleLogout}
          disabled={loggingOut}
          activeOpacity={0.85}
          className="mt-2 bg-white rounded-2xl border border-[#FECACA] px-4 py-4 flex-row items-center justify-center"
        >
          <Ionicons name="log-out-outline" size={20} color="#DC2626" />
          <Text className="text-[#DC2626] text-[15px] font-semibold ml-2">
            {loggingOut ? "Logging out..." : "Logout"}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <UploadReelModal
        visible={uploadVisible}
        onClose={() => setUploadVisible(false)}
        onSubmit={handleUploadRecipe}
      />
    </View>
  );
}
