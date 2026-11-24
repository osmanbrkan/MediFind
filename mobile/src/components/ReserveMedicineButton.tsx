
import React, { useState } from 'react';

import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  CalendarCheck,
} from 'lucide-react-native';

import {
  createReservation,
} from '../services/reservations';

type Props = {
  requestId: string;
  pharmacyResponseId: string | null;
  onReserved: () => Promise<void>;
};

export default function ReserveMedicineButton({
  requestId,
  pharmacyResponseId,
  onReserved,
}: Props) {
  const [submitting, setSubmitting] =
    useState(false);

  const [reserved, setReserved] =
    useState(false);

  const [error, setError] = useState('');

  const reserve = async () => {
    if (
      submitting ||
      reserved ||
      !pharmacyResponseId
    ) {
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await createReservation(
        requestId,
        pharmacyResponseId
      );

      setReserved(true);

      try {
        await onReserved();
      } catch {
        // Reservation is already created.
        // A manual refresh can update the request status.
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not create reservation.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!pharmacyResponseId) {
    return (
      <Text style={styles.hint}>
        Reservation is unavailable because the
        pharmacy response ID is missing.
      </Text>
    );
  }

  return (
    <View style={styles.container}>
      <Pressable
        style={[
          styles.button,
          reserved && styles.completedButton,
        ]}
        disabled={submitting || reserved}
        onPress={reserve}
      >
        {submitting ? (
          <ActivityIndicator
            size="small"
            color="#FFFFFF"
          />
        ) : (
          <CalendarCheck
            size={17}
            color="#FFFFFF"
          />
        )}

        <Text style={styles.buttonText}>
          {reserved
            ? 'Reservation Created'
            : submitting
            ? 'Reserving...'
            : 'Reserve Medicine'}
        </Text>
      </Pressable>

      {reserved ? (
        <Text style={styles.success}>
          Reservation confirmed. Open My Reservations
          from the home screen to view it.
        </Text>
      ) : null}

      {error ? (
        <Text style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
    marginTop: 4,
  },
  button: {
    backgroundColor: '#139B83',
    borderRadius: 11,
    minHeight: 43,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  completedButton: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  success: {
    color: '#087C69',
    fontSize: 11,
    lineHeight: 18,
  },
  error: {
    color: '#B42318',
    fontSize: 11,
    lineHeight: 18,
  },
  hint: {
    color: '#78918B',
    fontSize: 11,
    lineHeight: 17,
  },
});
