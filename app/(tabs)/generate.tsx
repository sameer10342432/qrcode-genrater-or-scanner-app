import React, { useState, useRef, useCallback } from "react";
import {
  StyleSheet,
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  useColorScheme,
  Platform,
  Share,
  Alert,
} from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import QRCode from "react-native-qrcode-svg";
import { useThemeColors } from "@/constants/colors";

type QRType = "url" | "text" | "phone" | "email" | "wifi" | "sms";

interface QRTypeOption {
  key: QRType;
  label: string;
  icon: string;
  placeholder: string;
  prefix?: string;
}

const qrTypes: QRTypeOption[] = [
  { key: "url", label: "URL", icon: "globe", placeholder: "https://example.com" },
  { key: "text", label: "Text", icon: "file-text", placeholder: "Enter your text" },
  { key: "phone", label: "Phone", icon: "phone", placeholder: "+1234567890", prefix: "tel:" },
  { key: "email", label: "Email", icon: "mail", placeholder: "hello@example.com", prefix: "mailto:" },
  {
    key: "wifi",
    label: "WiFi",
    icon: "wifi",
    placeholder: "Network name",
  },
  { key: "sms", label: "SMS", icon: "message-circle", placeholder: "+1234567890", prefix: "sms:" },
];

const qrColorOptions = [
  "#000000",
  "#0A1628",
  "#00B4D8",
  "#FF6B35",
  "#10B981",
  "#8B5CF6",
  "#EC4899",
  "#EF4444",
];

export default function GenerateScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = useThemeColors(isDark);
  const insets = useSafeAreaInsets();
  const [selectedType, setSelectedType] = useState<QRType>("url");
  const [inputValue, setInputValue] = useState("");
  const [wifiPassword, setWifiPassword] = useState("");
  const [wifiEncryption, setWifiEncryption] = useState<"WPA" | "WEP" | "nopass">("WPA");
  const [qrColor, setQrColor] = useState("#000000");
  const [bgColor, setBgColor] = useState("#FFFFFF");
  const [showQR, setShowQR] = useState(false);
  const qrRef = useRef<any>(null);

  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const getQRValue = useCallback((): string => {
    const typeConfig = qrTypes.find((t) => t.key === selectedType);
    if (!inputValue.trim()) return "";

    if (selectedType === "wifi") {
      return `WIFI:T:${wifiEncryption};S:${inputValue};P:${wifiPassword};;`;
    }

    const prefix = typeConfig?.prefix || "";
    if (selectedType === "url") {
      if (!/^https?:\/\//i.test(inputValue.trim())) {
        return `https://${inputValue.trim()}`;
      }
      return inputValue.trim();
    }
    return `${prefix}${inputValue.trim()}`;
  }, [inputValue, selectedType, wifiPassword, wifiEncryption]);

  const handleGenerate = () => {
    if (!inputValue.trim()) {
      Alert.alert("Missing Input", "Please enter a value to generate a QR code.");
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowQR(true);
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: getQRValue(),
      });
    } catch {}
  };

  const currentType = qrTypes.find((t) => t.key === selectedType)!;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: (insets.top || webTopInset) + 8 },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Generate</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 120 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.typeGrid}>
          {qrTypes.map((type) => (
            <Pressable
              key={type.key}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSelectedType(type.key);
                setShowQR(false);
              }}
              style={[
                styles.typeCard,
                {
                  backgroundColor:
                    selectedType === type.key ? colors.tint : colors.card,
                  borderColor:
                    selectedType === type.key ? colors.tint : colors.border,
                },
              ]}
            >
              <Feather
                name={type.icon as any}
                size={20}
                color={selectedType === type.key ? "#fff" : colors.textSecondary}
              />
              <Text
                style={[
                  styles.typeCardLabel,
                  {
                    color:
                      selectedType === type.key ? "#fff" : colors.textSecondary,
                  },
                ]}
              >
                {type.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.inputSection}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
            {currentType.label} Content
          </Text>
          <View
            style={[
              styles.inputWrap,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder={currentType.placeholder}
              placeholderTextColor={colors.textTertiary}
              value={inputValue}
              onChangeText={(text) => {
                setInputValue(text);
                setShowQR(false);
              }}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType={
                selectedType === "phone" || selectedType === "sms"
                  ? "phone-pad"
                  : selectedType === "email"
                  ? "email-address"
                  : selectedType === "url"
                  ? "url"
                  : "default"
              }
            />
          </View>

          {selectedType === "wifi" && (
            <>
              <Text
                style={[
                  styles.sectionLabel,
                  { color: colors.textSecondary, marginTop: 12 },
                ]}
              >
                Password
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="WiFi password"
                  placeholderTextColor={colors.textTertiary}
                  value={wifiPassword}
                  onChangeText={(text) => {
                    setWifiPassword(text);
                    setShowQR(false);
                  }}
                  secureTextEntry
                />
              </View>
              <View style={styles.encryptionRow}>
                {(["WPA", "WEP", "nopass"] as const).map((enc) => (
                  <Pressable
                    key={enc}
                    onPress={() => {
                      setWifiEncryption(enc);
                      setShowQR(false);
                    }}
                    style={[
                      styles.encryptionButton,
                      {
                        backgroundColor:
                          wifiEncryption === enc
                            ? colors.tint
                            : colors.surfaceSecondary,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.encryptionLabel,
                        {
                          color:
                            wifiEncryption === enc
                              ? "#fff"
                              : colors.textSecondary,
                        },
                      ]}
                    >
                      {enc === "nopass" ? "None" : enc}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}
        </View>

        <View style={styles.colorSection}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
            QR Color
          </Text>
          <View style={styles.colorRow}>
            {qrColorOptions.map((c) => (
              <Pressable
                key={c}
                onPress={() => {
                  setQrColor(c);
                  if (showQR) setShowQR(true);
                }}
                style={[
                  styles.colorSwatch,
                  {
                    backgroundColor: c,
                    borderWidth: qrColor === c ? 3 : 0,
                    borderColor: colors.tint,
                  },
                ]}
              />
            ))}
          </View>
        </View>

        <Pressable
          onPress={handleGenerate}
          style={({ pressed }) => [
            styles.generateButton,
            { backgroundColor: colors.tint, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Ionicons name="qr-code" size={20} color="#fff" />
          <Text style={styles.generateButtonText}>Generate QR Code</Text>
        </Pressable>

        {showQR && inputValue.trim() && (
          <View style={styles.qrPreview}>
            <View
              style={[
                styles.qrContainer,
                { backgroundColor: bgColor, borderColor: colors.border },
              ]}
            >
              <QRCode
                value={getQRValue()}
                size={200}
                color={qrColor}
                backgroundColor={bgColor}
                getRef={(ref: any) => (qrRef.current = ref)}
              />
            </View>
            <View style={styles.qrActions}>
              <Pressable
                onPress={handleShare}
                style={({ pressed }) => [
                  styles.qrActionButton,
                  {
                    backgroundColor: colors.surfaceSecondary,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Feather name="share-2" size={18} color={colors.tint} />
                <Text style={[styles.qrActionLabel, { color: colors.tint }]}>
                  Share
                </Text>
              </Pressable>
            </View>
          </View>
        )}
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
  typeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  typeCard: {
    width: "30%",
    flexGrow: 1,
    flexBasis: "28%",
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
  },
  typeCardLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
  },
  inputSection: {
    marginTop: 20,
  },
  sectionLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  inputWrap: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  input: {
    fontFamily: "Inter_400Regular",
    fontSize: 16,
    padding: 0,
  },
  encryptionRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  encryptionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  encryptionLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
  },
  colorSection: {
    marginTop: 20,
  },
  colorRow: {
    flexDirection: "row",
    gap: 10,
    flexWrap: "wrap",
  },
  colorSwatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  generateButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 16,
    marginTop: 24,
    gap: 10,
  },
  generateButtonText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: "#fff",
  },
  qrPreview: {
    alignItems: "center",
    marginTop: 24,
    gap: 16,
  },
  qrContainer: {
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  qrActions: {
    flexDirection: "row",
    gap: 12,
  },
  qrActionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
    gap: 8,
  },
  qrActionLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
  },
});
