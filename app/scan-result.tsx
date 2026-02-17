import React, { useCallback } from "react";
import {
  StyleSheet,
  View,
  Text,
  Pressable,
  ScrollView,
  Platform,
  Linking,
  Share,
  Alert,
} from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import * as WebBrowser from "expo-web-browser";
import QRCode from "react-native-qrcode-svg";
import { useThemeColors } from "@/constants/colors";
import { useTheme } from "@/lib/theme-context";
import { useScan } from "@/lib/scan-context";
import {
  ScanType,
  getScanTypeLabel,
  getScanTypeIcon,
} from "@/lib/storage";

function ActionButton({
  icon,
  label,
  onPress,
  color,
  bgColor,
}: {
  icon: string;
  label: string;
  onPress: () => void;
  color: string;
  bgColor: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        { backgroundColor: bgColor, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <Feather name={icon as any} size={20} color={color} />
      <Text style={[styles.actionLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

export default function ScanResultScreen() {
  const { isDark } = useTheme();
  const colors = useThemeColors(isDark);
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    id: string;
    data: string;
    type: string;
    timestamp: string;
  }>();

  const { toggleFavorite, togglePin, history } = useScan();

  const data = params.data || "";
  const type = (params.type || "text") as ScanType;
  const timestamp = parseInt(params.timestamp || "0", 10);
  const scanId = params.id || "";

  const record = history.find((r) => r.id === scanId);
  const isFavorite = record?.isFavorite || false;
  const isPinned = record?.isPinned || false;

  const iconInfo = getScanTypeIcon(type);
  const typeLabel = getScanTypeLabel(type);
  const date = new Date(timestamp);
  const dateStr = date.toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const timeStr = date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const handleCopy = useCallback(async () => {
    await Clipboard.setStringAsync(data);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Copied", "Scan result copied to clipboard.");
  }, [data]);

  const handleShare = useCallback(async () => {
    try {
      await Share.share({ message: data });
    } catch {}
  }, [data]);

  const handleOpenURL = useCallback(async () => {
    try {
      let url = data.trim();
      if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
      if (Platform.OS !== "web") {
        await WebBrowser.openBrowserAsync(url);
      } else {
        await Linking.openURL(url);
      }
    } catch {
      Alert.alert("Error", "Could not open URL.");
    }
  }, [data]);

  const handleCall = useCallback(async () => {
    const phone = data.replace(/^tel:/i, "").trim();
    try {
      await Linking.openURL(`tel:${phone}`);
    } catch {
      Alert.alert("Error", "Could not open phone dialer.");
    }
  }, [data]);

  const handleEmail = useCallback(async () => {
    const email = data.replace(/^mailto:/i, "").trim();
    try {
      await Linking.openURL(`mailto:${email}`);
    } catch {
      Alert.alert("Error", "Could not open email app.");
    }
  }, [data]);

  const handleSearch = useCallback(async () => {
    const query = encodeURIComponent(data);
    const url = `https://www.google.com/search?q=${query}`;
    if (Platform.OS !== "web") {
      await WebBrowser.openBrowserAsync(url);
    } else {
      await Linking.openURL(url);
    }
  }, [data]);

  const getSmartActions = (): { icon: string; label: string; onPress: () => void }[] => {
    const actions: { icon: string; label: string; onPress: () => void }[] = [];

    switch (type) {
      case "url":
        actions.push({ icon: "external-link", label: "Open in Browser", onPress: handleOpenURL });
        break;
      case "phone":
        actions.push({ icon: "phone", label: "Call", onPress: handleCall });
        break;
      case "email":
        actions.push({ icon: "mail", label: "Send Email", onPress: handleEmail });
        break;
      case "wifi":
        actions.push({ icon: "wifi", label: "WiFi Details", onPress: handleCopy });
        break;
      case "product":
        actions.push({
          icon: "package",
          label: "View Product Details",
          onPress: () => {
            router.push({
              pathname: "/product-detail",
              params: { barcode: data, scanId },
            });
          },
        });
        actions.push({ icon: "search", label: "Web Search", onPress: handleSearch });
        break;
      case "sms":
        actions.push({
          icon: "message-circle",
          label: "Send SMS",
          onPress: async () => {
            const smsData = data.replace(/^(sms:|SMSTO:)/i, "");
            try {
              await Linking.openURL(`sms:${smsData}`);
            } catch {}
          },
        });
        break;
      default:
        actions.push({ icon: "search", label: "Web Search", onPress: handleSearch });
        break;
    }

    return actions;
  };

  const smartActions = getSmartActions();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: (insets.top || webTopInset) + 8 },
      ]}
    >
      <View style={styles.headerRow}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={({ pressed }) => [
            styles.closeButton,
            { backgroundColor: colors.surfaceSecondary, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Ionicons name="close" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Scan Result
        </Text>
        <View style={styles.headerActions}>
          {scanId && (
            <>
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  togglePin(scanId);
                }}
                hitSlop={8}
              >
                <Ionicons
                  name={isPinned ? "pin" : "pin-outline"}
                  size={22}
                  color={isPinned ? colors.tint : colors.textTertiary}
                />
              </Pressable>
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  toggleFavorite(scanId);
                }}
                hitSlop={8}
              >
                <Ionicons
                  name={isFavorite ? "heart" : "heart-outline"}
                  size={22}
                  color={isFavorite ? colors.error : colors.textTertiary}
                />
              </Pressable>
            </>
          )}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: (insets.bottom || (Platform.OS === "web" ? 34 : 0)) + 40 },
        ]}
      >
        <View style={styles.resultCard}>
          <View
            style={[
              styles.typeIconLarge,
              { backgroundColor: colors.tintLight },
            ]}
          >
            <Feather
              name={iconInfo.name as any}
              size={28}
              color={colors.tint}
            />
          </View>
          <View
            style={[styles.typeBadgeLarge, { backgroundColor: colors.surfaceSecondary }]}
          >
            <Text style={[styles.typeBadgeText, { color: colors.textSecondary }]}>
              {typeLabel}
            </Text>
          </View>
          <Text style={[styles.dateText, { color: colors.textTertiary }]}>
            {dateStr} at {timeStr}
          </Text>
        </View>

        <View
          style={[
            styles.dataCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.dataLabel, { color: colors.textTertiary }]}>
            SCANNED DATA
          </Text>
          <Text style={[styles.dataText, { color: colors.text }]} selectable>
            {data}
          </Text>
        </View>

        <View style={styles.qrPreviewSection}>
          <View
            style={[
              styles.miniQR,
              { backgroundColor: "#fff", borderColor: colors.border },
            ]}
          >
            <QRCode value={data || " "} size={100} />
          </View>
        </View>

        <View style={styles.smartActionsSection}>
          <Text style={[styles.smartActionsLabel, { color: colors.textSecondary }]}>
            ACTIONS
          </Text>
          {smartActions.map((action, i) => (
            <ActionButton
              key={i}
              icon={action.icon}
              label={action.label}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                action.onPress();
              }}
              color={colors.tint}
              bgColor={colors.tintLight}
            />
          ))}
          <ActionButton
            icon="copy"
            label="Copy to Clipboard"
            onPress={handleCopy}
            color={colors.text}
            bgColor={colors.surfaceSecondary}
          />
          <ActionButton
            icon="share-2"
            label="Share"
            onPress={handleShare}
            color={colors.text}
            bgColor={colors.surfaceSecondary}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 12,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    flex: 1,
    fontFamily: "Inter_600SemiBold",
    fontSize: 18,
  },
  headerActions: {
    flexDirection: "row",
    gap: 16,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  resultCard: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 12,
  },
  typeIconLarge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  typeBadgeLarge: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 10,
  },
  typeBadgeText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  dateText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
  },
  dataCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  dataLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    letterSpacing: 1,
  },
  dataText: {
    fontFamily: "Inter_400Regular",
    fontSize: 16,
    lineHeight: 24,
  },
  qrPreviewSection: {
    alignItems: "center",
    paddingVertical: 20,
  },
  miniQR: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  smartActionsSection: {
    gap: 8,
  },
  smartActionsLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    letterSpacing: 1,
    marginBottom: 4,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    gap: 12,
  },
  actionLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
  },
});
