
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  Archive,
  Bell,
  BellOff,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  History,
  Package,
  Pill,
  Plus,
  RefreshCw,
  Search,
  TriangleAlert,
  X,
} from 'lucide-react-native';

import {
  getMedicines,
  type Medicine,
} from '../services/api';

import {
  archiveMedicationPlan,
  createMedicationPlan,
  getMedicationHistory,
  getMyMedicationPlans,
  markMedicationTaken,
  type MedicationIntake,
  type MedicationPlan,
} from '../services/medications';

import {
  cancelMedicationReminders,
  getScheduledMedicationReminderPlanIds,
  scheduleMedicationReminders,
} from '../services/medicationNotifications';

const C = {
  primary: '#139B83',
  primaryDark: '#087C69',
  dark: '#183F3B',
  muted: '#78918B',
  pale: '#E3F6EE',
  background: '#F8FBFA',
  white: '#FFFFFF',
  border: '#E3EEEA',
  red: '#B42318',
  warningBg: '#FFF4E5',
  warning: '#9A5B00',
};

type Props = {
  onRequestMedicine?: () => void;
};

function shortTime(value: string): string {
  return value.slice(0, 5);
}

function formatDate(value: string): string {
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

function parseSchedule(
  text: string
): { times: string[]; error: string } {
  const parts = text
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  if (parts.length < 1 || parts.length > 6) {
    return {
      times: [],
      error: 'Enter between 1 and 6 times.',
    };
  }

  const times: string[] = [];

  for (const part of parts) {
    const match = /^(\d{1,2}):(\d{2})$/.exec(part);

    if (!match) {
      return {
        times: [],
        error: 'Use HH:MM format, e.g. 09:00, 21:00.',
      };
    }

    const hour = Number(match[1]);
    const minute = Number(match[2]);

    if (hour > 23 || minute > 59) {
      return {
        times: [],
        error: 'Enter a valid time between 00:00 and 23:59.',
      };
    }

    times.push(
      `${String(hour).padStart(2, '0')}:${String(
        minute
      ).padStart(2, '0')}`
    );
  }

  if (new Set(times).size !== times.length) {
    return {
      times: [],
      error: 'Schedule times must be different.',
    };
  }

  return {
    times: [...times].sort(),
    error: '',
  };
}

function MedicationCard({
  plan,
  onChanged,
  onRequestMedicine,
  remindersEnabled,
  onRemindersChanged,
}: {
  plan: MedicationPlan;
  onChanged: () => Promise<void>;
  onRequestMedicine?: () => void;
  remindersEnabled: boolean;
  onRemindersChanged: () => Promise<void>;
}) {
  const [busyTime, setBusyTime] = useState('');
  const [error, setError] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<MedicationIntake[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [reminderBusy, setReminderBusy] = useState(false);
  const [reminderMessage, setReminderMessage] = useState('');

  const takenTimes = new Set(
    plan.takenTodayTimes.map(shortTime)
  );

  const completed = plan.times.filter((time) =>
    takenTimes.has(shortTime(time))
  ).length;

  const takeDose = async (time: string) => {
    if (busyTime || takenTimes.has(shortTime(time))) {
      return;
    }

    setBusyTime(time);
    setError('');

    try {
      await markMedicationTaken(plan.id, shortTime(time));
      await onChanged();

      if (historyOpen) {
        const updatedHistory =
          await getMedicationHistory(plan.id);
        setHistory(updatedHistory);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not record this dose.'
      );
    } finally {
      setBusyTime('');
    }
  };

  const toggleHistory = async () => {
    if (historyOpen) {
      setHistoryOpen(false);
      return;
    }

    setHistoryOpen(true);
    setHistoryLoading(true);
    setError('');

    try {
      setHistory(await getMedicationHistory(plan.id));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load history.'
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  const performArchive = async () => {
    setArchiving(true);
    setError('');

    try {
      await archiveMedicationPlan(plan.id);

      try {
        await cancelMedicationReminders(plan.id);
        await onRemindersChanged();
      } catch (notificationError) {
        console.warn(
          'Could not remove local notifications:',
          notificationError
        );
      }

      await onChanged();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not archive plan.'
      );
    } finally {
      setArchiving(false);
    }
  };

  const toggleReminders = async () => {
    if (Platform.OS === 'web' || reminderBusy) {
      return;
    }

    setReminderBusy(true);
    setReminderMessage('');
    setError('');

    try {
      if (remindersEnabled) {
        await cancelMedicationReminders(plan.id);

        setReminderMessage(
          'Daily reminders turned off on this device.'
        );
      } else {
        const allowed = await scheduleMedicationReminders({
          id: plan.id,
          medicineName: plan.medicineName,
          doseLabel: plan.doseLabel,
          times: plan.times,
        });

        if (!allowed) {
          setReminderMessage(
            'Notification permission was not granted. ' +
              'Enable notifications in device settings.'
          );
          return;
        }

        setReminderMessage(
          'Daily reminders scheduled on this device.'
        );
      }

      await onRemindersChanged();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not update reminders.'
      );
    } finally {
      setReminderBusy(false);
    }
  };

  const confirmArchive = () => {
    const message =
      'This will hide the plan from your active list. ' +
      'Existing usage history will be preserved.';

    if (Platform.OS === 'web') {
      if (
        typeof window !== 'undefined' &&
        window.confirm(
          `Archive medication?\n\n${message}`
        )
      ) {
        void performArchive();
      }

      return;
    }

    Alert.alert('Archive medication?', message, [
      {
        text: 'Keep Plan',
        style: 'cancel',
      },
      {
        text: 'Archive',
        style: 'destructive',
        onPress: () => void performArchive(),
      },
    ]);
  };

  return (
    <View style={styles.planCard}>
      <View style={styles.planHeader}>
        <View style={styles.iconBox}>
          <Pill size={22} color={C.primary} />
        </View>

        <View style={styles.planHeaderText}>
          <Text style={styles.planTitle}>
            {plan.medicineName}
          </Text>

          <Text style={styles.muted}>
            {plan.doseLabel} · {plan.unitsPerDose} unit(s)
            per dose
          </Text>
        </View>

        <View style={styles.progressBadge}>
          <Text style={styles.progressText}>
            {completed}/{plan.times.length}
          </Text>
        </View>
      </View>

      <View style={styles.stockLine}>
        <Package size={16} color={C.muted} />

        <Text style={styles.stockText}>
          Remaining stock: {plan.stockQuantity}
        </Text>
      </View>

      {plan.lowStock ? (
        <View style={styles.warning}>
          <TriangleAlert size={17} color={C.warning} />

          <View style={styles.warningTextArea}>
            <Text style={styles.warningTitle}>
              Low stock warning
            </Text>

            <Text style={styles.warningDescription}>
              Remaining stock has reached your threshold
              of {plan.lowStockThreshold}.
            </Text>
          </View>
        </View>
      ) : null}

      {plan.lowStock && onRequestMedicine ? (
        <Pressable
          onPress={onRequestMedicine}
          style={styles.requestButton}
        >
          <Search size={16} color={C.primary} />

          <Text style={styles.requestButtonText}>
            Find more medicine
          </Text>
        </Pressable>
      ) : null}

      <Pressable
        style={[
          styles.reminderButton,
          remindersEnabled && styles.reminderButtonOn,
        ]}
        disabled={Platform.OS === 'web' || reminderBusy}
        onPress={() => void toggleReminders()}
      >
        {reminderBusy ? (
          <ActivityIndicator
            size="small"
            color={C.primary}
          />
        ) : remindersEnabled ? (
          <BellOff size={17} color={C.primaryDark} />
        ) : (
          <Bell
            size={17}
            color={
              Platform.OS === 'web'
                ? C.muted
                : C.primaryDark
            }
          />
        )}

        <Text style={styles.reminderButtonText}>
          {Platform.OS === 'web'
            ? 'Phone reminders available in the mobile app'
            : remindersEnabled
              ? 'Turn off daily reminders'
              : 'Enable daily reminders'}
        </Text>
      </Pressable>

      {reminderMessage ? (
        <Text style={styles.successText}>
          {reminderMessage}
        </Text>
      ) : null}

      <Text style={styles.planSectionTitle}>
        Today's schedule
      </Text>

      {plan.times.map((time) => {
        const taken = takenTimes.has(shortTime(time));

        return (
          <View key={time} style={styles.doseRow}>
            <View style={styles.timeLabel}>
              <Clock3
                size={17}
                color={taken ? C.primary : C.muted}
              />

              <Text style={styles.timeText}>
                {shortTime(time)}
              </Text>
            </View>

            <Pressable
              onPress={() => void takeDose(time)}
              disabled={
                taken ||
                busyTime !== '' ||
                plan.stockQuantity < plan.unitsPerDose
              }
              style={[
                styles.takeButton,
                taken && styles.takenButton,
              ]}
            >
              {busyTime === time ? (
                <ActivityIndicator
                  size="small"
                  color={C.white}
                />
              ) : (
                <CheckCircle2
                  size={16}
                  color={taken ? C.primary : C.white}
                />
              )}

              <Text
                style={[
                  styles.takeButtonText,
                  taken && styles.takenButtonText,
                ]}
              >
                {taken ? 'Taken' : 'Mark as Taken'}
              </Text>
            </Pressable>
          </View>
        );
      })}

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : null}

      <Pressable
        style={styles.historyButton}
        onPress={() => void toggleHistory()}
      >
        <History size={17} color={C.primary} />

        <Text style={styles.historyButtonText}>
          Usage history
        </Text>

        {historyOpen ? (
          <ChevronUp size={16} color={C.primary} />
        ) : (
          <ChevronDown size={16} color={C.primary} />
        )}
      </Pressable>

      {historyOpen ? (
        <View style={styles.historyArea}>
          {historyLoading ? (
            <ActivityIndicator color={C.primary} />
          ) : history.length === 0 ? (
            <Text style={styles.emptyText}>
              No doses recorded yet.
            </Text>
          ) : (
            history.map((intake) => (
              <View
                key={intake.id}
                style={styles.historyRow}
              >
                <Check size={15} color={C.primary} />

                <View style={{ flex: 1 }}>
                  <Text style={styles.historyEntry}>
                    {intake.scheduledDate} ·{' '}
                    {shortTime(intake.scheduledTime)}
                  </Text>

                  <Text style={styles.muted}>
                    Taken: {formatDate(intake.takenAt)}
                    {' · '}
                    {intake.unitsConsumed} unit(s)
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>
      ) : null}

      <Pressable
        style={styles.archiveButton}
        disabled={archiving}
        onPress={confirmArchive}
      >
        <Archive size={15} color={C.muted} />

        <Text style={styles.archiveText}>
          {archiving ? 'Archiving...' : 'Archive plan'}
        </Text>
      </Pressable>
    </View>
  );
}

export default function MyMedicinesScreen({
  onRequestMedicine,
}: Props) {
  const [catalog, setCatalog] = useState<Medicine[]>([]);
  const [plans, setPlans] = useState<MedicationPlan[]>([]);

  const [medicineSearch, setMedicineSearch] =
    useState('');

  const [selectedMedicine, setSelectedMedicine] =
    useState<Medicine | null>(null);

  const [showOptions, setShowOptions] = useState(false);

  const [doseLabel, setDoseLabel] = useState('1 tablet');
  const [unitsPerDose, setUnitsPerDose] = useState('1');

  const [timesText, setTimesText] =
    useState('09:00, 21:00');

  const [stockQuantity, setStockQuantity] = useState('20');

  const [lowStockThreshold, setLowStockThreshold] =
    useState('5');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');

  const [reminderPlanIds, setReminderPlanIds] =
    useState<string[]>([]);

  const loadReminderState = useCallback(async () => {
    if (Platform.OS === 'web') {
      setReminderPlanIds([]);
      return;
    }

    try {
      const ids =
        await getScheduledMedicationReminderPlanIds();

      setReminderPlanIds(ids);
    } catch (err) {
      console.warn(
        'Could not load local medication reminders:',
        err
      );
    }
  }, []);

  const loadPlans = useCallback(async () => {
    const data = await getMyMedicationPlans();
    setPlans(data);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [medicines, medicationPlans] =
        await Promise.all([
          getMedicines(),
          getMyMedicationPlans(),
        ]);

      setCatalog(medicines);
      setPlans(medicationPlans);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load medications.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    void loadReminderState();
  }, [loadReminderState]);

  const refresh = async () => {
    setRefreshing(true);
    setError('');

    try {
      await loadPlans();
      await loadReminderState();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not refresh medications.'
      );
    } finally {
      setRefreshing(false);
    }
  };

  const filteredMedicines = useMemo(() => {
    const query = medicineSearch
      .trim()
      .toLocaleLowerCase('tr-TR');

    if (!query) {
      return catalog;
    }

    return catalog.filter((medicine) =>
      [
        medicine.name,
        medicine.activeIngredient || '',
        medicine.strength || '',
      ]
        .join(' ')
        .toLocaleLowerCase('tr-TR')
        .includes(query)
    );
  }, [catalog, medicineSearch]);

  const submit = async () => {
    setFormError('');
    setSuccess('');

    if (!selectedMedicine) {
      setFormError('Please select a medicine.');
      return;
    }

    if (!doseLabel.trim()) {
      setFormError('Please enter a dose description.');
      return;
    }

    const units = Number(unitsPerDose);
    const stock = Number(stockQuantity);
    const threshold = Number(lowStockThreshold);

    if (!Number.isInteger(units) || units < 1) {
      setFormError(
        'Units per dose must be at least 1.'
      );
      return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
      setFormError(
        'Stock must be a non-negative whole number.'
      );
      return;
    }

    if (!Number.isInteger(threshold) || threshold < 0) {
      setFormError(
        'Low-stock threshold must be non-negative.'
      );
      return;
    }

    const schedule = parseSchedule(timesText);

    if (schedule.error) {
      setFormError(schedule.error);
      return;
    }

    setSubmitting(true);

    try {
      await createMedicationPlan({
        medicineId: selectedMedicine.id,
        doseLabel: doseLabel.trim(),
        unitsPerDose: units,
        times: schedule.times,
        stockQuantity: stock,
        lowStockThreshold: threshold,
      });

      await loadPlans();

      setSuccess(
        'Medication plan created successfully!'
      );

      setSelectedMedicine(null);
      setMedicineSearch('');
      setShowOptions(false);
      Keyboard.dismiss();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Could not create medication plan.'
      );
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
      showsVerticalScrollIndicator
    >
      <Text style={styles.eyebrow}>
        PERSONAL MEDICATION TRACKER
      </Text>

      <Text style={styles.pageTitle}>
        My Medicines
      </Text>

      <Text style={styles.subtitle}>
        Organize daily medication times, record
        doses and keep track of remaining stock.
      </Text>

      <View style={styles.summary}>
        <View style={styles.iconBox}>
          <Pill size={24} color={C.primary} />
        </View>

        <View>
          <Text style={styles.summaryNumber}>
            {plans.length}
          </Text>

          <Text style={styles.summaryDescription}>
            Active medication plans
          </Text>
        </View>
      </View>

      <View style={styles.formCard}>
        <View style={styles.sectionHeading}>
          <Plus size={19} color={C.primary} />

          <Text style={styles.sectionTitle}>
            Add medication plan
          </Text>
        </View>

        <Text style={styles.fieldLabel}>
          Medicine
        </Text>

        {selectedMedicine ? (
          <View style={styles.selectedMedicine}>
            <Check size={17} color={C.primary} />

            <Text style={styles.selectedName}>
              {selectedMedicine.name}
            </Text>

            <Pressable
              onPress={() => {
                setSelectedMedicine(null);
                setMedicineSearch('');
                setShowOptions(false);
              }}
            >
              <X size={18} color={C.muted} />
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.searchBox}>
              <Search size={17} color={C.muted} />

              <TextInput
                style={styles.searchInput}
                value={medicineSearch}
                placeholder="Search medicines..."
                placeholderTextColor={C.muted}
                onFocus={() => setShowOptions(true)}
                onChangeText={(text) => {
                  setMedicineSearch(text);
                  setShowOptions(true);
                }}
              />

              <Pressable
                onPress={() => {
                  setShowOptions(!showOptions);
                }}
              >
                {showOptions ? (
                  <ChevronUp
                    size={18}
                    color={C.primary}
                  />
                ) : (
                  <ChevronDown
                    size={18}
                    color={C.primary}
                  />
                )}
              </Pressable>
            </View>

            {showOptions ? (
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
                      setShowOptions(false);
                      setMedicineSearch('');
                      Keyboard.dismiss();
                    }}
                  >
                    <Pill
                      size={15}
                      color={C.primary}
                    />

                    <View style={{ flex: 1 }}>
                      <Text style={styles.optionTitle}>
                        {medicine.name}
                      </Text>

                      <Text style={styles.muted}>
                        {[
                          medicine.strength,
                          medicine.dosageForm,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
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
            ) : null}
          </>
        )}

        <Text style={styles.fieldLabel}>
          Dose description
        </Text>

        <TextInput
          style={styles.input}
          value={doseLabel}
          onChangeText={setDoseLabel}
          placeholder="e.g. 1 tablet"
        />

        <Text style={styles.fieldLabel}>
          Daily reminder times
        </Text>

        <TextInput
          style={styles.input}
          value={timesText}
          onChangeText={setTimesText}
          placeholder="09:00, 21:00"
          autoCapitalize="none"
        />

        <Text style={styles.fieldHint}>
          Separate times with commas. Maximum 6 per day.
        </Text>

        <View style={styles.fieldRow}>
          <View style={styles.fieldHalf}>
            <Text style={styles.fieldLabel}>
              Units per dose
            </Text>

            <TextInput
              style={styles.input}
              value={unitsPerDose}
              onChangeText={setUnitsPerDose}
              keyboardType="number-pad"
            />
          </View>

          <View style={styles.fieldHalf}>
            <Text style={styles.fieldLabel}>
              Stock quantity
            </Text>

            <TextInput
              style={styles.input}
              value={stockQuantity}
              onChangeText={setStockQuantity}
              keyboardType="number-pad"
            />
          </View>
        </View>

        <Text style={styles.fieldLabel}>
          Low-stock warning threshold
        </Text>

        <TextInput
          style={styles.input}
          value={lowStockThreshold}
          onChangeText={setLowStockThreshold}
          keyboardType="number-pad"
        />

        {formError ? (
          <Text style={styles.errorText}>
            {formError}
          </Text>
        ) : null}

        {success ? (
          <Text style={styles.successText}>
            {success}
          </Text>
        ) : null}

        <Pressable
          style={styles.submitButton}
          disabled={submitting || loading}
          onPress={() => void submit()}
        >
          {submitting ? (
            <ActivityIndicator color={C.white} />
          ) : (
            <Plus size={18} color={C.white} />
          )}

          <Text style={styles.submitText}>
            {submitting
              ? 'Saving medication...'
              : 'Add Medication'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.historyHeading}>
        <Text style={styles.historyTitle}>
          My medication plans
        </Text>

        <Pressable
          onPress={() => void refresh()}
          disabled={refreshing || loading}
          style={styles.refreshButton}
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
          color={C.primary}
          size="large"
        />
      ) : (
        <>
          {error ? (
            <View style={styles.emptyCard}>
              <Text style={styles.errorText}>
                {error}
              </Text>

              <Pressable onPress={() => void loadAll()}>
                <Text style={styles.refreshText}>
                  Try again
                </Text>
              </Pressable>
            </View>
          ) : null}

          {plans.length === 0 && !error ? (
            <View style={styles.emptyCard}>
              <Pill size={28} color={C.primary} />

              <Text style={styles.emptyTitle}>
                No medication plans yet
              </Text>

              <Text style={styles.emptyText}>
                Add your first medicine to start
                tracking daily doses.
              </Text>
            </View>
          ) : (
            plans.map((plan) => (
              <MedicationCard
                key={plan.id}
                plan={plan}
                onChanged={loadPlans}
                onRequestMedicine={onRequestMedicine}
                remindersEnabled={
                  reminderPlanIds.includes(plan.id)
                }
                onRemindersChanged={loadReminderState}
              />
            ))
          )}
        </>
      )}

      <Text style={styles.disclaimer}>
        {Platform.OS === 'web'
          ? 'Reminder times are stored in your plan. Open the iOS/Android app to enable local notifications. '
          : 'Daily reminders must be enabled for each plan on this device. '}
        Always follow your clinician's instructions.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 0,
    backgroundColor: C.background,
  },
  content: {
    flexGrow: 1,
    paddingBottom: 32,
  },
  eyebrow: {
    fontSize: 11,
    color: C.primary,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 11,
  },
  pageTitle: {
    fontSize: 29,
    fontWeight: '800',
    color: C.dark,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 21,
    color: C.muted,
    marginBottom: 22,
  },
  summary: {
    backgroundColor: C.pale,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    marginBottom: 22,
  },
  summaryNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: C.dark,
  },
  summaryDescription: {
    fontSize: 12,
    color: C.primaryDark,
    fontWeight: '700',
  },
  formCard: {
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 18,
    padding: 15,
    marginBottom: 24,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: C.dark,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: C.dark,
    marginTop: 12,
    marginBottom: 8,
  },
  fieldHint: {
    fontSize: 10,
    color: C.muted,
    marginTop: 7,
  },
  fieldRow: {
    flexDirection: 'row',
    gap: 10,
  },
  fieldHalf: {
    flex: 1,
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 11,
    paddingHorizontal: 12,
    fontSize: 13,
    color: C.dark,
    backgroundColor: C.background,
  },
  searchBox: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.background,
    borderRadius: 11,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: C.dark,
    paddingVertical: 9,
  },
  medicineOptions: {
    maxHeight: 210,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 11,
    marginTop: 7,
  },
  medicineOption: {
    flexDirection: 'row',
    gap: 9,
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  optionTitle: {
    color: C.dark,
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 3,
  },
  selectedMedicine: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.pale,
    padding: 13,
    borderRadius: 11,
    gap: 9,
  },
  selectedName: {
    flex: 1,
    color: C.dark,
    fontSize: 12,
    fontWeight: '800',
  },
  submitButton: {
    marginTop: 19,
    minHeight: 47,
    borderRadius: 12,
    backgroundColor: C.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitText: {
    color: C.white,
    fontWeight: '800',
    fontSize: 12,
  },
  historyHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },
  historyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: C.dark,
  },
  refreshButton: {
    padding: 6,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  refreshText: {
    fontSize: 12,
    fontWeight: '800',
    color: C.primary,
  },
  planCard: {
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 17,
    padding: 15,
    gap: 12,
    marginBottom: 14,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    height: 44,
    width: 44,
    borderRadius: 13,
    backgroundColor: C.pale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planHeaderText: {
    flex: 1,
    gap: 4,
  },
  planTitle: {
    fontSize: 13,
    color: C.dark,
    fontWeight: '800',
  },
  muted: {
    fontSize: 11,
    lineHeight: 17,
    color: C.muted,
  },
  progressBadge: {
    backgroundColor: C.pale,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  progressText: {
    color: C.primaryDark,
    fontSize: 11,
    fontWeight: '800',
  },
  stockLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stockText: {
    color: C.dark,
    fontSize: 12,
    fontWeight: '700',
  },
  warning: {
    backgroundColor: C.warningBg,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    gap: 9,
  },
  warningTextArea: {
    flex: 1,
    gap: 4,
  },
  warningTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: C.warning,
  },
  warningDescription: {
    fontSize: 11,
    lineHeight: 17,
    color: C.warning,
  },
  requestButton: {
    backgroundColor: C.pale,
    borderRadius: 11,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    alignItems: 'center',
  },
  requestButtonText: {
    color: C.primaryDark,
    fontSize: 12,
    fontWeight: '800',
  },
  reminderButton: {
    backgroundColor: C.background,
    borderColor: C.border,
    borderWidth: 1,
    borderRadius: 11,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  reminderButtonOn: {
    backgroundColor: C.pale,
    borderColor: C.primary,
  },
  reminderButtonText: {
    color: C.primaryDark,
    fontSize: 11,
    fontWeight: '800',
    flexShrink: 1,
    textAlign: 'center',
  },
  planSectionTitle: {
    color: C.dark,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 4,
  },
  doseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 9,
  },
  timeLabel: {
    flexDirection: 'row',
    gap: 7,
    alignItems: 'center',
  },
  timeText: {
    fontSize: 12,
    fontWeight: '800',
    color: C.dark,
  },
  takeButton: {
    backgroundColor: C.primary,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  takenButton: {
    backgroundColor: C.pale,
  },
  takeButtonText: {
    color: C.white,
    fontSize: 11,
    fontWeight: '800',
  },
  takenButtonText: {
    color: C.primaryDark,
  },
  historyButton: {
    backgroundColor: C.pale,
    borderRadius: 11,
    padding: 12,
    gap: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  historyButtonText: {
    flex: 1,
    color: C.primaryDark,
    fontSize: 12,
    fontWeight: '800',
  },
  historyArea: {
    gap: 9,
  },
  historyRow: {
    flexDirection: 'row',
    gap: 9,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    paddingBottom: 9,
  },
  historyEntry: {
    fontSize: 11,
    color: C.dark,
    fontWeight: '800',
    marginBottom: 3,
  },
  archiveButton: {
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 7,
    alignItems: 'center',
    paddingVertical: 7,
  },
  archiveText: {
    color: C.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  emptyCard: {
    padding: 25,
    borderRadius: 17,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    gap: 11,
  },
  emptyTitle: {
    color: C.dark,
    fontSize: 14,
    fontWeight: '800',
  },
  emptyText: {
    color: C.muted,
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
  },
  errorText: {
    color: C.red,
    fontSize: 11,
    lineHeight: 18,
  },
  successText: {
    marginTop: 13,
    color: C.primaryDark,
    fontSize: 11,
    fontWeight: '800',
  },
  disclaimer: {
    color: C.muted,
    fontSize: 10,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 14,
  },
});
