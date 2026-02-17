import React, { useState, useRef, useCallback } from "react";
import {
  StyleSheet,
  View,
  Text,
  Pressable,
  Platform,
  Dimensions,
  Modal,
  ActivityIndicator,
} from "react-native";
import { CameraView, useCameraPermissions, BarcodeScanningResult } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Image } from "expo-image";
import { useThemeColors } from "@/constants/colors";
import { useTheme } from "@/lib/theme-context";
import { useScan } from "@/lib/scan-context";
import { apiRequest } from "@/lib/query-client";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from "react-native-reanimated";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const SCAN_AREA_SIZE = SCREEN_WIDTH * 0.7;

export default function ScanScreen() {
  const { isDark } = useTheme();
  const colors = useThemeColors(isDark);
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [isScanning, setIsScanning] = useState(true);
  const [showGalleryModal, setShowGalleryModal] = useState(false);
  const [galleryImage, setGalleryImage] = useState<string | null>(null);
  const [galleryScanning, setGalleryScanning] = useState(false);
  const [galleryScanError, setGalleryScanError] = useState<string | null>(null);
  const { addScan, settings } = useScan();
  const lastScannedRef = useRef<string>("");
  const scanLineY = useSharedValue(0);

  React.useEffect(() => {
    scanLineY.value = withRepeat(
      withSequence(
        withTiming(SCAN_AREA_SIZE - 4, {
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
        }),
        withTiming(0, {
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
        })
      ),
      -1,
      false
    );
  }, []);

  const scanLineStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: scanLineY.value }],
  }));

  const handleBarCodeScanned = useCallback(
    (result: BarcodeScanningResult) => {
      if (!isScanning) return;
      if (result.data === lastScannedRef.current) return;

      lastScannedRef.current = result.data;
      setIsScanning(false);

      if (settings.vibrationEnabled) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      const record = addScan(result.data);

      if (record.type === "product" && settings.productLookupEnabled) {
        router.push({
          pathname: "/product-detail",
          params: { barcode: record.data, scanId: record.id },
        });
      } else {
        router.push({
          pathname: "/scan-result",
          params: {
            id: record.id,
            data: record.data,
            type: record.type,
            timestamp: record.timestamp.toString(),
          },
        });
      }

      setTimeout(() => {
        setIsScanning(true);
        lastScannedRef.current = "";
      }, 2000);
    },
    [isScanning, addScan, settings.vibrationEnabled, settings.productLookupEnabled]
  );

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      const uri = result.assets[0].uri;
      const base64 = result.assets[0].base64;
      setGalleryImage(uri);
      setGalleryScanError(null);
      setGalleryScanning(true);
      setShowGalleryModal(true);

      if (!base64) {
        setGalleryScanning(false);
        setGalleryScanError("Could not read image data. Please try another photo.");
        return;
      }

      try {

        const res = await apiRequest("POST", "/api/scan-image", {
          imageBase64: base64,
        });
        const json = await res.json();

        if (json.success && json.data) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setShowGalleryModal(false);
          setGalleryImage(null);
          setGalleryScanning(false);

          const record = addScan(json.data);
          if (record.type === "product" && settings.productLookupEnabled) {
            router.push({
              pathname: "/product-detail",
              params: { barcode: record.data, scanId: record.id },
            });
          } else {
            router.push({
              pathname: "/scan-result",
              params: {
                id: record.id,
                data: record.data,
                type: record.type,
                timestamp: record.timestamp.toString(),
              },
            });
          }
        } else {
          setGalleryScanning(false);
          setGalleryScanError("No QR code or barcode found in this image. Try a clearer photo.");
        }
      } catch (error: any) {
        console.error("Gallery scan error:", error);
        setGalleryScanning(false);
        setGalleryScanError("Could not scan this image. Please try another photo.");
      }
    }
  };

  const closeGalleryModal = () => {
    setShowGalleryModal(false);
    setGalleryImage(null);
    setGalleryScanning(false);
    setGalleryScanError(null);
  };

  const webTopInset = Platform.OS === "web" ? 67 : 0;

  if (!permission) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          Loading camera...
        </Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.permissionContent}>
          <View
            style={[
              styles.permissionIconWrap,
              { backgroundColor: colors.tintLight },
            ]}
          >
            <Ionicons name="camera" size={48} color={colors.tint} />
          </View>
          <Text style={[styles.permissionTitle, { color: colors.text }]}>
            Camera Access
          </Text>
          <Text
            style={[
              styles.permissionDescription,
              { color: colors.textSecondary },
            ]}
          >
            Scanova needs camera access to scan QR codes and barcodes
          </Text>
          <Pressable
            onPress={requestPermission}
            style={({ pressed }) => [
              styles.permissionButton,
              { backgroundColor: colors.tint, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Text style={styles.permissionButtonText}>Allow Camera</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: "#000" }]}>
      {Platform.OS !== "web" ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={flashEnabled}
          barcodeScannerSettings={{
            barcodeTypes: [
              "qr",
              "ean13",
              "ean8",
              "upc_a",
              "upc_e",
              "code39",
              "code128",
              "itf14",
              "datamatrix",
              "pdf417",
              "aztec",
            ],
          }}
          onBarcodeScanned={isScanning ? handleBarCodeScanned : undefined}
        />
      ) : (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: colors.background,
              justifyContent: "center",
              alignItems: "center",
            },
          ]}
        >
          <Ionicons name="camera-outline" size={64} color={colors.textTertiary} />
          <Text
            style={{
              color: colors.textSecondary,
              fontFamily: "Inter_500Medium",
              fontSize: 16,
              marginTop: 16,
            }}
          >
            Camera scanning available on mobile
          </Text>
        </View>
      )}

      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={styles.overlayTop} />
        <View style={styles.overlayMiddleRow}>
          <View style={styles.overlaySide} />
          <View style={[styles.scanArea, { width: SCAN_AREA_SIZE, height: SCAN_AREA_SIZE }]}>
            <View style={[styles.corner, styles.cornerTL, { borderColor: colors.scanFrame }]} />
            <View style={[styles.corner, styles.cornerTR, { borderColor: colors.scanFrame }]} />
            <View style={[styles.corner, styles.cornerBL, { borderColor: colors.scanFrame }]} />
            <View style={[styles.corner, styles.cornerBR, { borderColor: colors.scanFrame }]} />
            <Animated.View
              style={[
                styles.scanLine,
                { backgroundColor: colors.scanFrame },
                scanLineStyle,
              ]}
            />
          </View>
          <View style={styles.overlaySide} />
        </View>
        <View style={styles.overlayBottom} />
      </View>

      <View
        style={[
          styles.topControls,
          { top: (insets.top || webTopInset) + 8 },
        ]}
      >
        <Text style={styles.headerTitle}>Scanova</Text>
      </View>

      <View
        style={[
          styles.bottomControls,
          { bottom: 100 + (Platform.OS === "web" ? 34 : 0) },
        ]}
      >
        <Pressable
          onPress={pickImage}
          style={({ pressed }) => [
            styles.controlButton,
            { opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Ionicons name="images-outline" size={26} color="#fff" />
          <Text style={styles.controlLabel}>Gallery</Text>
        </Pressable>

        <View style={styles.scanIndicator}>
          <View
            style={[
              styles.scanDot,
              { backgroundColor: isScanning ? colors.success : colors.textTertiary },
            ]}
          />
          <Text style={styles.scanStatusText}>
            {isScanning ? "Scanning..." : "Processing"}
          </Text>
        </View>

        {Platform.OS !== "web" ? (
          <Pressable
            onPress={() => setFlashEnabled(!flashEnabled)}
            style={({ pressed }) => [
              styles.controlButton,
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Ionicons
              name={flashEnabled ? "flash" : "flash-outline"}
              size={26}
              color={flashEnabled ? "#FFD60A" : "#fff"}
            />
            <Text style={styles.controlLabel}>Flash</Text>
          </Pressable>
        ) : (
          <View style={styles.controlButton} />
        )}
      </View>

      <Modal
        visible={showGalleryModal}
        animationType="slide"
        transparent
        onRequestClose={closeGalleryModal}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContent,
              {
                backgroundColor: colors.surface,
                paddingBottom: (insets.bottom || (Platform.OS === "web" ? 34 : 0)) + 16,
              },
            ]}
          >
            <View style={styles.modalHandle}>
              <View style={[styles.handleBar, { backgroundColor: colors.textTertiary }]} />
            </View>

            <Pressable
              onPress={closeGalleryModal}
              style={[styles.modalCloseBtn, { backgroundColor: colors.surfaceSecondary }]}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>

            {galleryImage && (
              <View style={styles.galleryPreviewWrap}>
                <Image
                  source={{ uri: galleryImage }}
                  style={styles.galleryPreviewImage}
                  contentFit="contain"
                />
              </View>
            )}

            <View style={styles.galleryInfoSection}>
              {galleryScanning ? (
                <>
                  <ActivityIndicator size="large" color={colors.tint} />
                  <Text style={[styles.galleryInfoTitle, { color: colors.text }]}>
                    Scanning Image...
                  </Text>
                  <Text style={[styles.galleryInfoDesc, { color: colors.textSecondary }]}>
                    Looking for QR codes and barcodes
                  </Text>
                </>
              ) : galleryScanError ? (
                <>
                  <View style={[styles.infoIconWrap, { backgroundColor: `${colors.warning}20` }]}>
                    <Ionicons name="alert-circle" size={28} color={colors.warning} />
                  </View>
                  <Text style={[styles.galleryInfoTitle, { color: colors.text }]}>
                    Not Found
                  </Text>
                  <Text style={[styles.galleryInfoDesc, { color: colors.textSecondary }]}>
                    {galleryScanError}
                  </Text>
                </>
              ) : null}
            </View>

            <View style={styles.galleryActions}>
              {galleryScanError && (
                <Pressable
                  onPress={() => {
                    closeGalleryModal();
                    setTimeout(pickImage, 300);
                  }}
                  style={({ pressed }) => [
                    styles.galleryActionBtn,
                    {
                      backgroundColor: colors.tint,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Ionicons name="images-outline" size={20} color="#fff" />
                  <Text style={styles.galleryActionPrimary}>Try Another Image</Text>
                </Pressable>
              )}
              {!galleryScanning && (
                <Pressable
                  onPress={closeGalleryModal}
                  style={({ pressed }) => [
                    styles.galleryActionBtn,
                    {
                      backgroundColor: colors.surfaceSecondary,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Ionicons name="camera" size={20} color={colors.text} />
                  <Text style={[styles.galleryActionPrimary, { color: colors.text }]}>
                    Use Camera Instead
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingText: {
    fontFamily: "Inter_500Medium",
    fontSize: 16,
    textAlign: "center",
    marginTop: 100,
  },
  permissionContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
    gap: 16,
  },
  permissionIconWrap: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  permissionTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 24,
    textAlign: "center",
  },
  permissionDescription: {
    fontFamily: "Inter_400Regular",
    fontSize: 16,
    textAlign: "center",
    lineHeight: 24,
  },
  permissionButton: {
    paddingVertical: 16,
    paddingHorizontal: 40,
    borderRadius: 16,
    marginTop: 8,
  },
  permissionButtonText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: "#fff",
  },
  overlayTop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  overlayMiddleRow: {
    flexDirection: "row",
  },
  overlaySide: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  scanArea: {
    position: "relative",
  },
  overlayBottom: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  corner: {
    position: "absolute",
    width: 28,
    height: 28,
    borderWidth: 4,
  },
  cornerTL: {
    top: -2,
    left: -2,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderTopLeftRadius: 12,
  },
  cornerTR: {
    top: -2,
    right: -2,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
    borderTopRightRadius: 12,
  },
  cornerBL: {
    bottom: -2,
    left: -2,
    borderRightWidth: 0,
    borderTopWidth: 0,
    borderBottomLeftRadius: 12,
  },
  cornerBR: {
    bottom: -2,
    right: -2,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderBottomRightRadius: 12,
  },
  scanLine: {
    position: "absolute",
    left: 8,
    right: 8,
    height: 2,
    borderRadius: 1,
  },
  topControls: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 20,
    color: "#fff",
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  bottomControls: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    paddingHorizontal: 30,
  },
  controlButton: {
    alignItems: "center",
    gap: 6,
    width: 60,
  },
  controlLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: "#fff",
  },
  scanIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
  },
  scanDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  scanStatusText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: "#fff",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    minHeight: 380,
  },
  modalHandle: {
    alignItems: "center",
    paddingTop: 12,
    paddingBottom: 8,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  modalCloseBtn: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  galleryPreviewWrap: {
    alignItems: "center",
    marginTop: 8,
    marginBottom: 16,
  },
  galleryPreviewImage: {
    width: SCREEN_WIDTH - 80,
    height: 180,
    borderRadius: 16,
    overflow: "hidden",
  },
  galleryInfoSection: {
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 10,
  },
  infoIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  galleryInfoTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 18,
    textAlign: "center",
  },
  galleryInfoDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 21,
  },
  galleryActions: {
    marginTop: 20,
    gap: 10,
  },
  galleryActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 15,
    borderRadius: 16,
    gap: 10,
  },
  galleryActionPrimary: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: "#fff",
  },
});
