import React from "react";
import { Text, View } from "react-native";

type ProfileMenuSectionProps = {
  title: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
};

export default function ProfileMenuSection({
  title,
  headerRight,
  children,
}: ProfileMenuSectionProps) {
  return (
    <View className="mb-5">
      <View className="flex-row items-center justify-between mb-2 px-1">
        <Text className="text-[12px] font-bold text-[#9CA3AF] tracking-wide">
          {title}
        </Text>
        {headerRight}
      </View>
      <View className="bg-white rounded-2xl overflow-hidden border border-[#F0F0F0]">
        {children}
      </View>
    </View>
  );
}
