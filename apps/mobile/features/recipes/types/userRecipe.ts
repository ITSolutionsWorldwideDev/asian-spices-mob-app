export type UserRecipeSubmission = {
  id: string;
  title: string;
  slug?: string | null;
  shortDescription?: string | null;
  thumbnailUrl?: string | null;
  youtubeUrl?: string | null;
  status: "pending" | "approved" | "rejected" | "published" | "draft" | string;
  createdAt: string;
};

export type RecipeStatusType = "all" | "pending" | "approved" | "rejected";

export type RecipeStatusDisplay = {
  label: "Pending" | "Approved" | "Rejected";
  badgeBg: string;
  badgeTextColor: string;
  badgeBorderColor: string;
  icon: "time" | "checkmark-circle" | "close-circle";
  description: string;
};

export function getRecipeStatusDisplay(status?: string | null): RecipeStatusDisplay {
  const norm = (status || "").toLowerCase().trim();

  if (norm === "published" || norm === "approved") {
    return {
      label: "Approved",
      badgeBg: "#DCFCE7",
      badgeTextColor: "#15803D",
      badgeBorderColor: "#86EFAC",
      icon: "checkmark-circle",
      description: "Approved and visible to the community.",
    };
  }

  if (norm === "rejected" || norm === "declined") {
    return {
      label: "Rejected",
      badgeBg: "#FEE2E2",
      badgeTextColor: "#B91C1C",
      badgeBorderColor: "#FCA5A5",
      icon: "close-circle",
      description: "Recipe submission was not approved.",
    };
  }

  // Default: Pending (matches 'pending', 'draft', 'submitted', etc.)
  return {
    label: "Pending",
    badgeBg: "#FEF3C7",
    badgeTextColor: "#B45309",
    badgeBorderColor: "#FDE68A",
    icon: "time",
    description: "Under review by our culinary team.",
  };
}
