// Render tests: the real app, the real SDK hooks, the in-app demo underneath (no network).
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import App from '../App';
import { CONTENT, displayName, firstName, groupIndian, logoInitials, signedINR } from '../src/brand';

jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);
// Icon fonts load asynchronously through expo-font, which has no assets under Jest: render icons as nothing.
jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));

const wait = { timeout: 8000 };

async function signIn(ref = 'CUST-DEMO-0001', as: 'child' | 'guardian' | null = null) {
  await render(<App />);
  await fireEvent.press(await screen.findByTestId(`customer-${ref}`, {}, wait));
  if (as) await fireEvent.press(await screen.findByTestId(as === 'child' ? 'minor-as-child' : 'minor-as-guardian', {}, wait));
}

async function skipFirstRun() {
  await fireEvent.press(await screen.findByTestId('not-now', {}, wait));
  await screen.findByTestId('home', {}, wait);
}

test('sign-in is branded and lists the demo customers', async () => {
  await render(<App />);
  expect(await screen.findByTestId('org-name', {}, wait)).toHaveTextContent('Demo Bank');
  expect(screen.getByText('Banking that respects your data')).toBeTruthy();
  expect(await screen.findByTestId('customer-CUST-DEMO-0001', {}, wait)).toBeTruthy();
  expect(screen.getByText('Minor · guardian consent')).toBeTruthy();
});

test('first sign-in asks for privacy choices; nothing is pre-ticked; allowing records consent', async () => {
  await signIn();
  expect(await screen.findByText('Your privacy choices', {}, wait)).toBeTruthy();
  const marketing = await screen.findByTestId('consent-switch-marketing', {}, wait);
  expect(marketing.props.value).toBe(false);
  expect(screen.getByTestId('allow-selected')).toBeDisabled();
  await fireEvent(marketing, 'valueChange', true);
  expect(screen.getByTestId('allow-selected')).toHaveTextContent('Allow selected (1)');
  await fireEvent.press(screen.getByTestId('allow-selected'));
  expect(await screen.findByTestId('home', {}, wait)).toBeTruthy();
  expect(screen.getByTestId('hero-amount')).toHaveTextContent(CONTENT.Bank.hero.amount);

  // Marketing is on, so offers show with the ledger reference, and the home nudge is gone.
  expect(screen.queryByTestId('offers-nudge')).toBeNull();
  await fireEvent.press(screen.getByTestId('tab-offers'));
  expect(await screen.findByTestId('offers-list', {}, wait)).toBeTruthy();
  expect(await screen.findByTestId('ledger-ref', {}, wait)).toHaveTextContent(/ledger [0-9a-f]{10}…/);
});

test('offers stay locked until marketing is turned on, then withdrawing locks them again', async () => {
  await signIn();
  await skipFirstRun();
  await fireEvent.press(screen.getByTestId('tab-offers'));
  await fireEvent.press(await screen.findByTestId('turn-on-offers', {}, wait));
  expect(await screen.findByTestId('offers-list', {}, wait)).toBeTruthy();

  await fireEvent.press(screen.getByTestId('tab-privacy'));
  const sw = await screen.findByTestId('privacy-switch-marketing', {}, wait);
  await screen.findByText(/On since/, {}, wait);
  await fireEvent(sw, 'valueChange', false);
  await fireEvent.changeText(await screen.findByTestId('withdraw-reason', {}, wait), 'Too many messages');
  await fireEvent.press(screen.getByTestId('withdraw-confirm'));
  expect(await screen.findByText('Marketing messages turned off', {}, wait)).toBeTruthy();

  await fireEvent.press(screen.getByTestId('tab-offers'));
  expect(await screen.findByTestId('offers-locked', {}, wait)).toBeTruthy();
});

test('rights: file an access request and see it under My requests', async () => {
  await signIn();
  await skipFirstRun();
  await fireEvent.press(screen.getByTestId('tab-privacy'));
  // The demo customer already has an erasure request that arrived on WhatsApp.
  expect(await screen.findByTestId('request-erasure', {}, wait)).toHaveTextContent(/via whatsapp/);
  await fireEvent.press(screen.getByTestId('rights-access'));
  await fireEvent.press(await screen.findByTestId('rights-submit', {}, wait));
  expect(await screen.findByTestId('request-access', {}, wait)).toHaveTextContent(/Received/);
});

test('rights: on-device validation blocks an empty grievance', async () => {
  await signIn();
  await skipFirstRun();
  await fireEvent.press(screen.getByTestId('tab-privacy'));
  await fireEvent.press(await screen.findByTestId('rights-grievance', {}, wait));
  await fireEvent.press(await screen.findByTestId('rights-submit', {}, wait));
  expect(within(screen.getByTestId('rights-sheet')).getByText('Describe your grievance.')).toBeTruthy();
  expect(screen.queryByTestId('request-grievance')).toBeNull();
});

test('a minor signed in as themselves cannot consent (DPDP s.9)', async () => {
  await signIn('CUST-DEMO-CHILD-7', 'child');
  expect(await screen.findByTestId('guardian-required', {}, wait)).toHaveTextContent(/parent or guardian must give consent for Kabir/);
  await fireEvent.press(screen.getByTestId('first-run-continue'));
  expect(await screen.findByTestId('home', {}, wait)).toBeTruthy();
});

test('a guardian consents for the minor and sees the guardian banner', async () => {
  await signIn('CUST-DEMO-CHILD-7', 'guardian');
  expect(await screen.findByText('Privacy choices for Kabir', {}, wait)).toBeTruthy();
  await fireEvent(await screen.findByTestId('consent-switch-analytics', {}, wait), 'valueChange', true);
  await fireEvent.press(screen.getByTestId('allow-selected'));
  expect(await screen.findByTestId('guardian-banner', {}, wait)).toHaveTextContent("Managing Kabir's account as guardian");
});

test('log out returns to sign-in', async () => {
  await signIn();
  await skipFirstRun();
  await fireEvent.press(screen.getByTestId('tab-profile'));
  await fireEvent.press(await screen.findByTestId('logout', {}, wait));
  expect(await screen.findByTestId('org-name', {}, wait)).toBeTruthy();
});

test('brand helpers', () => {
  expect(groupIndian(124560.5)).toBe('1,24,560.50');
  expect(groupIndian(10000000, 0)).toBe('1,00,00,000');
  expect(signedINR(-486)).toBe('−₹486.00');
  expect(signedINR(85000)).toBe('+₹85,000.00');
  expect(logoInitials('Demo Bank')).toBe('DB');
  expect(logoInitials('OnFi Demo Life Insurance')).toBe('DL');
  expect(displayName('Asha Verma (adult customer, English) · OnFi Demo Bank')).toBe('Asha Verma');
  expect(firstName('Kabir, 12 (minor: consent by a verified guardian)')).toBe('Kabir');
});

describe('open an account', () => {
  const { validateSignUp, SignUpScreen } = jest.requireActual('../src/screens/SignUpScreen') as typeof import('../src/screens/SignUpScreen');
  const { BackendError, sessionServerBackend } = jest.requireActual('../src/backend/sessionServer') as typeof import('../src/backend/sessionServer');

  test('on-device rules match the server', () => {
    expect(validateSignUp({ full_name: '', phone: '', email: '' })).toEqual({
      full_name: 'Enter your full name.',
      phone: 'Enter a 10-digit Indian mobile number.',
    });
    expect(validateSignUp({ full_name: 'Meera Rao', phone: '98765 43210', email: 'meera@' })).toEqual({ email: 'Enter a valid email address, or leave it empty.' });
    expect(validateSignUp({ full_name: 'Meera Rao', phone: '9876543210', email: '' })).toEqual({});
    expect(validateSignUp({ full_name: 'Meera Rao', phone: '1234567890', email: '' }).phone).toBeDefined();
  });

  test('the in-app demo says a session server is needed', async () => {
    await render(<App />);
    expect(await screen.findByTestId('open-account-unavailable', {}, wait)).toBeTruthy();
    expect(screen.queryByTestId('open-account')).toBeNull();
  });

  test('creating the account hands the new customer to sign-in', async () => {
    const signUp = jest.fn(async () => ({ external_ref: 'CUST-ABCDEFGH', label: 'Meera Rao (new customer)', acts_through_guardian: false }));
    const onCreated = jest.fn(async () => undefined);
    await render(<SignUpScreen signUp={signUp} onCreated={onCreated} onBack={() => undefined} />);
    await fireEvent.press(screen.getByTestId('signup-submit'));
    expect(screen.getByText('Enter your full name.')).toBeTruthy();
    expect(signUp).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByTestId('signup-name'), 'Meera Rao');
    expect(screen.queryByText('Enter your full name.')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('signup-phone'), '98765 43210');
    await fireEvent.press(screen.getByTestId('signup-lang-hi'));
    await fireEvent.press(screen.getByTestId('signup-submit'));
    expect(signUp).toHaveBeenCalledWith({ full_name: 'Meera Rao', phone: '9876543210', preferred_language: 'hi' });
    expect(onCreated).toHaveBeenCalledWith(expect.objectContaining({ external_ref: 'CUST-ABCDEFGH' }));
  });

  test("a refusal shows the server's message", async () => {
    const signUp = jest.fn(async () => {
      throw new BackendError('POST /signup failed with 429', 429, 'too many new accounts on this server');
    });
    await render(<SignUpScreen signUp={signUp} onCreated={async () => undefined} onBack={() => undefined} />);
    await fireEvent.changeText(screen.getByTestId('signup-name'), 'Meera Rao');
    await fireEvent.changeText(screen.getByTestId('signup-phone'), '9876543210');
    await fireEvent.press(screen.getByTestId('signup-submit'));
    expect(await screen.findByTestId('signup-error')).toHaveTextContent('too many new accounts on this server');
  });

  test('the session server client posts to the organisation path', async () => {
    const fetchMock = jest.fn(async () => ({ ok: true, status: 201, text: async () => JSON.stringify({ external_ref: 'CUST-X', label: 'M', acts_through_guardian: false }) }));
    const original = globalThis.fetch;
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    try {
      const out = await sessionServerBackend('https://srv.example/o/onfi-demo-nbfc/').signUp!({ full_name: 'M', phone: '9876543210', preferred_language: 'en' });
      expect(out.external_ref).toBe('CUST-X');
      const [url, init] = fetchMock.mock.calls[0] as unknown as [string, { method: string; body: string }];
      expect(url).toBe('https://srv.example/o/onfi-demo-nbfc/signup');
      expect(init.method).toBe('POST');
      expect(JSON.parse(init.body)).toEqual({ full_name: 'M', phone: '9876543210', preferred_language: 'en' });
    } finally {
      globalThis.fetch = original;
    }
  });
});
