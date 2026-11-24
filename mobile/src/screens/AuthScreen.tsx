
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Pill,
  UserRound,
} from 'lucide-react-native';

import {
  login,
  register,
  saveSession,
  type AuthSession,
} from '../services/auth';

type Props = {
  onAuthenticated: (session: AuthSession) => void;
  onBack: () => void;
};

const C = {
  green: '#139B83',
  darkGreen: '#087C69',
  dark: '#183F3B',
  muted: '#78918B',
  pale: '#E3F6EE',
  border: '#E3EEEA',
  white: '#FFFFFF',
};

export default function AuthScreen({
  onAuthenticated,
  onBack,
}: Props) {
  const [mode, setMode] = useState<'login' | 'register'>(
    'login'
  );

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isRegister = mode === 'register';

  const changeMode = () => {
    setMode(isRegister ? 'login' : 'register');
    setError('');
    setPassword('');
  };

  const submit = async () => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setError('Please enter your email and password.');
      return;
    }

    if (isRegister && !fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }

    setBusy(true);
    setError('');

    try {
      const session = isRegister
        ? await register({
            fullName: fullName.trim(),
            email: normalizedEmail,
            password,
          })
        : await login({
            email: normalizedEmail,
            password,
          });

      await saveSession(session);
      onAuthenticated(session);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={
        Platform.OS === 'ios' ? 'padding' : undefined
      }
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={onBack}
          style={styles.back}
        >
          <ArrowLeft size={18} color={C.green} />
          <Text style={styles.backText}>
            Back to Home
          </Text>
        </Pressable>

        <View style={styles.heroIcon}>
          <Pill size={31} color={C.green} />
        </View>

        <Text style={styles.eyebrow}>
          WELCOME TO MEDIFIND
        </Text>

        <Text style={styles.title}>
          {isRegister
            ? 'Create your account'
            : 'Welcome back'}
        </Text>

        <Text style={styles.subtitle}>
          {isRegister
            ? 'Create an account to request medicines and manage reservations.'
            : 'Sign in to manage your medicine requests and reservations.'}
        </Text>

        <View style={styles.form}>
          {isRegister && (
            <View style={styles.field}>
              <Text style={styles.label}>Full name</Text>

              <View style={styles.inputBox}>
                <UserRound
                  size={19}
                  color={C.muted}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Your full name"
                  placeholderTextColor={C.muted}
                  value={fullName}
                  onChangeText={setFullName}
                  autoCapitalize="words"
                  autoComplete="name"
                  editable={!busy}
                />
              </View>
            </View>
          )}

          <View style={styles.field}>
            <Text style={styles.label}>
              Email address
            </Text>

            <View style={styles.inputBox}>
              <Mail size={19} color={C.muted} />
              <TextInput
                style={styles.input}
                placeholder="you@example.com"
                placeholderTextColor={C.muted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                editable={!busy}
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>

            <View style={styles.inputBox}>
              <LockKeyhole
                size={19}
                color={C.muted}
              />

              <TextInput
                style={styles.input}
                placeholder="Enter your password"
                placeholderTextColor={C.muted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!busy}
                onSubmitEditing={submit}
              />

              <Pressable
                onPress={() =>
                  setShowPassword(!showPassword)
                }
                accessibilityLabel={
                  showPassword
                    ? 'Hide password'
                    : 'Show password'
                }
              >
                {showPassword ? (
                  <EyeOff
                    size={19}
                    color={C.muted}
                  />
                ) : (
                  <Eye
                    size={19}
                    color={C.muted}
                  />
                )}
              </Pressable>
            </View>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>
                {error}
              </Text>
            </View>
          ) : null}

          <Pressable
            onPress={submit}
            disabled={busy}
            style={[
              styles.submit,
              busy && styles.disabled,
            ]}
          >
            {busy ? (
              <ActivityIndicator color={C.white} />
            ) : (
              <>
                <Text style={styles.submitText}>
                  {isRegister
                    ? 'Create Account'
                    : 'Sign In'}
                </Text>

                <ArrowRight
                  size={19}
                  color={C.white}
                />
              </>
            )}
          </Pressable>
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.switchText}>
            {isRegister
              ? 'Already have an account? '
              : "Don't have an account? "}
          </Text>

          <Pressable onPress={changeMode}>
            <Text style={styles.switchLink}>
              {isRegister ? 'Sign In' : 'Sign Up'}
            </Text>
          </Pressable>
        </View>

        <Text style={styles.note}>
          Pharmacy demo accounts can sign in here too.
          New public registrations create user accounts.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 27,
    paddingBottom: 32,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 27,
  },
  backText: {
    color: C.green,
    fontSize: 13,
    fontWeight: '700',
  },
  heroIcon: {
    width: 65,
    height: 65,
    borderRadius: 21,
    backgroundColor: C.pale,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 23,
  },
  eyebrow: {
    fontSize: 11,
    color: C.green,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  title: {
    fontSize: 29,
    lineHeight: 36,
    fontWeight: '800',
    color: C.dark,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 22,
    color: C.muted,
    marginBottom: 29,
  },
  form: {
    gap: 17,
  },
  field: {
    gap: 9,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: C.dark,
  },
  inputBox: {
    minHeight: 55,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.white,
    borderRadius: 14,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: C.dark,
    paddingVertical: 12,
    minWidth: 0,
  },
  errorBox: {
    backgroundColor: '#FFF1F0',
    borderRadius: 12,
    padding: 13,
  },
  errorText: {
    color: '#B42318',
    fontSize: 12,
    lineHeight: 19,
  },
  submit: {
    marginTop: 8,
    minHeight: 55,
    borderRadius: 14,
    backgroundColor: C.green,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 11,
  },
  submitText: {
    color: C.white,
    fontSize: 15,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.65,
  },
  switchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 26,
  },
  switchText: {
    fontSize: 13,
    color: C.muted,
  },
  switchLink: {
    fontSize: 13,
    fontWeight: '800',
    color: C.green,
  },
  note: {
    marginTop: 33,
    color: C.muted,
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 19,
  },
});
