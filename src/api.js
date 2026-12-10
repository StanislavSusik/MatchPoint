import { auth, db } from './firebase';
import { collection, getDocs, doc, getDoc, setDoc } from 'firebase/firestore';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';

const NEWS_CACHE_TTL_MS = 25 * 60 * 1000; // Оновлення кожні 25 хвилин

// Тільки україномовні футбольні RSS-стрічки
const RSS_FEEDS = [
  'https://football24.ua/rss/all.xml',
  'https://sport.ua/uk/rss/football',
  'https://champion.com.ua/rss/',
];

const FALLBACK_IMAGES = [
  'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?auto=format&fit=crop&w=900&q=80',
];

const getLocalToday = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const cleanHtml = (html = '') =>
  html
    .replace(/<[^>]*>?/gm, '')
    .replace(/&nbsp;|&quot;|&#039;|&amp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// Жорсткий фільтр: тільки українська мова
const isUkrainianText = (text = '') => {
  if (!text) return false;
  // 1. Відсіюємо російські літери
  if (/[ыэъёЫЭЪЁ]/.test(text)) return false;
  // 2. Відсіюємо російські слова без ы/э/ъ/ё (на кшталт "которая", "получил", "что")
  const ruWords =
    /(^|[^а-яіїєґА-ЯІЇЄҐ])(что|как|его|ее|после|перед|которая|который|которые|которую|получил|заявил|рассказал|стало|известно|против|между|также|только|уже|еще|будет|может|словами|уровень|времени|когда)(?=[^а-яіїєґА-ЯІЇЄҐ]|$)/i;
  if (ruWords.test(text)) return false;
  // 3. Вимагаємо наявність українських літер (і, ї, є, ґ)
  return /[іїєґІЇЄҐ]/.test(text);
};

const extractImage = (item, index) => {
  if (item.enclosure?.link) return item.enclosure.link;
  if (item.thumbnail) return item.thumbnail;
  const match = (item.description || item.content || '').match(/<img[^>]+src="([^">]+)"/i);
  if (match?.[1]) return match[1];
  return FALLBACK_IMAGES[index % FALLBACK_IMAGES.length];
};

export const getNews = async (forceRefresh = false) => {
  // Новий ключ кешу v4, щоб миттєво скинути старий кеш
  const cacheRef = doc(db, 'NewsCache', 'football-feed-ua-v4');
  const todayStr = getLocalToday();

  if (!forceRefresh) {
    try {
      const cachedSnap = await getDoc(cacheRef);
      if (cachedSnap.exists()) {
        const cachedData = cachedSnap.data();
        const isFresh =
          cachedData.updatedAt && Date.now() - cachedData.updatedAt < NEWS_CACHE_TTL_MS;

        if (isFresh && Array.isArray(cachedData.items) && cachedData.items.length > 0) {
          return cachedData.items;
        }
      }
    } catch (cacheReadErr) {
      console.warn('Пропуск читання кешу Firestore:', cacheReadErr.message);
    }
  }

  const results = await Promise.allSettled(
    RSS_FEEDS.map(async (feedUrl) => {
      const rssUrl = encodeURIComponent(feedUrl);
      const response = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${rssUrl}`);
      if (!response.ok) throw new Error(`Помилка ${feedUrl}`);
      const data = await response.json();
      if (data.status !== 'ok' || !Array.isArray(data.items)) {
        throw new Error(`Порожня стрічка ${feedUrl}`);
      }
      return data.items;
    }),
  );

  const rawItems = [];
  const seenTitles = new Set();

  results.forEach((res) => {
    if (res.status === 'fulfilled') {
      res.value.forEach((item) => {
        const title = (item.title || '').trim();
        const normalizedTitle = title.toLowerCase();
        if (title && isUkrainianText(title) && !seenTitles.has(normalizedTitle)) {
          seenTitles.add(normalizedTitle);
          rawItems.push(item);
        }
      });
    }
  });

  if (rawItems.length > 0) {
    rawItems.sort((a, b) => new Date(b.pubDate || 0) - new Date(a.pubDate || 0));

    const freshNews = rawItems.slice(0, 80).map((item, index) => {
      const cleanText = cleanHtml(item.description || item.content);
      const safeText = isUkrainianText(cleanText) ? cleanText : '';
      const shortText = safeText.length > 200 ? `${safeText.slice(0, 200)}...` : safeText;
      const imageUrl = extractImage(item, index);
      const formattedDate = item.pubDate ? item.pubDate.slice(0, 10) : todayStr;

      return {
        id: item.guid || `auto-news-${index}-${Date.now()}`,
        title: item.title.trim(),
        text: shortText,
        description: shortText,
        image: imageUrl,
        img: imageUrl,
        date: formattedDate,
        timestamp: item.pubDate ? new Date(item.pubDate).getTime() : Date.now() - index,
        category: 'Футбол',
        url: item.link,
      };
    });

    try {
      await setDoc(cacheRef, {
        items: freshNews,
        updatedAt: Date.now(),
      });
    } catch (saveErr) {
      console.warn('Не вдалося зберегти кеш новин у Firestore:', saveErr.message);
    }

    return freshNews;
  }

  const querySnapshot = await getDocs(collection(db, 'News'));
  return querySnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
};

export const registerUser = (email, password) => {
  return createUserWithEmailAndPassword(auth, email, password);
};

export const loginUser = (email, password) => {
  return signInWithEmailAndPassword(auth, email, password);
};

export const logoutUser = () => {
  return signOut(auth);
};
