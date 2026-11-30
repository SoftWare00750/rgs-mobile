import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AuthShell } from '../../src/features/AuthShell';
import { PaystackSheet } from '../../src/features/PaystackSheet';
import { Badge, Button, Card, ImageField, Input, Muted, Segmented, Select, toast } from '../../src/ui';
import { authService } from '../../src/services/auth';
import { paymentsService, PLAN_BASE_PRICE, PLAN_LABELS, PLAN_TRIAL_LIMITS, PlanKey } from '../../src/services/payments';
import { useAuth } from '../../src/store/auth';
import { UserRole } from '../../src/lib/types';
import { check, emailSchema, passwordSchema } from '../../src/lib/validation';
import { errMsg, naira } from '../../src/lib/utils';

const PLANS: PlanKey[] = ['starter', 'standard', 'premium'];

export default function Register() {
  const router = useRouter();
  const setUser = useAuth((s) => s.setUser);
  const params = useLocalSearchParams<{ role?: string; plan?: string }>();
  const [role, setRole] = useState<UserRole>(params.role === 'admin' ? 'admin' : 'teacher');
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', confirm: '', authCode: '', schoolName: '', schoolAddress: '', schoolMotto: '', schoolLogo: '', signature: '' });
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));
  const [loading, setLoading] = useState(false);

  // Admin-only: email verification + plan + card
  const [verified, setVerified] = useState(false); const [sent, setSent] = useState(false);
  const [code, setCode] = useState(''); const [cool, setCool] = useState(0); const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<PlanKey>(PLANS.includes(params.plan as PlanKey) ? (params.plan as PlanKey) : 'starter');
  const [students, setStudents] = useState(String(PLAN_TRIAL_LIMITS[plan]));
  const [payUrl, setPayUrl] = useState<string | null>(null); const [payRef, setPayRef] = useState('');
  const [paidRef, setPaidRef] = useState<string | null>(null); const [last4, setLast4] = useState<string | null>(null);
  useEffect(() => { if (cool <= 0) return; const t = setInterval(() => setCool((c) => Math.max(0, c - 1)), 1000); return () => clearInterval(t); }, [cool]);

  const sendCode = async () => {
    if (!f.name.trim()) return toast.error('Enter your full name first');
    const err = check(emailSchema, f.email.trim()); if (err) return toast.error(err);
    setBusy(true);
    try {
      const r = await authService.requestAdminSignupCode(f.email.trim()); setSent(true); setCool(r.cooldownSeconds || 30);
      r.devMode ? toast.warning('Email is not configured on the server — check backend logs for your code.') : toast.success('Verification code sent — check your email');
    } catch (e) { toast.error(errMsg(e, 'Could not send code')); } finally { setBusy(false); }
  };
  const verify = async () => {
    if (code.length !== 6) return toast.error('Enter the 6-digit code from your email');
    setBusy(true);
    try { await authService.verifyAdminSignupCode(f.email.trim(), code); setVerified(true); toast.success('Email verified!'); }
    catch (e) { toast.error(errMsg(e, 'Invalid code')); } finally { setBusy(false); }
  };
  const startPayment = async () => {
    const n = parseInt(students) || 0; if (n < 1) return toast.error('Enter your expected number of students');
    setBusy(true);
    try { const init = await paymentsService.initialize(f.email.trim(), plan, n); setPayRef(init.reference); setPayUrl(init.authorizationUrl); }
    catch (e) { toast.error(errMsg(e, 'Could not start payment')); } finally { setBusy(false); }
  };
  const onPaid = async (ref: string) => {
    setPayUrl(null); setBusy(true);
    try {
      const v = await paymentsService.verify(ref);
      if (v.status !== 'success') throw new Error('Payment could not be confirmed');
      setPaidRef(ref); setLast4(v.last4); toast.success('Payment details saved');
    } catch (e) { toast.error(errMsg(e, 'Could not confirm payment')); } finally { setBusy(false); }
  };

  const submit = async () => {
    const pe = check(passwordSchema, f.password); if (pe) return toast.error(pe);
    if (f.password !== f.confirm) return toast.error("Passwords don't match");
    if (role === 'admin') {
      if (!verified) return toast.error('Please verify your email first');
      if (!paidRef) return toast.error('Please add your payment details first');
      if (!f.schoolName.trim()) return toast.error('School name is required');
      if (!f.schoolLogo) return toast.error('School logo is required');
      if (!f.schoolAddress.trim()) return toast.error('School address is required');
      if (!f.signature) return toast.error("Principal's signature is required");
    } else {
      if (f.authCode.length !== 6) return toast.error('Auth code must be 6 digits');
      if (role === 'teacher') { if (!f.schoolName.trim()) return toast.error('School name is required'); if (!f.signature) return toast.error("Teacher's signature is required"); }
    }
    setLoading(true);
    try {
      const user = await authService.register(f.email.trim(), f.password, f.name.trim(), role, f.authCode, f.phone, {
        schoolName: f.schoolName, schoolLogo: f.schoolLogo, schoolAddress: f.schoolAddress, schoolMotto: f.schoolMotto, signatureDataUrl: f.signature,
        ...(role === 'admin' ? { plan, paymentReference: paidRef ?? undefined, studentCount: parseInt(students) || 0 } : {}),
      });
      setUser(user); toast.success('Account created successfully!');
      router.replace(`/${user.role}/dashboard` as any);
    } catch (e) { toast.error(errMsg(e, 'Registration failed')); } finally { setLoading(false); }
  };

  const emailLocked = role === 'admin' && verified;
  return (
    <AuthShell title="Create account" subtitle="Join your school on the platform">
      <Segmented value={role} onChange={(v) => setRole(v as UserRole)} options={[{ label: 'Teacher', value: 'teacher' }, { label: 'Parent', value: 'parent' }, { label: 'Admin / Owner', value: 'admin' }]} />
      <Input label="Full name" required value={f.name} onChangeText={(v) => set('name', v)} />
      <Input label="Email address" required keyboardType="email-address" autoCapitalize="none" editable={!emailLocked} value={f.email} onChangeText={(v) => set('email', v)} />

      {role === 'admin' && !verified ? (
        <Card style={{ gap: 12 }}>
          <Text style={{ fontWeight: '700' }}>Verify your email</Text>
          {!sent ? <Button full title="Send verification code" onPress={sendCode} loading={busy} /> : (<>
            <Input label="6-digit code" keyboardType="number-pad" maxLength={6} value={code} onChangeText={setCode} style={{ letterSpacing: 6, fontSize: 20 }} />
            <Button full title="Verify" onPress={verify} loading={busy} />
            <Button full variant="ghost" title={cool > 0 ? `Resend in ${cool}s` : 'Resend code'} disabled={cool > 0} onPress={sendCode} />
          </>)}
        </Card>
      ) : (<>
        <Input label="Phone (optional)" keyboardType="phone-pad" value={f.phone} onChangeText={(v) => set('phone', v)} />
        {role !== 'admin' && <Input label={`${role === 'teacher' ? 'Teacher' : 'Parent'} auth code`} required keyboardType="number-pad" maxLength={6} value={f.authCode} onChangeText={(v) => set('authCode', v)} hint="Ask your school admin for the 6-digit code." />}

        {role === 'admin' && (
          <Card style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ fontWeight: '700' }}>Plan & payment</Text><Badge text="Email verified" tone="green" /></View>
            <Select label="Plan" value={plan} onChange={(v) => { setPlan(v as PlanKey); setStudents(String(PLAN_TRIAL_LIMITS[v as PlanKey])); setPaidRef(null); }}
              options={PLANS.map((p) => ({ label: `${PLAN_LABELS[p]} — ${naira(PLAN_BASE_PRICE[p])}/student`, value: p }))} />
            <Input label="Expected number of students" keyboardType="number-pad" value={students} onChangeText={(v) => { setStudents(v); setPaidRef(null); }} hint={`Free trial for up to ${PLAN_TRIAL_LIMITS[plan]} students. You're not charged until the trial ends — a card is required.`} />
            {paidRef ? <Badge text={`Card saved${last4 ? ` •••• ${last4}` : ''}`} tone="green" /> : <Button full variant="outline" icon="credit-card" title="Add payment details" onPress={startPayment} loading={busy} />}
          </Card>
        )}

        {(role === 'admin' || role === 'teacher') && <Input label="School name" required value={f.schoolName} onChangeText={(v) => set('schoolName', v)} hint={role === 'teacher' ? 'Must match your school exactly.' : undefined} />}
        {role === 'admin' && (<>
          <Input label="School address" required value={f.schoolAddress} onChangeText={(v) => set('schoolAddress', v)} />
          <Input label="School motto (optional)" value={f.schoolMotto} onChangeText={(v) => set('schoolMotto', v)} />
          <ImageField label="School logo *" png size={320} value={f.schoolLogo} onChange={(v) => set('schoolLogo', v)} />
        </>)}
        {(role === 'admin' || role === 'teacher') && <ImageField label={role === 'admin' ? "Principal's signature *" : 'Your signature *'} png size={500} value={f.signature} onChange={(v) => set('signature', v)} hint="Printed on result sheets." />}

        <Input label="Password" required secure value={f.password} onChangeText={(v) => set('password', v)} hint="At least 8 characters" />
        <Input label="Confirm password" required secure value={f.confirm} onChangeText={(v) => set('confirm', v)} />
        <Button full title="Create account" onPress={submit} loading={loading} />
      </>)}
      <Muted style={{ textAlign: 'center' }} >Already registered? <Text style={{ fontWeight: '700', color: '#000' }} onPress={() => router.replace('/auth/login')}>Sign in</Text></Muted>
      <PaystackSheet url={payUrl} reference={payRef} onDone={onPaid} onCancel={() => { setPayUrl(null); toast.info('Payment cancelled'); }} />
    </AuthShell>
  );
}
