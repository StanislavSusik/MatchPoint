import { useState, useEffect } from 'react';
import { loginUser } from '../api';

export function useAuth(navigate) {
  const [errorMsg, setErrorMsg] = useState('');
  const [badField, setBadField] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(3);

  const clearError = () => {
    setErrorMsg('');
    setBadField('');
  };

  useEffect(() => {
    if (!isSuccess) return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          navigate('/');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isSuccess, navigate]);

  const login = async ({ email, password, captchaInput, captchaCode, drawCaptcha }) => {
    clearError();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Вкажіть коректний E-mail');
      setBadField('email');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Пароль має містити щонайменше 6 символів');
      setBadField('pass');
      return;
    }

    if (captchaInput.trim().toUpperCase() !== captchaCode) {
      setErrorMsg('Символи з картинки введено неправильно');
      setBadField('answer');
      drawCaptcha();
      return;
    }

    setLoading(true);
    try {
      await loginUser(email.trim(), password);
      setIsSuccess(true);
    } catch (err) {
      setErrorMsg('Невірний E-mail або пароль');
      setBadField('email');
      drawCaptcha();
    } finally {
      setLoading(false);
    }
  };

  return {
    login,
    errorMsg,
    badField,
    isSuccess,
    loading,
    countdown,
    clearError,
  };
}