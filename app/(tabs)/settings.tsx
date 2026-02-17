import React from "react";
import {
  StyleSheet,
  View,
  Text,
  Pressable,
  ScrollView,
  Switch,
  Platform,
  Alert,
} from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { useThemeColors } from "@/constants/colors";
import { useTheme } from "@/lib/theme-context";
import { useScan } from "@/lib/scan-context";

function SettingToggle({
  icon,
  label,
  description,
  value,
  onValueChange,
  colors,
}: {
  icon: string;
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (val: boolean) => void;
  colors: ReturnType<typeof useThemeColors>;
}) {
  return (
    <View
      style={[
        styles.settingRow,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={[styles.settingIcon, { backgroundColor: colors.tintLight }]}>
        <Feather name={icon as any} size={18} color={colors.tint} />
      </View>
      <View style={styles.settingContent}>
        <Text style={[styles.settingLabel, { color: colors.text }]}>
          {label}
        </Text>
        {description && (
          <Text style={[styles.settingDescription, { color: colors.textTertiary }]}>
            {description}
          </Text>
        )}
      </View>
      <Switch
        value={value}
        onValueChange={(val) => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onValueChange(val);
        }}
        trackColor={{ false: colors.surfaceSecondary, true: colors.tint }}
        thumbColor="#fff"
      />
    </View>
  );
}

function SettingButton({
  icon,
  label,
  description,
  onPress,
  colors,
  destructive,
  rightText,
}: {
  icon: string;
  label: string;
  description?: string;
  onPress: () => void;
  colors: ReturnType<typeof useThemeColors>;
  destructive?: boolean;
  rightText?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.settingRow,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.settingIcon,
          {
            backgroundColor: destructive
              ? `${colors.error}15`
              : colors.tintLight,
          },
        ]}
      >
        <Feather
          name={icon as any}
          size={18}
          color={destructive ? colors.error : colors.tint}
        />
      </View>
      <View style={styles.settingContent}>
        <Text
          style={[
            styles.settingLabel,
            { color: destructive ? colors.error : colors.text },
          ]}
        >
          {label}
        </Text>
        {description && (
          <Text style={[styles.settingDescription, { color: colors.textTertiary }]}>
            {description}
          </Text>
        )}
      </View>
      {rightText ? (
        <Text style={[styles.rightText, { color: colors.textTertiary }]}>
          {rightText}
        </Text>
      ) : (
        <Feather name="chevron-right" size={18} color={colors.textTertiary} />
      )}
    </Pressable>
  );
}

type ThemeMode = "system" | "light" | "dark";

const themeModes: { key: ThemeMode; label: string; icon: string }[] = [
  { key: "system", label: "System", icon: "smartphone" },
  { key: "light", label: "Light", icon: "sun" },
  { key: "dark", label: "Dark", icon: "moon" },
];

export default function SettingsScreen() {
  const { isDark, themeMode, setThemeMode } = useTheme();
  const colors = useThemeColors(isDark);
  const insets = useSafeAreaInsets();
  const { settings, updateSettings, clearHistory, history } = useScan();

  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const handleClearHistory = () => {
    if (history.length === 0) {
      Alert.alert("No History", "There are no scans to clear.");
      return;
    }
    Alert.alert(
      "Clear History",
      `This will permanently delete ${history.length} scan${history.length === 1 ? "" : "s"}.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            clearHistory();
          },
        },
      ]
    );
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: (insets.top || webTopInset) + 8 },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 120 }]}
      >
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          APPEARANCE
        </Text>
        <View
          style={[
            styles.themeSelector,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={[styles.settingIcon, { backgroundColor: colors.tintLight }]}>
            <Feather
              name={isDark ? "moon" : "sun"}
              size={18}
              color={colors.tint}
            />
          </View>
          <View style={styles.settingContent}>
            <Text style={[styles.settingLabel, { color: colors.text }]}>
              Theme
            </Text>
            <Text style={[styles.settingDescription, { color: colors.textTertiary }]}>
              Choose light, dark, or follow system
            </Text>
          </View>
        </View>
        <View style={styles.themeButtonsRow}>
          {themeModes.map((mode) => (
            <Pressable
              key={mode.key}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setThemeMode(mode.key);
              }}
              style={[
                styles.themeButton,
                {
                  backgroundColor:
                    themeMode === mode.key ? colors.tint : colors.surfaceSecondary,
                  borderColor:
                    themeMode === mode.key ? colors.tint : colors.border,
                },
              ]}
            >
              <Feather
                name={mode.icon as any}
                size={16}
                color={themeMode === mode.key ? "#fff" : colors.textSecondary}
              />
              <Text
                style={[
                  styles.themeButtonLabel,
                  {
                    color:
                      themeMode === mode.key ? "#fff" : colors.textSecondary,
                  },
                ]}
              >
                {mode.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          SCANNING
        </Text>
        <View style={styles.sectionGroup}>
          <SettingToggle
            icon="volume-2"
            label="Sound"
            description="Play sound on successful scan"
            value={settings.soundEnabled}
            onValueChange={(val) => updateSettings({ soundEnabled: val })}
            colors={colors}
          />
          <SettingToggle
            icon="smartphone"
            label="Vibration"
            description="Vibrate on successful scan"
            value={settings.vibrationEnabled}
            onValueChange={(val) => updateSettings({ vibrationEnabled: val })}
            colors={colors}
          />
          <SettingToggle
            icon="external-link"
            label="Auto-Open Links"
            description="Automatically open URLs after scanning"
            value={settings.autoOpenLinks}
            onValueChange={(val) => updateSettings({ autoOpenLinks: val })}
            colors={colors}
          />
          <SettingToggle
            icon="copy"
            label="Auto-Copy"
            description="Copy scan results to clipboard"
            value={settings.autoCopyClipboard}
            onValueChange={(val) => updateSettings({ autoCopyClipboard: val })}
            colors={colors}
          />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          PRODUCT INSIGHTS
        </Text>
        <View style={styles.sectionGroup}>
          <SettingToggle
            icon="package"
            label="Product Lookup"
            description="Auto-fetch product details when scanning barcodes"
            value={settings.productLookupEnabled}
            onValueChange={(val) => updateSettings({ productLookupEnabled: val })}
            colors={colors}
          />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          DATA
        </Text>
        <View style={styles.sectionGroup}>
          <SettingButton
            icon="trash-2"
            label="Clear Scan History"
            description={`${history.length} scan${history.length === 1 ? "" : "s"} saved`}
            onPress={handleClearHistory}
            colors={colors}
            destructive
          />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          ABOUT
        </Text>
        <View style={styles.sectionGroup}>
          <SettingButton
            icon="info"
            label="Version"
            onPress={() => {}}
            colors={colors}
            rightText="1.0.0"
          />
          <SettingButton
            icon="shield"
            label="Privacy Policy"
            description="No data collection, all local storage"
            onPress={() => {
              Alert.alert(
                "Privacy",
                "Scanova stores all data locally on your device. No personal information is collected or shared."
              );
            }}
            colors={colors}
          />
        </View>

        <View style={styles.brandingSection}>
          <Ionicons name="scan" size={32} color={colors.tint} />
          <Text style={[styles.brandName, { color: colors.text }]}>
            Scanova
          </Text>
          <Text style={[styles.brandTagline, { color: colors.textTertiary }]}>
            Fast, private QR & barcode scanner
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  sectionTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    letterSpacing: 1,
    marginTop: 20,
    marginBottom: 10,
    marginLeft: 4,
  },
  sectionGroup: {
    gap: 8,
  },
  themeSelector: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  themeButtonsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
  },
  themeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
  },
  themeButtonLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  settingContent: {
    flex: 1,
    gap: 2,
  },
  settingLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
  },
  settingDescription: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
  },
  rightText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
  },
  brandingSection: {
    alignItems: "center",
    paddingTop: 40,
    paddingBottom: 20,
    gap: 6,
  },
  brandName: {
    fontFamily: "Inter_700Bold",
    fontSize: 20,
  },
  brandTagline: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
  },
});
