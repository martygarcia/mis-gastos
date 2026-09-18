import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PressScale } from '@/components/press-scale';
import { useTheme } from '@/context/theme-context';
import { GLOW, heroGradient } from '@/lib/theme';
import { supabase } from '@/lib/supabase';

export default function AuthScreen() {
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (!email || !password) {
      Alert.alert('Faltan datos', 'Introduce email y contraseña.');
      return;
    }

    setLoading(true);
    const { error } =
      mode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
    setLoading(false);

    if (error) {
      Alert.alert('Error', error.message);
      return;
    }

    if (mode === 'register') {
      Alert.alert(
        'Cuenta creada',
        'Bienvenido. Si activaste la confirmación por email, revisa tu bandeja de entrada.'
      );
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.content}>
          <View
            style={[
              styles.badge,
              {
                backgroundColor: colors.primary,
                experimental_backgroundImage: heroGradient(colors),
                boxShadow: GLOW.hero,
              },
            ]}>
            <Text style={styles.badgeText}>✦</Text>
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Mis Gastos</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Controla tus finanzas mensuales, ponte límites y ahorra.
          </Text>

          <View style={styles.form}>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
              ]}
              placeholder="Email"
              placeholderTextColor={colors.textFaint}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
            />
            <TextInput
              style={[
                styles.input,
                { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
              ]}
              placeholder="Contraseña"
              placeholderTextColor={colors.textFaint}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <PressScale
              accessibilityRole="button"
              style={[styles.button, { backgroundColor: colors.primary, boxShadow: GLOW.button }]}
              onPress={() => void handleSubmit()}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.buttonText}>
                  {mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
                </Text>
              )}
            </PressScale>
          </View>

          <PressScale
            accessibilityRole="button"
            accessibilityLabel={
              mode === 'login'
                ? 'Registrarse con un correo nuevo'
                : 'Iniciar sesión con una cuenta existente'
            }
            onPress={() => setMode(mode === 'login' ? 'register' : 'login')}>
            <Text style={[styles.toggle, { color: colors.accent }]}>
              {mode === 'login'
                ? '¿No tienes cuenta? Regístrate'
                : '¿Ya tienes cuenta? Inicia sesión'}
            </Text>
          </PressScale>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 14,
  },
  badge: {
    alignSelf: 'center',
    width: 64,
    height: 64,
    borderRadius: 20,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 26,
    fontWeight: '800',
  },
  title: {
    textAlign: 'center',
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  subtitle: {
    textAlign: 'center',
    fontSize: 15,
    marginBottom: 12,
    maxWidth: 320,
    alignSelf: 'center',
  },
  form: {
    gap: 12,
  },
  input: {
    borderRadius: 14,
    borderCurve: 'continuous',
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 1,
  },
  button: {
    borderRadius: 14,
    borderCurve: 'continuous',
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  toggle: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 8,
  },
});