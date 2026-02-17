import React, { useState, useMemo } from "react";
import {
  StyleSheet,
  View,
  Text,
  Pressable,
  FlatList,
  TextInput,
  Platform,
  Alert,
} from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useThemeColors } from "@/constants/colors";
import { useTheme } from "@/lib/theme-context";
import { useScan } from "@/lib/scan-context";
import { ScanRecord, getScanTypeLabel, getScanTypeIcon } from "@/lib/storage";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

function HistoryItem({
  item,
  colors,
  onPress,
  onDelete,
  onToggleFavorite,
}: {
  item: ScanRecord;
  colors: ReturnType<typeof useThemeColors>;
  onPress: () => void;
  onDelete: () => void;
  onToggleFavorite: () => void;
}) {
  const iconInfo = getScanTypeIcon(item.type);
  const typeLabel = getScanTypeLabel(item.type);
  const date = new Date(item.timestamp);
  const timeStr = date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const dateStr = date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.historyItem,
        {
          backgroundColor: colors.card,
          opacity: pressed ? 0.8 : 1,
          borderColor: item.isPinned ? colors.tint : colors.border,
          borderWidth: item.isPinned ? 1.5 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.typeIcon,
          { backgroundColor: colors.tintLight },
        ]}
      >
        <Feather name={iconInfo.name as any} size={18} color={colors.tint} />
      </View>
      <View style={styles.itemContent}>
        <View style={styles.itemHeader}>
          <View
            style={[styles.typeBadge, { backgroundColor: colors.surfaceSecondary }]}
          >
            <Text style={[styles.typeLabel, { color: colors.textSecondary }]}>
              {typeLabel}
            </Text>
          </View>
          {item.isPinned && (
            <Ionicons name="pin" size={12} color={colors.tint} />
          )}
        </View>
        <Text
          style={[styles.itemData, { color: colors.text }]}
          numberOfLines={2}
        >
          {item.data}
        </Text>
        <Text style={[styles.itemTime, { color: colors.textTertiary }]}>
          {dateStr} at {timeStr}
        </Text>
      </View>
      <View style={styles.itemActions}>
        <Pressable
          onPress={(e) => {
            e.stopPropagation?.();
            onToggleFavorite();
          }}
          hitSlop={8}
        >
          <Ionicons
            name={item.isFavorite ? "heart" : "heart-outline"}
            size={20}
            color={item.isFavorite ? colors.error : colors.textTertiary}
          />
        </Pressable>
        <Pressable
          onPress={(e) => {
            e.stopPropagation?.();
            onDelete();
          }}
          hitSlop={8}
        >
          <Feather name="trash-2" size={18} color={colors.textTertiary} />
        </Pressable>
      </View>
    </Pressable>
  );
}

type FilterType = "all" | "favorites" | "pinned";

export default function HistoryScreen() {
  const { isDark } = useTheme();
  const colors = useThemeColors(isDark);
  const insets = useSafeAreaInsets();
  const { history, deleteScan, clearHistory, toggleFavorite, togglePin, settings } =
    useScan();
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");

  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const filteredHistory = useMemo(() => {
    let items = [...history];
    if (filter === "favorites") items = items.filter((i) => i.isFavorite);
    if (filter === "pinned") items = items.filter((i) => i.isPinned);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      items = items.filter(
        (i) =>
          i.data.toLowerCase().includes(q) ||
          getScanTypeLabel(i.type).toLowerCase().includes(q)
      );
    }
    items.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return b.timestamp - a.timestamp;
    });
    return items;
  }, [history, searchQuery, filter]);

  const handleDelete = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    deleteScan(id);
  };

  const handleClearAll = () => {
    Alert.alert(
      "Clear History",
      "This will permanently delete all scan history.",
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

  const handleItemPress = (item: ScanRecord) => {
    if (item.type === "product" && settings.productLookupEnabled) {
      router.push({
        pathname: "/product-detail",
        params: { barcode: item.data, scanId: item.id },
      });
    } else {
      router.push({
        pathname: "/scan-result",
        params: {
          id: item.id,
          data: item.data,
          type: item.type,
          timestamp: item.timestamp.toString(),
        },
      });
    }
  };

  const filterButtons: { key: FilterType; label: string }[] = [
    { key: "all", label: "All" },
    { key: "favorites", label: "Favorites" },
    { key: "pinned", label: "Pinned" },
  ];

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: (insets.top || webTopInset) + 8 },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>History</Text>
        {history.length > 0 && (
          <Pressable onPress={handleClearAll} hitSlop={8}>
            <Feather name="trash" size={20} color={colors.textTertiary} />
          </Pressable>
        )}
      </View>

      <View
        style={[
          styles.searchContainer,
          { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
        ]}
      >
        <Feather name="search" size={18} color={colors.textTertiary} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Search scans..."
          placeholderTextColor={colors.textTertiary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
          </Pressable>
        )}
      </View>

      <View style={styles.filterRow}>
        {filterButtons.map((f) => (
          <Pressable
            key={f.key}
            onPress={() => setFilter(f.key)}
            style={[
              styles.filterButton,
              {
                backgroundColor:
                  filter === f.key ? colors.tint : colors.surfaceSecondary,
              },
            ]}
          >
            <Text
              style={[
                styles.filterLabel,
                { color: filter === f.key ? "#fff" : colors.textSecondary },
              ]}
            >
              {f.label}
            </Text>
          </Pressable>
        ))}
        <View style={{ flex: 1 }} />
        <Text style={[styles.countLabel, { color: colors.textTertiary }]}>
          {filteredHistory.length} scans
        </Text>
      </View>

      <FlatList
        data={filteredHistory}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: 100 },
        ]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={filteredHistory.length > 0}
        renderItem={({ item }) => (
          <HistoryItem
            item={item}
            colors={colors}
            onPress={() => handleItemPress(item)}
            onDelete={() => handleDelete(item.id)}
            onToggleFavorite={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              toggleFavorite(item.id);
            }}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons
              name="scan-outline"
              size={48}
              color={colors.textTertiary}
            />
            <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>
              {filter !== "all"
                ? `No ${filter} scans`
                : searchQuery
                ? "No matching scans"
                : "No scans yet"}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textTertiary }]}>
              {filter === "all" && !searchQuery
                ? "Scan a QR code or barcode to get started"
                : "Try adjusting your search or filter"}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginVertical: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    gap: 10,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    padding: 0,
  },
  filterRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 8,
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  filterLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
  },
  countLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
    gap: 10,
  },
  historyItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    gap: 12,
  },
  typeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  itemContent: {
    flex: 1,
    gap: 4,
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typeLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
  },
  itemData: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    lineHeight: 20,
  },
  itemTime: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
  },
  itemActions: {
    gap: 14,
    alignItems: "center",
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 80,
    gap: 12,
  },
  emptyTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 18,
  },
  emptySubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 40,
  },
});
