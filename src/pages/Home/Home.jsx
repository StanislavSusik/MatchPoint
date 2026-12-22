import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { getNews } from '../../api';
import styles from './Home.module.css';

const HOME_REFRESH_MS = 25 * 60 * 1000;

const CATEGORIES = [
  {
    id: 'ukraina',
    label: 'Україна',
    keywords: [
      'україн',
      'упл',
      'динамо',
      'шахтар',
      'полісся',
      'кривбас',
      'карпати',
      'ребров',
      'довбик',
      'мудрик',
      'зінченко',
      'судаков',
      'циганков',
      'лунін',
      'трубін',
      'верес',
      'рух',
      'олександрія',
      'колос',
      'чорноморець',
      'оболонь',
      'лнз',
      'лівий берег',
      'буковина',
      'минай',
    ],
  },
  {
    id: 'anglia',
    label: 'Англія',
    keywords: [
      'англі',
      'апл',
      "прем'єр-ліг",
      'арсенал',
      'ліверпуль',
      'манчестер',
      'челсі',
      'тоттенгем',
      'ньюкасл',
      'астон вілла',
      'брайтон',
      'вест гем',
      'борнмут',
      'евертон',
      'забарний',
      'миколенко',
      'ярмолюк',
    ],
  },
  {
    id: 'ispania',
    label: 'Іспанія',
    keywords: [
      'іспан',
      'ла ліг',
      'реал',
      'барселон',
      'атлетіко',
      'жирона',
      'севілья',
      'валенсія',
      'бетіс',
      'вільярреал',
      'атлетік',
      'сосьєдад',
      'ямаль',
      'вінісіус',
      'анчелотті',
      'флік',
    ],
  },
  {
    id: 'italia',
    label: 'Італія',
    keywords: [
      'італ',
      'серія а',
      'серії а',
      'інтер',
      'мілан',
      'ювентус',
      'наполі',
      'рома',
      'лаціо',
      'аталанта',
      'фіорентина',
      'болонья',
      'дженоа',
      'маліновський',
    ],
  },
  {
    id: 'nimechina',
    label: 'Німеччина',
    keywords: [
      'німеччин',
      'бундесліг',
      'баварі',
      'боруссі',
      'баєр',
      'лейпциг',
      'штутгарт',
      'айнтрахт',
      'кейн',
    ],
  },
  {
    id: 'franchia',
    label: 'Франція',
    keywords: [
      'франці',
      'ліга 1',
      'ліги 1',
      'псж',
      'монако',
      'марсель',
      'ліон',
      'лілль',
      'дембеле',
    ],
  },
  {
    id: 'niderland',
    label: 'Нідерланди',
    keywords: ['нідерланд', 'голланд', 'ередивізі', 'аякс', 'псв', 'феєнорд', 'твенте', 'куман'],
  },
  {
    id: 'ligacempion',
    label: 'Ліга чемпіонів',
    keywords: ['ліга чемпіонів', 'ліги чемпіонів', 'лізі чемпіонів', 'лч'],
  },
  {
    id: 'ligaevropa',
    label: 'Ліга Європи',
    keywords: ['ліга європи', 'ліги європи', 'лізі європи', 'лє'],
  },
  {
    id: 'ligaconferenc',
    label: 'Ліга конференцій',
    keywords: ['ліга конференцій', 'ліги конференцій', 'лізі конференцій', 'лк'],
  },
  {
    id: 'footzal',
    label: 'Футзал',
    keywords: ['футзал', 'екстра-ліг', 'міні-футбол'],
  },
];

const CLUB_FILTERS = [
  { title: 'Полісся Ж.', img: '/foto/polissaa-removebg-preview.png', keyword: 'полісся' },
  { title: 'Шахтар Д.', img: '/foto/shaxtar.png', keyword: 'шахтар' },
  {
    title: 'Карпати Л.',
    img: '/foto/Емблема_ФК_Карпати_Львів-removebg-preview.png',
    keyword: 'карпати',
  },
  { title: 'Динамо К.', img: '/foto/dinamo.png', keyword: 'динамо' },
  { title: 'Харків', img: '/foto/харків.png', keyword: 'харків' },
  { title: 'Епіцентр', img: '/foto/FC_Epicentr_logo_2025.png', keyword: 'епіцентр' },
  { title: 'ЛНЗ Черкаси', img: '/foto/lnz.png', keyword: 'лнз' },
  { title: 'Зоря', img: '/foto/FC_Zorya_Luhansk_logo.svg.png', keyword: 'зоря' },
  { title: 'Лівий берег', img: '/foto/Емблема_ФК_Лівий_берег.png', keyword: 'лівий берег' },
  { title: 'Буковина', img: '/foto/FC_Bukovyna_(2020).svg.png', keyword: 'буковина' },
  { title: 'Верес', img: '/foto/Емблема_РНК_Верес_2020.png', keyword: 'верес' },
  { title: 'Чорноморець', img: '/foto/chornomorec.png', keyword: 'чорноморець' },
  { title: 'Колос', img: '/foto/FCKolos2018.svg.png', keyword: 'колос' },
  { title: 'Кривбас', img: '/foto/qrivbas.png', keyword: 'кривбас' },
  { title: 'Оболонь', img: '/foto/FC_Obolon_Kyiv_logo_2020.png', keyword: 'оболонь' },
  { title: 'Кудрівка', img: '/foto/FC_Kudrivka_logo.png', keyword: 'кудрівка' },
  { title: 'Минай', img: '/foto/minai.png', keyword: 'минай' },
  { title: 'Вікторія', img: '/foto/FC_Viktoriya_Sumy_logo.png', keyword: 'вікторія' },
  { title: 'Куликів-Білка', img: '/foto/bilka.png', keyword: 'куликів' },
];

const DEFAULT_VIDEO = {
  youtubeId: 'S0Q4gqBUs7c',
  date: 'Сьогодні',
  title: 'Найкращі голи та вирішальні моменти футбольних матчів тижня',
};

const isUkrainianText = (text = '') =>
  Boolean(text) && !/[ыэъёЫЭЪЁ]/.test(text) && /[а-яіїєґА-ЯІЇЄҐ]/.test(text);

const formatDisplayDate = (rawDate) => {
  if (!rawDate) return 'Сьогодні';
  const isoMatch = String(rawDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[3]}.${isoMatch[2]}.${isoMatch[1]}`;
  return rawDate;
};

const formatTimeOnly = (timestamp, index) => {
  if (!timestamp) {
    const d = new Date(Date.now() - index * 18 * 60 * 1000);
    return d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
  }
  return new Date(timestamp).toLocaleTimeString('uk-UA', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

async function fetchFutsalExtras() {
  try {
    const rssUrl = encodeURIComponent('https://sport.ua/uk/rss/futsal');
    const res = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${rssUrl}`);
    if (!res.ok) return [];
    const data = await res.json();
    if (data.status !== 'ok' || !Array.isArray(data.items)) return [];

    return data.items
      .filter((item) => isUkrainianText(item.title))
      .slice(0, 10)
      .map((item, idx) => {
        const cleanDesc = (item.description || '')
          .replace(/<[^>]*>?/gm, '')
          .replace(/\s+/g, ' ')
          .trim();
        const safeDesc = isUkrainianText(cleanDesc) ? cleanDesc : '';

        return {
          id: item.guid || `futsal-${idx}`,
          title: item.title.trim(),
          text: safeDesc.length > 180 ? `${safeDesc.slice(0, 180)}...` : safeDesc,
          image:
            item.enclosure?.link ||
            item.thumbnail ||
            'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=900&q=80',
          date: item.pubDate ? item.pubDate.slice(0, 10) : 'Сьогодні',
          timestamp: item.pubDate ? new Date(item.pubDate).getTime() : Date.now() - idx,
          url: item.link,
          tag: 'футзал',
        };
      });
  } catch {
    return [];
  }
}

export function Home() {
  const [selectedCategory, setSelectedCategory] = useState('ukraina');
  const [clubKeyword, setClubKeyword] = useState('');
  const [allNews, setAllNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [featuredVideo, setFeaturedVideo] = useState(DEFAULT_VIDEO);

  useEffect(() => {
    let isMounted = true;

    async function loadHomeData() {
      try {
        const [mainNews, futsalNews] = await Promise.all([getNews(), fetchFutsalExtras()]);

        if (!isMounted) return;

        const combined = [...(mainNews || []), ...futsalNews];
        const unique = [];
        const seen = new Set();

        for (const item of combined) {
          const title = (item.title || '').trim();
          const key = title.toLowerCase();
          if (title && isUkrainianText(title) && !seen.has(key)) {
            seen.add(key);
            unique.push(item);
          }
        }

        setAllNews(unique);
      } catch (err) {
        console.error('Помилка оновлення новин на головній:', err);
      } finally {
        if (isMounted) setLoading(false);
      }

      try {
        const mediaSnap = await getDoc(doc(db, 'MediaCache', 'football-media-uk-v2'));
        if (isMounted && mediaSnap.exists()) {
          const videos = mediaSnap.data()?.videos;
          if (Array.isArray(videos) && videos.length > 0) {
            const firstVideo = videos[0];
            setFeaturedVideo({
              ...firstVideo,
              title: isUkrainianText(firstVideo.title) ? firstVideo.title : DEFAULT_VIDEO.title,
            });
          }
        }
      } catch {
        // Залишаємо стандартне відео
      }
    }

    loadHomeData();

    const interval = setInterval(loadHomeData, HOME_REFRESH_MS);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const currentNews = useMemo(() => {
    if (allNews.length === 0) return [];

    if (clubKeyword) {
      const clubMatches = allNews.filter((item) => {
        const haystack =
          `${item.title || ''} ${item.text || ''} ${item.description || ''}`.toLowerCase();
        return haystack.includes(clubKeyword.toLowerCase());
      });
      if (clubMatches.length > 0) {
        const rest = allNews.filter((item) => !clubMatches.includes(item));
        return [...clubMatches, ...rest.slice(0, Math.max(0, 7 - clubMatches.length))];
      }
    }

    const activeCat = CATEGORIES.find((c) => c.id === selectedCategory) || CATEGORIES[0];

    const matched = allNews.filter((item) => {
      const haystack =
        `${item.title || ''} ${item.text || ''} ${item.description || ''} ${item.tag || ''}`.toLowerCase();
      return activeCat.keywords.some((kw) => haystack.includes(kw));
    });

    if (matched.length >= 7) {
      return matched;
    }

    const rest = allNews.filter((item) => !matched.includes(item));
    return [...matched, ...rest.slice(0, 7 - matched.length)];
  }, [allNews, selectedCategory, clubKeyword]);

  const topicCounts = useMemo(() => {
    const countByKeys = (keys) =>
      allNews.filter((item) => {
        const text = `${item.title || ''} ${item.text || ''}`.toLowerCase();
        return keys.some((k) => text.includes(k));
      }).length;

    return {
      ukraine: countByKeys(CATEGORIES[0].keywords),
      eurocups: countByKeys([
        ...CATEGORIES[7].keywords,
        ...CATEGORIES[8].keywords,
        ...CATEGORIES[9].keywords,
      ]),
      topLeagues: countByKeys([
        ...CATEGORIES[1].keywords,
        ...CATEGORIES[2].keywords,
        ...CATEGORIES[3].keywords,
      ]),
    };
  }, [allNews]);

  const heroArticle = currentNews[0];
  const dailyHeadlines = currentNews.slice(1, 4);
  const moreReading = currentNews.slice(4, 7);

  const handleCategoryClick = (e, categoryId) => {
    e.preventDefault();
    setClubKeyword('');
    setSelectedCategory(categoryId);
  };

  const handleClubClick = (e, club) => {
    e.preventDefault();
    setSelectedCategory('ukraina');
    setClubKeyword(club.keyword);
  };

  return (
    <div className={styles.homeContainer}>
      <div className={styles.teams}>
        <div className={styles.teamsIn}>
          {CLUB_FILTERS.map((club) => (
            <a
              key={club.title}
              className={styles.team}
              href={`#${club.keyword}`}
              title={`Новини: ${club.title}`}
              onClick={(e) => handleClubClick(e, club)}
            >
              <img src={club.img} alt={club.title} />
            </a>
          ))}
        </div>
      </div>

      <main>
        <div className={styles.page}>
          <aside className={styles.card}>
            <h2>Прогнози</h2>
            <ul className={styles.menu}>
              {CATEGORIES.map((cat) => {
                const isActive = !clubKeyword && selectedCategory === cat.id;
                return (
                  <li key={cat.id}>
                    <a
                      href={`#${cat.id}`}
                      aria-current={isActive ? 'true' : undefined}
                      onClick={(e) => handleCategoryClick(e, cat.id)}
                    >
                      {cat.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </aside>

          <div className={`${styles.col} ${styles.center}`}>
            <section className={styles.hero}>
              {heroArticle ? (
                <a
                  href={heroArticle.url || '#'}
                  target={heroArticle.url ? '_blank' : undefined}
                  rel={heroArticle.url ? 'noopener noreferrer' : undefined}
                  className={styles.big}
                  style={{
                    textDecoration: 'none',
                    backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.05) 20%, rgba(0,0,0,0.82) 100%), url('${
                      heroArticle.image || heroArticle.img || '/foto/123.jpg'
                    }')`,
                  }}
                >
                  <span className={styles.meta}>{formatDisplayDate(heroArticle.date)}</span>
                  <h1>{heroArticle.title}</h1>
                  <p>
                    {heroArticle.text ||
                      heroArticle.description ||
                      'Натисніть, щоб прочитати повний матеріал на сайті першоджерела.'}
                  </p>
                </a>
              ) : (
                <div
                  className={styles.big}
                  style={{
                    backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0) 20%, rgba(0,0,0,0.75) 100%), url('/foto/123.jpg')`,
                  }}
                >
                  <span className={styles.meta}>Оновлення</span>
                  <h1>
                    {loading
                      ? 'Завантаження актуальних футбольних новин...'
                      : 'Свіжі новини та прогнози'}
                  </h1>
                  <p>Дані оновлюються автоматично кожні 25 хвилин.</p>
                </div>
              )}

              <div className={styles.card}>
                <h2>Головне за добу</h2>
                {loading && dailyHeadlines.length === 0 ? (
                  <p className={styles.meta}>Оновлення стрічки...</p>
                ) : (
                  <ul className={styles.feed}>
                    {dailyHeadlines.map((item, idx) => (
                      <li key={item.id || idx}>
                        <span className={styles.meta}>{formatTimeOnly(item.timestamp, idx)}</span>
                        <a
                          href={item.url || '#'}
                          target={item.url ? '_blank' : undefined}
                          rel={item.url ? 'noopener noreferrer' : undefined}
                        >
                          {item.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            <section className={styles.card}>
              <span className={styles.tag}>Інше, Чтиво</span>
              {loading && moreReading.length === 0 ? (
                <p className={styles.meta}>Завантаження матеріалів...</p>
              ) : (
                <ul className={styles.list}>
                  {moreReading.map((item, idx) => (
                    <li key={item.id || idx}>
                      <a
                        href={item.url || '#'}
                        target={item.url ? '_blank' : undefined}
                        rel={item.url ? 'noopener noreferrer' : undefined}
                      >
                        {item.title}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className={styles.col}>
            <aside className={styles.card}>
              <h2>Актуальні сюжети</h2>
              <a
                className={styles.topic}
                href="#ukraina"
                onClick={(e) => handleCategoryClick(e, 'ukraina')}
              >
                <span className={styles.dot}></span>
                <span>
                  <b>Український футбол</b>{' '}
                  <span className={styles.meta}>{topicCounts.ukraine} новин</span>
                </span>
              </a>
              <a
                className={styles.topic}
                href="#ligacempion"
                onClick={(e) => handleCategoryClick(e, 'ligacempion')}
              >
                <span className={styles.dot}></span>
                <span>
                  <b>Ліга чемпіонів та єврокубки</b>{' '}
                  <span className={styles.meta}>{topicCounts.eurocups} новин</span>
                </span>
              </a>
              <a
                className={styles.topic}
                href="#anglia"
                onClick={(e) => handleCategoryClick(e, 'anglia')}
              >
                <span className={styles.dot}></span>
                <span>
                  <b>Топ-чемпіонати Європи</b>{' '}
                  <span className={styles.meta}>{topicCounts.topLeagues} новин</span>
                </span>
              </a>
            </aside>

            <aside className={styles.card}>
              <h2>Відео</h2>
              <Link to="/media" className={styles.thumb} aria-label="Дивитися відео">
                <img
                  src={`https://img.youtube.com/vi/${featuredVideo.youtubeId}/hqdefault.jpg`}
                  alt={featuredVideo.title}
                />
                <span className={styles.play}></span>
              </Link>
              <span className={styles.meta}>{featuredVideo.date}</span>
              <Link to="/media" className={styles.videoTitle}>
                {featuredVideo.title}
              </Link>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
