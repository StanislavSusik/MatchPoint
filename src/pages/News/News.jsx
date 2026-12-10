import { useState, useEffect, useMemo, useRef } from 'react';
import styles from './News.module.css';
import { getNews } from '../../api';
import { useStandings } from '../../hooks/useStandings';

const months = [
  'Січень',
  'Лютий',
  'Березень',
  'Квітень',
  'Травень',
  'Червень',
  'Липень',
  'Серпень',
  'Вересень',
  'Жовтень',
  'Листопад',
  'Грудень',
];
const monthsGen = [
  'січня',
  'лютого',
  'березня',
  'квітня',
  'травня',
  'червня',
  'липня',
  'серпня',
  'вересня',
  'жовтня',
  'листопада',
  'грудня',
];
const wds = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

const ITEMS_PER_PAGE = 6; // Кількість новин на одній сторінці

const formatDisplayDate = (rawDate) => {
  if (!rawDate) return 'Сьогодні';
  const isoMatch = String(rawDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[3]}.${isoMatch[2]}.${isoMatch[1]}`;
  }
  return rawDate;
};

const matchesSelectedDate = (itemDateStr, selected, today) => {
  if (!selected) return true;

  const text = (itemDateStr || '').toLowerCase().trim();
  const isTodaySelected =
    selected.d === today.getDate() &&
    selected.m === today.getMonth() &&
    selected.y === today.getFullYear();

  if (!text || text.includes('сьогодні')) {
    return isTodaySelected;
  }

  const dd = String(selected.d).padStart(2, '0');
  const mm = String(selected.m + 1).padStart(2, '0');
  const monthWord = monthsGen[selected.m];

  return (
    text.includes(`${selected.y}-${mm}-${dd}`) ||
    text.includes(`${dd}.${mm}.${selected.y}`) ||
    text.includes(`${selected.d}.${mm}.${selected.y}`) ||
    text.includes(`${dd} ${monthWord} ${selected.y}`) ||
    text.includes(`${selected.d} ${monthWord} ${selected.y}`)
  );
};

const readMoreStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  marginTop: '10px',
  color: 'var(--gold, #e8a317)',
  fontSize: '0.9rem',
  fontWeight: 600,
  textDecoration: 'none',
};

export function News() {
  const now = new Date();
  const mainRef = useRef(null);

  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  // null означає показ усіх останніх новин по сторінках (1..10)
  const [selected, setSelected] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const [allNews, setAllNews] = useState([]);
  const [newsLoading, setNewsLoading] = useState(true);

  const { teams, loading: standingsLoading } = useStandings();

  useEffect(() => {
    let isMounted = true;

    const loadNews = () => {
      getNews()
        .then((data) => {
          if (!isMounted) return;
          const formatted = (data || []).map((item) => ({
            id: item.id,
            title: item.title || 'Без заголовка',
            summary: item.summary || item.description || item.text || item.content || '',
            date: formatDisplayDate(item.date),
            category: item.league || item.category || 'Футбол',
            image:
              item.imageUrl ||
              item.image ||
              item.img ||
              'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800',
            url: item.url || item.link || '',
          }));
          setAllNews(formatted);
        })
        .catch((err) => console.error('Помилка завантаження новин:', err))
        .finally(() => {
          if (isMounted) setNewsLoading(false);
        });
    };

    loadNews();

    const interval = setInterval(loadNews, 25 * 60 * 1000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Відфільтровані новини (усі або за конкретним днем із календаря)
  const filteredNews = useMemo(() => {
    if (!selected) return allNews;
    const today = new Date();
    return allNews.filter((item) => matchesSelectedDate(item.date, selected, today));
  }, [allNews, selected]);

  // Розрахунок сторінок та новин для поточної сторінки
  const totalPages = Math.max(1, Math.ceil(filteredNews.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const newsData = useMemo(() => {
    if (filteredNews.length === 0) return null;

    const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
    const pageSlice = filteredNews.slice(startIndex, startIndex + ITEMS_PER_PAGE);

    if (safePage === 1) {
      return {
        hero: pageSlice[0],
        items: pageSlice.slice(1),
      };
    }

    return {
      hero: null,
      items: pageSlice,
    };
  }, [filteredNews, safePage]);

  // Список номерів сторінок (вікно до 10 сторінок, як на скріншоті)
  const visiblePages = useMemo(() => {
    const maxButtons = 10;
    if (totalPages <= maxButtons) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    let start = Math.max(1, safePage - Math.floor(maxButtons / 2));
    let end = start + maxButtons - 1;
    if (end > totalPages) {
      end = totalPages;
      start = Math.max(1, end - maxButtons + 1);
    }
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }, [totalPages, safePage]);

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages || page === safePage) return;
    setCurrentPage(page);
    if (mainRef.current) {
      mainRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const handlePrevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((prev) => prev - 1);
    } else {
      setMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((prev) => prev + 1);
    } else {
      setMonth((prev) => prev + 1);
    }
  };

  const handleSelectDay = (day) => {
    setSelected({ d: day, m: month, y: year });
    setCurrentPage(1);
  };

  const handleSelectToday = () => {
    const t = new Date();
    setYear(t.getFullYear());
    setMonth(t.getMonth());
    setSelected({ d: t.getDate(), m: t.getMonth(), y: t.getFullYear() });
    setCurrentPage(1);
  };

  const handleShowAllNews = () => {
    setSelected(null);
    setCurrentPage(1);
  };

  return (
    <div className={styles.newsContainer}>
      <div className={styles.layout}>
        {/* АПЛ Таблиця */}
        <aside className={styles.card}>
          <h2>Англійська Прем'єр-ліга</h2>
          {standingsLoading ? (
            <div>Завантаження таблиці...</div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Команда</th>
                  <th>І</th>
                  <th>В</th>
                  <th>Н</th>
                  <th>П</th>
                  <th>О</th>
                </tr>
              </thead>
              <tbody>
                {teams.map((t, i) => (
                  <tr
                    key={t.n}
                    className={i < 4 ? styles.cl : i >= teams.length - 3 ? styles.rel : ''}
                  >
                    <td>{i + 1}</td>
                    <td>{t.n}</td>
                    <td>{t.g}</td>
                    <td>{t.w}</td>
                    <td>{t.d}</td>
                    <td>{t.l}</td>
                    <td>{t.p}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className={styles.legend}>
            <span>
              <i style={{ background: 'var(--gold, #e8a317)' }}></i>Ліга чемпіонів
            </span>
            <span>
              <i style={{ background: '#c0392b' }}></i>Виліт
            </span>
          </div>
        </aside>

        {/* Стрічка Новин */}
        <main ref={mainRef}>
          <h1 className={styles.title}>
            Новини українського та світового футболу
            <small>
              {selected
                ? `Новини за ${selected.d} ${monthsGen[selected.m]} ${selected.y}`
                : `Усі останні новини • Сторінка ${safePage} з ${totalPages}`}
            </small>
          </h1>

          {newsLoading ? (
            <div className={styles.empty}>Завантаження новин...</div>
          ) : !newsData ? (
            <div className={styles.empty}>
              На цю дату новин немає. Оберіть іншу дату або натисніть «Всі новини».
            </div>
          ) : (
            <>
              {/* Головна новина (Hero) на першій сторінці */}
              {newsData.hero && (
                <article
                  className={styles.hero}
                  style={{ backgroundImage: `url('${newsData.hero.image}')` }}
                >
                  <div className={styles.txt}>
                    <div className={styles.d}>{newsData.hero.date}</div>
                    <h3>{newsData.hero.title}</h3>
                    <p>{newsData.hero.summary}</p>
                    {newsData.hero.url && newsData.hero.url !== '#' && (
                      <a
                        href={newsData.hero.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={readMoreStyle}
                      >
                        Якщо бажаєте більше — читати оригінальну новину ↗
                      </a>
                    )}
                  </div>
                </article>
              )}

              {/* Список новин поточної сторінки */}
              {newsData.items.map((item) => (
                <div key={item.id} className={styles.item}>
                  <div
                    className={styles.thumb}
                    style={{ backgroundImage: `url('${item.image}')` }}
                  ></div>
                  <div>
                    <div className={styles.meta}>
                      <span>{item.date}</span>
                      <span>{item.category}</span>
                    </div>
                    <h4>{item.title}</h4>
                    <p>{item.summary}</p>
                    {item.url && item.url !== '#' && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={readMoreStyle}
                      >
                        Якщо бажаєте більше — перейти до оригіналу ↗
                      </a>
                    )}
                  </div>
                </div>
              ))}

              {/* Пагінація зі стрілками та номерами сторінок (1..10) */}
              {totalPages > 1 && (
                <nav
                  aria-label="Навігація сторінками новин"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '14px',
                    marginTop: '32px',
                    paddingBottom: '12px',
                    userSelect: 'none',
                  }}
                >
                  {/* Ліва кнопка-стрілка */}
                  <button
                    type="button"
                    onClick={() => handlePageChange(safePage - 1)}
                    disabled={safePage === 1}
                    aria-label="Попередня сторінка"
                    style={{
                      width: '36px',
                      height: '36px',
                      border: 'none',
                      borderRadius: '4px',
                      background:
                        safePage === 1 ? 'rgba(140, 140, 140, 0.35)' : 'var(--gold, #e8a317)',
                      color: safePage === 1 ? 'rgba(255,255,255,0.6)' : '#111',
                      fontSize: '18px',
                      fontWeight: 700,
                      cursor: safePage === 1 ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: '0.2s',
                    }}
                  >
                    ‹
                  </button>

                  {/* Номери сторінок із підкресленням та покажчиком активної сторінки */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      borderBottom: '2px solid rgba(150, 150, 150, 0.35)',
                    }}
                  >
                    {visiblePages.map((pageNum) => {
                      const isActive = pageNum === safePage;
                      return (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => handlePageChange(pageNum)}
                          style={{
                            position: 'relative',
                            minWidth: '34px',
                            height: '36px',
                            padding: '0 8px',
                            background: 'transparent',
                            border: 'none',
                            borderBottom: isActive
                              ? '3px solid var(--gold, #e8a317)'
                              : '3px solid transparent',
                            marginBottom: '-2px',
                            color: isActive ? 'var(--gold, #e8a317)' : 'inherit',
                            opacity: isActive ? 1 : 0.65,
                            fontWeight: isActive ? 700 : 400,
                            fontSize: '15px',
                            cursor: 'pointer',
                            transition: '0.2s',
                          }}
                        >
                          {pageNum}
                          {isActive && (
                            <span
                              style={{
                                position: 'absolute',
                                left: '50%',
                                bottom: '-12px',
                                transform: 'translateX(-50%)',
                                width: '0',
                                height: '0',
                                borderLeft: '5px solid transparent',
                                borderRight: '5px solid transparent',
                                borderBottom: '6px solid var(--gold, #e8a317)',
                              }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Права кнопка-стрілка */}
                  <button
                    type="button"
                    onClick={() => handlePageChange(safePage + 1)}
                    disabled={safePage === totalPages}
                    aria-label="Наступна сторінка"
                    style={{
                      width: '36px',
                      height: '36px',
                      border: 'none',
                      borderRadius: '4px',
                      background:
                        safePage === totalPages
                          ? 'rgba(140, 140, 140, 0.35)'
                          : 'var(--gold, #e8a317)',
                      color: safePage === totalPages ? 'rgba(255,255,255,0.6)' : '#111',
                      fontSize: '18px',
                      fontWeight: 700,
                      cursor: safePage === totalPages ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: '0.2s',
                    }}
                  >
                    ›
                  </button>
                </nav>
              )}
            </>
          )}
        </main>

        {/* Календар */}
        <aside className={styles.card}>
          <div className={styles.calHead}>
            <h2>
              {months[month]} {year}
            </h2>
            <div>
              <button type="button" onClick={handlePrevMonth}>
                ‹
              </button>
              <button type="button" onClick={handleNextMonth}>
                ›
              </button>
            </div>
          </div>
          <div className={styles.grid}>
            {wds.map((d) => (
              <div key={d} className={styles.wd}>
                {d}
              </div>
            ))}

            {Array.from({ length: offset }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const d = i + 1;
              const isToday =
                d === now.getDate() && month === now.getMonth() && year === now.getFullYear();
              const isSel =
                selected && selected.d === d && selected.m === month && selected.y === year;

              return (
                <button
                  key={d}
                  type="button"
                  className={`${styles.day} ${isToday ? styles.today : ''} ${
                    isSel ? styles.sel : ''
                  }`}
                  onClick={() => handleSelectDay(d)}
                >
                  {d}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
            <button
              className={styles.todayBtn}
              type="button"
              onClick={handleSelectToday}
              style={{ flex: 1, marginTop: 0 }}
            >
              Сьогодні
            </button>
            <button
              className={styles.todayBtn}
              type="button"
              onClick={handleShowAllNews}
              style={{ flex: 1, marginTop: 0 }}
            >
              Всі новини
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
