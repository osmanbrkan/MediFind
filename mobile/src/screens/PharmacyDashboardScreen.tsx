
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  ClipboardList,
  MapPin,
  PackageCheck,
  Pill,
  RefreshCw,
  Search,
  Store,
  TrendingUp,
  XCircle,
} from 'lucide-react-native';

import {
  fulfillPharmacyReservation,
  getMyPharmacy,
  getMyPharmacyReservations,
  getOpenPharmacyRequests,
  respondToPharmacyRequest,
  type PharmacyIncomingRequest,
  type PharmacyProfile,
  type PharmacyReservation,
  type PharmacyResponseChoice,
} from '../services/pharmacy';

import {
  getMedicines,
  type Medicine,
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
  orange: '#9A5B00',
  orangeBg: '#FFF4E5',
};

function displayDate(value: string | null): string {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString('tr-TR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isCompleted(status: string): boolean {
  return status === 'FULFILLED' || status === 'COLLECTED';
}

function isExpired(reservation: PharmacyReservation): boolean {
  if (reservation.status === 'EXPIRED') return true;

  if (reservation.status !== 'ACTIVE' ||
      !reservation.expiresAt) return false;

  const expiry = new Date(reservation.expiresAt).getTime();

  return Number.isFinite(expiry) && Date.now() >= expiry;
}

function performanceLevel(completed: number): string {
  if (completed >= 15) return 'Gold';
  if (completed >= 5) return 'Silver';
  if (completed >= 1) return 'Bronze';
  return 'Starter';
}

function IncomingRequestCard({
  request,
  medicineName,
  catalog,
  onResponded,
}: {
  request: PharmacyIncomingRequest;
  medicineName: string;
  catalog: Medicine[];
  onResponded: () => Promise<void>;
}) {
  const [sending, setSending] =
    useState<PharmacyResponseChoice | null>(null);

  const [error, setError] = useState('');
  const [showAlternative, setShowAlternative] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedAlternative, setSelectedAlternative] =
    useState<Medicine | null>(null);

  const options = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('tr-TR');

    return catalog.filter((medicine) => {
      if (medicine.id === request.medicineId) return false;

      return !query || [
        medicine.name,
        medicine.activeIngredient || '',
        medicine.strength || '',
      ]
        .join(' ')
        .toLocaleLowerCase('tr-TR')
        .includes(query);
    });
  }, [catalog, request.medicineId, search]);

  const respond = async (
    status: PharmacyResponseChoice
  ) => {
    if (sending) return;

    if (status === 'EQUIVALENT' && !selectedAlternative) {
      setError('Please select an alternative medicine.');
      return;
    }

    setSending(status);
    setError('');

    try {
      await respondToPharmacyRequest(
        request.id,
        status,
        status === 'EQUIVALENT'
          ? selectedAlternative?.id
          : undefined
      );

      // The answered request disappears from this
      // pharmacy's inbox after dashboard refresh.
      await onResponded();
    } catch (err) {
      setError(err instanceof Error
        ? err.message : 'Could not send response.');
    } finally {
      setSending(null);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.requestHeader}>
        <View style={styles.iconSquare}>
          <Pill size={21} color={C.green} />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{medicineName}</Text>
          <Text style={styles.muted}>
            Quantity: {request.quantity}
          </Text>
        </View>

        <View style={styles.badge}>
          <Text style={styles.badgeText}>OPEN</Text>
        </View>
      </View>

      <View style={styles.inline}>
        <MapPin size={14} color={C.muted} />
        <Text style={styles.muted}>{request.city}</Text>
      </View>

      {request.createdAt ? (
        <View style={styles.inline}>
          <Clock3 size={14} color={C.muted} />
          <Text style={styles.muted}>
            {displayDate(request.createdAt)}
          </Text>
        </View>
      ) : null}

      <Text style={styles.prompt}>
        Can your pharmacy supply this medicine?
      </Text>

      <View style={styles.actionRow}>
        <Pressable
          disabled={sending !== null}
          onPress={() => void respond('AVAILABLE')}
          style={[styles.actionButton, styles.greenButton]}
        >
          {sending === 'AVAILABLE'
            ? <ActivityIndicator color={C.white} />
            : <CheckCircle2 size={16} color={C.white} />}
          <Text style={styles.greenButtonText}>Available</Text>
        </Pressable>

        <Pressable
          disabled={sending !== null}
          onPress={() => void respond('UNAVAILABLE')}
          style={[styles.actionButton, styles.redButton]}
        >
          {sending === 'UNAVAILABLE'
            ? <ActivityIndicator color={C.red} />
            : <XCircle size={16} color={C.red} />}
          <Text style={styles.redButtonText}>Unavailable</Text>
        </Pressable>
      </View>

      <Pressable
        style={styles.alternativeToggle}
        onPress={() => setShowAlternative((value) => !value)}
        disabled={sending !== null}
      >
        <Pill size={16} color={C.orange} />
        <Text style={styles.alternativeToggleText}>
          Suggest Alternative
        </Text>
        {showAlternative
          ? <ChevronUp size={16} color={C.orange} />
          : <ChevronDown size={16} color={C.orange} />}
      </Pressable>

      {showAlternative ? (
        <View style={styles.alternativeForm}>
          <Text style={styles.prompt}>
            Select the alternative medicine
          </Text>

          {selectedAlternative ? (
            <Pressable
              style={styles.selectedMedicine}
              onPress={() => {
                setSelectedAlternative(null);
                setSearch('');
                setShowOptions(true);
              }}
            >
              <CheckCircle2 size={16} color={C.green} />
              <Text style={styles.selectedMedicineText}>
                {selectedAlternative.name}
              </Text>
              <Text style={styles.muted}>Change</Text>
            </Pressable>
          ) : (
            <View style={styles.searchBox}>
              <Search size={16} color={C.muted} />
              <TextInput
                style={styles.searchInput}
                value={search}
                placeholder="Search medicines..."
                placeholderTextColor={C.muted}
                onFocus={() => setShowOptions(true)}
                onChangeText={(text) => {
                  setSearch(text);
                  setShowOptions(true);
                }}
              />
              <Pressable
                onPress={() =>
                  setShowOptions((value) => !value)
                }
              >
                {showOptions
                  ? <ChevronUp size={17} color={C.green} />
                  : <ChevronDown size={17} color={C.green} />}
              </Pressable>
            </View>
          )}

          {showOptions && !selectedAlternative ? (
            <ScrollView
              style={styles.options}
              nestedScrollEnabled
              keyboardShouldPersistTaps="always"
            >
              {options.map((medicine) => (
                <Pressable
                  key={medicine.id}
                  style={styles.optionRow}
                  onPress={() => {
                    setSelectedAlternative(medicine);
                    setShowOptions(false);
                    setSearch('');
                  }}
                >
                  <Pill size={15} color={C.green} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>
                      {medicine.name}
                    </Text>
                    <Text style={styles.muted}>
                      {[
                        medicine.strength,
                        medicine.dosageForm,
                      ].filter(Boolean).join(' · ')}
                    </Text>
                  </View>
                </Pressable>
              ))}

              {options.length === 0 ? (
                <Text style={styles.muted}>
                  No other medicines found.
                </Text>
              ) : null}
            </ScrollView>
          ) : null}

          <Text style={styles.disclaimerLeft}>
            Select only an alternative appropriate for
            the customer. The app does not verify
            therapeutic equivalence.
          </Text>

          <Pressable
            style={[
              styles.actionButton,
              styles.orangeButton,
              !selectedAlternative && styles.disabled,
            ]}
            disabled={!selectedAlternative || sending !== null}
            onPress={() => void respond('EQUIVALENT')}
          >
            {sending === 'EQUIVALENT' ? (
              <ActivityIndicator color={C.white} />
            ) : (
              <Pill size={17} color={C.white} />
            )}
            <Text style={styles.greenButtonText}>
              Send Alternative Suggestion
            </Text>
          </Pressable>
        </View>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

function ReservationCard({
  reservation,
  onFulfilled,
}: {
  reservation: PharmacyReservation;
  onFulfilled: () => Promise<void>;
}) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const completed = isCompleted(reservation.status);
  const expired = isExpired(reservation);
  const canFulfill =
    reservation.status === 'ACTIVE' && !expired;

  const fulfill = async () => {
    if (sending || !canFulfill) return;
    setSending(true);
    setError('');

    try {
      await fulfillPharmacyReservation(reservation.id);
      await onFulfilled();
    } catch (err) {
      setError(err instanceof Error
        ? err.message : 'Could not confirm collection.');
    } finally {
      setSending(false);
    }
  };

  const confirm = () => {
    const message =
      `Confirm that ${reservation.medicineName} ` +
      'has been handed over to the customer?';

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' &&
          window.confirm(message)) {
        void fulfill();
      }
      return;
    }

    Alert.alert(
      'Confirm medicine collection',
      message,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark as Fulfilled',
          onPress: () => void fulfill(),
        },
      ]
    );
  };

  const shownStatus =
    expired && reservation.status === 'ACTIVE'
      ? 'EXPIRED'
      : reservation.status;

  return (
    <View style={styles.card}>
      <View style={styles.inline}>
        <PackageCheck size={18} color={C.green} />
        <Text style={[styles.cardTitle, { flex: 1 }]}>
          {reservation.medicineName}
        </Text>
        <Text style={[
          styles.boldSmall,
          {
            color: completed
              ? C.green
              : shownStatus === 'EXPIRED'
                ? C.orange
                : C.dark,
          },
        ]}>
          {shownStatus}
        </Text>
      </View>

      {reservation.createdAt ? (
        <Text style={styles.muted}>
          Reserved: {displayDate(reservation.createdAt)}
        </Text>
      ) : null}

      {reservation.expiresAt ? (
        <Text style={styles.muted}>
          Reservation expiry: {displayDate(reservation.expiresAt)}
        </Text>
      ) : null}

      {completed && reservation.fulfilledAt ? (
        <View style={styles.inline}>
          <CheckCircle2 size={15} color={C.green} />
          <Text style={styles.success}>
            Collected: {displayDate(reservation.fulfilledAt)}
          </Text>
        </View>
      ) : null}

      {canFulfill ? (
        <Pressable
          style={[styles.actionButton, styles.greenButton]}
          disabled={sending}
          onPress={confirm}
        >
          {sending
            ? <ActivityIndicator color={C.white} />
            : <PackageCheck size={17} color={C.white} />}
          <Text style={styles.greenButtonText}>
            {sending ? 'Confirming...' : 'Mark as Fulfilled'}
          </Text>
        </Pressable>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export default function PharmacyDashboardScreen() {
  const [profile, setProfile] =
    useState<PharmacyProfile | null>(null);
  const [incomingRequests, setIncomingRequests] =
    useState<PharmacyIncomingRequest[]>([]);
  const [reservations, setReservations] =
    useState<PharmacyReservation[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setError('');

      try {
        const [
          pharmacyData,
          requestsData,
          reservationData,
          catalog,
        ] = await Promise.all([
          getMyPharmacy(),
          getOpenPharmacyRequests(),
          getMyPharmacyReservations(),
          getMedicines(),
        ]);

        setProfile(pharmacyData);
        setIncomingRequests(requestsData);
        setReservations(reservationData);
        setMedicines(catalog);
      } catch (err) {
        setError(err instanceof Error
          ? err.message
          : 'Could not load pharmacy dashboard.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const medicineNames = useMemo(
    () => new Map(
      medicines.map((medicine) => [
        medicine.id,
        medicine.name,
      ])
    ),
    [medicines]
  );

  const completed = reservations.filter(
    (item) => isCompleted(item.status)
  ).length;

  const expired = reservations.filter(
    (item) => isExpired(item)
  ).length;

  const active = reservations.filter(
    (item) =>
      item.status === 'ACTIVE' && !isExpired(item)
  ).length;

  const rate = completed + expired > 0
    ? Math.round(
        completed / (completed + expired) * 100
      )
    : null;

  if (loading) {
    return (
      <View style={styles.loadingArea}>
        <ActivityIndicator size="large" color={C.green} />
        <Text style={styles.muted}>
          Loading pharmacy dashboard...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      nestedScrollEnabled
    >
      <Text style={styles.eyebrow}>PHARMACY MANAGEMENT</Text>
      <Text style={styles.pageTitle}>Pharmacy Dashboard</Text>
      <Text style={styles.subtitle}>
        Manage medicine requests, suggest alternatives,
        confirm collections and review performance.
      </Text>

      <View style={styles.profileCard}>
        <View style={styles.iconSquare}>
          <Store size={24} color={C.green} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.profileName}>
            {profile?.name || 'My Pharmacy'}
          </Text>
          <Text style={styles.profileAddress}>
            {[profile?.district, profile?.city]
              .filter(Boolean).join(', ')}
          </Text>
          {profile?.address ? (
            <Text style={styles.profileAddress}>
              {profile.address}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <ClipboardList size={21} color={C.green} />
          <Text style={styles.summaryNumber}>
            {incomingRequests.length}
          </Text>
          <Text style={styles.muted}>Open requests</Text>
        </View>

        <View style={styles.summaryCard}>
          <PackageCheck size={21} color={C.green} />
          <Text style={styles.summaryNumber}>{active}</Text>
          <Text style={styles.muted}>Active reservations</Text>
        </View>
      </View>

      <View style={styles.performanceCard}>
        <View style={styles.inline}>
          <TrendingUp size={19} color={C.green} />
          <Text style={styles.sectionTitle}>
            Pharmacy Performance
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.metric}>
            <Text style={styles.summaryNumber}>{completed}</Text>
            <Text style={styles.muted}>
              Completed collections
            </Text>
          </View>

          <View style={styles.metric}>
            <Text style={styles.summaryNumber}>
              {rate === null ? '—' : `${rate}%`}
            </Text>
            <Text style={styles.muted}>Fulfillment rate</Text>
          </View>
        </View>

        <View style={styles.levelBox}>
          <Award size={17} color={C.green} />
          <Text style={styles.boldSmall}>
            Performance level: {performanceLevel(completed)}
          </Text>
        </View>

        <Text style={styles.disclaimerLeft}>
          Demo metrics. Completed and expired reservations
          determine fulfillment rate; cancellations are
          excluded. Bronze: 1, Silver: 5, Gold: 15
          completed collections.
        </Text>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Incoming requests</Text>
        <Pressable
          style={styles.inline}
          disabled={refreshing}
          onPress={() => void loadDashboard(true)}
        >
          {refreshing
            ? <ActivityIndicator size="small" color={C.green} />
            : <RefreshCw size={16} color={C.green} />}
          <Text style={styles.linkText}>Refresh</Text>
        </Pressable>
      </View>

      {error ? (
        <View style={styles.card}>
          <Text style={styles.error}>{error}</Text>
          <Pressable onPress={() => void loadDashboard()}>
            <Text style={styles.linkText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}

      {incomingRequests.length === 0 && !error ? (
        <View style={styles.emptyCard}>
          <CheckCircle2 size={29} color={C.green} />
          <Text style={styles.cardTitle}>All caught up</Text>
          <Text style={styles.muted}>
            No open requests currently need your response.
          </Text>
        </View>
      ) : (
        incomingRequests.map((request) => (
          <IncomingRequestCard
            key={request.id}
            request={request}
            medicineName={
              request.medicineName &&
              request.medicineName !== 'Medicine'
                ? request.medicineName
                : medicineNames.get(request.medicineId) ||
                  'Medicine'
            }
            catalog={medicines}
            onResponded={() => loadDashboard(true)}
          />
        ))
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Reservations</Text>
        <Text style={styles.linkText}>{reservations.length}</Text>
      </View>

      {reservations.length === 0 && !error ? (
        <View style={styles.emptyCard}>
          <PackageCheck size={27} color={C.green} />
          <Text style={styles.cardTitle}>No reservations yet</Text>
          <Text style={styles.muted}>
            Customer reservations will appear here.
          </Text>
        </View>
      ) : (
        reservations.map((reservation) => (
          <ReservationCard
            key={reservation.id}
            reservation={reservation}
            onFulfilled={() => loadDashboard(true)}
          />
        ))
      )}

      <Text style={styles.disclaimer}>
        Demo pharmacy data, medicine availability and
        performance levels are fictional.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, minHeight: 0, backgroundColor: C.background,
  },
  content: {
    flexGrow: 1, paddingBottom: 30,
  },
  loadingArea: {
    flex: 1, justifyContent: 'center',
    alignItems: 'center', gap: 14,
  },
  eyebrow: {
    fontSize: 11, color: C.green, fontWeight: '800',
    letterSpacing: 1.3, marginBottom: 12,
  },
  pageTitle: {
    fontSize: 28, fontWeight: '800',
    color: C.dark, marginBottom: 10,
  },
  subtitle: {
    fontSize: 13, lineHeight: 21,
    color: C.muted, marginBottom: 23,
  },
  profileCard: {
    backgroundColor: C.pale, borderRadius: 18,
    padding: 16, flexDirection: 'row',
    alignItems: 'center', gap: 12, marginBottom: 16,
  },
  iconSquare: {
    height: 44, width: 44, borderRadius: 13,
    backgroundColor: C.white,
    alignItems: 'center', justifyContent: 'center',
  },
  profileName: {
    fontSize: 14, fontWeight: '800',
    color: C.dark, marginBottom: 5,
  },
  profileAddress: {
    fontSize: 11, color: C.darkGreen, lineHeight: 17,
  },
  summaryRow: {
    flexDirection: 'row', gap: 10, marginBottom: 15,
  },
  summaryCard: {
    flex: 1, backgroundColor: C.white,
    borderWidth: 1, borderColor: C.border,
    borderRadius: 15, padding: 14, gap: 8,
  },
  summaryNumber: {
    fontSize: 24, fontWeight: '800', color: C.dark,
  },
  muted: {
    color: C.muted, fontSize: 11, lineHeight: 17,
  },
  performanceCard: {
    backgroundColor: C.white, borderWidth: 1,
    borderColor: C.border, borderRadius: 17,
    padding: 15, gap: 13, marginBottom: 26,
  },
  metric: {
    flex: 1, backgroundColor: C.background,
    borderRadius: 12, padding: 13, gap: 7,
  },
  levelBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.pale, borderRadius: 11,
    padding: 12, gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 13,
  },
  sectionTitle: {
    fontSize: 16, fontWeight: '800', color: C.dark,
  },
  linkText: {
    fontSize: 12, fontWeight: '800', color: C.green,
  },
  card: {
    backgroundColor: C.white, borderWidth: 1,
    borderColor: C.border, borderRadius: 16,
    padding: 15, gap: 12, marginBottom: 12,
  },
  requestHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  cardTitle: {
    fontSize: 12, fontWeight: '800', color: C.dark,
  },
  badge: {
    backgroundColor: C.pale, borderRadius: 20,
    paddingHorizontal: 9, paddingVertical: 7,
  },
  badgeText: {
    fontSize: 9, fontWeight: '800', color: C.darkGreen,
  },
  inline: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
  },
  prompt: {
    fontSize: 12, fontWeight: '800', color: C.dark,
  },
  actionRow: {
    flexDirection: 'row', gap: 10,
  },
  actionButton: {
    flex: 1, minHeight: 44,
    flexDirection: 'row', gap: 7,
    justifyContent: 'center', alignItems: 'center',
    borderRadius: 11, paddingHorizontal: 8,
  },
  greenButton: {
    backgroundColor: C.green,
  },
  greenButtonText: {
    color: C.white, fontSize: 11, fontWeight: '800',
    textAlign: 'center',
  },
  redButton: {
    backgroundColor: '#FFF1F0',
  },
  redButtonText: {
    color: C.red, fontSize: 11, fontWeight: '800',
  },
  orangeButton: {
    backgroundColor: C.orange,
  },
  alternativeToggle: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 8,
    backgroundColor: C.orangeBg,
    borderRadius: 11, padding: 12,
  },
  alternativeToggleText: {
    flex: 1, color: C.orange,
    fontSize: 12, fontWeight: '800',
  },
  alternativeForm: {
    backgroundColor: C.background,
    borderRadius: 12, padding: 12, gap: 11,
  },
  searchBox: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: C.border,
    borderRadius: 10, paddingHorizontal: 11,
    gap: 8, minHeight: 44, backgroundColor: C.white,
  },
  searchInput: {
    flex: 1, paddingVertical: 9,
    color: C.dark, fontSize: 12,
  },
  options: {
    maxHeight: 210, borderWidth: 1,
    borderColor: C.border, borderRadius: 11,
    backgroundColor: C.white,
  },
  optionRow: {
    flexDirection: 'row', alignItems: 'center',
    gap: 9, padding: 12, borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  selectedMedicine: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.pale, padding: 12,
    borderRadius: 11, gap: 8,
  },
  selectedMedicineText: {
    flex: 1, fontSize: 12, color: C.dark,
    fontWeight: '800',
  },
  boldSmall: {
    color: C.darkGreen, fontSize: 11, fontWeight: '800',
  },
  success: {
    color: C.darkGreen, fontSize: 11, fontWeight: '800',
  },
  error: {
    color: C.red, fontSize: 12, lineHeight: 18,
  },
  disabled: {
    opacity: 0.5,
  },
  emptyCard: {
    backgroundColor: C.white, borderWidth: 1,
    borderColor: C.border, borderRadius: 17,
    padding: 26, alignItems: 'center', gap: 12,
    marginBottom: 26,
  },
  disclaimerLeft: {
    color: C.muted, fontSize: 10, lineHeight: 17,
  },
  disclaimer: {
    color: C.muted, textAlign: 'center',
    fontSize: 11, lineHeight: 18, marginTop: 16,
  },
});
