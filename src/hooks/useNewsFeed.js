import { useState, useEffect } from 'react';
import { getNews } from '../api';

const NEWS_REFRESH_MS = 25 * 60 * 1000; // Оновлення кожні 25 хвилин

const MOCK_FEED = [
  {
    id: 1,
    time: '18:59',
    hot: 1,
    title:
      'Долю півфіналу Кубка Перської затоки вирішив сліпий жереб: Оман проходить далі, залишивши Ірак за бортом',
    summary:
      'Абсолютна рівність за всіма показниками, включно з жовтими картками, змусила організаторів турніру визначати півфіналіста у кабінетах.',
    url: 'https://www.ua-football.com',
  },
  {
    id: 2,
    time: '19:17',
    hot: 0,
    title: 'Футбольна асоціація звинуватила Арбелоа у неправомірних діях через критику суддів',
    summary:
      'Іспанський фахівець заявив, що арбітри не дозволять Манчестер Юнайтед програти, після того як команда Карріка вирвала нічию на останніх хвилинах матчу.',
    url: 'https://www.ua-football.com',
  },
];

const formatFeedTime = (timestamp, index) => {
  if (!timestamp) {
    const fallbackDate = new Date(Date.now() - index * 14 * 60 * 1000);
    return fallbackDate.toLocaleTimeString('uk-UA', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return new Date(timestamp).toLocaleTimeString('uk-UA', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

// Визначаємо, чи виділяти час червоним (гаряча новина)
const isHotNews = (title = '', index = 0) => {
  if (index === 0) return 1;
  const hotWords =
    /(офіційно|терміново|травм|дискваліф|скандал|ліга чемпіонів|збірн|шахтар|динамо)/i;
  return hotWords.test(title) ? 1 : 0;
};

export function useNewsFeed(limit = 10) {
  const [feed, setFeed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const loadFeed = async (isBackground = false) => {
      if (!isBackground && isMounted) {
        setLoading(true);
        setError(null);
      }

      try {
        const items = await getNews();
        if (!isMounted) return;

        if (Array.isArray(items) && items.length > 0) {
          const mapped = items.slice(0, limit).map((item, index) => ({
            id: item.id || `feed-${index}`,
            time: formatFeedTime(item.timestamp, index),
            hot: isHotNews(item.title, index),
            title: item.title || 'Без заголовка',
            summary: item.description || item.text || item.summary || '',
            url: item.url || item.link || '#',
          }));
          setFeed(mapped);
        } else {
          setFeed(MOCK_FEED);
        }
      } catch (err) {
        console.error('Помилка завантаження стрічки новин:', err);
        if (isMounted) {
          setError('Не вдалося оновити стрічку новин');
          setFeed((prev) => (prev.length > 0 ? prev : MOCK_FEED));
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadFeed(false);

    const interval = setInterval(() => {
      loadFeed(true);
    }, NEWS_REFRESH_MS);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [limit]);

  return { feed, loading, error };
}
