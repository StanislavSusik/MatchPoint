import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';

const MATCHES_CACHE_TTL_MS = 5 * 60 * 1000; // Оновлення кожні 5 хвилин

const LEAGUES = [
  { slug: 'uefa.champions', name: 'Ліга чемпіонів' },
  { slug: 'uefa.europa', name: 'Ліга Європи' },
  { slug: 'uefa.europa.conf', name: 'Ліга конференцій' },
  { slug: 'eng.1', name: "Англійська Прем'єр-ліга" },
  { slug: 'esp.1', name: 'Ла Ліга' },
  { slug: 'ita.1', name: 'Серія А' },
  { slug: 'ger.1', name: 'Бундесліга' },
  { slug: 'fra.1', name: 'Ліга 1' },
  { slug: 'uefa.nations', name: 'Ліга націй' },
  { slug: 'fifa.worldq.uefa', name: 'Відбір ЧС (Європа)' },
];

const TEAM_NAMES_UA = {
  // Україна та Єврокубки
  'Shakhtar Donetsk': 'Шахтар Донецьк',
  'Dynamo Kyiv': 'Динамо Київ',
  Ukraine: 'Україна',
  // Англія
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
  // Іспанія
  'Real Madrid': 'Реал Мадрид',
  Barcelona: 'Барселона',
  'Atletico Madrid': 'Атлетіко Мадрид',
  'Athletic Club': 'Атлетік Більбао',
  'Real Sociedad': 'Реал Сосьєдад',
  Villarreal: 'Вільярреал',
  'Real Betis': 'Реал Бетіс',
  Sevilla: 'Севілья',
  Valencia: 'Валенсія',
  Girona: 'Жирона',
  // Італія
  Inter: 'Інтер',
  Internazionale: 'Інтер',
  'AC Milan': 'Мілан',
  Juventus: 'Ювентус',
  Napoli: 'Наполі',
  'AS Roma': 'Рома',
  Lazio: 'Лаціо',
  Atalanta: 'Аталанта',
  Fiorentina: 'Фіорентина',
  Bologna: 'Болонья',
  // Німеччина
  'Bayern Munich': 'Баварія',
  'Borussia Dortmund': 'Боруссія Дортмунд',
  'Bayer Leverkusen': 'Баєр Леверкузен',
  'RB Leipzig': 'РБ Лейпциг',
  'VfB Stuttgart': 'Штутгарт',
  'Eintracht Frankfurt': 'Айнтрахт Франкфурт',
  // Франція та інші
  'Paris Saint-Germain': 'ПСЖ',
  'AS Monaco': 'Монако',
  Marseille: 'Марсель',
  Lyon: 'Ліон',
  Lille: 'Лілль',
  Benfica: 'Бенфіка',
  'Sporting CP': 'Спортінг',
  'FC Porto': 'Порту',
  Ajax: 'Аякс',
  'PSV Eindhoven': 'ПСВ',
  Feyenoord: 'Феєнорд',
  Celtic: 'Селтік',
  Rangers: 'Рейнджерс',
  Galatasaray: 'Галатасарай',
  Fenerbahce: 'Фенербахче',
  // Збірні
  Spain: 'Іспанія',
  France: 'Франція',
  Germany: 'Німеччина',
  England: 'Англія',
  Italy: 'Італія',
  Portugal: 'Португалія',
  Netherlands: 'Нідерланди',
  Belgium: 'Бельгія',
  Croatia: 'Хорватія',
  Switzerland: 'Швейцарія',
  Poland: 'Польща',
  Czechia: 'Чехія',
  Austria: 'Австрія',
  Denmark: 'Данія',
  Sweden: 'Швеція',
  Norway: 'Норвегія',
  Scotland: 'Шотландія',
  Georgia: 'Грузія',
  Turkey: 'Туреччина',
};

const MOCK_MATCHES = [
  {
    d: '2026-09-29',
    t: 'Ліга націй',
    r: '2 тур',
    time: '19:00',
    h: 'Молдова',
    a: 'Фарерські острови',
    hs: 1,
    as: 1,
    st: 'fin',
    info: 'Голи: 23′ Ракіцький, 67′ Мікаелсен',
  },
  {
    d: '2026-09-29',
    t: 'Ліга націй',
    r: '2 тур',
    time: '21:45',
    h: 'Іспанія',
    a: 'Хорватія',
    hs: 4,
    as: 1,
    st: 'fin',
    info: 'Голи: 12′, 34′, 58′, 81′ — Іспанія; 46′ — Хорватія',
  },
  {
    d: '2026-09-30',
    t: 'Кубок України',
    r: '1/8 фіналу',
    time: '15:00',
    h: 'Динамо Київ',
    a: 'Оболонь',
    hs: null,
    as: null,
    st: 'soon',
    info: 'Початок о 15:00.',
  },
  {
    d: '2026-09-30',
    t: 'Кубок України',
    r: '1/8 фіналу',
    time: '17:30',
    h: 'Шахтар Донецьк',
    a: 'Карпати Львів',
    hs: null,
    as: null,
    st: 'soon',
    info: 'Початок о 17:30.',
  },
];

const translateTeam = (rawName = 'Команда') => TEAM_NAMES_UA[rawName] || rawName;

const formatMatchTime = (isoDate) => {
  if (!isoDate) return '20:00';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '20:00';
  return parsed.toLocaleTimeString('uk-UA', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

const parseEspnEvent = (event, leagueName, requestedDate) => {
  const comp = event?.competitions?.[0];
  if (!comp) return null;

  const competitors = comp.competitors || [];
  const homeComp = competitors.find((c) => c.homeAway === 'home') || competitors[0];
  const awayComp = competitors.find((c) => c.homeAway === 'away') || competitors[1];
  if (!homeComp || !awayComp) return null;

  const state = comp.status?.type?.state || 'pre'; // 'pre' | 'in' | 'post'
  let st = 'soon';
  if (state === 'post') st = 'fin';
  else if (state === 'in') st = 'live';

  const time = formatMatchTime(event.date);
  const rawClock = comp.status?.displayClock || '';
  const min = rawClock ? rawClock.replace("'", '′') : 'LIVE';

  const hs = st === 'soon' ? null : Number(homeComp.score ?? 0);
  const as = st === 'soon' ? null : Number(awayComp.score ?? 0);

  // Збираємо авторів та хвилини голів
  const goalEvents = (comp.details || [])
    .filter((d) => d.scoringPlay)
    .map((d) => {
      const clock = (d.clock?.displayValue || '').replace("'", '′');
      const scorer = d.athletesInvolved?.[0]?.displayName || '';
      return scorer ? `${clock} ${scorer}`.trim() : clock;
    })
    .filter(Boolean);

  let info;
  if (st === 'soon') {
    const stadium = comp.venue?.fullName ? ` • ${comp.venue.fullName}` : '';
    info = `Початок о ${time}${stadium}`;
  } else if (goalEvents.length > 0) {
    info = `Голи: ${goalEvents.join(', ')}`;
  } else if (st === 'live') {
    info = `Триває матч (${min})`;
  } else {
    info = hs === 0 && as === 0 ? 'Без голів' : 'Матч завершено';
  }

  const roundNum = event.week?.number;
  const r = roundNum ? `${roundNum} тур` : 'Основний етап';

  return {
    id: `${leagueName}-${event.id}`,
    d: requestedDate,
    t: leagueName,
    r,
    time,
    h: translateTeam(homeComp.team?.displayName || homeComp.team?.name),
    a: translateTeam(awayComp.team?.displayName || awayComp.team?.name),
    hs,
    as,
    st,
    ...(st === 'live' ? { min } : {}),
    info,
    timestamp: new Date(event.date || 0).getTime(),
  };
};

export function useMatches(dateStr, selectedTournament) {
  const [dayMatches, setDayMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!dateStr) return;
    let isMounted = true;

    async function loadMatches(isBackground = false) {
      if (!isBackground && isMounted) {
        setLoading(true);
        setError(null);
      }

      const cacheRef = doc(db, 'MatchesCache', `matches-${dateStr}`);

      // 1. Перевіряємо свіжий 5-хвилинний кеш у Firestore
      if (!isBackground) {
        try {
          const cachedSnap = await getDoc(cacheRef);
          if (cachedSnap.exists()) {
            const cachedData = cachedSnap.data();
            const isFresh =
              cachedData.updatedAt && Date.now() - cachedData.updatedAt < MATCHES_CACHE_TTL_MS;

            if (isFresh && Array.isArray(cachedData.matches)) {
              if (isMounted) {
                setDayMatches(cachedData.matches);
                setLoading(false);
              }
              return;
            }
          }
        } catch (cacheErr) {
          console.warn('Пропуск читання кешу матчів:', cacheErr.message);
        }
      }

      // 2. Завантажуємо матчі на вибрану дату з усіх ліг паралельно
      const compactDate = dateStr.replace(/-/g, ''); // '2026-12-10' -> '20261210'

      try {
        const responses = await Promise.allSettled(
          LEAGUES.map(async (league) => {
            const res = await fetch(
              `https://site.api.espn.com/apis/site/v2/sports/soccer/${league.slug}/scoreboard?dates=${compactDate}`,
            );
            if (!res.ok) throw new Error(`Помилка ${league.slug}`);
            const data = await res.json();
            return (data.events || [])
              .map((ev) => parseEspnEvent(ev, league.name, dateStr))
              .filter(Boolean);
          }),
        );

        const liveMatches = [];
        responses.forEach((res) => {
          if (res.status === 'fulfilled') {
            liveMatches.push(...res.value);
          }
        });

        // Сортуємо за часом початку матчу
        liveMatches.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));

        const finalMatches =
          liveMatches.length > 0 ? liveMatches : MOCK_MATCHES.filter((m) => m.d === dateStr);

        if (isMounted) {
          setDayMatches(finalMatches);
          setLoading(false);
        }

        // 3. Зберігаємо оновлені матчі у Firestore на наступні 5 хвилин
        if (liveMatches.length > 0) {
          try {
            await setDoc(cacheRef, {
              matches: liveMatches,
              updatedAt: Date.now(),
            });
          } catch (saveErr) {
            console.warn('Не вдалося записати кеш матчів у Firestore:', saveErr.message);
          }
        }
      } catch (err) {
        console.error('Помилка завантаження матчів:', err);
        if (isMounted) {
          setDayMatches(MOCK_MATCHES.filter((m) => m.d === dateStr));
          setError('Не вдалося оновити розклад матчів.');
          setLoading(false);
        }
      }
    }

    loadMatches(false);

    // Фонове автооновлення рахунків кожні 5 хвилин без блимання індикатора завантаження
    const interval = setInterval(() => {
      loadMatches(true);
    }, MATCHES_CACHE_TTL_MS);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [dateStr]);

  const availableTournaments = [...new Set(dayMatches.map((m) => m.t))];
  const filteredMatches = dayMatches.filter(
    (m) => !selectedTournament || m.t === selectedTournament,
  );

  const groups = {};
  filteredMatches.forEach((m) => {
    const key = `${m.t}|${m.r}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(m);
  });

  return { groups, availableTournaments, loading, error };
}
