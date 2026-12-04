import { useCart } from "@/features/cart/contexts/CartContext";
import { useMenuDrawer } from "@/shared/providers/MenuDrawerProvider";
import { getUnreadCount } from "@/features/profile/services/notificationService";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type AppHeaderProps = {
  searchPlaceholder?: string;
  showSearch?: boolean;
  children?: React.ReactNode;
  contentPaddingBottom?: number;
};

export default function AppHeader({
  searchPlaceholder = "Search spices, recipes...",
  showSearch = true,
  children,
  contentPaddingBottom = 14,
}: AppHeaderProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { openDrawer } = useMenuDrawer();
  const { uniqueItemCount } = useCart();
  const [unreadCount, setUnreadCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      getUnreadCount()
        .then(setUnreadCount)
        .catch(console.error);
    }, [])
  );

  return (
    <LinearGradient
      colors={["#FF9800", "#E53935"]}
      start={{ x: 0, y: 0.5 }}
      end={{ x: 1, y: 0.5 }}
      style={{
        paddingTop: insets.top + 8,
        paddingBottom: contentPaddingBottom,
        paddingHorizontal: 16,
      }}
    >
      {/* Top Row: Hamburger Menu, Brand Logo, Notifications, Cart */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2.5">
          <TouchableOpacity
            onPress={openDrawer}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            className="w-10 h-10 items-center justify-center rounded-full bg-white/15 active:bg-white/25"
            accessibilityLabel="Open sidebar menu"
          >
            <Ionicons name="menu" size={26} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push("/(tabs)")}
            className="bg-white rounded-lg px-2 py-0.5 justify-center items-center shadow-xs h-[30px]"
            accessibilityLabel="Asian Spices Home"
          >
            <Image
              source={require("@/assets/images/asian-spices-web-logo.png")}
              style={{ width: 52, height: 22 }}
              contentFit="contain"
              accessibilityLabel="Asian Spices logo"
            />
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            onPress={() => router.push("/notifications")}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            className="w-10 h-10 items-center justify-center rounded-full bg-white/15 active:bg-white/25"
            accessibilityLabel="Notifications"
          >
            <View>
              <Ionicons name="notifications-outline" size={22} color="#FFFFFF" />
              {unreadCount > 0 ? (
                <View className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] rounded-full bg-white justify-center items-center px-1">
                  <Text className="text-[#E53935] text-[10px] font-bold">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </Text>
                </View>
              ) : null}
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push("/cart")}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            className="w-10 h-10 items-center justify-center rounded-full bg-white/15 active:bg-white/25"
            accessibilityLabel="Shopping Cart"
          >
            <View>
              <Ionicons name="cart-outline" size={22} color="#FFFFFF" />
              {uniqueItemCount > 0 ? (
                <View className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] rounded-full bg-white justify-center items-center px-1">
                  <Text className="text-[#FF9800] text-[10px] font-bold">
                    {uniqueItemCount > 99 ? "99+" : uniqueItemCount}
                  </Text>
                </View>
              ) : null}
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Bar Row */}
      {showSearch ? (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push("/search")}
          className="flex-row items-center bg-white rounded-full px-3.5 h-[40px] mt-2.5 shadow-xs"
        >
          <Ionicons name="search" size={18} color="#9CA3AF" />
          <Text
            className="flex-1 ml-2 text-[14px] text-[#6B7280]"
            numberOfLines={1}
          >
            {searchPlaceholder}
          </Text>
        </TouchableOpacity>
      ) : null}

      {children}
    </LinearGradient>
  );
}
