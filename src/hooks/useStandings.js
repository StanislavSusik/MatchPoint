import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';

const TEAM_NAMES_UA = {
  Arsenal: 'Арсенал',
  Liverpool: 'Ліверпуль',
  'Manchester City': 'Манчестер Сіті',
  Chelsea: 'Челсі',
  'Tottenham Hotspur': 'Тоттенгем',
  'Newcastle United': 'Ньюкасл',
  'Aston Villa': 'Астон Вілла',
  'Manchester United': 'Манчестер Юнайтед',
  'Brighton & Hove Albion': 'Брайтон',
  Brentford: 'Брентфорд',
  'Nottingham Forest': 'Ноттінгем Форест',
  Fulham: 'Фулгем',
  'West Ham United': 'Вест Гем',
  'AFC Bournemouth': 'Борнмут',
  'Crystal Palace': 'Крістал Пелас',
  Everton: 'Евертон',
  'Wolverhampton Wanderers': 'Вулвергемптон',
  'Leeds United': 'Лідс',
  Burnley: 'Бернлі',
  Sunderland: 'Сандерленд',
  'Leicester City': 'Лестер',
  'Ipswich Town': 'Іпсвіч',
  Southampton: 'Саутгемптон',
};

const fallbackTeams = [
  ['Арсенал', 6, 1, 0],
  ['Ліверпуль', 5, 1, 1],
  ['Манчестер Сіті', 5, 1, 1],
  ['Челсі', 4, 2, 1],
  ['Тоттенгем', 4, 1, 2],
  ['Ньюкасл', 4, 1, 2],
  ['Астон Вілла', 3, 3, 1],
  ['Манчестер Юнайтед', 3, 2, 2],
  ['Брайтон', 3, 2, 2],
  ['Брентфорд', 3, 1, 3],
  ['Ноттінгем Форест', 2, 3, 2],
  ['Фулгем', 2, 3, 2],
  ['Вест Гем', 2, 2, 3],
  ['Борнмут', 2, 2, 3],
  ['Крістал Пелас', 2, 1, 4],
  ['Евертон', 1, 3, 3],
  ['Вулвергемптон', 1, 2, 4],
  ['Лідс', 1, 2, 4],
  ['Бернлі', 0, 3, 4],
  ['Сандерленд', 0, 2, 5],
].map(([n, w, d, l]) => ({ n, w, d, l, g: w + d + l, p: w * 3 + d }));

const CACHE_TTL_MS = 60 * 60 * 1000; // Оновлювати раз на годину

const getStat = (stats, statName) => {
  const item = stats?.find((s) => s.name === statName);
  return item ? Number(item.value) : 0;
};

export function useStandings() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadStandings() {
      const cacheRef = doc(db, 'Standings', 'premier-league');

      try {
        // 1. Перевіряємо свіжий кеш у Firebase Firestore
        const cachedSnap = await getDoc(cacheRef);
        if (cachedSnap.exists()) {
          const cachedData = cachedSnap.data();
          const isFresh = cachedData.updatedAt && Date.now() - cachedData.updatedAt < CACHE_TTL_MS;

          if (isFresh && Array.isArray(cachedData.teams) && cachedData.teams.length > 0) {
            if (isMounted) {
              setTeams(cachedData.teams);
              setLoading(false);
            }
            return;
          }
        }

        // 2. Завантажуємо актуальну таблицю з відкритого API
        const response = await fetch(
          'https://site.api.espn.com/apis/v2/sports/soccer/eng.1/standings',
        );
        if (!response.ok) throw new Error('Помилка відповіді спортивного API');

        const data = await response.json();
        const entries = data?.children?.[0]?.standings?.entries || [];

        const liveTeams = entries
          .map((entry) => {
            const rawName = entry.team?.displayName || entry.team?.name || 'Команда';
            const stats = entry.stats || [];

            const w = getStat(stats, 'wins');
            const d = getStat(stats, 'ties');
            const l = getStat(stats, 'losses');
            const g = getStat(stats, 'gamesPlayed') || w + d + l;
            const p = getStat(stats, 'points') || w * 3 + d;

            return {
              n: TEAM_NAMES_UA[rawName] || rawName,
              w,
              d,
              l,
              g,
              p,
            };
          })
          .sort((a, b) => b.p - a.p || b.w - a.w);

        if (liveTeams.length === 0) throw new Error('Порожній список команд');

        if (isMounted) {
          setTeams(liveTeams);
          setLoading(false);
        }

        // 3. Зберігаємо оновлену таблицю у Firestore для наступних відкриттів
        try {
          await setDoc(cacheRef, {
            teams: liveTeams,
            updatedAt: Date.now(),
          });
        } catch (saveErr) {
          console.warn('Не вдалося записати кеш таблиці у Firestore:', saveErr);
        }
      } catch (err) {
        console.error('Не вдалося оновити турнірну таблицю, використовуємо резерв:', err);
        if (isMounted) {
          setTeams(fallbackTeams);
          setLoading(false);
        }
      }
    }

    loadStandings();

    return () => {
      isMounted = false;
    };
  }, []);

  return { teams, loading };
}
