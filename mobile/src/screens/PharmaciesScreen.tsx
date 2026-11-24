
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import * as Location from 'expo-location';

import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  Store,
  XCircle,
} from 'lucide-react-native';

import {
  getOnDutyPharmacies,
  getPharmacies,
  type Pharmacy,
} from '../services/api';

const C = {
  green: '#139B83',
  darkGreen: '#087C69',
  dark: '#183F3B',
  muted: '#78918B',
  pale: '#E3F6EE',
  background: '#F8FBFA',
  border: '#E3EEEA',
  white: '#FFFFFF',
  red: '#B42318',
  orange: '#A15B00',
};

type FilterMode = 'all' | 'onDuty';

type Coordinates = {
  latitude: number;
  longitude: number;
};

// Returns straight-line distance in kilometers.
// This is not a road, walking, or driving distance.
function distanceKm(
  from: Coordinates,
  to: Coordinates
): number {
  const radians = (degrees: number) =>
    degrees * Math.PI / 180;

  const earthRadiusKm = 6371;

  const lat1 = radians(from.latitude);
  const lat2 = radians(to.latitude);

  const latDifference =
    radians(to.latitude - from.latitude);

  const lonDifference =
    radians(to.longitude - from.longitude);

  const a =
    Math.sin(latDifference / 2) ** 2 +
    Math.cos(lat1) *
    Math.cos(lat2) *
    Math.sin(lonDifference / 2) ** 2;

  return 2 * earthRadiusKm *
    Math.asin(Math.min(1, Math.sqrt(a)));
}

function pharmacyCoordinates(
  pharmacy: Pharmacy
): Coordinates | null {
  if (
    pharmacy.latitude === null ||
    pharmacy.longitude === null ||
    !Number.isFinite(pharmacy.latitude) ||
    !Number.isFinite(pharmacy.longitude)
  ) {
    return null;
  }

  return {
    latitude: pharmacy.latitude,
    longitude: pharmacy.longitude,
  };
}

function formatDistance(distance: number): string {
  if (distance < 1) {
    return `${Math.round(distance * 1000)} m`;
  }

  return `${distance.toFixed(1)} km`;
}

function PharmacyCard({
  pharmacy,
  onDuty,
  distance,
}: {
  pharmacy: Pharmacy;
  onDuty: boolean;
  distance: number | null;
}) {
  const location = [
    pharmacy.district,
    pharmacy.city,
  ].filter(Boolean).join(', ');

  const openDirections = async () => {
    const coordinates = pharmacyCoordinates(pharmacy);

    const destination = coordinates
      ? `${coordinates.latitude},${coordinates.longitude}`
      : [
          pharmacy.name,
          pharmacy.address,
          pharmacy.district,
          pharmacy.city,
          'Türkiye',
        ].filter(Boolean).join(', ');

    const url =
      'https://www.google.com/maps/dir/?api=1&destination=' +
      encodeURIComponent(destination);

    try {
      await Linking.openURL(url);
    } catch {
      // The pharmacy remains visible if Maps cannot open.
    }
  };

  return (
    <View style={styles.pharmacyCard}>
      <View style={styles.cardTop}>
        <View style={styles.pharmacyIcon}>
          <Store size={22} color={C.green} />
        </View>

        <View style={styles.cardHeading}>
          <Text style={styles.pharmacyName}>
            {pharmacy.name}
          </Text>

          {location ? (
            <Text style={styles.muted}>
              {location}
            </Text>
          ) : null}
        </View>
      </View>

      {onDuty ? (
        <View style={styles.dutyBadge}>
          <Clock3 size={14} color={C.darkGreen} />
          <Text style={styles.dutyText}>
            On-duty pharmacy
          </Text>
        </View>
      ) : null}

      <View style={styles.infoRow}>
        <MapPin size={16} color={C.muted} />
        <Text style={styles.addressText}>
          {pharmacy.address ||
            location ||
            'Address not available'}
        </Text>
      </View>

      {distance !== null ? (
        <View style={styles.distanceBox}>
          <Navigation size={16} color={C.green} />
          <View style={{ flex: 1 }}>
            <Text style={styles.distanceText}>
              Approximately {formatDistance(distance)} away
            </Text>
            <Text style={styles.distanceHint}>
              Straight-line distance, not travel distance
            </Text>
          </View>
        </View>
      ) : null}

      <Pressable
        style={({ pressed }) => [
          styles.mapButton,
          pressed && styles.pressed,
        ]}
        accessibilityRole="button"
        onPress={() => void openDirections()}
      >
        <Navigation size={17} color={C.green} />
        <Text style={styles.mapButtonText}>
          Get Directions
        </Text>
        <ArrowUpRight size={17} color={C.green} />
      </Pressable>
    </View>
  );
}

export default function PharmaciesScreen() {
  const [allPharmacies, setAllPharmacies] =
    useState<Pharmacy[]>([]);

  const [onDutyPharmacies, setOnDutyPharmacies] =
    useState<Pharmacy[]>([]);

  const [filter, setFilter] =
    useState<FilterMode>('all');

  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [userLocation, setUserLocation] =
    useState<Coordinates | null>(null);

  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError('');

      try {
        const [all, duty] = await Promise.all([
          getPharmacies(),
          getOnDutyPharmacies(),
        ]);

        setAllPharmacies(all);
        setOnDutyPharmacies(duty);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not load pharmacies.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const useMyLocation = async () => {
    if (locating) return;

    setLocating(true);
    setLocationMessage('');

    try {
      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (!permission.granted) {
        setLocationMessage(
          'Location permission was not granted. ' +
          'You can still browse all pharmacies.'
        );
        return;
      }

      const position =
        await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

      const { latitude, longitude } = position.coords;

      if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude)
      ) {
        throw new Error('Invalid location coordinates.');
      }

      setUserLocation({ latitude, longitude });
      setLocationMessage(
        'Your location is being used to sort pharmacies.'
      );
    } catch {
      setLocationMessage(
        'Could not get your location. ' +
        'Check device location settings or browser permissions.'
      );
    } finally {
      setLocating(false);
    }
  };

  const clearLocation = () => {
    setUserLocation(null);
    setLocationMessage('');
  };

  const dutyIds = useMemo(
    () => new Set(
      onDutyPharmacies.map((pharmacy) => pharmacy.id)
    ),
    [onDutyPharmacies]
  );

  const visiblePharmacies = useMemo(() => {
    const source = filter === 'onDuty'
      ? onDutyPharmacies
      : allPharmacies;

    const searchText = query
      .trim()
      .toLocaleLowerCase('tr-TR');

    const filtered = source.filter((pharmacy) => {
      if (!searchText) return true;

      const searchable = [
        pharmacy.name,
        pharmacy.address,
        pharmacy.city,
        pharmacy.district,
      ]
        .join(' ')
        .toLocaleLowerCase('tr-TR');

      return searchable.includes(searchText);
    });

    return [...filtered].sort((first, second) => {
      // Duty pharmacies come first in the "All" view.
      if (filter === 'all') {
        const firstDuty = dutyIds.has(first.id) ? 1 : 0;
        const secondDuty = dutyIds.has(second.id) ? 1 : 0;

        if (firstDuty !== secondDuty) {
          return secondDuty - firstDuty;
        }
      }

      // Within the same duty group, nearest first.
      if (userLocation) {
        const firstCoordinates =
          pharmacyCoordinates(first);

        const secondCoordinates =
          pharmacyCoordinates(second);

        const firstDistance = firstCoordinates
          ? distanceKm(userLocation, firstCoordinates)
          : Number.POSITIVE_INFINITY;

        const secondDistance = secondCoordinates
          ? distanceKm(userLocation, secondCoordinates)
          : Number.POSITIVE_INFINITY;

        if (firstDistance !== secondDistance) {
          return firstDistance - secondDistance;
        }
      }

      // Fallback: district, then pharmacy name.
      const districtOrder =
        first.district.localeCompare(
          second.district, 'tr-TR'
        );

      if (districtOrder !== 0) return districtOrder;

      return first.name.localeCompare(
        second.name, 'tr-TR'
      );
    });
  }, [
    allPharmacies,
    onDutyPharmacies,
    filter,
    query,
    dutyIds,
    userLocation,
  ]);

  const nearestDistance = useCallback(
    (pharmacy: Pharmacy): number | null => {
      const coordinates = pharmacyCoordinates(pharmacy);

      if (!userLocation || !coordinates) {
        return null;
      }

      return distanceKm(userLocation, coordinates);
    },
    [userLocation]
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerSection}>
        <Text style={styles.eyebrow}>
          PHARMACY DIRECTORY
        </Text>

        <Text style={styles.title}>
          Find a pharmacy
        </Text>

        <Text style={styles.subtitle}>
          Find nearby demo pharmacies, view on-duty
          locations and get directions.
        </Text>

        <View style={styles.searchBox}>
          <Search size={18} color={C.muted} />

          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="Name, district or address..."
            placeholderTextColor={C.muted}
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => Keyboard.dismiss()}
          />
        </View>

        <View style={styles.filterRow}>
          <Pressable
            style={[
              styles.filterButton,
              filter === 'all' && styles.filterActive,
            ]}
            onPress={() => setFilter('all')}
          >
            <Store
              size={15}
              color={
                filter === 'all' ? C.white : C.darkGreen
              }
            />
            <Text style={[
              styles.filterText,
              filter === 'all' && styles.filterTextActive,
            ]}>
              All Pharmacies
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.filterButton,
              filter === 'onDuty' && styles.filterActive,
            ]}
            onPress={() => setFilter('onDuty')}
          >
            <Clock3
              size={15}
              color={
                filter === 'onDuty' ? C.white : C.darkGreen
              }
            />
            <Text style={[
              styles.filterText,
              filter === 'onDuty' && styles.filterTextActive,
            ]}>
              On Duty
            </Text>
          </Pressable>
        </View>

        <View style={styles.locationActions}>
          {userLocation ? (
            <View style={styles.locationEnabled}>
              <CheckCircle2
                size={16}
                color={C.darkGreen}
              />
              <Text style={styles.locationEnabledText}>
                Sorted by distance
              </Text>

              <Pressable
                onPress={clearLocation}
                accessibilityLabel="Stop using location"
              >
                <XCircle
                  size={18}
                  color={C.darkGreen}
                />
              </Pressable>
            </View>
          ) : (
            <Pressable
              style={styles.locationButton}
              disabled={locating}
              onPress={() => void useMyLocation()}
            >
              {locating ? (
                <ActivityIndicator
                  size="small"
                  color={C.green}
                />
              ) : (
                <Navigation
                  size={17}
                  color={C.green}
                />
              )}
              <Text style={styles.locationButtonText}>
                {locating
                  ? 'Finding your location...'
                  : 'Use My Location'}
              </Text>
            </Pressable>
          )}
        </View>

        {locationMessage ? (
          <Text style={styles.locationMessage}>
            {locationMessage}
          </Text>
        ) : null}

        <View style={styles.resultsHeader}>
          <Text style={styles.resultsText}>
            {loading
              ? 'Loading pharmacies...'
              : `${visiblePharmacies.length} pharmacies found`}
          </Text>

          <Pressable
            disabled={loading || refreshing}
            accessibilityLabel="Refresh pharmacies"
            onPress={() => void loadData(true)}
          >
            {refreshing ? (
              <ActivityIndicator
                size="small"
                color={C.green}
              />
            ) : (
              <RefreshCw
                size={18}
                color={C.green}
              />
            )}
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={styles.centerContent}>
          <ActivityIndicator
            size="large"
            color={C.green}
          />
        </View>
      ) : error ? (
        <View style={styles.centerContent}>
          <View style={styles.messageBox}>
            <AlertCircle
              size={28}
              color={C.orange}
            />
            <Text style={styles.messageTitle}>
              Connection problem
            </Text>
            <Text style={styles.messageText}>
              {error}
            </Text>
            <Pressable
              style={styles.retryButton}
              onPress={() => void loadData()}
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
          data={visiblePharmacies}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <PharmacyCard
              pharmacy={item}
              onDuty={dutyIds.has(item.id)}
              distance={nearestDistance(item)}
            />
          )}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshing={refreshing}
          onRefresh={() => void loadData(true)}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.messageBox}>
              <MapPin
                size={28}
                color={C.green}
              />
              <Text style={styles.messageTitle}>
                No pharmacies found
              </Text>
              <Text style={styles.messageText}>
                Try another name or change the filter.
              </Text>
            </View>
          }
        />
      )}

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          All pharmacy addresses, duty schedules and
          inventory are fictional demo data. Distances
          are approximate straight-line values.
          Confirm actual details before visiting.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 0,
    backgroundColor: C.background,
  },
  headerSection: {
    flexShrink: 0,
  },
  eyebrow: {
    color: C.green,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.3,
    marginBottom: 12,
  },
  title: {
    color: C.dark,
    fontSize: 29,
    fontWeight: '800',
    marginBottom: 10,
  },
  subtitle: {
    color: C.muted,
    fontSize: 13,
    lineHeight: 21,
    marginBottom: 16,
  },
  searchBox: {
    minHeight: 48,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 13,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 13,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 13,
    color: C.dark,
    paddingVertical: 10,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 12,
  },
  filterButton: {
    flex: 1,
    minHeight: 43,
    borderRadius: 11,
    backgroundColor: C.pale,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 7,
    paddingHorizontal: 6,
  },
  filterActive: {
    backgroundColor: C.green,
  },
  filterText: {
    fontSize: 11,
    fontWeight: '800',
    color: C.darkGreen,
  },
  filterTextActive: {
    color: C.white,
  },
  locationActions: {
    marginBottom: 10,
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    padding: 11,
    borderWidth: 1,
    borderColor: C.green,
    borderRadius: 11,
    backgroundColor: C.white,
  },
  locationButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: C.green,
  },
  locationEnabled: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.pale,
    borderRadius: 11,
    gap: 8,
    padding: 12,
  },
  locationEnabledText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '800',
    color: C.darkGreen,
  },
  locationMessage: {
    fontSize: 11,
    lineHeight: 17,
    color: C.muted,
    marginBottom: 10,
  },
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  resultsText: {
    color: C.dark,
    fontSize: 15,
    fontWeight: '800',
  },
  list: {
    flex: 1,
    minHeight: 0,
  },
  listContent: {
    gap: 12,
    paddingBottom: 20,
  },
  pharmacyCard: {
    padding: 15,
    gap: 12,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 17,
    backgroundColor: C.white,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  pharmacyIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: C.pale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeading: {
    flex: 1,
    gap: 5,
  },
  pharmacyName: {
    fontSize: 13,
    fontWeight: '800',
    color: C.dark,
  },
  muted: {
    fontSize: 11,
    color: C.muted,
    lineHeight: 17,
  },
  dutyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: C.pale,
    borderRadius: 20,
  },
  dutyText: {
    color: C.darkGreen,
    fontSize: 11,
    fontWeight: '800',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  addressText: {
    flex: 1,
    fontSize: 11,
    color: C.muted,
    lineHeight: 18,
  },
  distanceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 11,
    gap: 10,
    backgroundColor: C.background,
    borderRadius: 10,
  },
  distanceText: {
    color: C.darkGreen,
    fontSize: 12,
    fontWeight: '800',
  },
  distanceHint: {
    fontSize: 10,
    color: C.muted,
    marginTop: 3,
  },
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    minHeight: 42,
    backgroundColor: C.pale,
    borderRadius: 11,
  },
  mapButtonText: {
    color: C.darkGreen,
    fontSize: 12,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.7,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  messageBox: {
    width: '100%',
    alignItems: 'center',
    gap: 10,
    padding: 24,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 17,
    backgroundColor: C.white,
  },
  messageTitle: {
    color: C.dark,
    fontSize: 15,
    fontWeight: '800',
  },
  messageText: {
    color: C.muted,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: C.pale,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  retryText: {
    color: C.darkGreen,
    fontWeight: '800',
    fontSize: 12,
  },
  footer: {
    paddingTop: 9,
    paddingBottom: 13,
    backgroundColor: C.background,
  },
  footerText: {
    color: C.muted,
    fontSize: 10,
    lineHeight: 16,
    textAlign: 'center',
  },
});
