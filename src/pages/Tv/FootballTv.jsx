import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import styles from './FootballTv.module.css';

const HIGHLIGHTS_CACHE_TTL_MS = 25 * 60 * 1000;
const SCHEDULE_CACHE_TTL_MS = 5 * 60 * 1000;

const LIVE_BROADCASTERS = [
  {
    id: 'megogo',
    short: 'MGG',
    color: '#2ecc71',
    name: 'MEGOGO Футбол',
    free: false,
    leagues: 'Ліга чемпіонів, Ліга Європи, Ла Ліга, Серія А, Ліга 1, Збірна України',
    url: 'https://megogo.net/ua/sport/football',
  },
  {
    id: 'setanta',
    short: 'SET',
    color: '#f1c40f',
    name: 'Setanta Sports Україна',
    free: false,
    leagues: 'Англійська Прем’єр-ліга (АПЛ), Бундесліга, Кубок Англії, Чемпіоншип',
    url: 'https://setantasports.com/uk/',
  },
  {
    id: 'upltv',
    short: 'УПЛ',
    color: '#3498db',
    name: 'УПЛ ТБ (Київстар ТБ)',
    free: false,
    leagues: 'Українська Прем’єр-ліга (усі матчі туру), Кубок України',
    url: 'https://tv.kyivstar.ua/ua/sport',
  },
  {
    id: 'suspilne',
    short: 'СУСП',
    color: '#1abc9c',
    name: 'Суспільне Спорт',
    free: true,
    leagues: 'Молодіжна та жіноча збірні України, футзал, міжнародні турніри',
    url: 'https://suspilne.media/sport/',
  },
  {
    id: 'fifaplus',
    short: 'FIFA+',
    color: '#e67e22',
    name: 'FIFA+ Прямі ефіри',
    free: true,
    leagues: 'Офіційні прямі трансляції міжнародних матчів та турнірів під егідою ФІФА',
    url: 'https://www.plus.fifa.com/',
  },
  {
    id: 'uefatv',
    short: 'UEFA',
    color: '#9b59b6',
    name: 'UEFA.tv',
    free: true,
    leagues: 'Юнацька ліга УЄФА, футзал, жіночий футбол та прямі ефіри турнірів УЄФА',
    url: 'https://www.uefa.tv/',
  },
];

const HIGHLIGHT_FEEDS = [
  {
    url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCBJeMCIe2PGkv1f13gZ5h2w',
    league: 'Серія А • Огляд',
  },
  {
    url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UC6UL29nnLNe4jfxf3DugK1w',
    league: 'Бундесліга • Огляд',
  },
  {
    url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UC14UlmYlSNiQCBe9Eookf_A',
    league: 'Іспанія • Огляд',
  },
  {
    url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCpryVRk_VDudG8SHXgWcG0w',
    league: 'Англія • Огляд',
  },
];

const FALLBACK_HIGHLIGHTS = [
  {
    id: 'hl-1',
    youtubeId: 'S0Q4gqBUs7c',
    league: 'Ліга чемпіонів • Огляд',
    date: 'Нещодавно',
    title: 'Огляд центральних матчів єврокубкового тижня: усі голи та ключові моменти',
    description:
      'Повна добірка забитих м’ячів, небезпечних моментів та сейвів голкіперів у зіграних поєдинках.',
  },
  {
    id: 'hl-2',
    youtubeId: '3XviR7esUvo',
    league: 'Топ-матч • Огляд',
    date: 'Нещодавно',
    title: 'Видовищний поєдинок із великою кількістю голів та фінтів',
    description:
      'Найяскравіші епізоди зустрічі, комбінаційні атаки та вирішальні удари по воротах.',
  },
  {
    id: 'hl-3',
    youtubeId: 'Iy1rumAE9Tw',
    league: 'Огляд гри',
    date: 'Нещодавно',
    title: 'Напружене протистояння до фінального свистка: найкращі моменти матчу',
    description: 'Ключові епізоди обох таймів та розбір вирішальних гольових атак.',
  },
];

const LEAGUE_BROADCAST_MAP = [
  { slug: 'uefa.champions', channel: 'MEGOGO Футбол', url: 'https://megogo.net/ua/sport/football' },
  { slug: 'uefa.europa', channel: 'MEGOGO Футбол', url: 'https://megogo.net/ua/sport/football' },
  { slug: 'eng.1', channel: 'Setanta Sports', url: 'https://setantasports.com/uk/' },
  { slug: 'esp.1', channel: 'MEGOGO Футбол', url: 'https://megogo.net/ua/sport/football' },
  { slug: 'ita.1', channel: 'MEGOGO Футбол', url: 'https://megogo.net/ua/sport/football' },
  { slug: 'ger.1', channel: 'Setanta Sports', url: 'https://setantasports.com/uk/' },
];

const hasCyrillic = (text = '') => /[а-яіїєґА-ЯІЇЄҐ]/.test(text);

async function translateToUk(text, fallbackUk = '') {
  const cleaned = (text || '').trim();
  if (!cleaned) return fallbackUk;
  if (hasCyrillic(cleaned)) return cleaned;

  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=uk&dt=t&q=${encodeURIComponent(
        cleaned.slice(0, 280),
      )}`,
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.[0])) {
        const translated = data[0]
          .map((part) => part[0])
          .join('')
          .trim();
        if (translated && hasCyrillic(translated)) return translated;
      }
    }
  } catch {
    // Використовуємо запасний український текст
  }

  return fallbackUk || cleaned;
}

const formatDateUa = (rawDate) => {
  if (!rawDate) return 'Нещодавно';
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return 'Нещодавно';
  return d.toLocaleDateString('uk-UA', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
};

const extractYoutubeId = (link = '', guid = '') => {
  const linkMatch = link.match(/(?:v=|\/embed\/|youtu\.be\/)([0-9A-Za-z_-]{11})/);
  if (linkMatch?.[1]) return linkMatch[1];
  const guidMatch = guid.match(/yt:video:([0-9A-Za-z_-]{11})/);
  return guidMatch?.[1] || null;
};

async function fetchYoutubeFeedEntries(feedUrl) {
  // 1. Спроба через rss2json
  try {
    const rssUrl = encodeURIComponent(feedUrl);
    const res = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${rssUrl}`);
    if (res.ok) {
      const data = await res.json();
      if (data.status === 'ok' && Array.isArray(data.items) && data.items.length > 0) {
        return data.items.map((item) => ({
          youtubeId: extractYoutubeId(item.link, item.guid),
          title: item.title || '',
          pubDate: item.pubDate || '',
          description: (item.description || '').replace(/<[^>]*>?/gm, '').trim(),
        }));
      }
    }
  } catch {
    // Переходимо до прямого парсингу XML
  }

  // Під час прогону Cypress не робимо зайвих запитів до зовнішніх проксі
  if (typeof window !== 'undefined' && window.Cypress) {
    return [];
  }

  // 2. Запасний прямий парсинг офіційного XML-фіду YouTube
  try {
    const proxyRes = await fetch(
      `https://api.allorigins.win/get?url=${encodeURIComponent(feedUrl)}`,
    );
    if (proxyRes.ok) {
      const json = await proxyRes.json();
      if (json?.contents) {
        const xmlDoc = new DOMParser().parseFromString(json.contents, 'text/xml');
        const entries = Array.from(xmlDoc.querySelectorAll('entry'));
        if (entries.length > 0) {
          return entries.map((entry) => {
            const videoIdNode =
              entry.getElementsByTagName('yt:videoId')[0] ||
              entry.getElementsByTagNameNS('*', 'videoId')[0];
            const descNode =
              entry.getElementsByTagName('media:description')[0] ||
              entry.getElementsByTagNameNS('*', 'description')[0];

            return {
              youtubeId: videoIdNode?.textContent?.trim() || null,
              title: entry.querySelector('title')?.textContent?.trim() || '',
              pubDate: entry.querySelector('published')?.textContent?.trim() || '',
              description: descNode?.textContent?.trim() || '',
            };
          });
        }
      }
    }
  } catch {
    // Ігноруємо помилку проксі
  }

  return [];
}

async function fetchMatchHighlights() {
  const feedResults = await Promise.allSettled(
    HIGHLIGHT_FEEDS.map(async (feed) => {
      const entries = await fetchYoutubeFeedEntries(feed.url);
      return { league: feed.league, entries };
    }),
  );

  const collected = [];

  for (const res of feedResults) {
    if (res.status !== 'fulfilled') continue;
    const { league, entries } = res.value;

    for (const item of entries.slice(0, 2)) {
      if (!item.youtubeId || collected.some((v) => v.youtubeId === item.youtubeId)) continue;

      const cleanDesc = item.description.replace(/\s+/g, ' ').trim();

      const [ukTitle, ukDesc] = await Promise.all([
        translateToUk(item.title, `Відеоогляд матчу (${league}): голи та найкращі моменти`),
        translateToUk(
          cleanDesc.slice(0, 200),
          'Огляд зіграного футбольного поєдинку: усі голи, небезпечні моменти та ключові епізоди гри.',
        ),
      ]);

      collected.push({
        id: `hl-${item.youtubeId}`,
        youtubeId: item.youtubeId,
        league,
        date: formatDateUa(item.pubDate),
        title: ukTitle,
        description: ukDesc,
      });

      if (collected.length >= 6) break;
    }

    if (collected.length >= 6) break;
  }

  return collected.length > 0
    ? { items: collected, isFallback: false }
    : { items: FALLBACK_HIGHLIGHTS, isFallback: true };
}

async function fetchTodayTvSchedule() {
  const now = new Date();
  const compactDate = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
    2,
    '0',
  )}${String(now.getDate()).padStart(2, '0')}`;

  const broadcasts = [];

  await Promise.allSettled(
    LEAGUE_BROADCAST_MAP.map(async (lg) => {
      const res = await fetch(
        `https://site.api.espn.com/apis/site/v2/sports/soccer/${lg.slug}/scoreboard?dates=${compactDate}`,
      );
      if (!res.ok) return;
      const data = await res.json();

      for (const ev of data.events || []) {
        const comp = ev.competitions?.[0];
        if (!comp) continue;
        const state = comp.status?.type?.state;
        if (state === 'post') continue;

        const home =
          comp.competitors?.find((c) => c.homeAway === 'home')?.team?.shortDisplayName ||
          'Команда 1';
        const away =
          comp.competitors?.find((c) => c.homeAway === 'away')?.team?.shortDisplayName ||
          'Команда 2';
        const timeStr = new Date(ev.date).toLocaleTimeString('uk-UA', {
          hour: '2-digit',
          minute: '2-digit',
        });

        broadcasts.push({
          id: ev.id,
          isLive: state === 'in',
          time: state === 'in' ? 'LIVE' : timeStr,
          match: `${home} — ${away}`,
          channel: lg.channel,
          url: lg.url,
          ts: new Date(ev.date).getTime(),
        });
      }
    }),
  );

  return broadcasts.sort((a, b) => a.ts - b.ts).slice(0, 6);
}

export function FootballTv() {
  const [highlights, setHighlights] = useState(FALLBACK_HIGHLIGHTS);
  const [activeId, setActiveId] = useState(FALLBACK_HIGHLIGHTS[0].id);
  const [loadingHighlights, setLoadingHighlights] = useState(true);

  const [todayBroadcasts, setTodayBroadcasts] = useState([]);
  const [loadingSchedule, setLoadingSchedule] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadHighlights() {
      const cacheRef = doc(db, 'TvCache', 'highlights-uk-v2');

      try {
        const snap = await getDoc(cacheRef);
        if (snap.exists()) {
          const data = snap.data();
          if (
            data.updatedAt &&
            Date.now() - data.updatedAt < HIGHLIGHTS_CACHE_TTL_MS &&
            Array.isArray(data.items) &&
            data.items.length > 0
          ) {
            if (isMounted) {
              setHighlights(data.items);
              setActiveId((prev) =>
                data.items.some((i) => i.id === prev) ? prev : data.items[0].id,
              );
              setLoadingHighlights(false);
            }
            return;
          }
        }
      } catch {
        // Ігноруємо помилку читання кешу
      }

      const result = await fetchMatchHighlights();
      if (isMounted) {
        setHighlights(result.items);
        setActiveId((prev) =>
          result.items.some((i) => i.id === prev) ? prev : result.items[0].id,
        );
        setLoadingHighlights(false);
      }

      if (!result.isFallback) {
        try {
          await setDoc(cacheRef, { items: result.items, updatedAt: Date.now() });
        } catch {
          // Ігноруємо помилку запису кешу
        }
      }
    }

    loadHighlights();
    const timer = setInterval(loadHighlights, HIGHLIGHTS_CACHE_TTL_MS);
    return () => {
      isMounted = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadSchedule() {
      const cacheRef = doc(db, 'TvCache', 'schedule-today-v1');

      try {
        const snap = await getDoc(cacheRef);
        if (snap.exists()) {
          const data = snap.data();
          if (
            data.updatedAt &&
            Date.now() - data.updatedAt < SCHEDULE_CACHE_TTL_MS &&
            Array.isArray(data.items)
          ) {
            if (isMounted) {
              setTodayBroadcasts(data.items);
              setLoadingSchedule(false);
            }
            return;
          }
        }
      } catch {
        // Пропускаємо кеш
      }

      const liveItems = await fetchTodayTvSchedule();
      if (isMounted) {
        setTodayBroadcasts(liveItems);
        setLoadingSchedule(false);
      }

      if (liveItems.length > 0) {
        try {
          await setDoc(cacheRef, { items: liveItems, updatedAt: Date.now() });
        } catch {
          // Пропускаємо запис кешу
        }
      }
    }

    loadSchedule();
    const timer = setInterval(loadSchedule, SCHEDULE_CACHE_TTL_MS);
    return () => {
      isMounted = false;
      clearInterval(timer);
    };
  }, []);

  const activeHighlight = highlights.find((h) => h.id === activeId) || highlights[0];

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <h1>Футбол на ТБ та онлайн-трансляції</h1>
          <p>
            Офіційні платформи для перегляду матчів у прямому ефірі та відеоогляди поєдинків, що вже
            завершилися
          </p>
        </header>

        <div className={styles.layout}>
          <section className={styles.card}>
            <div className={styles.sectionHead}>
              <h2>Де дивитися прямі трансляції</h2>
              <span className={styles.livePill}>
                <i className={styles.dot} />
                ПРЯМИЙ ЕФІР
              </span>
            </div>

            <div className={styles.channelsList}>
              {LIVE_BROADCASTERS.map((ch) => (
                <div key={ch.id} className={styles.channelItem}>
                  <div className={styles.channelLeft}>
                    <div className={styles.channelBadge} style={{ background: ch.color }}>
                      {ch.short}
                    </div>
                    <div className={styles.channelInfo}>
                      <h3>
                        {ch.name}
                        {ch.free && <span className={styles.freeTag}>Безкоштовно</span>}
                      </h3>
                      <p>{ch.leagues}</p>
                    </div>
                  </div>

                  <a
                    href={ch.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.watchBtn}
                  >
                    Дивитись ↗
                  </a>
                </div>
              ))}
            </div>

            <div className={styles.tvScheduleBox}>
              <h3 className={styles.tvScheduleTitle}>Сьогодні в телеефірі (автооновлення)</h3>

              {loadingSchedule ? (
                <p className={styles.emptyText}>Оновлення телепередач...</p>
              ) : todayBroadcasts.length === 0 ? (
                <p className={styles.emptyText}>
                  На найближчі години прямих ефірів топ-ліг не заплановано — оберіть канал вище для
                  перегляду ефіру.
                </p>
              ) : (
                <div className={styles.scheduleList}>
                  {todayBroadcasts.map((item) => (
                    <div key={item.id} className={styles.scheduleRow}>
                      <span className={item.isLive ? styles.scheduleLive : styles.scheduleTime}>
                        {item.time}
                      </span>
                      <span className={styles.scheduleTeams}>{item.match}</span>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.scheduleChannelLink}
                      >
                        {item.channel} ↗
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className={styles.card}>
            <div className={styles.sectionHead}>
              <h2>Огляди матчів, які вже відбулися</h2>
              <span style={{ fontSize: '0.82rem', color: '#9cb3a7' }}>
                {loadingHighlights ? 'Оновлення...' : `${highlights.length} оглядів`}
              </span>
            </div>

            <div className={styles.playerWrap}>
              <iframe
                src={`https://www.youtube.com/embed/${activeHighlight.youtubeId}`}
                title={activeHighlight.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>

            <div className={styles.activeMeta}>
              <div className={styles.activeTags}>
                <span className={styles.leagueBadge}>{activeHighlight.league}</span>
                <span>{activeHighlight.date}</span>
              </div>
              <h3>{activeHighlight.title}</h3>
              <p>{activeHighlight.description}</p>
              <a
                href={`https://www.youtube.com/watch?v=${activeHighlight.youtubeId}`}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.ytExternalLink}
              >
                Відкрити відеоогляд на YouTube ↗
              </a>
            </div>

            <div className={styles.highlightsList}>
              {highlights.map((item) => {
                const isActive = item.id === activeHighlight.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`${styles.highlightItem} ${isActive ? styles.highlightActive : ''}`}
                    onClick={() => setActiveId(item.id)}
                  >
                    <div className={styles.thumb}>
                      <img
                        src={`https://img.youtube.com/vi/${item.youtubeId}/mqdefault.jpg`}
                        alt={item.title}
                      />
                      <span className={styles.playIcon}>▶</span>
                    </div>

                    <div className={styles.highlightInfo}>
                      <span className={styles.highlightLeague}>{item.league}</span>
                      <span className={styles.highlightTitle}>{item.title}</span>
                      <span className={styles.highlightDate}>{item.date}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default FootballTv;