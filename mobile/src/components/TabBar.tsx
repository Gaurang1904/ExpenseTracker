import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { theme } from '../theme';

export type Tab = 'home' | 'stats' | 'profile';

interface Props {
  active: Tab;
  onChange: (tab: Tab) => void;
  onAddPress: () => void;
  onCalendarPress: () => void;
}

export default function TabBar({ active, onChange, onAddPress, onCalendarPress }: Props) {
  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.tab} onPress={() => onChange('home')}>
        <Text style={[styles.icon, active === 'home' && styles.iconActive]}>{'\u2302'}</Text>
        <Text style={[styles.label, active === 'home' && styles.labelActive]}>Home</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.tab} onPress={() => onChange('stats')}>
        <Text style={[styles.icon, active === 'stats' && styles.iconActive]}>{'\u{1F4CA}'}</Text>
        <Text style={[styles.label, active === 'stats' && styles.labelActive]}>Stats</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.fabWrap} onPress={onAddPress} activeOpacity={0.85}>
        <View style={styles.fab}>
          <Text style={styles.fabIcon}>+</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity style={styles.tab} onPress={onCalendarPress}>
        <Text style={styles.icon}>{'\u{1F4C5}'}</Text>
        <Text style={styles.label}>Calendar</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.tab} onPress={() => onChange('profile')}>
        <Text style={[styles.icon, active === 'profile' && styles.iconActive]}>{'\u{1F464}'}</Text>
        <Text style={[styles.label, active === 'profile' && styles.labelActive]}>Profile</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#0D1225',
    borderTopWidth: 1,
    borderTopColor: theme.cardBorder,
    paddingBottom: 24,
    paddingTop: 12,
    alignItems: 'center',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  icon: { fontSize: 20, opacity: 0.4 },
  iconActive: { opacity: 1 },
  label: { fontSize: 10, fontWeight: '600', color: theme.textMuted },
  labelActive: { color: theme.primary },
  fabWrap: {
    flex: 1,
    alignItems: 'center',
    marginTop: -28,
  },
  fab: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: theme.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 3,
    borderColor: '#0A0F24',
  },
  fabIcon: { fontSize: 28, color: '#fff', lineHeight: 34 },
});
