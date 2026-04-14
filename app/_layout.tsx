import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen
          name="pokemon/[id]"
          options={{
            title: 'Pokemon Detail',
            headerStyle: { backgroundColor: '#020617' },
            headerTintColor: '#F8FAFC',
          }}
        />
        <Stack.Screen
          name="favorites"
          options={{
            title: 'Favorites',
            headerStyle: { backgroundColor: '#020617' },
            headerTintColor: '#F8FAFC',
          }}
        />
        <Stack.Screen
          name="filters"
          options={{
            title: 'Filters',
            presentation: 'modal',
            headerStyle: { backgroundColor: '#020617' },
            headerTintColor: '#F8FAFC',
          }}
        />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
