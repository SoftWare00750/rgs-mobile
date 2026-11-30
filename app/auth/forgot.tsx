import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { AuthShell } from '../../src/features/AuthShell';
import { Button, Input, Muted, toast } from '../../src/ui';
import { authService } from '../../src/services/auth';
import { check, emailSchema, passwordSchema } from '../../src/lib/validation';
import { errMsg } from '../../src/lib/utils';

export default function Forgot() {
  const router = useRouter();
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState(''); const [code, setCode] = useState(''); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false); const [cool, setCool] = useState(0);
  useEffect(() => { if (cool <= 0) return; const t = setInterval(() => setCool((c) => Math.max(0, c - 1)), 1000); return () => clearInterval(t); }, [cool]);

  const send = async () => {
    const err = check(emailSchema, email.trim()); if (err) return toast.error(err);
    setBusy(true);
    try {
      const r = await authService.requestPasswordResetCode(email.trim());
      setStep('reset'); setCool(r.cooldownSeconds || 30);
      r.devMode ? toast.warning('Email is not configured on the server — check backend logs for the code.') : toast.success('Reset code sent — check your email');
    } catch (e) { toast.error(errMsg(e, 'Could not send reset code')); } finally { setBusy(false); }
  };
  const reset = async () => {
    if (code.length !== 6) return toast.error('Enter the 6-digit code');
    const err = check(passwordSchema, pw); if (err) return toast.error(err);
    if (pw !== pw2) return toast.error("Passwords don't match");
    setBusy(true);
    try { await authService.resetPassword(email.trim(), code, pw); toast.success('Password updated — sign in with your new password'); router.replace('/auth/login'); }
    catch (e) { toast.error(errMsg(e, 'Could not reset password')); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="Reset password" subtitle={step === 'email' ? "We'll email you a 6-digit code." : `Enter the code sent to ${email}`}>
      {step === 'email' ? (<>
        <Input label="Email address" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
        <Button full title="Send code" onPress={send} loading={busy} />
      </>) : (<>
        <Input label="6-digit code" keyboardType="number-pad" maxLength={6} value={code} onChangeText={setCode} style={{ letterSpacing: 6, fontSize: 20 }} />
        <Input label="New password" secure value={pw} onChangeText={setPw} hint="At least 8 characters" />
        <Input label="Confirm password" secure value={pw2} onChangeText={setPw2} />
        <Button full title="Update password" onPress={reset} loading={busy} />
        <Button full variant="ghost" title={cool > 0 ? `Resend code in ${cool}s` : 'Resend code'} disabled={cool > 0} onPress={send} />
        <Muted style={{ textAlign: 'center' }}>Didn't get it? Check your spam folder.</Muted>
      </>)}
    </AuthShell>
  );
}
