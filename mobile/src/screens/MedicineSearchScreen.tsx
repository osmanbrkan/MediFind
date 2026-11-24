
import React, {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  Keyboard,
} from 'react-native';

import {
  Pill,
  Search,
  RefreshCw,
  AlertCircle,
} from 'lucide-react-native';

import {
  getMedicines,
  type Medicine,
} from '../services/api';

const COLORS = {
  primary: '#139B83',
  primaryDark: '#087C69',
  dark: '#183F3B',
  muted: '#78918B',
  background: '#F8FBFA',
  lightGreen: '#E3F6EE',
  border: '#E3EEEA',
  white: '#FFFFFF',
};

export default function MedicineSearchScreen() {
  const [query, setQuery] = useState('');
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMedicines = useCallback(async (name = '') => {
    setLoading(true);
    setError('');

    try {
      const result = await getMedicines(name);
      setMedicines(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not connect to the backend.'
      );

      setMedicines([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMedicines();
  }, [loadMedicines]);

  const handleSearch = () => {
    Keyboard.dismiss();
    loadMedicines(query);
  };

  const handleRefresh = () => {
    loadMedicines(query);
  };

  const renderMedicine = ({ item }: { item: Medicine }) => {
    const medicineDetails = [
      item.strength,
      item.dosageForm,
    ]
      .filter(Boolean)
      .join(' · ');

    return (
      <View style={styles.medicineCard}>
        <View style={styles.iconBox}>
          <Pill
            size={22}
            color={COLORS.primary}
          />
        </View>

        <View style={styles.medicineInfo}>
          <Text style={styles.medicineName}>
            {item.name}
          </Text>

          {item.activeIngredient ? (
            <Text style={styles.medicineDetail}>
              {item.activeIngredient}
            </Text>
          ) : null}

          {medicineDetails ? (
            <Text style={styles.medicineDetail}>
              {medicineDetails}
            </Text>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* SCREEN HEADER */}
      <View style={styles.headerSection}>
        <Text style={styles.eyebrow}>
          MEDICINE CATALOG
        </Text>

        <Text style={styles.title}>
          Find your medicine
        </Text>

        <Text style={styles.subtitle}>
          Search medicines and connect with participating
          pharmacies.
        </Text>

        {/* SEARCH INPUT */}
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Search
              size={19}
              color={COLORS.muted}
            />

            <TextInput
              style={styles.input}
              placeholder="Search medicine name..."
              placeholderTextColor={COLORS.muted}
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel="Medicine name"
            />
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.searchButton,
              pressed && styles.pressed,
            ]}
            onPress={handleSearch}
            accessibilityRole="button"
            accessibilityLabel="Search medicines"
          >
            <Search
              size={21}
              color={COLORS.white}
            />
          </Pressable>
        </View>

        {/* RESULTS HEADER */}
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsTitle}>
            {loading
              ? 'Loading medicines...'
              : error
              ? 'Unable to load medicines'
              : `${medicines.length} medicines found`}
          </Text>

          <Pressable
            onPress={handleRefresh}
            accessibilityRole="button"
            accessibilityLabel="Refresh medicines"
            disabled={loading}
          >
            <RefreshCw
              size={18}
              color={COLORS.primary}
            />
          </Pressable>
        </View>
      </View>

      {/* RESULTS */}
      {loading ? (
        <View style={styles.centerContent}>
          <ActivityIndicator
            size="large"
            color={COLORS.primary}
          />

          <Text style={styles.loadingText}>
            Loading medicine catalog...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.centerContent}>
          <View style={styles.messageBox}>
            <AlertCircle
              size={28}
              color="#D97706"
            />

            <Text style={styles.errorTitle}>
              Connection problem
            </Text>

            <Text style={styles.messageText}>
              {error}
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={handleRefresh}
            >
              <Text style={styles.retryText}>
                Try again
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <FlatList
          style={styles.list}
          data={medicines}
          renderItem={renderMedicine}
          keyExtractor={(item) => String(item.id)}
          scrollEnabled={true}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.medicineList}
          ListEmptyComponent={
            <View style={styles.messageBox}>
              <Search
                size={28}
                color={COLORS.primary}
              />

              <Text style={styles.emptyTitle}>
                No medicines found
              </Text>

              <Text style={styles.messageText}>
                Try searching with a different medicine name.
              </Text>
            </View>
          }
        />
      )}

      {/* FOOTER */}
      <View style={styles.footer}>
        <Text style={styles.disclaimer}>
          Demo medicine information. Always confirm medication
          details with a qualified healthcare professional.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 0,
  },

  headerSection: {
    flexShrink: 0,
  },

  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 1.3,
    marginBottom: 12,
  },

  title: {
    fontSize: 29,
    lineHeight: 36,
    fontWeight: '800',
    color: COLORS.dark,
    marginBottom: 10,
  },

  subtitle: {
    fontSize: 14,
    lineHeight: 22,
    color: COLORS.muted,
    marginBottom: 24,
  },

  searchRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 26,
  },

  searchBox: {
    flex: 1,
    height: 54,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  input: {
    flex: 1,
    fontSize: 14,
    color: COLORS.dark,
    paddingVertical: 0,
  },

  searchButton: {
    height: 54,
    width: 54,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  pressed: {
    opacity: 0.75,
  },

  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },

  resultsTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.dark,
  },

  list: {
    flex: 1,
    minHeight: 0,
  },

  medicineList: {
    paddingBottom: 18,
    gap: 10,
  },

  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingText: {
    marginTop: 14,
    color: COLORS.muted,
    fontSize: 13,
  },

  medicineCard: {
    backgroundColor: COLORS.white,
    padding: 15,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },

  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: COLORS.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },

  medicineInfo: {
    flex: 1,
  },

  medicineName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.dark,
  },

  medicineDetail: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 5,
  },

  messageBox: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },

  errorTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.dark,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.dark,
  },

  messageText: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },

  retryButton: {
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },

  retryText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },

  footer: {
    flexShrink: 0,
    paddingTop: 10,
    paddingBottom: 16,
    backgroundColor: COLORS.background,
  },

  disclaimer: {
    fontSize: 11,
    lineHeight: 18,
    color: COLORS.muted,
    textAlign: 'center',
  },
});
