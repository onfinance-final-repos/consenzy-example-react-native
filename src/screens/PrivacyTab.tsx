// Privacy centre (../DESIGN.md 4.5): the notice, a switch per purpose (on = give consent for that purpose, off =
// withdraw it after a confirmation with an optional reason: withdrawal as easy as giving, DPDP s.6(4)), the
// Data Principal's rights (ss.11-14) as forms filed through the SDK, and the status of every request.
import {
  describeError,
  useCapabilities,
  useConsentSession,
  useConsents,
  useDataRequests,
  useNotice,
  validateRightsRequest,
  type RequestType,
  type RightsRequestErrors,
} from '@onfinance/consenzy-react-native';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Switch, View } from 'react-native';
import { useApp } from '../appContext';
import { REQUEST_LABELS, firstName, formatDate, neutral, type IconName } from '../brand';
import { useRevision } from '../consent/consentState';
import { Button, Card, ErrorText, Field, IconCircle, ListRow, Pill, SectionTitle, Segmented, Sheet, T, useBrand, useToast } from '../ui';

const RIGHTS: { type: RequestType; title: string; icon: IconName }[] = [
  { type: 'access', title: 'Get a copy of my data', icon: 'download-outline' },
  { type: 'correction', title: 'Correct my details', icon: 'create-outline' },
  { type: 'erasure', title: 'Erase my data', icon: 'trash-outline' },
  { type: 'grievance', title: 'Raise a grievance', icon: 'chatbubble-ellipses-outline' },
  { type: 'nomination', title: 'Nominate someone', icon: 'person-add-outline' },
];

const STATUS: Record<string, { label: string; tone: 'neutral' | 'warning' | 'success' | 'danger' }> = {
  received: { label: 'Received', tone: 'neutral' },
  in_progress: { label: 'In progress', tone: 'warning' },
  awaiting_principal: { label: 'Awaiting you', tone: 'warning' },
  completed: { label: 'Completed', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  withdrawn: { label: 'Withdrawn', tone: 'danger' },
};

export function PrivacyTab() {
  const { org, theme } = useBrand();
  const { customer } = useApp();
  const session = useConsentSession();
  const { me, actingAsGuardian, canReadRequests } = useCapabilities();
  const { revision, bump } = useRevision();
  const toast = useToast();
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const { notice, loading: noticeLoading, error: noticeError } = useNotice(language);
  const consents = useConsents({ activeOnly: true });
  const requests = useDataRequests({ enabled: canReadRequests });
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [withdrawing, setWithdrawing] = useState<{ consentId: string; name: string } | null>(null);
  const [rights, setRights] = useState<RequestType | null>(null);
  const [error, setError] = useState<unknown>(null);

  const childSelf = me?.acts_through_guardian === true && !actingAsGuardian;
  const active = useMemo(() => new Map(consents.consents.map((c) => [c.purpose_id, c])), [consents.consents]);

  useEffect(() => {
    if (revision === 0) return;
    void consents.refresh();
    void requests.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revision]);

  const turnOn = async (purposeId: string) => {
    if (!notice) return;
    setPending(purposeId);
    setError(null);
    try {
      await session.giveConsent({ noticeId: notice.id, purposeIds: [purposeId], channel: 'mobile_app' });
      bump();
    } catch (e) {
      setError(e);
    } finally {
      setPending(null);
    }
  };

  return (
    <ScrollView
      testID="privacy"
      contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      refreshControl={
        <RefreshControl
          refreshing={false}
          tintColor={theme.primary}
          onRefresh={() => {
            void consents.refresh();
            void requests.refresh();
          }}
        />
      }
    >
      <T v="title" header style={{ marginBottom: 16 }}>
        Privacy
      </T>

      <Card tint>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <IconCircle icon="shield-checkmark" size={44} bg="#FFFFFF" />
          <View style={{ flex: 1 }}>
            <T v="headline">Your data, your choice</T>
            <T v="caption" color={neutral.secondary}>
              {notice ? `Notice v${notice.version} · ${notice.language === 'hi' ? 'हिन्दी' : 'English'}` : ' '}
            </T>
          </View>
        </View>
        <View style={{ alignSelf: 'flex-start', marginTop: 8, marginLeft: -8 }}>
          <Button testID="read-notice" variant="text" compact label="Read privacy notice" onPress={() => setNoticeOpen(true)} />
        </View>
      </Card>

      <SectionTitle>Your consents</SectionTitle>
      {childSelf && (
        <View testID="guardian-required" style={{ backgroundColor: neutral.warningBg, borderRadius: 12, padding: 12, marginBottom: 12 }}>
          <T v="caption" color="#78350F">{`Only ${firstName(customer.label)}'s parent or guardian can change these (DPDP Act s.9).`}</T>
        </View>
      )}
      <Card style={{ paddingVertical: 4 }}>
        {(noticeLoading || consents.loading) && !notice && <ActivityIndicator color={theme.primary} style={{ marginVertical: 20 }} />}
        {noticeError ? <ErrorText>{describeError(noticeError)}</ErrorText> : null}
        {notice?.purposes.map((p, i) => {
          const c = active.get(p.id);
          return (
            <ListRow
              key={p.id}
              title={p.name}
              subtitle={c ? `On since ${formatDate(c.given_at)}` : 'Off'}
              last={i === notice.purposes.length - 1}
              right={
                pending === p.id ? (
                  <ActivityIndicator color={theme.primary} />
                ) : (
                  <Switch
                    testID={`privacy-switch-${p.code}`}
                    accessibilityLabel={`${p.name} consent`}
                    value={!!c}
                    disabled={childSelf}
                    onValueChange={(on) => (on ? void turnOn(p.id) : c && setWithdrawing({ consentId: c.id, name: p.name }))}
                    trackColor={{ true: theme.primary, false: '#CBD5E1' }}
                    thumbColor="#FFFFFF"
                  />
                )
              }
            />
          );
        })}
      </Card>
      {error ? <ErrorText testID="privacy-error">{describeError(error)}</ErrorText> : null}

      <SectionTitle>Your rights</SectionTitle>
      <Card style={{ paddingVertical: 4 }}>
        {RIGHTS.map((r, i) => (
          <ListRow key={r.type} testID={`rights-${r.type}`} icon={r.icon} title={r.title} onPress={() => setRights(r.type)} last={i === RIGHTS.length - 1} />
        ))}
      </Card>

      <SectionTitle>My requests</SectionTitle>
      <Card style={{ paddingVertical: 4 }} testID="requests">
        {requests.loading && requests.requests.length === 0 && <ActivityIndicator color={theme.primary} style={{ marginVertical: 20 }} />}
        {!requests.loading && requests.requests.length === 0 && (
          <T v="body" color={neutral.secondary} style={{ paddingVertical: 16 }}>
            {canReadRequests ? 'No requests yet.' : 'This session cannot read requests.'}
          </T>
        )}
        {requests.requests.map((r, i) => {
          const st = STATUS[r.status] ?? { label: r.status, tone: 'neutral' as const };
          return (
            <ListRow
              key={r.id}
              testID={`request-${r.request_type}`}
              title={REQUEST_LABELS[r.request_type] ?? r.request_type}
              subtitle={`via ${r.channel} · Reply due ${formatDate(r.due_at)}`}
              right={<Pill text={st.label} tone={st.tone} />}
              last={i === requests.requests.length - 1}
            />
          );
        })}
      </Card>

      <Sheet visible={noticeOpen} onClose={() => setNoticeOpen(false)} title="Privacy notice">
        <Segmented
          testIDPrefix="privacy-lang"
          value={language}
          onChange={setLanguage}
          options={[
            { value: 'en', label: 'English' },
            { value: 'hi', label: 'हिन्दी' },
          ]}
        />
        {notice && (
          <View style={{ marginTop: 16 }}>
            <T v="headline">{notice.title}</T>
            <T v="body" color={neutral.secondary} style={{ marginTop: 8 }}>
              {notice.body}
            </T>
            {notice.purposes.map((p) => (
              <View key={p.id} style={{ marginTop: 14 }}>
                <T v="label">{p.name}</T>
                <T v="caption" color={neutral.secondary}>
                  {`${p.description} Data: ${p.data_categories.join(', ').replace(/_/g, ' ')}.${p.retention_days != null ? ` Kept for ${p.retention_days} days.` : ''}`}
                </T>
              </View>
            ))}
            <T v="caption" color={neutral.secondary} style={{ marginTop: 16 }}>{`${org.name} · version ${notice.version}`}</T>
          </View>
        )}
      </Sheet>

      <WithdrawSheet
        key={withdrawing?.consentId ?? 'none'}
        target={withdrawing}
        onClose={() => setWithdrawing(null)}
        onConfirm={async (reason) => {
          if (!withdrawing) return;
          await consents.withdraw(withdrawing.consentId, reason || undefined);
          setWithdrawing(null);
          toast(`${withdrawing.name} turned off`);
          bump();
        }}
      />

      <RightsSheet
        key={rights ?? 'none'}
        type={rights}
        onClose={() => setRights(null)}
        onFile={async (type, details) => {
          await requests.file(type, details);
          setRights(null);
          toast('Request sent. We reply within 90 days.');
          bump();
        }}
      />
    </ScrollView>
  );
}

function WithdrawSheet({
  target,
  onClose,
  onConfirm,
}: {
  target: { consentId: string; name: string } | null;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}) {
  const { org } = useBrand();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  return (
    <Sheet visible={target != null} onClose={onClose} title={`Turn off ${target?.name ?? ''}?`} testID="withdraw-sheet">
      <T v="body" color={neutral.secondary} style={{ marginBottom: 16 }}>
        {`${org.name} will stop using your data for this. This is recorded in your consent history.`}
      </T>
      <Field testID="withdraw-reason" label="Reason (optional)" value={reason} onChangeText={setReason} placeholder="e.g. Too many messages" />
      <View style={{ gap: 8 }}>
        <Button
          testID="withdraw-confirm"
          variant="danger"
          label="Turn off"
          busy={busy}
          onPress={async () => {
            setBusy(true);
            setError(null);
            try {
              await onConfirm(reason.trim());
            } catch (e) {
              setError(e);
            } finally {
              setBusy(false);
            }
          }}
        />
        <Button variant="text" label="Cancel" onPress={onClose} />
      </View>
      {error ? <ErrorText>{describeError(error)}</ErrorText> : null}
    </Sheet>
  );
}

const FIELDS = [
  { value: 'address_line1', label: 'Address' },
  { value: 'email', label: 'Email' },
  { value: 'mobile_number', label: 'Mobile' },
  { value: 'full_name', label: 'Name' },
];

function RightsSheet({
  type,
  onClose,
  onFile,
}: {
  type: RequestType | null;
  onClose: () => void;
  onFile: (type: RequestType, details: Record<string, unknown>) => Promise<void>;
}) {
  const { theme } = useBrand();
  const [v, setV] = useState({ note: '', reason: '', description: '', field: 'address_line1', value: '', nominee_name: '', relationship: '', nominee_email: '', nominee_phone: '' });
  const [errors, setErrors] = useState<RightsRequestErrors>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const set = (k: keyof typeof v) => (t: string) => setV((s) => ({ ...s, [k]: t }));
  const title = RIGHTS.find((r) => r.type === type)?.title ?? '';

  const submit = async () => {
    if (!type) return;
    const res = validateRightsRequest(type, { ...v, fields: [{ field: v.field, value: v.value }] });
    if (!res.ok) {
      setErrors(res.errors);
      return;
    }
    setErrors({});
    setBusy(true);
    setError(null);
    try {
      await onFile(type, res.details);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet visible={type != null} onClose={onClose} title={title} testID="rights-sheet">
      {type === 'access' && (
        <>
          <T v="body" color={neutral.secondary} style={{ marginBottom: 12 }}>
            We will send you a summary of the personal data we hold about you and how we use it.
          </T>
          <Field testID="rights-note" label="Note (optional)" value={v.note} onChangeText={set('note')} error={errors.note} />
        </>
      )}
      {type === 'correction' && (
        <>
          <T v="label" color={neutral.secondary} style={{ marginBottom: 8 }}>
            What should we correct?
          </T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            {FIELDS.map((f) => {
              const on = v.field === f.value;
              return (
                <Pressable
                  key={f.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => set('field')(f.value)}
                  style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: on ? theme.primary : neutral.hairline, backgroundColor: on ? theme.tint : '#fff' }}
                >
                  <T v="label" color={on ? theme.primary : neutral.secondary}>
                    {f.label}
                  </T>
                </Pressable>
              );
            })}
          </View>
          <Field testID="rights-value" label="Correct value" value={v.value} onChangeText={set('value')} error={errors.fieldRows?.[0] ?? errors.fields} />
        </>
      )}
      {type === 'erasure' && (
        <>
          <View style={{ backgroundColor: neutral.warningBg, borderRadius: 12, padding: 12, marginBottom: 14 }}>
            <T v="caption" color="#78350F">
              Some data must be kept by law, e.g. KYC records.
            </T>
          </View>
          <Field testID="rights-reason" label="Reason (optional)" value={v.reason} onChangeText={set('reason')} error={errors.reason} />
        </>
      )}
      {type === 'grievance' && (
        <Field testID="rights-description" label="What went wrong?" value={v.description} onChangeText={set('description')} multiline style={{ minHeight: 96, textAlignVertical: 'top' }} error={errors.description} />
      )}
      {type === 'nomination' && (
        <>
          <Field testID="nominee-name" label="Nominee's name" value={v.nominee_name} onChangeText={set('nominee_name')} error={errors.nominee_name} />
          <Field testID="nominee-relationship" label="Relationship" value={v.relationship} onChangeText={set('relationship')} placeholder="e.g. Spouse" error={errors.relationship} />
          <Field testID="nominee-email" label="Nominee's email" value={v.nominee_email} onChangeText={set('nominee_email')} keyboardType="email-address" autoCapitalize="none" error={errors.nominee_email} />
          <Field testID="nominee-phone" label="Nominee's phone" value={v.nominee_phone} onChangeText={set('nominee_phone')} keyboardType="phone-pad" placeholder="+91…" error={errors.nominee_phone} />
          <T v="caption" color={neutral.secondary} style={{ marginTop: -6, marginBottom: 12 }}>
            Give an email or a phone number, or both.
          </T>
        </>
      )}
      {errors.form ? <ErrorText>{errors.form}</ErrorText> : null}
      {error ? <ErrorText>{describeError(error)}</ErrorText> : null}
      <View style={{ marginTop: 8 }}>
        <Button testID="rights-submit" label="Send request" busy={busy} onPress={() => void submit()} />
      </View>
    </Sheet>
  );
}
