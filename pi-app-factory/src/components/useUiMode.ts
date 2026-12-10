"use client";
import { useSyncExternalStore } from "react";
import { getUiMode, subscribeUiMode, type UiMode } from "@/lib/simple";

/** Chế độ giao diện (Đơn giản / Chuyên gia), lưu trong trình duyệt. Mặc định: Đơn giản. */
export function useUiMode(): UiMode {
  return useSyncExternalStore(subscribeUiMode, getUiMode, () => "simple");
}
