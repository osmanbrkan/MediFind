
import React, {
    useCallback,
    useEffect,
    useMemo,
    useState,
  } from 'react';
  
  import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
  } from 'react-native';
  
  import {
    CalendarCheck,
    Clock3,
    MapPin,
    Pill,
    RefreshCw,
    Store,
    X,
  } from 'lucide-react-native';
  
  import {
    cancelReservation,
    getMyReservations,
    type Reservation,
  } from '../services/reservations';
  
  import {
    getMedicines,
    getPharmacies,
    type Medicine,
    type Pharmacy,
  } from '../services/api';
  
  const C = {
    primary: '#139B83',
    darkGreen: '#087C69',
    dark: '#183F3B',
    muted: '#78918B',
    pale: '#E3F6EE',
    bg: '#F8FBFA',
    border: '#E3EEEA',
    white: '#FFFFFF',
    red: '#B42318',
  };
  
  function formatDate(value: string | null) {
    if (!value) return 'Not available';
  
    const date = new Date(value);
  
    if (Number.isNaN(date.getTime())) {
      return value;
    }
  
    return date.toLocaleString('tr-TR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  
  function remainingTime(
    expiresAt: string | null,
    now: number
  ) {
    if (!expiresAt) {
      return 'Expiry unavailable';
    }
  
    const expiry = new Date(expiresAt).getTime();
  
    if (!Number.isFinite(expiry)) {
      return 'Expiry unavailable';
    }
  
    const milliseconds = expiry - now;
  
    if (milliseconds <= 0) {
      return 'Time elapsed';
    }
  
    const minutes = Math.ceil(
      milliseconds / 60_000
    );
  
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
  
    if (hours > 0) {
      return `${hours}h ${rest}m remaining`;
    }
  
    return `${minutes} min remaining`;
  }
  
  function ReservationCard({
    reservation,
    medicineName,
    pharmacyName,
    now,
    onUpdated,
  }: {
    reservation: Reservation;
    medicineName: string;
    pharmacyName: string;
    now: number;
    onUpdated: () => Promise<void>;
  }) {
    const [canceling, setCanceling] =
      useState(false);
  
    const [error, setError] = useState('');
  
    const active =
      reservation.status.toUpperCase() === 'ACTIVE';
  
    const expiryTimestamp = reservation.expiresAt
      ? new Date(reservation.expiresAt).getTime()
      : NaN;
  
    const expiredByClock =
      Number.isFinite(expiryTimestamp) &&
      expiryTimestamp <= now;
  
    const canCancel =
      active && !expiredByClock;
  
    const statusLabel =
      active && expiredByClock
        ? 'EXPIRY PENDING'
        : reservation.status.toUpperCase();
  
    const onCancel = async () => {
      if (canceling) return;
  
      setCanceling(true);
      setError('');
  
      try {
        await cancelReservation(reservation.id);
        await onUpdated();
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not cancel reservation.'
        );
      } finally {
        setCanceling(false);
      }
    };
  
    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.cardIcon}>
            <CalendarCheck
              size={22}
              color={C.primary}
            />
          </View>
  
          <View style={styles.cardTitleArea}>
            <Text style={styles.cardTitle}>
              {medicineName}
            </Text>
  
            <Text style={styles.cardSubtitle}>
              Reservation
            </Text>
          </View>
  
          <View
            style={[
              styles.badge,
              !active && styles.inactiveBadge,
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                !active && styles.inactiveBadgeText,
              ]}
            >
              {statusLabel}
            </Text>
          </View>
        </View>
  
        <View style={styles.infoRow}>
          <Store size={16} color={C.muted} />
          <Text style={styles.infoText}>
            {pharmacyName}
          </Text>
        </View>
  
        {reservation.requestId ? (
          <View style={styles.infoRow}>
            <Pill size={16} color={C.muted} />
  
            <Text
              style={styles.infoText}
              numberOfLines={1}
            >
              Request: {reservation.requestId.slice(0, 8)}
            </Text>
          </View>
        ) : null}
  
        <View style={styles.infoRow}>
          <Clock3 size={16} color={C.muted} />
  
          <Text style={styles.infoText}>
            Expires: {formatDate(reservation.expiresAt)}
          </Text>
        </View>
  
        {active ? (
          <View style={styles.timeBox}>
            <Clock3
              size={17}
              color={C.darkGreen}
            />
  
            <Text style={styles.timeText}>
              {remainingTime(
                reservation.expiresAt,
                now
              )}
            </Text>
          </View>
        ) : null}
  
        {error ? (
          <Text style={styles.errorText}>
            {error}
          </Text>
        ) : null}
  
        {canCancel ? (
          <Pressable
            onPress={onCancel}
            disabled={canceling}
            style={styles.cancelButton}
          >
            {canceling ? (
              <ActivityIndicator
                size="small"
                color={C.red}
              />
            ) : (
              <X size={16} color={C.red} />
            )}
  
            <Text style={styles.cancelText}>
              Cancel Reservation
            </Text>
          </Pressable>
        ) : null}
      </View>
    );
  }
  
  export default function ReservationsScreen() {
    const [reservations, setReservations] =
      useState<Reservation[]>([]);
  
    const [medicines, setMedicines] =
      useState<Medicine[]>([]);
  
    const [pharmacies, setPharmacies] =
      useState<Pharmacy[]>([]);
  
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] =
      useState(false);
  
    const [error, setError] = useState('');
    const [now, setNow] = useState(Date.now());
  
    const loadData = useCallback(
      async (refresh = false) => {
        if (refresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
  
        setError('');
  
        try {
          const [
            reservationData,
            catalog,
            pharmacyList,
          ] = await Promise.all([
            getMyReservations(),
            getMedicines(),
            getPharmacies(),
          ]);
  
          setReservations(reservationData);
          setMedicines(catalog);
          setPharmacies(pharmacyList);
          setNow(Date.now());
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load reservations.'
          );
        } finally {
          setLoading(false);
          setRefreshing(false);
        }
      },
      []
    );
  
    useEffect(() => {
      loadData();
    }, [loadData]);
  
    useEffect(() => {
      const timer = setInterval(
        () => setNow(Date.now()),
        30_000
      );
  
      return () => clearInterval(timer);
    }, []);
  
    const medicineById = useMemo(
      () =>
        new Map(
          medicines.map((medicine) => [
            medicine.id,
            medicine.name,
          ])
        ),
      [medicines]
    );
  
    const pharmacyById = useMemo(
      () =>
        new Map(
          pharmacies.map((pharmacy) => [
            pharmacy.id,
            pharmacy.name,
          ])
        ),
      [pharmacies]
    );
  
    const activeCount = reservations.filter(
      (reservation) =>
        reservation.status.toUpperCase() === 'ACTIVE' &&
        (
          !reservation.expiresAt ||
          new Date(reservation.expiresAt).getTime() > now
        )
    ).length;
  
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator
        nestedScrollEnabled
      >
        <Text style={styles.eyebrow}>
          MEDICINE RESERVATIONS
        </Text>
  
        <Text style={styles.title}>
          My Reservations
        </Text>
  
        <Text style={styles.subtitle}>
          Track the medicines reserved for you
          and review their expiry times.
        </Text>
  
        <View style={styles.summary}>
          <View style={styles.summaryIcon}>
            <CalendarCheck
              size={25}
              color={C.primary}
            />
          </View>
  
          <View>
            <Text style={styles.summaryNumber}>
              {activeCount}
            </Text>
  
            <Text style={styles.summaryText}>
              Active reservations
            </Text>
          </View>
        </View>
  
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Reservation history
          </Text>
  
          <Pressable
            onPress={() => loadData(true)}
            disabled={refreshing || loading}
            style={styles.refresh}
          >
            {refreshing ? (
              <ActivityIndicator
                size="small"
                color={C.primary}
              />
            ) : (
              <RefreshCw
                size={16}
                color={C.primary}
              />
            )}
  
            <Text style={styles.refreshText}>
              Refresh
            </Text>
          </Pressable>
        </View>
  
        {loading ? (
          <ActivityIndicator
            size="large"
            color={C.primary}
            style={styles.loader}
          />
        ) : (
          <>
            {error ? (
              <View style={styles.errorCard}>
                <Text style={styles.errorText}>
                  {error}
                </Text>
  
                <Pressable
                  onPress={() => loadData()}
                >
                  <Text style={styles.refreshText}>
                    Try again
                  </Text>
                </Pressable>
              </View>
            ) : null}
  
            {!error && reservations.length === 0 ? (
              <View style={styles.emptyCard}>
                <CalendarCheck
                  size={28}
                  color={C.primary}
                />
  
                <Text style={styles.emptyTitle}>
                  No reservations yet
                </Text>
  
                <Text style={styles.emptyText}>
                  When you reserve an available
                  medicine, it will appear here.
                </Text>
              </View>
            ) : (
              reservations.map((reservation) => {
                const medicineName =
                  reservation.medicineName !== 'Medicine'
                    ? reservation.medicineName
                    : medicineById.get(
                        reservation.medicineId
                      ) || 'Medicine';
  
                const pharmacyName =
                  reservation.pharmacyName !== 'Pharmacy'
                    ? reservation.pharmacyName
                    : pharmacyById.get(
                        reservation.pharmacyId
                      ) || 'Pharmacy';
  
                return (
                  <ReservationCard
                    key={reservation.id}
                    reservation={reservation}
                    medicineName={medicineName}
                    pharmacyName={pharmacyName}
                    now={now}
                    onUpdated={() => loadData(true)}
                  />
                );
              })
            )}
          </>
        )}
  
        <Text style={styles.disclaimer}>
          Reservations expire according to the backend.
          Refresh to confirm their latest status.
          Demo data is fictional.
        </Text>
      </ScrollView>
    );
  }
  
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      minHeight: 0,
      backgroundColor: C.bg,
    },
    content: {
      flexGrow: 1,
      paddingBottom: 30,
    },
    eyebrow: {
      color: C.primary,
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
      marginBottom: 22,
    },
    summary: {
      backgroundColor: C.pale,
      borderRadius: 18,
      padding: 19,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      marginBottom: 27,
    },
    summaryIcon: {
      backgroundColor: C.white,
      height: 52,
      width: 52,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    summaryNumber: {
      fontSize: 26,
      fontWeight: '800',
      color: C.dark,
    },
    summaryText: {
      color: C.darkGreen,
      fontSize: 12,
      fontWeight: '700',
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14,
    },
    sectionTitle: {
      color: C.dark,
      fontSize: 18,
      fontWeight: '800',
    },
    refresh: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      padding: 7,
    },
    refreshText: {
      color: C.primary,
      fontSize: 12,
      fontWeight: '800',
    },
    card: {
      backgroundColor: C.white,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 18,
      padding: 16,
      gap: 13,
      marginBottom: 13,
    },
    cardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
    },
    cardIcon: {
      height: 45,
      width: 45,
      backgroundColor: C.pale,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardTitleArea: {
      flex: 1,
      gap: 4,
    },
    cardTitle: {
      fontSize: 13,
      fontWeight: '800',
      color: C.dark,
    },
    cardSubtitle: {
      fontSize: 11,
      color: C.muted,
    },
    badge: {
      backgroundColor: C.pale,
      paddingVertical: 7,
      paddingHorizontal: 9,
      borderRadius: 25,
    },
    inactiveBadge: {
      backgroundColor: '#F1F3F2',
    },
    badgeText: {
      color: C.darkGreen,
      fontSize: 9,
      fontWeight: '800',
    },
    inactiveBadgeText: {
      color: C.muted,
    },
    infoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
    },
    infoText: {
      flex: 1,
      color: C.muted,
      fontSize: 12,
      lineHeight: 19,
    },
    timeBox: {
      backgroundColor: C.pale,
      borderRadius: 12,
      padding: 13,
      flexDirection: 'row',
      gap: 9,
      alignItems: 'center',
    },
    timeText: {
      color: C.darkGreen,
      fontSize: 12,
      fontWeight: '800',
    },
    cancelButton: {
      padding: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    cancelText: {
      color: C.red,
      fontSize: 12,
      fontWeight: '800',
    },
    errorText: {
      color: C.red,
      fontSize: 12,
      lineHeight: 19,
    },
    errorCard: {
      backgroundColor: '#FFF1F0',
      padding: 18,
      borderRadius: 16,
      marginBottom: 16,
      gap: 12,
    },
    emptyCard: {
      backgroundColor: C.white,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 18,
      padding: 28,
      alignItems: 'center',
      gap: 12,
    },
    emptyTitle: {
      fontSize: 15,
      color: C.dark,
      fontWeight: '800',
    },
    emptyText: {
      color: C.muted,
      fontSize: 12,
      lineHeight: 19,
      textAlign: 'center',
    },
    loader: {
      marginVertical: 25,
    },
    disclaimer: {
      color: C.muted,
      fontSize: 11,
      lineHeight: 18,
      textAlign: 'center',
      marginTop: 20,
    },
  });
  