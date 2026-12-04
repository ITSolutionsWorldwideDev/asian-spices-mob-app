import {
  buildYouTubeEmbedHtml,
  extractYouTubeVideoId,
  formatCompactCount,
  formatVideoClock,
  getYouTubeStatsMap,
  getYouTubeThumbnail,
  isDirectVideoUrl,
  REEL_EMBED_ORIGIN,
} from "@/shared/services/api/recipeVideo";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as Linking from "expo-linking";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useMemo, useState } from "react";
import { Platform, Text, TouchableOpacity, View } from "react-native";
import { WebView } from "react-native-webview";

type RecipeVideoCardProps = {
  title: string;
  youtubeUrl?: string;
  youtubeVideoId?: string;
  thumbnailUrl: string;
  totalViews?: number;
  totalTimeMinutes?: number | null;
};

function DirectVideoPlayer({ url }: { url: string }) {
  const player = useVideoPlayer(url, (instance) => {
    instance.play();
  });

  return (
    <VideoView
      player={player}
      style={{ width: "100%", height: "100%" }}
      nativeControls
      contentFit="contain"
    />
  );
}

function formatFallbackDuration(totalTimeMinutes?: number | null) {
  if (totalTimeMinutes == null || totalTimeMinutes <= 0) return "";
  if (totalTimeMinutes >= 60) {
    const h = Math.floor(totalTimeMinutes / 60);
    const m = totalTimeMinutes % 60;
    return m ? `${h}h ${m}m` : `${h}h`;
  }
  return `${totalTimeMinutes} min`;
}

export default function RecipeVideoCard({
  title,
  youtubeUrl,
  youtubeVideoId,
  thumbnailUrl,
  totalViews = 0,
  totalTimeMinutes = null,
}: RecipeVideoCardProps) {
  const [playing, setPlaying] = useState(false);
  const [ytStats, setYtStats] = useState<{
    views: number;
    likes: number;
    durationSeconds: number;
  }>({ views: 0, likes: 0, durationSeconds: 0 });

  const videoId = useMemo(
    () => youtubeVideoId?.trim() || extractYouTubeVideoId(youtubeUrl) || null,
    [youtubeVideoId, youtubeUrl],
  );
  const directVideoUrl = useMemo(
    () => (!videoId && isDirectVideoUrl(youtubeUrl) ? youtubeUrl! : null),
    [videoId, youtubeUrl],
  );
  const canPlay = Boolean(videoId || directVideoUrl);

  const previewImage = useMemo(() => {
    if (videoId) {
      return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
    }
    return thumbnailUrl || getYouTubeThumbnail(youtubeUrl);
  }, [thumbnailUrl, videoId, youtubeUrl]);

  const youtubeHtml = useMemo(() => {
    if (!videoId) return null;
    return buildYouTubeEmbedHtml(videoId, false, { controls: true, loop: false });
  }, [videoId]);

  useEffect(() => {
    setPlaying(false);
  }, [videoId, directVideoUrl]);

  useEffect(() => {
    if (!videoId) return;
    let active = true;

    getYouTubeStatsMap([videoId])
      .then((map) => {
        if (!active) return;
        const entry = map[videoId];
        if (entry) {
          setYtStats({
            views: entry.views,
            likes: entry.likes,
            durationSeconds: entry.durationSeconds,
          });
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [videoId]);

  const displayViews = Math.max(totalViews, ytStats.views);
  const displayDuration =
    formatVideoClock(ytStats.durationSeconds) ||
    formatFallbackDuration(totalTimeMinutes);
  const watchExternalUrl =
    youtubeUrl?.trim() ||
    (videoId ? `https://www.youtube.com/watch?v=${videoId}` : null);

  return (
    <View className="mt-4 rounded-2xl border border-[#E5E7EB] bg-white p-4">
      <View
        className="w-full overflow-hidden rounded-xl bg-[#111827] relative"
        style={{ aspectRatio: 16 / 10 }}
      >
        {playing && videoId ? (
          Platform.OS === "web" ? (
            React.createElement("iframe", {
              src: `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`,
              title: `${title} video`,
              style: { width: "100%", height: "100%", border: 0 },
              allow:
                "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
              allowFullScreen: true,
            })
          ) : youtubeHtml ? (
            <WebView
              source={{ html: youtubeHtml, baseUrl: REEL_EMBED_ORIGIN }}
              style={{ width: "100%", height: "100%" }}
              javaScriptEnabled
              domStorageEnabled
              allowsInlineMediaPlayback
              allowsFullscreenVideo
              mediaPlaybackRequiresUserAction={false}
              originWhitelist={["*"]}
            />
          ) : null
        ) : playing && directVideoUrl ? (
          <DirectVideoPlayer url={directVideoUrl} />
        ) : (
          <TouchableOpacity
            activeOpacity={canPlay ? 0.88 : 1}
            disabled={!canPlay}
            onPress={() => setPlaying(true)}
            className="w-full h-full justify-center items-center"
          >
            <Image
              source={{ uri: previewImage }}
              style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
              contentFit="cover"
            />
            {canPlay ? (
              <View className="w-full h-full bg-black/20 justify-center items-center">
                <View className="w-14 h-14 rounded-full bg-white/95 justify-center items-center shadow-md">
                  <Ionicons name="play" size={26} color="#111827" style={{ marginLeft: 3 }} />
                </View>
              </View>
            ) : null}
          </TouchableOpacity>
        )}
      </View>

      <Text className="text-[18px] font-bold text-[#0B1F44] mt-4">
        Watch the recipe
      </Text>
      <Text className="text-[#475569] text-sm mt-1.5 leading-5">
        {canPlay
          ? `Follow along with our step-by-step video guide to make the perfect ${title} at home.`
          : `Step-by-step video guide for ${title} is currently unavailable.`}
      </Text>

      <View className="flex-row flex-wrap items-center gap-x-5 gap-y-2 mt-3">
        <View className="flex-row items-center gap-1.5">
          <Ionicons name="eye-outline" size={16} color="#6B7280" />
          <Text className="text-[#4B5563] text-xs font-medium">
            {formatCompactCount(displayViews)} views
          </Text>
        </View>
        {displayDuration ? (
          <View className="flex-row items-center gap-1.5">
            <Ionicons name="time-outline" size={16} color="#6B7280" />
            <Text className="text-[#4B5563] text-xs font-medium">
              {displayDuration}
            </Text>
          </View>
        ) : null}
        <View className="flex-row items-center gap-1.5">
          <Ionicons name="heart-outline" size={16} color="#6B7280" />
          <Text className="text-[#4B5563] text-xs font-medium">
            {formatCompactCount(ytStats.likes)} likes
          </Text>
        </View>
      </View>

      {watchExternalUrl ? (
        <TouchableOpacity
          onPress={() => {
            void Linking.openURL(watchExternalUrl);
          }}
          activeOpacity={0.85}
          className="mt-3.5 flex-row items-center justify-center rounded-xl bg-[#FFF7ED] border border-[#FED7AA] py-2.5 px-3"
        >
          <Ionicons name="logo-youtube" size={18} color="#EA580C" />
          <Text className="text-[#EA580C] text-xs font-semibold ml-2">
            Open in YouTube
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
