import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import { getNews, registerUser, loginUser, logoutUser } from './api';

import { Header } from './components/Header/Header';
import { Footer } from './components/Footer/Footer';
import { Home } from './pages/Home/Home';
import { News } from './pages/News/News';
import { Matches } from './pages/Matches/Matches';
import { Login } from './pages/Login/Login';
import { Register } from './pages/Register/Register';
import { Obgovorenna } from './pages/obgovorenna/obgovorenna';
import { Media } from './pages/Media/Media';
import { FootballTv } from './pages/Tv/FootballTv';

export default function App() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Отримуємо новини з Firestore при завантаженні сайту
    getNews()
      .then((data) => setNews(data))
      .catch((err) => console.error('Помилка завантаження новин:', err))
      .finally(() => setLoading(false));

    // Відстежуємо статус авторизації користувача
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    return () => unsubscribe();
  }, []);

  return (
    <Router>
      <Header user={user} onLogout={logoutUser} />
      <Routes>
        <Route path="/" element={<Home news={news} loading={loading} />} />
        <Route path="/news" element={<News news={news} loading={loading} />} />
        <Route path="/matches" element={<Matches />} />
        <Route path="/login" element={<Login onLogin={loginUser} />} />
        <Route path="/register" element={<Register onRegister={registerUser} />} />
        <Route path="/forum" element={<Obgovorenna />} />
        <Route path="/video-foto" element={<Media />} />
        <Route path="/tv" element={<FootballTv />} />
      </Routes>
      <Footer />
    </Router>
  );
}
