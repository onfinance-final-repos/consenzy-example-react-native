// "Open an account" (../DESIGN.md 4.1b): name, mobile, optional email and language. The session server creates the
// customer (a Data Principal) in the organisation; the app then signs them in, which shows the privacy-choices screen.
import Ionicons from '@expo/vector-icons/Ionicons';
import { describeError } from '@onfinance/consenzy-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { logoInitials, neutral } from '../brand';
import { BackendError } from '../backend/sessionServer';
import type { DemoCustomer, SignUpInput } from '../backend/types';
import { Button, ErrorText, Field, Logo, Segmented, T, useBrand } from '../ui';

/** The session server's rules and messages, checked on the device first. */
export function validateSignUp(v: { full_name: string; phone: string; email: string }): Partial<Record<'full_name' | 'phone' | 'email', string>> {
  const errors: Partial<Record<'full_name' | 'phone' | 'email', string>> = {};
  if (!v.full_name.trim()) errors.full_name = 'Enter your full name.';
  if (!/^[6-9]\d{9}$/.test(v.phone.replace(/[\s-]/g, ''))) errors.phone = 'Enter a 10-digit Indian mobile number.';
  if (v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) errors.email = 'Enter a valid email address, or leave it empty.';
  return errors;
}

export function SignUpScreen({
  signUp,
  onCreated,
  onBack,
}: {
  signUp: (input: SignUpInput) => Promise<DemoCustomer>;
  onCreated: (customer: DemoCustomer) => Promise<void>;
  onBack: () => void;
}) {
  const { org, theme } = useBrand();
  const [v, setV] = useState({ full_name: '', phone: '', email: '' });
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [errors, setErrors] = useState<ReturnType<typeof validateSignUp>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const set = (k: keyof typeof v) => (t: string) => {
    setV((s) => ({ ...s, [k]: t }));
    setErrors((e) => (e[k] ? { ...e, [k]: undefined } : e));
  };

  const submit = async () => {
    const e = validateSignUp(v);
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    setError(null);
    try {
      const customer = await signUp({
        full_name: v.full_name.trim(),
        phone: v.phone.replace(/[\s-]/g, ''),
        ...(v.email.trim() ? { email: v.email.trim() } : {}),
        preferred_language: language,
      });
      await onCreated(customer);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: neutral.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView testID="signup" keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingBottom: 32 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={12} onPress={onBack} style={{ alignSelf: 'flex-start', padding: 4, marginBottom: 8 }}>
          <Ionicons name="arrow-back" size={24} color={neutral.text} />
        </Pressable>
        <Logo initials={logoInitials(org.name)} size={48} />
        <T v="title" header style={{ marginTop: 16 }}>
          {`Open your ${org.name} account`}
        </T>
        <T v="body" color={neutral.secondary} style={{ marginTop: 6, marginBottom: 24 }}>
          Takes a minute. We ask for your privacy choices next, and share nothing until you agree.
        </T>

        <Field testID="signup-name" label="Full name" value={v.full_name} onChangeText={set('full_name')} autoComplete="name" textContentType="name" error={errors.full_name} />

        <View>
          <T v="label" color={neutral.secondary} style={{ marginBottom: 6 }}>
            Mobile number
          </T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ borderWidth: 1, borderColor: neutral.hairline, borderRadius: 12, paddingHorizontal: 14, height: 48, justifyContent: 'center', backgroundColor: '#FFFFFF' }}>
              <T v="body" style={{ fontWeight: '600' }}>
                +91
              </T>
            </View>
            <View style={{ flex: 1 }}>
              <Field
                testID="signup-phone"
                accessibilityLabel="Mobile number"
                value={v.phone}
                onChangeText={set('phone')}
                keyboardType="phone-pad"
                maxLength={12}
                placeholder="98765 43210"
                autoComplete="tel"
                error={errors.phone}
              />
            </View>
          </View>
        </View>

        <Field
          testID="signup-email"
          label="Email (optional)"
          value={v.email}
          onChangeText={set('email')}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={errors.email}
        />

        <T v="label" color={neutral.secondary} style={{ marginBottom: 6 }}>
          Preferred language
        </T>
        <Segmented
          testIDPrefix="signup-lang"
          value={language}
          onChange={setLanguage}
          options={[
            { value: 'en', label: 'English' },
            { value: 'hi', label: 'हिन्दी' },
          ]}
        />

        {error ? <ErrorText testID="signup-error">{error instanceof BackendError && error.detail ? error.detail : describeError(error)}</ErrorText> : null}

        <View style={{ marginTop: 24 }}>
          <Button testID="signup-submit" label="Create account" busy={busy} onPress={() => void submit()} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16 }}>
          <Ionicons name="lock-closed" size={13} color={theme.primary} />
          <T v="caption" color={neutral.secondary}>{`Your details are stored by ${org.name} in Consenzy (demo).`}</T>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
