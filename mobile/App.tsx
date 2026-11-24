
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';

import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';

import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarCheck,
  ChevronRight,
  ClipboardList,
  Clock3,
  House,
  LogOut,
  MapPin,
  Pill,
  Search,
  ShieldCheck,
  Store,
  UserRound,
  type LucideIcon,
} from 'lucide-react-native';

import MedicineSearchScreen from './src/screens/MedicineSearchScreen';
import PharmaciesScreen from './src/screens/PharmaciesScreen';
import RequestsScreen from './src/screens/RequestsScreen';
import PharmacyDashboardScreen from './src/screens/PharmacyDashboardScreen';
import ReservationsScreen from './src/screens/ReservationsScreen';
import MyMedicinesScreen from './src/screens/MyMedicinesScreen';
import AuthScreen from './src/screens/AuthScreen';

import {
  clearSession,
  getStoredSession,
  verifySession,
  type AuthSession,
} from './src/services/auth';

type Screen =
  | 'home'
  | 'find'
  | 'pharmacies'
  | 'requests'
  | 'reservations'
  | 'medicines'
  | 'login'
  | 'account'
  | 'pharmacy-dashboard';

type FeatureProps = {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  onPress: () => void;
};

const C = {
  primary: '#139B83',
  primaryDark: '#087C69',
  dark: '#183F3B',
  muted: '#78918B',
  background: '#F8FBFA',
  lightGreen: '#E3F6EE',
  border: '#E3EEEA',
  white: '#FFFFFF',
};

const screenTitles: Record<Screen, string> = {
  home: 'Home',
  find: 'Find Medicine',
  pharmacies: 'Pharmacies',
  requests: 'My Requests',
  reservations: 'Reservations',
  medicines: 'My Medicines',
  login: 'Sign In',
  account: 'My Account',
  'pharmacy-dashboard': 'Pharmacy Dashboard',
};

function FeatureCard({
  title,
  subtitle,
  icon: Icon,
  onPress,
}: FeatureProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.featureCard,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.featureIcon}>
        <Icon size={24} color={C.primary} />
      </View>

      <Text style={styles.featureTitle}>
        {title}
      </Text>

      <Text style={styles.featureSubtitle}>
        {subtitle}
      </Text>

      <ChevronRight
        size={17}
        color={C.primary}
        style={styles.featureArrow}
      />
    </Pressable>
  );
}

function HomeScreen({
  navigate,
  session,
}: {
  navigate: (screen: Screen) => void;
  session: AuthSession | null;
}) {
  return (
    <>
      <View style={styles.greeting}>
        <Text style={styles.eyebrow}>
          YOUR HEALTHCARE COMPANION
        </Text>

        <Text style={styles.welcomeTitle}>
          {session
            ? `Hello, ${session.fullName.split(' ')[0]}!`
            : 'Your health, made simpler.'}
        </Text>

        <Text style={styles.description}>
          Find medicine, connect with pharmacies and
          manage your health in one place.
        </Text>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.searchCard,
          pressed && styles.pressed,
        ]}
        onPress={() => navigate('find')}
      >
        <View style={styles.searchIcon}>
          <Search size={27} color={C.primary} />
        </View>

        <View style={styles.searchCardText}>
          <Text style={styles.searchCardTitle}>
            Find your medicine
          </Text>

          <Text style={styles.searchCardSubtitle}>
            Search the medicine catalog
          </Text>
        </View>

        <ArrowRight size={20} color={C.primary} />
      </Pressable>

      <Text style={styles.sectionTitle}>
        Quick access
      </Text>

      <View style={styles.grid}>
        <FeatureCard
          title="Pharmacies"
          subtitle="Explore locations"
          icon={MapPin}
          onPress={() => navigate('pharmacies')}
        />

        <FeatureCard
          title="Reservations"
          subtitle="Track reservations"
          icon={CalendarCheck}
          onPress={() => navigate('reservations')}
        />

        <FeatureCard
          title="My Requests"
          subtitle="Check pharmacy replies"
          icon={ClipboardList}
          onPress={() => navigate('requests')}
        />

        <FeatureCard
          title="My Medicines"
          subtitle="Medication schedule"
          icon={Clock3}
          onPress={() => navigate('medicines')}
        />
      </View>

      {session?.role === 'PHARMACY' ? (
        <Pressable
          style={styles.pharmacyBanner}
          onPress={() => navigate('pharmacy-dashboard')}
        >
          <Store size={23} color={C.primaryDark} />

          <View style={styles.bannerText}>
            <Text style={styles.infoTitle}>
              Pharmacy Dashboard
            </Text>

            <Text style={styles.infoDescription}>
              Manage incoming medicine requests.
            </Text>
          </View>

          <ArrowRight
            size={19}
            color={C.primary}
          />
        </Pressable>
      ) : null}

      <View style={styles.infoCard}>
        <ShieldCheck
          size={23}
          color={C.primaryDark}
        />

        <View style={styles.infoText}>
          <Text style={styles.infoTitle}>
            Built around your needs
          </Text>

          <Text style={styles.infoDescription}>
            A simple way to search, request and reserve
            medicines.
          </Text>
        </View>
      </View>

      {!session ? (
        <Pressable
          style={styles.signInBanner}
          onPress={() => navigate('login')}
        >
          <UserRound size={19} color={C.primary} />

          <Text style={styles.signInText}>
            Sign in to manage requests and reservations
          </Text>

          <ArrowRight size={18} color={C.primary} />
        </Pressable>
      ) : null}

      <Text style={styles.demoNotice}>
        Demo app · Medicine and pharmacy data is fictional.
      </Text>
    </>
  );
}

function PlaceholderScreen({
  screen,
  navigate,
}: {
  screen: Screen;
  navigate: (screen: Screen) => void;
}) {
  const descriptions: Partial<Record<Screen, string>> = {
    pharmacies:
      'Explore pharmacies and their locations.',
    requests:
      'View medicine requests and pharmacy responses.',
    reservations:
      'View and manage your reservations.',
    medicines:
      'Manage your medication schedule and reminders.',
    'pharmacy-dashboard':
      'Manage incoming requests and reservations for your pharmacy.',
  };

  return (
    <>
      <Pressable
        style={styles.backButton}
        onPress={() => navigate('home')}
      >
        <ArrowLeft size={19} color={C.primary} />
        <Text style={styles.backText}>
          Back to Home
        </Text>
      </Pressable>

      <Text style={styles.pageTitle}>
        {screenTitles[screen]}
      </Text>

      <Text style={styles.description}>
        {descriptions[screen] ?? ''}
      </Text>

      <View style={styles.comingSoonCard}>
        {screen === 'medicines' ? (
          <Bell size={30} color={C.primary} />
        ) : screen === 'pharmacy-dashboard' ? (
          <Store size={30} color={C.primary} />
        ) : (
          <Pill size={30} color={C.primary} />
        )}

        <Text style={styles.comingSoonTitle}>
          {screenTitles[screen]}
        </Text>

        <Text style={styles.comingSoonText}>
          This screen will be connected to the
          existing MediFind backend in the next step.
        </Text>
      </View>
    </>
  );
}

function AccountScreen({
  session,
  onLogout,
  navigate,
}: {
  session: AuthSession;
  onLogout: () => Promise<void>;
  navigate: (screen: Screen) => void;
}) {
  return (
    <View>
      <Pressable
        style={styles.backButton}
        onPress={() => navigate('home')}
      >
        <ArrowLeft size={19} color={C.primary} />
        <Text style={styles.backText}>
          Back to Home
        </Text>
      </Pressable>

      <Text style={styles.pageTitle}>
        My Account
      </Text>

      <View style={styles.accountCard}>
        <View style={styles.accountIcon}>
          <UserRound size={28} color={C.primary} />
        </View>

        <Text style={styles.accountName}>
          {session.fullName}
        </Text>

        <Text style={styles.accountEmail}>
          {session.email}
        </Text>

        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>
            {session.role === 'PHARMACY'
              ? 'PHARMACY ACCOUNT'
              : 'USER ACCOUNT'}
          </Text>
        </View>
      </View>

      {session.role === 'PHARMACY' ? (
        <Pressable
          style={styles.accountAction}
          onPress={() => navigate('pharmacy-dashboard')}
        >
          <Store size={20} color={C.primary} />

          <Text style={styles.actionText}>
            Open Pharmacy Dashboard
          </Text>

          <ChevronRight size={18} color={C.primary} />
        </Pressable>
      ) : null}

      <Pressable
        style={styles.logoutButton}
        onPress={onLogout}
      >
        <LogOut size={20} color="#B42318" />

        <Text style={styles.logoutText}>
          Sign Out
        </Text>
      </Pressable>
    </View>
  );
}

function Tab({
  label,
  icon: Icon,
  active,
  onPress,
}: {
  label: string;
  icon: LucideIcon;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={styles.tab}
      onPress={onPress}
    >
      <Icon
        size={22}
        strokeWidth={active ? 2.4 : 1.8}
        color={active ? C.primary : C.muted}
      />

      <Text
        style={[
          styles.tabText,
          active && styles.tabTextActive,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function MainApp() {
  const [screen, setScreen] = useState<Screen>('home');
  const [session, setSession] =
    useState<AuthSession | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let mounted = true;

    const restoreSession = async () => {
      try {
        const stored = await getStoredSession();

        if (stored) {
          const valid = await verifySession(
            stored.accessToken
          );

          if (valid && mounted) {
            setSession(stored);
          } else if (!valid) {
            await clearSession();
          }
        }
      } catch {
        // Failed to restore session; app remains accessible.
      } finally {
        if (mounted) {
          setInitializing(false);
        }
      }
    };

    restoreSession();

    return () => {
      mounted = false;
    };
  }, []);

  const navigate = (destination: Screen) => {
    Keyboard.dismiss();

    const requiresUser =
      destination === 'requests' ||
      destination === 'reservations' ||
      destination === 'medicines';

    if (requiresUser && !session) {
      setScreen('login');
      return;
    }

    if (
      requiresUser &&
      session?.role !== 'USER'
    ) {
      setScreen('pharmacy-dashboard');
      return;
    }

    if (
      destination === 'pharmacy-dashboard' &&
      session?.role !== 'PHARMACY'
    ) {
      setScreen(session ? 'account' : 'login');
      return;
    }

    setScreen(destination);
  };

  const onAuthenticated = (result: AuthSession) => {
    setSession(result);
    setScreen(
      result.role === 'PHARMACY'
        ? 'pharmacy-dashboard'
        : 'home'
    );
  };

  const onLogout = async () => {
    await clearSession();
    setSession(null);
    setScreen('home');
  };

  if (initializing) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <StatusBar style="dark" />
        <ActivityIndicator
          color={C.primary}
          size="large"
        />
        <Text style={styles.loadingLabel}>
          Loading MediFind...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={['top', 'bottom']}
    >
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Pressable
          style={styles.logoArea}
          onPress={() => navigate('home')}
        >
          <View style={styles.logoIcon}>
            <Pill size={23} color={C.primary} />
          </View>

          <Text style={styles.logoText}>
            Medi
            <Text style={styles.logoAccent}>
              Find
            </Text>
          </Text>
        </Pressable>

        <Pressable
          style={styles.profileButton}
          onPress={() =>
            navigate(session ? 'account' : 'login')
          }
          accessibilityLabel="Open account"
        >
          <UserRound size={21} color={C.dark} />
        </Pressable>
      </View>

      {screen === 'find' ? (
        <View style={styles.findContainer}>
          <MedicineSearchScreen />
        </View>
      ) : screen === 'pharmacies' ? (
        <View style={styles.findContainer}>
          <PharmaciesScreen />
        </View>
      ): screen === 'requests' ? (
        <View style={styles.findContainer}>
          <RequestsScreen />
        </View>
      ) : screen === 'reservations' ? (
        <View style={styles.findContainer}>
          <ReservationsScreen />
        </View>
      ) : screen === 'medicines' ? (
        <View style={styles.findContainer}>
          <MyMedicinesScreen
            onRequestMedicine={() => navigate('requests')}
          />
        </View>
      ) : screen === 'pharmacy-dashboard' ? (
        <View style={styles.findContainer}>
          <PharmacyDashboardScreen />
        </View> 
      ) : screen === 'login' ? (
        <AuthScreen
          onAuthenticated={onAuthenticated}
          onBack={() => navigate('home')}
        />
      ) : (
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {screen === 'home' ? (
            <HomeScreen
              navigate={navigate}
              session={session}
            />
          ) : screen === 'account' && session ? (
            <AccountScreen
              session={session}
              onLogout={onLogout}
              navigate={navigate}
            />
          ) : (
            <PlaceholderScreen
              screen={screen}
              navigate={navigate}
            />
          )}
        </ScrollView>
      )}

      <View style={styles.bottomNav}>
        <Tab
          label="Home"
          icon={House}
          active={screen === 'home'}
          onPress={() => navigate('home')}
        />

        <Tab
          label="Find"
          icon={Search}
          active={screen === 'find'}
          onPress={() => navigate('find')}
        />

        <Tab
          label="Requests"
          icon={ClipboardList}
          active={screen === 'requests'}
          onPress={() => navigate('requests')}
        />

        <Tab
          label="My Meds"
          icon={Pill}
          active={screen === 'medicines'}
          onPress={() => navigate('medicines')}
        />
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.background,
  },

  loadingScreen: {
    flex: 1,
    backgroundColor: C.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },

  loadingLabel: {
    color: C.muted,
    fontSize: 13,
  },

  header: {
    height: 70,
    backgroundColor: C.white,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },

  logoArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  logoIcon: {
    width: 41,
    height: 41,
    borderRadius: 13,
    backgroundColor: C.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },

  logoText: {
    fontSize: 24,
    fontWeight: '800',
    color: C.dark,
    letterSpacing: -1,
  },

  logoAccent: {
    color: C.primary,
  },

  profileButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: C.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  content: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 22,
    paddingTop: 30,
    paddingBottom: 32,
  },

  findContainer: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 30,
  },

  greeting: {
    marginBottom: 27,
  },

  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    color: C.primary,
    letterSpacing: 1.3,
    marginBottom: 13,
  },

  welcomeTitle: {
    fontSize: 31,
    fontWeight: '800',
    color: C.dark,
    letterSpacing: -1,
    lineHeight: 39,
    marginBottom: 10,
  },

  description: {
    fontSize: 14,
    color: C.muted,
    lineHeight: 23,
  },

  searchCard: {
    backgroundColor: C.lightGreen,
    borderRadius: 20,
    minHeight: 110,
    padding: 19,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    marginBottom: 32,
  },

  searchIcon: {
    backgroundColor: C.white,
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },

  searchCardText: {
    flex: 1,
  },

  searchCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: C.dark,
    marginBottom: 6,
  },

  searchCardSubtitle: {
    fontSize: 12,
    color: C.primaryDark,
    lineHeight: 18,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: C.dark,
    letterSpacing: -0.5,
    marginBottom: 17,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 13,
  },

  featureCard: {
    width: '48%',
    minHeight: 170,
    padding: 17,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 18,
  },

  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: C.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },

  featureTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: C.dark,
    marginBottom: 6,
  },

  featureSubtitle: {
    fontSize: 11,
    color: C.muted,
    lineHeight: 16,
  },

  featureArrow: {
    position: 'absolute',
    right: 15,
    top: 20,
  },

  pressed: {
    opacity: 0.7,
  },

  pharmacyBanner: {
    marginTop: 22,
    backgroundColor: C.lightGreen,
    padding: 17,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  bannerText: {
    flex: 1,
  },

  infoCard: {
    marginTop: 28,
    padding: 20,
    backgroundColor: C.lightGreen,
    borderRadius: 17,
    flexDirection: 'row',
    gap: 14,
  },

  infoText: {
    flex: 1,
  },

  infoTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: C.dark,
    marginBottom: 6,
  },

  infoDescription: {
    fontSize: 12,
    lineHeight: 20,
    color: C.primaryDark,
  },

  signInBanner: {
    marginTop: 16,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.white,
    borderRadius: 15,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  signInText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: C.dark,
    lineHeight: 18,
  },

  demoNotice: {
    marginTop: 24,
    fontSize: 11,
    color: C.muted,
    textAlign: 'center',
  },

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 26,
  },

  backText: {
    fontSize: 14,
    fontWeight: '700',
    color: C.primary,
  },

  pageTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: C.dark,
    marginBottom: 12,
  },

  comingSoonCard: {
    marginTop: 27,
    padding: 35,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 20,
    alignItems: 'center',
  },

  comingSoonTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: C.dark,
    marginTop: 18,
    marginBottom: 12,
  },

  comingSoonText: {
    fontSize: 13,
    color: C.muted,
    textAlign: 'center',
    lineHeight: 22,
  },

  accountCard: {
    backgroundColor: C.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    padding: 26,
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 17,
  },

  accountIcon: {
    height: 63,
    width: 63,
    borderRadius: 20,
    backgroundColor: C.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },

  accountName: {
    fontSize: 19,
    fontWeight: '800',
    color: C.dark,
  },

  accountEmail: {
    fontSize: 13,
    color: C.muted,
    marginTop: 6,
  },

  roleBadge: {
    marginTop: 17,
    backgroundColor: C.lightGreen,
    borderRadius: 50,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },

  roleText: {
    fontSize: 10,
    letterSpacing: 1,
    fontWeight: '800',
    color: C.primaryDark,
  },

  accountAction: {
    backgroundColor: C.white,
    borderRadius: 15,
    borderColor: C.border,
    borderWidth: 1,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 15,
  },

  actionText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: C.dark,
  },

  logoutButton: {
    backgroundColor: '#FFF1F0',
    borderRadius: 15,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },

  logoutText: {
    fontSize: 14,
    color: '#B42318',
    fontWeight: '800',
  },

  bottomNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: C.white,
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: 12,
    paddingBottom: 8,
  },

  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
    paddingVertical: 5,
  },

  tabText: {
    fontSize: 10,
    fontWeight: '600',
    color: C.muted,
  },

  tabTextActive: {
    color: C.primary,
    fontWeight: '800',
  },
});
