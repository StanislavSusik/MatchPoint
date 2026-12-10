import { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../../firebase';
import { logoutUser } from '../../api';
import styles from './Header.module.css';

export function Header() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  const [isDark, setIsDark] = useState(() => {
    try {
      const saved = localStorage.getItem('mp-theme');
      if (saved) return saved === 'dark';
    } catch {
      // бла бла бла
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    const root = document.documentElement;
    const themeName = isDark ? 'dark' : 'light';
    root.setAttribute('data-theme', themeName);
    try {
      localStorage.setItem('mp-theme', themeName);
    } catch {
      // бла бла бла
    }
  }, [isDark]);

  // Відстежуємо, чи користувач увійшов в акаунт
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  const toggleTheme = () => {
    setIsDark((prev) => !prev);
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
      navigate('/');
    } catch (err) {
      console.error('Помилка під час виходу:', err);
    }
  };

  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <Link to="/" className={styles.logo}>
          Match<b>Point</b>
        </Link>

        <nav aria-label="Основне меню" className={styles.nav}>
          <NavLink to="/" className={({ isActive }) => (isActive ? styles.active : '')}>
            Головна
          </NavLink>
          <NavLink to="/news" className={({ isActive }) => (isActive ? styles.active : '')}>
            Новини
          </NavLink>
          <NavLink to="/matches" className={({ isActive }) => (isActive ? styles.active : '')}>
            Матчі та турніри
          </NavLink>
          <NavLink to="/video-foto" className={({ isActive }) => (isActive ? styles.active : '')}>
            Відео та Фото
          </NavLink>
          <NavLink to="/tv" className={({ isActive }) => (isActive ? styles.active : '')}>
            Футбол на ТБ
          </NavLink>
          <NavLink to="/forum" className={({ isActive }) => (isActive ? styles.active : '')}>
            Обговорення
          </NavLink>
        </nav>

        <div className={styles.tools}>
          <button id="theme" type="button" aria-label="Змінити тему" onClick={toggleTheme}>
            {isDark ? 'Світла тема' : 'Темна тема'}
          </button>

          <div className={styles.auth}>
            {user ? (
              <>
                <span>{user.displayName || user.email}</span>
                <button type="button" onClick={handleLogout}>
                  Вийти
                </button>
              </>
            ) : (
              <>
                <Link to="/login">Увійти</Link>
                <Link to="/register">Реєстрація</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
