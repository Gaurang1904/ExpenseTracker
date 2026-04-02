import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, Budget } from '../types';

const KEYS = {
  USER: '@ae_user',
  BUDGET: '@ae_budget',
};

export async function saveUser(user: User): Promise<void> {
  await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
}

export async function getUser(): Promise<User | null> {
  const raw = await AsyncStorage.getItem(KEYS.USER);
  return raw ? (JSON.parse(raw) as User) : null;
}

export async function saveBudget(budget: Budget): Promise<void> {
  await AsyncStorage.setItem(KEYS.BUDGET, JSON.stringify(budget));
}

export async function getBudget(): Promise<Budget | null> {
  const raw = await AsyncStorage.getItem(KEYS.BUDGET);
  return raw ? (JSON.parse(raw) as Budget) : null;
}

export async function clearAll(): Promise<void> {
  await AsyncStorage.multiRemove([KEYS.USER, KEYS.BUDGET]);
}
