import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMembership(membership?: string | null): string {
  switch (membership) {
    case "creator_basic":
      return "Creator Basic";
    case "pro_streamer":
      return "Pro Streamer";
    case "broadcast_empire":
      return "Broadcast Empire";
    default:
      return membership ? membership.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "Free Tier";
  }
}