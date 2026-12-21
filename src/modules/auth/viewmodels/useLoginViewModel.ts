import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ApiError } from '@/core/api';
import { login } from '@/core/session/authService';

const schema = z.object({
  phone: z.string().regex(/^\d{10}$/, 'auth.phoneInvalid'),
  password: z.string().min(1, 'auth.passwordRequired'),
});

/** Login form state + submit. Root navigator switches to the app once the session has a user. */
export function useLoginViewModel() {
  const { t } = useTranslation();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ phone?: string; password?: string; form?: string }>({});

  const onPhone = (v: string) => setPhone(v.replace(/\D/g, '').slice(0, 10));
  const fillDemo = useCallback((p: string, pw: string) => {
    setPhone(p);
    setPassword(pw);
    setErrors({});
  }, []);

  const submit = useCallback(async () => {
    const parsed = schema.safeParse({ phone, password });
    if (!parsed.success) {
      const f = parsed.error.flatten().fieldErrors;
      setErrors({ phone: f.phone?.[0] && t(f.phone[0]), password: f.password?.[0] && t(f.password[0]) });
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await login(phone, password, remember);
    } catch (e) {
      setErrors({ form: t(e instanceof ApiError ? e.messageKey : 'error.unknown') });
    } finally {
      setLoading(false);
    }
  }, [phone, password, remember, t]);

  return { phone, password, showPassword, remember, loading, errors, onPhone, setPassword, setShowPassword, setRemember, fillDemo, submit };
}
