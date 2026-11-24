
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock3,
  MapPin,
  Pill,
  RefreshCw,
  Search,
  Send,
  Store,
  X,
} from 'lucide-react-native';

import { getMedicines, type Medicine } from '../services/api';

import {
  cancelMedicineRequest,
  createMedicineRequest,
  getMyMedicineRequests,
  getRequestResponses,
  type MedicineRequest,
  type PharmacyResponse,
} from '../services/requests';

import ReserveMedicineButton from '../components/ReserveMedicineButton';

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

function formatDate(value: string | null): string {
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

function statusColor(status: string): string {
  if (['AVAILABLE', 'ACTIVE', 'FULFILLED', 'CLOSED']
    .includes(status.toUpperCase())) return C.green;

  if (status.toUpperCase() === 'EQUIVALENT') {
    return C.orange;
  }

  if (['UNAVAILABLE', 'CANCELLED', 'EXPIRED']
    .includes(status.toUpperCase())) return C.red;

  return C.darkGreen;
}

function ResponseCard({
  response,
  requestId,
  canReserve,
  onReserved,
}: {
  response: PharmacyResponse;
  requestId: string;
  canReserve: boolean;
  onReserved: () => Promise<void>;
}) {
  const available = response.responseStatus === 'AVAILABLE';
  const equivalent = response.responseStatus === 'EQUIVALENT';

  const alternativeName =
    response.alternativeMedicineName ||
    (response.alternativeMedicineId
      ? 'Alternative medicine'
      : '');

  return (
    <View style={styles.responseCard}>
      <View style={styles.inline}>
        <Store size={17} color={C.green} />
        <Text style={styles.responsePharmacy}>
          {response.pharmacyName}
        </Text>
      </View>

      <Text style={[
        styles.boldSmall,
        { color: statusColor(response.responseStatus) },
      ]}>
        {available
          ? 'Medicine available'
          : equivalent
            ? 'Alternative medicine suggested'
            : 'Medicine unavailable'}
      </Text>

      {equivalent ? (
        <View style={styles.alternativeBox}>
          <Text style={styles.alternativeTitle}>
            Pharmacy-suggested alternative
          </Text>
          <Text style={styles.alternativeName}>
            {alternativeName || 'Not specified'}
          </Text>
          <Text style={styles.alternativeDisclaimer}>
            This is a pharmacy suggestion, not an automatic
            confirmation of clinical equivalence. Confirm
            suitability with a pharmacist or clinician.
          </Text>
        </View>
      ) : null}

      {response.createdAt ? (
        <Text style={styles.smallMuted}>
          {formatDate(response.createdAt)}
        </Text>
      ) : null}

      {canReserve &&
       (available || (equivalent && !!response.alternativeMedicineId)) ? (
        <View style={styles.reservationArea}>
          {equivalent ? (
            <Text style={styles.smallMuted}>
              Reserving will select the suggested alternative,
              not the originally requested medicine.
            </Text>
          ) : null}

          <ReserveMedicineButton
            requestId={requestId}
            pharmacyResponseId={
              response.pharmacyResponseId ?? null
            }
            onReserved={onReserved}
          />
        </View>
      ) : null}
    </View>
  );
}

function RequestCard({
  request,
  medicineName,
  onUpdated,
}: {
  request: MedicineRequest;
  medicineName: string;
  onUpdated: () => Promise<void>;
}) {
  const [expanded, setExpanded] = useState(false);
  const [responses, setResponses] = useState<PharmacyResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [error, setError] = useState('');

  const loadResponses = async () => {
    setLoading(true);
    setError('');
    try {
      setResponses(await getRequestResponses(request.id));
    } catch (err) {
      setError(err instanceof Error
        ? err.message : 'Could not load responses.');
    } finally {
      setLoading(false);
    }
  };

  const toggleResponses = async () => {
    if (expanded) {
      setExpanded(false);
    } else {
      setExpanded(true);
      await loadResponses();
    }
  };

  const cancelRequest = async () => {
    if (canceling) return;
    setCanceling(true);
    setError('');

    try {
      await cancelMedicineRequest(request.id);
      await onUpdated();
    } catch (err) {
      setError(err instanceof Error
        ? err.message : 'Could not cancel request.');
    } finally {
      setCanceling(false);
    }
  };

  const canReserve = request.status.toUpperCase() === 'OPEN';

  return (
    <View style={styles.requestCard}>
      <View style={styles.requestTop}>
        <View style={styles.iconSquare}>
          <Pill size={21} color={C.green} />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.requestTitle}>{medicineName}</Text>
          <Text style={styles.smallMuted}>
            Quantity: {request.quantity}
          </Text>
        </View>

        <View style={styles.statusBadge}>
          <Text style={[
            styles.statusText,
            { color: statusColor(request.status) },
          ]}>
            {request.status}
          </Text>
        </View>
      </View>

      <View style={styles.inline}>
        <MapPin size={15} color={C.muted} />
        <Text style={styles.smallMuted}>{request.city}</Text>
      </View>

      {request.createdAt ? (
        <View style={styles.inline}>
          <Clock3 size={15} color={C.muted} />
          <Text style={styles.smallMuted}>
            {formatDate(request.createdAt)}
          </Text>
        </View>
      ) : null}

      <Pressable
        style={styles.lightButton}
        onPress={() => void toggleResponses()}
      >
        <Text style={styles.lightButtonText}>
          {expanded
            ? 'Hide pharmacy responses'
            : 'View pharmacy responses'}
        </Text>
        {expanded
          ? <ChevronUp size={17} color={C.green} />
          : <ChevronDown size={17} color={C.green} />}
      </Pressable>

      {expanded ? (
        <View style={styles.responsesArea}>
          {loading ? (
            <ActivityIndicator color={C.green} />
          ) : (
            <>
              {responses.length === 0 && !error ? (
                <Text style={styles.emptyText}>
                  No pharmacy responses yet.
                </Text>
              ) : (
                responses.map((response) => (
                  <ResponseCard
                    key={response.id}
                    response={response}
                    requestId={request.id}
                    canReserve={canReserve}
                    onReserved={onUpdated}
                  />
                ))
              )}

              <Pressable
                style={styles.refreshButton}
                onPress={() => void loadResponses()}
              >
                <RefreshCw size={15} color={C.green} />
                <Text style={styles.lightButtonText}>
                  Refresh responses
                </Text>
              </Pressable>
            </>
          )}
        </View>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {canReserve ? (
        <Pressable
          style={styles.cancelButton}
          onPress={() => void cancelRequest()}
          disabled={canceling}
        >
          {canceling
            ? <ActivityIndicator size="small" color={C.red} />
            : <X size={16} color={C.red} />}
          <Text style={styles.cancelText}>Cancel Request</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function RequestsScreen() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [requests, setRequests] = useState<MedicineRequest[]>([]);
  const [selectedMedicine, setSelectedMedicine] =
    useState<Medicine | null>(null);
  const [medicineSearch, setMedicineSearch] = useState('');
  const [showMedicineOptions, setShowMedicineOptions] = useState(false);
  const [quantity, setQuantity] = useState('1');
  const [city, setCity] = useState('İstanbul');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');

  const loadRequests = useCallback(async () => {
    setRequests(await getMyMedicineRequests());
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [catalog, myRequests] = await Promise.all([
        getMedicines(),
        getMyMedicineRequests(),
      ]);
      setMedicines(catalog);
      setRequests(myRequests);
    } catch (err) {
      setError(err instanceof Error
        ? err.message : 'Could not load requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const refreshRequests = async () => {
    setRefreshing(true);
    setError('');
    try {
      await loadRequests();
    } catch (err) {
      setError(err instanceof Error
        ? err.message : 'Could not refresh requests.');
    } finally {
      setRefreshing(false);
    }
  };

  const filteredMedicines = useMemo(() => {
    const query = medicineSearch
      .trim()
      .toLocaleLowerCase('tr-TR');

    if (!query) return medicines;

    return medicines.filter((medicine) =>
      [
        medicine.name,
        medicine.activeIngredient || '',
        medicine.strength || '',
      ]
        .join(' ')
        .toLocaleLowerCase('tr-TR')
        .includes(query)
    );
  }, [medicines, medicineSearch]);

  const medicineNamesById = useMemo(
    () => new Map(
      medicines.map((medicine) => [
        medicine.id,
        medicine.name,
      ])
    ),
    [medicines]
  );

  const submitRequest = async () => {
    setFormError('');
    setSuccess('');

    if (!selectedMedicine) {
      setFormError('Please select a medicine.');
      return;
    }

    const amount = Number(quantity);

    if (!Number.isInteger(amount) || amount < 1) {
      setFormError('Quantity must be a positive whole number.');
      return;
    }

    if (!city.trim()) {
      setFormError('Please enter a city.');
      return;
    }

    setSubmitting(true);
    try {
      await createMedicineRequest(
        selectedMedicine.id,
        amount,
        city.trim()
      );

      await loadRequests();
      setSuccess('Medicine request sent successfully!');
      setSelectedMedicine(null);
      setMedicineSearch('');
      setShowMedicineOptions(false);
      setQuantity('1');
      Keyboard.dismiss();
    } catch (err) {
      setFormError(err instanceof Error
        ? err.message : 'Could not create request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled
    >
      <Text style={styles.eyebrow}>MEDICINE REQUESTS</Text>
      <Text style={styles.pageTitle}>My Requests</Text>
      <Text style={styles.subtitle}>
        Request medicine from participating pharmacies,
        see availability or alternatives, and track responses.
      </Text>

      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>New medicine request</Text>
        <Text style={styles.fieldLabel}>Select medicine</Text>

        {selectedMedicine ? (
          <View style={styles.selectedMedicine}>
            <Check size={17} color={C.green} />
            <Text style={styles.selectedText}>
              {selectedMedicine.name}
            </Text>
            <Pressable onPress={() => {
              setSelectedMedicine(null);
              setMedicineSearch('');
            }}>
              <X size={18} color={C.muted} />
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.searchBox}>
              <Search size={17} color={C.muted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search and select a medicine..."
                placeholderTextColor={C.muted}
                value={medicineSearch}
                onFocus={() => setShowMedicineOptions(true)}
                onChangeText={(text) => {
                  setMedicineSearch(text);
                  setShowMedicineOptions(true);
                }}
                autoCorrect={false}
              />
              <Pressable
                onPress={() =>
                  setShowMedicineOptions((value) => !value)
                }
              >
                {showMedicineOptions
                  ? <ChevronUp size={18} color={C.green} />
                  : <ChevronDown size={18} color={C.green} />}
              </Pressable>
            </View>

            {showMedicineOptions ? (
              <ScrollView
                style={styles.medicineOptions}
                nestedScrollEnabled
                keyboardShouldPersistTaps="always"
              >
                {filteredMedicines.map((medicine) => (
                  <Pressable
                    key={medicine.id}
                    style={styles.medicineOption}
                    onPress={() => {
                      setSelectedMedicine(medicine);
                      setMedicineSearch('');
                      setShowMedicineOptions(false);
                      Keyboard.dismiss();
                    }}
                  >
                    <Pill size={16} color={C.green} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.optionName}>
                        {medicine.name}
                      </Text>
                      <Text style={styles.smallMuted}>
                        {[
                          medicine.strength,
                          medicine.dosageForm,
                        ].filter(Boolean).join(' · ')}
                      </Text>
                    </View>
                  </Pressable>
                ))}

                {filteredMedicines.length === 0 ? (
                  <Text style={styles.emptyText}>
                    No matching medicines.
                  </Text>
                ) : null}
              </ScrollView>
            ) : (
              <Text style={styles.hint}>
                Tap to search all medicines.
              </Text>
            )}
          </>
        )}

        <View style={styles.fieldRow}>
          <View style={{ width: '32%' }}>
            <Text style={styles.fieldLabel}>Quantity</Text>
            <TextInput
              value={quantity}
              onChangeText={setQuantity}
              style={styles.input}
              keyboardType="number-pad"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.fieldLabel}>City</Text>
            <TextInput
              value={city}
              onChangeText={setCity}
              style={styles.input}
            />
          </View>
        </View>

        {formError ? <Text style={styles.error}>{formError}</Text> : null}
        {success ? <Text style={styles.success}>{success}</Text> : null}

        <Pressable
          style={styles.submitButton}
          disabled={submitting || loading}
          onPress={() => void submitRequest()}
        >
          {submitting
            ? <ActivityIndicator color={C.white} />
            : <Send size={18} color={C.white} />}
          <Text style={styles.submitText}>
            {submitting ? 'Sending request...' : 'Send Request'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Request history</Text>
        <Pressable
          style={styles.refreshButton}
          onPress={() => void refreshRequests()}
          disabled={loading || refreshing}
        >
          {refreshing
            ? <ActivityIndicator size="small" color={C.green} />
            : <RefreshCw size={16} color={C.green} />}
          <Text style={styles.lightButtonText}>Refresh</Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator
          color={C.green}
          size="large"
          style={{ marginVertical: 18 }}
        />
      ) : (
        <>
          {error ? (
            <View style={styles.requestCard}>
              <Text style={styles.error}>{error}</Text>
              <Pressable onPress={() => void loadAll()}>
                <Text style={styles.lightButtonText}>Try again</Text>
              </Pressable>
            </View>
          ) : null}

          {requests.length === 0 && !error ? (
            <View style={styles.requestCard}>
              <Text style={styles.emptyText}>
                No requests yet.
              </Text>
            </View>
          ) : (
            requests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                medicineName={
                  request.medicineName &&
                  request.medicineName !== 'Medicine'
                    ? request.medicineName
                    : medicineNamesById.get(request.medicineId) ||
                      'Medicine'
                }
                onUpdated={loadRequests}
              />
            ))
          )}
        </>
      )}

      <Text style={styles.disclaimer}>
        Demo data only. MediFind does not verify
        real-time pharmacy inventory or medical equivalence.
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
  eyebrow: {
    color: C.green, fontSize: 11, fontWeight: '800',
    letterSpacing: 1.3, marginBottom: 12,
  },
  pageTitle: {
    color: C.dark, fontSize: 29, fontWeight: '800',
    marginBottom: 10,
  },
  subtitle: {
    color: C.muted, fontSize: 13, lineHeight: 21,
    marginBottom: 23,
  },
  formCard: {
    backgroundColor: C.white, borderWidth: 1,
    borderColor: C.border, borderRadius: 18,
    padding: 16, marginBottom: 26,
  },
  sectionTitle: {
    fontSize: 17, fontWeight: '800', color: C.dark,
    marginBottom: 14,
  },
  fieldLabel: {
    color: C.dark, fontSize: 12,
    fontWeight: '800', marginBottom: 9,
  },
  searchBox: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: C.border,
    borderRadius: 12, backgroundColor: C.background,
    minHeight: 47, paddingHorizontal: 12, gap: 9,
  },
  searchInput: {
    flex: 1, color: C.dark, fontSize: 13, paddingVertical: 10,
  },
  medicineOptions: {
    maxHeight: 220, marginTop: 8, marginBottom: 18,
    borderWidth: 1, borderColor: C.border,
    borderRadius: 12,
  },
  medicineOption: {
    flexDirection: 'row', gap: 10, alignItems: 'center',
    padding: 12, borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  optionName: {
    fontSize: 12, color: C.dark, fontWeight: '800',
  },
  selectedMedicine: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.pale, borderRadius: 12,
    gap: 9, padding: 13, marginBottom: 20,
  },
  selectedText: {
    flex: 1, fontSize: 13, fontWeight: '800', color: C.dark,
  },
  fieldRow: {
    flexDirection: 'row', gap: 12, marginBottom: 20,
    marginTop: 17,
  },
  input: {
    minHeight: 47, paddingHorizontal: 12,
    backgroundColor: C.background, borderWidth: 1,
    borderColor: C.border, borderRadius: 11,
    fontSize: 13, color: C.dark,
  },
  hint: {
    color: C.muted, fontSize: 11, marginTop: 9,
  },
  submitButton: {
    backgroundColor: C.green, borderRadius: 12,
    minHeight: 48, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  submitText: {
    color: C.white, fontSize: 12, fontWeight: '800',
  },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 10,
  },
  refreshButton: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 6, padding: 8,
  },
  requestCard: {
    backgroundColor: C.white, borderColor: C.border,
    borderWidth: 1, borderRadius: 17,
    padding: 15, gap: 11, marginBottom: 12,
  },
  requestTop: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  iconSquare: {
    width: 43, height: 43, borderRadius: 13,
    backgroundColor: C.pale,
    alignItems: 'center', justifyContent: 'center',
  },
  requestTitle: {
    fontSize: 13, fontWeight: '800', color: C.dark,
  },
  smallMuted: {
    fontSize: 11, lineHeight: 17, color: C.muted,
  },
  statusBadge: {
    backgroundColor: C.pale, borderRadius: 20,
    paddingHorizontal: 9, paddingVertical: 7,
  },
  statusText: {
    fontSize: 9, fontWeight: '800',
  },
  inline: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
  },
  lightButton: {
    backgroundColor: C.pale, borderRadius: 11,
    padding: 12, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center',
  },
  lightButtonText: {
    fontSize: 12, fontWeight: '800', color: C.darkGreen,
  },
  responsesArea: {
    gap: 9,
  },
  responseCard: {
    backgroundColor: C.background,
    borderWidth: 1, borderColor: C.border,
    borderRadius: 12, padding: 12, gap: 8,
  },
  responsePharmacy: {
    flex: 1, fontSize: 12, fontWeight: '800', color: C.dark,
  },
  boldSmall: {
    fontSize: 12, fontWeight: '800',
  },
  alternativeBox: {
    backgroundColor: C.orangeBg, borderRadius: 11,
    padding: 12, gap: 5,
  },
  alternativeTitle: {
    color: C.orange, fontSize: 11, fontWeight: '800',
  },
  alternativeName: {
    color: C.dark, fontSize: 13, fontWeight: '800',
  },
  alternativeDisclaimer: {
    color: C.orange, fontSize: 10, lineHeight: 16,
  },
  reservationArea: {
    gap: 8,
  },
  emptyText: {
    color: C.muted, fontSize: 12, lineHeight: 19,
    textAlign: 'center', padding: 9,
  },
  cancelButton: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 7, padding: 11,
  },
  cancelText: {
    fontSize: 12, color: C.red, fontWeight: '800',
  },
  error: {
    color: C.red, fontSize: 12, lineHeight: 19,
    marginVertical: 9,
  },
  success: {
    color: C.darkGreen, fontSize: 12,
    fontWeight: '800', marginBottom: 12,
  },
  disclaimer: {
    color: C.muted, fontSize: 11,
    lineHeight: 18, textAlign: 'center', marginTop: 20,
  },
});
