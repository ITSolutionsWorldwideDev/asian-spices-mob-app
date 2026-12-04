import AuthTextField from "@/features/auth/components/AuthTextField";
// import SocialButton from "@/features/auth/components/SocialButton";
import { useCart } from "@/features/cart/contexts/CartContext";
import { useWishlist } from "@/features/wishlist/contexts/WishlistContext";
import { login } from "@/features/auth/services/authService";
// import { AntDesign, FontAwesome } from "@expo/vector-icons";
import { showAlert } from "@/shared/utils/alert";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const ORANGE = "#FF9800";

export default function LoginScreen() {
  const router = useRouter();
  const { refreshWishlist } = useWishlist();
  const { refreshCart } = useCart();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [generalError, setGeneralError] = useState("");
  const [loading, setLoading] = useState(false);

  const isValidEmail = (value: string) => /\S+@\S+\.\S+/.test(value);

  const handleLogin = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();
    let hasError = false;

    setEmailError("");
    setPasswordError("");
    setGeneralError("");

    if (!trimmedEmail) {
      setEmailError("Email is required.");
      hasError = true;
    } else if (!isValidEmail(trimmedEmail)) {
      setEmailError("Please enter a valid email address.");
      hasError = true;
    }

    if (!trimmedPassword) {
      setPasswordError("Password is required.");
      hasError = true;
    } else if (trimmedPassword.length < 6) {
      setPasswordError("Password must be at least 6 characters.");
      hasError = true;
    }

    if (hasError) return;

    try {
      setLoading(true);
      await login({ email: trimmedEmail, password: trimmedPassword });
      await Promise.all([refreshWishlist(), refreshCart()]);
      router.replace("/(tabs)");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to login";
      setGeneralError(message);
      showAlert("Login failed", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          className="flex-1 px-6"
          contentContainerClassName="flex-grow pb-8"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="items-center mt-8 mb-6">
            <Image
              source={require("../../../assets/images/asian-spices-web-logo.png")}
              style={{ width: 180, height: 90 }}
              resizeMode="contain"
              accessibilityLabel="Asian Spices logo"
            />
          </View>

          <Text className="text-[32px] font-bold text-black mb-10">
            Welcome Back!
          </Text>

          <View className="gap-4">
            <View>
              <AuthTextField
                icon="person-outline"
                placeholder="Email"
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  if (emailError) setEmailError("");
                  if (generalError) setGeneralError("");
                }}
                keyboardType="email-address"
                autoComplete="email"
              />
              {emailError ? (
                <Text className="text-[#EF4444] text-xs mt-1.5 ml-1">{emailError}</Text>
              ) : null}
            </View>

            <View>
              <AuthTextField
                icon="lock-closed-outline"
                placeholder="Password"
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  if (passwordError) setPasswordError("");
                  if (generalError) setGeneralError("");
                }}
                isPassword
                autoComplete="password"
              />
              {passwordError ? (
                <Text className="text-[#EF4444] text-xs mt-1.5 ml-1">{passwordError}</Text>
              ) : null}
            </View>
          </View>

          {generalError ? (
            <View className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl">
              <Text className="text-[#EF4444] text-xs text-center font-medium">
                {generalError}
              </Text>
            </View>
          ) : null}

          <TouchableOpacity
            onPress={() => router.push("/forgot-password")}
            activeOpacity={0.7}
            className="self-end mt-3"
          >
            <Text className="text-[#9CA3AF] text-sm">Forgot password?</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
            className="bg-[#FF9800] h-[52px] rounded-2xl justify-center items-center mt-8"
            style={{
              shadowColor: ORANGE,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.2,
              shadowRadius: 8,
              elevation: 4,
              opacity: loading ? 0.7 : 1,
            }}
          >
            <Text className="text-white text-base font-semibold">
              {loading ? "Logging in..." : "Login"}
            </Text>
          </TouchableOpacity>

          <View className="flex-1 justify-end items-center mt-12">
            <TouchableOpacity
              onPress={() => router.push("/signup")}
              activeOpacity={0.7}
              className="flex-row items-center"
            >
              <Text className="text-[#9CA3AF] text-sm">Create An Account </Text>
              <Text className="text-[#FF9800] text-sm underline font-medium">Sign Up</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
