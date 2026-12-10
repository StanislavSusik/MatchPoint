import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { loginUser } from '../../api';
import styles from './Login.module.css';

export function Login() {
  const navigate = useNavigate();
  const canvasRef = useRef(null);

  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');

  const [captchaCode, setCaptchaCode] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const drawCaptcha = useCallback(() => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    setCaptchaCode(code);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#f4efe0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < 8; i++) {
      ctx.strokeStyle = `hsl(${Math.random() * 360}, 40%, 60%)`;
      ctx.beginPath();
      ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height);
      ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height);
      ctx.stroke();
    }

    ctx.font = 'bold 28px Arial';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < code.length; i++) {
      ctx.save();
      ctx.translate(14 + i * 30, 25 + (Math.random() * 10 - 5));
      ctx.rotate((Math.random() - 0.5) * 0.6);
      ctx.fillStyle = `hsl(${Math.random() * 360}, 60%, 32%)`;
      ctx.fillText(code[i], 0, 0);
      ctx.restore();
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      drawCaptcha();
    }, 0);
    return () => clearTimeout(id);
  }, [drawCaptcha]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    let valid = true;

    if (!login.trim()) {
      newErrors.login = 'Вкажіть e-mail';
      valid = false;
    }

    if (!password) {
      newErrors.password = 'Введіть пароль';
      valid = false;
    }

    if (captchaInput.trim() !== captchaCode) {
      newErrors.captcha = 'Символи введено неправильно';
      drawCaptcha();
      setCaptchaInput('');
      valid = false;
    }

    setErrors(newErrors);
    if (!valid) return;

    setLoading(true);
    try {
      await loginUser(login.trim(), password);
      navigate('/');
    } catch {
      setErrors({ login: 'Невірний e-mail або пароль' });
      drawCaptcha();
      setCaptchaInput('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <h1>Вхід на сайт</h1>

        <form onSubmit={handleSubmit} noValidate>
          <div className={styles.field}>
            <label htmlFor="login">E-mail:</label>
            <input
              type="email"
              id="login"
              placeholder="Вкажіть e-mail"
              autoComplete="email"
              value={login}
              className={errors.login ? styles.invalid : ''}
              onChange={(e) => {
                setLogin(e.target.value);
                setErrors((prev) => ({ ...prev, login: '' }));
              }}
            />
            {errors.login && <small className={styles.error}>{errors.login}</small>}
          </div>

          <div className={styles.field}>
            <label htmlFor="password">Пароль:</label>
            <input
              type="password"
              id="password"
              placeholder="Пароль"
              autoComplete="current-password"
              value={password}
              className={errors.password ? styles.invalid : ''}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrors((prev) => ({ ...prev, password: '' }));
              }}
            />
            {errors.password && <small className={styles.error}>{errors.password}</small>}
          </div>

          <div className={styles.field}>
            <label>Введіть символи з картинки:</label>
            <div className={styles.captcha}>
              <canvas ref={canvasRef} width="170" height="50" />
              <button
                type="button"
                className={styles.refresh}
                aria-label="Оновити картинку"
                onClick={drawCaptcha}
              >
                &#x21bb;
              </button>
            </div>
            <input
              type="text"
              placeholder="Символи з картинки"
              autoComplete="off"
              value={captchaInput}
              className={errors.captcha ? styles.invalid : ''}
              onChange={(e) => {
                setCaptchaInput(e.target.value);
                setErrors((prev) => ({ ...prev, captcha: '' }));
              }}
            />
            {errors.captcha && <small className={styles.error}>{errors.captcha}</small>}
          </div>

          <button type="submit" className={styles.btn} disabled={loading}>
            {loading ? 'Вхід...' : 'Увійти'}
          </button>
        </form>

        <Link to="/register" className={styles.already}>
          Ще немає акаунту? Зареєструватися
        </Link>
      </section>
    </main>
  );
}
