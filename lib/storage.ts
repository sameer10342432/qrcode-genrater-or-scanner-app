import AsyncStorage from "@react-native-async-storage/async-storage";

export interface ScanRecord {
  id: string;
  type: ScanType;
  data: string;
  timestamp: number;
  isFavorite: boolean;
  isPinned: boolean;
}

export type ScanType =
  | "url"
  | "phone"
  | "email"
  | "wifi"
  | "text"
  | "product"
  | "sms"
  | "contact";

export interface AppSettings {
  darkMode: "system" | "light" | "dark";
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  autoOpenLinks: boolean;
  autoCopyClipboard: boolean;
  productLookupEnabled: boolean;
}

export interface ProductInfo {
  title: string;
  brand: string;
  category: string;
  description: string;
  images: string[];
  stores: { name: string; price: string; link: string; currency: string }[];
  barcode: string;
}

const HISTORY_KEY = "@scanova_history";
const SETTINGS_KEY = "@scanova_settings";

export const defaultSettings: AppSettings = {
  darkMode: "system",
  soundEnabled: true,
  vibrationEnabled: true,
  autoOpenLinks: false,
  autoCopyClipboard: false,
  productLookupEnabled: true,
};

export function detectScanType(data: string): ScanType {
  const trimmed = data.trim();
  if (/^https?:\/\//i.test(trimmed) || /^www\./i.test(trimmed)) return "url";
  if (/^tel:/i.test(trimmed) || /^\+?\d[\d\s\-()]{6,}$/.test(trimmed))
    return "phone";
  if (/^mailto:/i.test(trimmed) || /^[\w.+-]+@[\w-]+\.[\w.]+$/.test(trimmed))
    return "email";
  if (/^WIFI:/i.test(trimmed)) return "wifi";
  if (/^SMSTO:/i.test(trimmed) || /^sms:/i.test(trimmed)) return "sms";
  if (/^BEGIN:VCARD/i.test(trimmed) || /^MECARD:/i.test(trimmed))
    return "contact";
  if (/^\d{8,14}$/.test(trimmed)) return "product";
  return "text";
}

export function getScanTypeLabel(type: ScanType): string {
  const labels: Record<ScanType, string> = {
    url: "Website",
    phone: "Phone",
    email: "Email",
    wifi: "WiFi",
    text: "Text",
    product: "Product",
    sms: "SMS",
    contact: "Contact",
  };
  return labels[type];
}

export function getScanTypeIcon(type: ScanType): {
  name: string;
  family: "Ionicons" | "MaterialIcons" | "Feather";
} {
  const icons: Record<
    ScanType,
    { name: string; family: "Ionicons" | "MaterialIcons" | "Feather" }
  > = {
    url: { name: "globe", family: "Feather" },
    phone: { name: "phone", family: "Feather" },
    email: { name: "mail", family: "Feather" },
    wifi: { name: "wifi", family: "Feather" },
    text: { name: "file-text", family: "Feather" },
    product: { name: "shopping-bag", family: "Feather" },
    sms: { name: "message-circle", family: "Feather" },
    contact: { name: "user", family: "Feather" },
  };
  return icons[type];
}

export async function loadHistory(): Promise<ScanRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(HISTORY_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

export async function saveHistory(records: ScanRecord[]): Promise<void> {
  try {
    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(records));
  } catch {}
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...defaultSettings, ...JSON.parse(raw) };
  } catch {}
  return defaultSettings;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
}
