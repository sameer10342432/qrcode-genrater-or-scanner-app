import React, { useEffect, useState } from "react";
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
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { Ionicons, Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import * as WebBrowser from "expo-web-browser";
import { useThemeColors } from "@/constants/colors";
import { useTheme } from "@/lib/theme-context";
import { useScan } from "@/lib/scan-context";
import { ProductInfo } from "@/lib/storage";
import { getApiUrl } from "@/lib/query-client";
import { fetch } from "expo/fetch";
import Animated, {
  FadeIn,
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
} from "react-native-reanimated";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

function StoreCard({
  store,
  colors,
  index,
}: {
  store: { name: string; price: string; link: string; currency: string };
  colors: ReturnType<typeof useThemeColors>;
  index: number;
}) {
  const storeIcon = getStoreIcon(store.name);

  const handleOpen = async () => {
    try {
      if (Platform.OS !== "web") {
        await WebBrowser.openBrowserAsync(store.link);
      } else {
        await Linking.openURL(store.link);
      }
    } catch {
      Alert.alert("Error", "Could not open store link.");
    }
  };

  return (
    <Pressable
      onPress={handleOpen}
      style={({ pressed }) => [
        styles.storeCard,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={[styles.storeIconWrap, { backgroundColor: storeIcon.bgColor }]}>
        <MaterialCommunityIcons
          name={storeIcon.icon as any}
          size={20}
          color={storeIcon.color}
        />
      </View>
      <View style={styles.storeInfo}>
        <Text style={[styles.storeName, { color: colors.text }]} numberOfLines={1}>
          {store.name}
        </Text>
        {store.price ? (
          <Text style={[styles.storePrice, { color: colors.tint }]}>
            {store.price}
          </Text>
        ) : (
          <Text style={[styles.storePriceNA, { color: colors.textTertiary }]}>
            View price
          </Text>
        )}
      </View>
      <Feather name="external-link" size={16} color={colors.textTertiary} />
    </Pressable>
  );
}

function getStoreIcon(name: string): {
  icon: string;
  color: string;
  bgColor: string;
} {
  const n = name.toLowerCase();
  if (n.includes("amazon"))
    return { icon: "amazon", color: "#FF9900", bgColor: "#FF990015" };
  if (n.includes("ebay"))
    return { icon: "tag-outline", color: "#E53238", bgColor: "#E5323815" };
  if (n.includes("walmart"))
    return { icon: "store", color: "#0071DC", bgColor: "#0071DC15" };
  if (n.includes("target"))
    return { icon: "target", color: "#CC0000", bgColor: "#CC000015" };
  if (n.includes("best buy"))
    return { icon: "laptop", color: "#0046BE", bgColor: "#0046BE15" };
  return { icon: "shopping-outline", color: "#6366F1", bgColor: "#6366F115" };
}

export default function ProductDetailScreen() {
  const { isDark } = useTheme();
  const colors = useThemeColors(isDark);
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    barcode: string;
    scanId: string;
  }>();

  const { toggleFavorite, history } = useScan();
  const barcode = params.barcode || "";
  const scanId = params.scanId || "";
  const record = history.find((r) => r.id === scanId);
  const isFavorite = record?.isFavorite || false;

  const [product, setProduct] = useState<ProductInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pulseValue = useSharedValue(0.4);

  useEffect(() => {
    pulseValue.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 800 }),
        withTiming(0.4, { duration: 800 })
      ),
      -1,
      false
    );
  }, []);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulseValue.value,
  }));

  useEffect(() => {
    if (!barcode) {
      setError("No barcode provided");
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const baseUrl = getApiUrl();
        const url = new URL(`/api/product/${barcode}`, baseUrl);
        const res = await fetch(url.toString());
        const json = await res.json();

        if (cancelled) return;

        if (json.found && json.product) {
          setProduct(json.product);
        } else {
          setError(json.error || "Product not found in database");
        }
      } catch (err: any) {
        if (!cancelled) {
          setError("Could not fetch product info. Check your connection.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [barcode]);

  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const handleShare = async () => {
    const msg = product
      ? `${product.title}${product.brand ? ` by ${product.brand}` : ""} - Barcode: ${barcode}`
      : `Product barcode: ${barcode}`;
    try {
      await Share.share({ message: msg });
    } catch {}
  };

  const handleWebSearch = async () => {
    const q = product
      ? encodeURIComponent(`${product.title} ${product.brand}`)
      : encodeURIComponent(barcode);
    const url = `https://www.google.com/search?q=${q}`;
    if (Platform.OS !== "web") {
      await WebBrowser.openBrowserAsync(url);
    } else {
      await Linking.openURL(url);
    }
  };

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
            paddingTop: (insets.top || webTopInset) + 8,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            style={({ pressed }) => [
              styles.closeButton,
              {
                backgroundColor: colors.surfaceSecondary,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Ionicons name="close" size={22} color={colors.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Product Lookup
          </Text>
          <View style={{ width: 36 }} />
        </View>

        <View style={styles.loadingContainer}>
          <Animated.View style={[styles.skeletonImageWrap, { backgroundColor: colors.surfaceSecondary }, pulseStyle]}>
            <MaterialCommunityIcons name="barcode-scan" size={48} color={colors.textTertiary} />
          </Animated.View>

          <Animated.View style={[styles.skeletonBar, { width: "70%", backgroundColor: colors.surfaceSecondary }, pulseStyle]} />
          <Animated.View style={[styles.skeletonBar, { width: "50%", backgroundColor: colors.surfaceSecondary }, pulseStyle]} />
          <Animated.View style={[styles.skeletonBar, { width: "90%", height: 60, backgroundColor: colors.surfaceSecondary }, pulseStyle]} />

          <View style={styles.loadingTextWrap}>
            <ActivityIndicator size="small" color={colors.tint} />
            <Text style={[styles.loadingLabel, { color: colors.textSecondary }]}>
              Looking up product...
            </Text>
          </View>
        </View>
      </View>
    );
  }

  if (error || !product) {
    return (
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
            paddingTop: (insets.top || webTopInset) + 8,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            style={({ pressed }) => [
              styles.closeButton,
              {
                backgroundColor: colors.surfaceSecondary,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Ionicons name="close" size={22} color={colors.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Product Lookup
          </Text>
          <View style={{ width: 36 }} />
        </View>

        <View style={styles.errorContainer}>
          <View style={[styles.errorIconWrap, { backgroundColor: `${colors.warning}15` }]}>
            <Ionicons name="search-outline" size={40} color={colors.warning} />
          </View>
          <Text style={[styles.errorTitle, { color: colors.text }]}>
            Product Not Found
          </Text>
          <Text style={[styles.errorDesc, { color: colors.textSecondary }]}>
            {error || "We couldn't find product details for this barcode."}
          </Text>

          <View style={[styles.barcodeChip, { backgroundColor: colors.surfaceSecondary }]}>
            <MaterialCommunityIcons name="barcode" size={18} color={colors.textSecondary} />
            <Text style={[styles.barcodeChipText, { color: colors.text }]}>
              {barcode}
            </Text>
          </View>

          <View style={styles.errorActions}>
            <Pressable
              onPress={handleWebSearch}
              style={({ pressed }) => [
                styles.errorActionBtn,
                { backgroundColor: colors.tint, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Feather name="search" size={18} color="#fff" />
              <Text style={styles.errorActionText}>Search the Web</Text>
            </Pressable>
            <Pressable
              onPress={() => router.back()}
              style={({ pressed }) => [
                styles.errorActionBtn,
                {
                  backgroundColor: colors.surfaceSecondary,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Feather name="arrow-left" size={18} color={colors.text} />
              <Text style={[styles.errorActionText, { color: colors.text }]}>
                Go Back
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  const mainImage = product.images.length > 0 ? product.images[0] : null;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: (insets.top || webTopInset) + 8,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={({ pressed }) => [
            styles.closeButton,
            {
              backgroundColor: colors.surfaceSecondary,
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <Ionicons name="close" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Product Details
        </Text>
        <View style={styles.headerActions}>
          {scanId && (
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
          )}
          <Pressable onPress={handleShare} hitSlop={8}>
            <Feather name="share-2" size={20} color={colors.textTertiary} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom:
              (insets.bottom || (Platform.OS === "web" ? 34 : 0)) + 40,
          },
        ]}
      >
        {mainImage && (
          <Animated.View entering={FadeIn.duration(400)} style={styles.imageSection}>
            <View
              style={[
                styles.imageCard,
                { backgroundColor: "#fff", borderColor: colors.border },
              ]}
            >
              <Image
                source={{ uri: mainImage }}
                style={styles.productImage}
                contentFit="contain"
              />
            </View>
            {product.images.length > 1 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.thumbnailRow}
              >
                {product.images.slice(0, 5).map((img, i) => (
                  <View
                    key={i}
                    style={[
                      styles.thumbnailWrap,
                      { backgroundColor: "#fff", borderColor: colors.border },
                    ]}
                  >
                    <Image
                      source={{ uri: img }}
                      style={styles.thumbnailImage}
                      contentFit="contain"
                    />
                  </View>
                ))}
              </ScrollView>
            )}
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
          <Text style={[styles.productTitle, { color: colors.text }]}>
            {product.title}
          </Text>
          {product.brand && (
            <View style={styles.brandRow}>
              <View
                style={[
                  styles.brandBadge,
                  { backgroundColor: colors.tintLight },
                ]}
              >
                <Text style={[styles.brandText, { color: colors.tint }]}>
                  {product.brand}
                </Text>
              </View>
            </View>
          )}
        </Animated.View>

        {(product.category || product.description) && (
          <Animated.View entering={FadeInDown.delay(200).duration(400)}>
            <View
              style={[
                styles.detailCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              {product.category && (
                <View style={styles.detailRow}>
                  <Feather name="grid" size={16} color={colors.textTertiary} />
                  <View style={styles.detailTextWrap}>
                    <Text
                      style={[
                        styles.detailLabel,
                        { color: colors.textTertiary },
                      ]}
                    >
                      Category
                    </Text>
                    <Text style={[styles.detailValue, { color: colors.text }]}>
                      {product.category}
                    </Text>
                  </View>
                </View>
              )}
              {product.category && product.description && (
                <View
                  style={[styles.divider, { backgroundColor: colors.border }]}
                />
              )}
              {product.description && (
                <View style={styles.detailRow}>
                  <Feather
                    name="file-text"
                    size={16}
                    color={colors.textTertiary}
                  />
                  <View style={styles.detailTextWrap}>
                    <Text
                      style={[
                        styles.detailLabel,
                        { color: colors.textTertiary },
                      ]}
                    >
                      Description
                    </Text>
                    <Text
                      style={[
                        styles.detailValue,
                        { color: colors.text, lineHeight: 22 },
                      ]}
                    >
                      {product.description}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.delay(300).duration(400)}>
          <View
            style={[
              styles.barcodeCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <MaterialCommunityIcons
              name="barcode"
              size={20}
              color={colors.textTertiary}
            />
            <Text
              style={[styles.barcodeText, { color: colors.textSecondary }]}
              selectable
            >
              {barcode}
            </Text>
          </View>
        </Animated.View>

        {product.stores.length > 0 && (
          <Animated.View entering={FadeInDown.delay(400).duration(400)}>
            <Text
              style={[styles.sectionLabel, { color: colors.textSecondary }]}
            >
              SHOP & COMPARE PRICES
            </Text>
            <View style={styles.storesList}>
              {product.stores.map((store, i) => (
                <StoreCard key={i} store={store} colors={colors} index={i} />
              ))}
            </View>
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.delay(500).duration(400)}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
            ACTIONS
          </Text>
          <View style={styles.actionsList}>
            <Pressable
              onPress={handleWebSearch}
              style={({ pressed }) => [
                styles.actionRow,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.actionIcon,
                  { backgroundColor: colors.tintLight },
                ]}
              >
                <Feather name="search" size={18} color={colors.tint} />
              </View>
              <Text style={[styles.actionLabel, { color: colors.text }]}>
                Search the Web
              </Text>
              <Feather
                name="chevron-right"
                size={18}
                color={colors.textTertiary}
              />
            </Pressable>
            <Pressable
              onPress={handleShare}
              style={({ pressed }) => [
                styles.actionRow,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.actionIcon,
                  { backgroundColor: colors.tintLight },
                ]}
              >
                <Feather name="share-2" size={18} color={colors.tint} />
              </View>
              <Text style={[styles.actionLabel, { color: colors.text }]}>
                Share Product
              </Text>
              <Feather
                name="chevron-right"
                size={18}
                color={colors.textTertiary}
              />
            </Pressable>
          </View>
        </Animated.View>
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
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
    gap: 16,
    paddingBottom: 100,
  },
  skeletonImageWrap: {
    width: SCREEN_WIDTH - 80,
    height: 180,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  skeletonBar: {
    height: 20,
    borderRadius: 10,
  },
  loadingTextWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
  },
  loadingLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
    gap: 12,
    paddingBottom: 80,
  },
  errorIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  errorTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
  },
  errorDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
  },
  barcodeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 8,
  },
  barcodeChipText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    letterSpacing: 0.5,
  },
  errorActions: {
    width: "100%",
    gap: 10,
    marginTop: 16,
  },
  errorActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 15,
    borderRadius: 16,
    gap: 10,
  },
  errorActionText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: "#fff",
  },
  imageSection: {
    alignItems: "center",
    marginBottom: 20,
    marginTop: 8,
  },
  imageCard: {
    width: SCREEN_WIDTH - 60,
    height: 220,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  productImage: {
    width: "90%",
    height: "90%",
  },
  thumbnailRow: {
    paddingTop: 12,
    gap: 8,
    paddingHorizontal: 4,
  },
  thumbnailWrap: {
    width: 56,
    height: 56,
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  thumbnailImage: {
    width: 48,
    height: 48,
  },
  productTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    lineHeight: 30,
    marginBottom: 8,
  },
  brandRow: {
    flexDirection: "row",
    marginBottom: 16,
  },
  brandBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  brandText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
  },
  detailCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: 4,
  },
  detailTextWrap: {
    flex: 1,
    gap: 2,
  },
  detailLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  detailValue: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  barcodeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 20,
  },
  barcodeText: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    letterSpacing: 1,
  },
  sectionLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    letterSpacing: 1,
    marginBottom: 10,
    marginLeft: 4,
  },
  storesList: {
    gap: 8,
    marginBottom: 20,
  },
  storeCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  storeIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  storeInfo: {
    flex: 1,
    gap: 2,
  },
  storeName: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
  },
  storePrice: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
  },
  storePriceNA: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
  },
  actionsList: {
    gap: 8,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  actionLabel: {
    flex: 1,
    fontFamily: "Inter_500Medium",
    fontSize: 15,
  },
});
