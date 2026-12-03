import React, { useState, useEffect, useMemo } from 'react';
import styles from './News.module.css';
import { getNews } from '../../api';
import { useStandings } from '../../hooks/useStandings';

const months = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];
const monthsGen = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
const wds = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

// Перевірка, чи збігається дата новини з вибраним днем у календарі
const matchesSelectedDate = (itemDateStr, selected, today) => {
  if (!selected) return true;

  const text = (itemDateStr || '').toLowerCase().trim();
  const isTodaySelected =
    selected.d === today.getDate() &&
    selected.m === today.getMonth() &&
    selected.y === today.getFullYear();

  // Якщо в базі не вказано дату або написано "Сьогодні" — показуємо тільки за сьогоднішній день
  if (!text || text.includes('сьогодні')) {
    return isTodaySelected;
  }

  const dd = String(selected.d).padStart(2, '0');
  const mm = String(selected.m + 1).padStart(2, '0');
  const monthWord = monthsGen[selected.m]; // наприклад, "грудня"

  return (
    text.includes(`${dd}.${mm}.${selected.y}`) ||
    text.includes(`${selected.d}.${mm}.${selected.y}`) ||
    text.includes(`${dd} ${monthWord} ${selected.y}`) ||
    text.includes(`${selected.d} ${monthWord} ${selected.y}`)
  );
};

export function News() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selected, setSelected] = useState({
    d: now.getDate(),
    m: now.getMonth(),
    y: now.getFullYear(),
  });

  // Зберігаємо всі новини з Firebase
  const [allNews, setAllNews] = useState([]);
  const [newsLoading, setNewsLoading] = useState(true);

  const { teams, loading: standingsLoading } = useStandings();

  useEffect(() => {
    setNewsLoading(true);
    getNews()
      .then((data) => {
        const formatted = (data || []).map((item) => ({
          id: item.id,
          title: item.title || 'Без заголовка',
          summary: item.summary || item.content || '',
          date: item.date || 'Сьогодні',
          category: item.league || item.category || 'Футбол',
          image:
            item.imageUrl ||
            item.image ||
            'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800',
        }));
        setAllNews(formatted);
      })
      .catch((err) => console.error('Помилка завантаження новин із Firebase:', err))
      .finally(() => setNewsLoading(false));
  }, []);

  // Фільтруємо новини щоразу, коли змінюється вибрана дата в календарі
  const newsData = useMemo(() => {
    const filtered = allNews.filter((item) =>
      matchesSelectedDate(item.date, selected, new Date())
    );

    if (filtered.length === 0) return null;

    return {
      hero: filtered[0],
      items: filtered.slice(1),
    };
  }, [allNews, selected]);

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
  };

  const handleResetToday = () => {
    const tYear = now.getFullYear();
    const tMonth = now.getMonth();
    const tDay = now.getDate();
    setYear(tYear);
    setMonth(tMonth);
    setSelected({ d: tDay, m: tMonth, y: tYear });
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
                    className={
                      i < 4 ? styles.cl : i >= teams.length - 3 ? styles.rel : ''
                    }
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
        <main>
          <h1 className={styles.title}>
            Новини українського та світового футболу
            <small>
              {selected
                ? `Новини за ${selected.d} ${monthsGen[selected.m]} ${selected.y}`
                : 'Сьогодні'}
            </small>
          </h1>

          {newsLoading ? (
            <div className={styles.empty}>Завантаження новин...</div>
          ) : !newsData ? (
            <div className={styles.empty}>
              На цю дату новин немає. Оберіть іншу дату в календарі.
            </div>
          ) : (
            <>
              {/* Головна новина (Hero) */}
              {newsData.hero && (
                <article
                  className={styles.hero}
                  style={{ backgroundImage: `url('${newsData.hero.image}')` }}
                >
                  <div className={styles.txt}>
                    <div className={styles.d}>{newsData.hero.date}</div>
                    <h3>{newsData.hero.title}</h3>
                    <p>{newsData.hero.summary}</p>
                  </div>
                </article>
              )}

              {/* Список новин */}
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
                  </div>
                </div>
              ))}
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
              <button type="button" onClick={handlePrevMonth}>‹</button>
              <button type="button" onClick={handleNextMonth}>›</button>
            </div>
          </div>
          <div className={styles.grid}>
            {wds.map((d) => (
              <div key={d} className={styles.wd}>{d}</div>
            ))}

            {Array.from({ length: offset }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const d = i + 1;
              const isToday =
                d === now.getDate() &&
                month === now.getMonth() &&
                year === now.getFullYear();
              const isSel =
                selected &&
                selected.d === d &&
                selected.m === month &&
                selected.y === year;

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
          <button
            className={styles.todayBtn}
            type="button"
            onClick={handleResetToday}
          >
            Сьогодні
          </button>
        </aside>
      </div>
    </div>
  );
}