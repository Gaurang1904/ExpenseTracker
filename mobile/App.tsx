import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import LoginScreen from './src/screens/LoginScreen';
import BudgetSetupScreen from './src/screens/BudgetSetupScreen';
import HomeScreen from './src/screens/HomeScreen';
import StatsScreen from './src/screens/StatsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import TabBar, { Tab } from './src/components/TabBar';
import { getUser, getBudget, clearAll } from './src/services/storage';
import { User, Budget } from './src/types';
import { theme } from './src/theme';

type Screen = 'loading' | 'login' | 'budget' | 'app';

export default function App() {
  const [screen, setScreen] = useState<Screen>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [budget, setBudget] = useState<Budget | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);

  useEffect(() => {
    (async () => {
      const savedUser = await getUser();
      const savedBudget = await getBudget();
      if (!savedUser) { setScreen('login'); return; }
      setUser(savedUser);
      if (!savedBudget) { setScreen('budget'); return; }
      setBudget(savedBudget);
      setScreen('app');
    })();
  }, []);

  const handleLogin = (u: User) => { setUser(u); setScreen('budget'); };
  const handleBudget = (b: Budget) => { setBudget(b); setScreen('app'); };
  const handleLogout = async () => { await clearAll(); setUser(null); setBudget(null); setScreen('login'); };
  const handleBudgetUpdate = (b: Budget) => setBudget(b);

  if (screen === 'loading') {
    return (
      <GestureHandlerRootView style={styles.root}>
        <View style={styles.loading}>
          <StatusBar style="light" />
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      </GestureHandlerRootView>
    );
  }

  if (screen === 'login') {
    return (
      <GestureHandlerRootView style={styles.root}>
        <View style={{ flex: 1 }}>
          <StatusBar style="light" />
          <LoginScreen onLogin={handleLogin} />
        </View>
      </GestureHandlerRootView>
    );
  }

  if (screen === 'budget' && user) {
    return (
      <GestureHandlerRootView style={styles.root}>
        <View style={{ flex: 1 }}>
          <StatusBar style="light" />
          <BudgetSetupScreen user={user} onDone={handleBudget} />
        </View>
      </GestureHandlerRootView>
    );
  }

  if (screen === 'app' && user && budget) {
    return (
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaView style={styles.app} edges={['top']}>
          <StatusBar style="light" />

          {/* Screens */}
          <View style={{ flex: 1 }}>
            {activeTab === 'home' && (
              <HomeScreen
                user={user}
                budget={budget}
                showAddModal={showAddModal}
                onCloseAdd={() => setShowAddModal(false)}
                showCalendarModal={showCalendarModal}
                onCloseCalendar={() => setShowCalendarModal(false)}
              />
            )}
            {activeTab === 'stats' && <StatsScreen user={user} />}
            {activeTab === 'profile' && (
              <ProfileScreen
                user={user}
                budget={budget}
                onLogout={handleLogout}
                onBudgetUpdate={handleBudgetUpdate}
              />
            )}
          </View>

          {/* Tab bar */}
          <TabBar
            active={activeTab}
            onChange={(tab) => { setActiveTab(tab); setShowAddModal(false); setShowCalendarModal(false); }}
            onAddPress={() => { setActiveTab('home'); setShowAddModal(true); }}
            onCalendarPress={() => { setActiveTab('home'); setShowCalendarModal(true); }}
          />
        </SafeAreaView>
      </GestureHandlerRootView>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  loading: { flex: 1, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' },
  app: { flex: 1, backgroundColor: theme.bg },
});
