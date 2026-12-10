import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, addDoc, deleteDoc, updateDoc, doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../../firebase';
import { getNews } from '../../api';
import styles from './Obgovorenna.module.css';

const TOPICS_REFRESH_MS = 25 * 60 * 1000;

const FALLBACK_TOPICS = [
  {
    id: 'fallback-ukraine-wc',
    category: 'ЗБІРНА УКРАЇНИ',
    date: 'Сьогодні',
    author: 'MatchPoint',
    title: 'Підготовка збірної України до вирішальних матчів: кого варто викликати в основу?',
    description:
      'Обговорюємо поточну форму гравців національної команди, конкуренцію в центрі поля та оптимальний склад на найближчі поєдинки.',
    url: '',
  },
];

const formatTopicDate = (rawDate) => {
  if (!rawDate) return 'Сьогодні';
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return rawDate;
  return parsed.toLocaleDateString('uk-UA', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
};

const getSourceName = (url = '') => {
  if (url.includes('football24.ua')) return 'Football24';
  if (url.includes('sport.ua')) return 'Sport.ua';
  if (url.includes('champion.com.ua')) return 'Champion.com.ua';
  if (url.includes('ua-football.com')) return 'UA-Football';
  return 'MatchPoint';
};

const formatCommentTime = (timestamp) => {
  if (!timestamp) return 'Щойно';
  const date = new Date(timestamp);
  return date.toLocaleString('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export function Obgovorenna() {
  const [user, setUser] = useState(null);
  const [topics, setTopics] = useState([]);
  const [topicsLoading, setTopicsLoading] = useState(true);
  const [activeTopicId, setActiveTopicId] = useState('');
  const [allComments, setAllComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sortBy, setSortBy] = useState('newest');
  const [error, setError] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadNewsTopics() {
      try {
        const newsList = await getNews();
        if (!isMounted) return;

        const mapped = (newsList || []).slice(0, 6).map((item, idx) => ({
          id: item.url || item.id || `news-topic-${idx}`,
          category: (item.category || 'ФУТБОЛ').toUpperCase(),
          date: formatTopicDate(item.date),
          author: getSourceName(item.url),
          title: item.title,
          description:
            item.text ||
            item.description ||
            'Що думаєте про цю подію? Залишайте свою думку в коментарях нижче.',
          url: item.url || '',
        }));

        const finalTopics = mapped.length > 0 ? mapped : FALLBACK_TOPICS;
        setTopics(finalTopics);
        setActiveTopicId((prev) =>
          finalTopics.some((t) => t.id === prev) ? prev : finalTopics[0].id,
        );
      } catch (err) {
        console.error('Помилка завантаження новин для обговорення:', err);
        if (isMounted) {
          setTopics(FALLBACK_TOPICS);
          setActiveTopicId((prev) => prev || FALLBACK_TOPICS[0].id);
        }
      } finally {
        if (isMounted) setTopicsLoading(false);
      }
    }

    loadNewsTopics();
    const interval = setInterval(loadNewsTopics, TOPICS_REFRESH_MS);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'Comments'),
      (snapshot) => {
        const loaded = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        setAllComments(loaded);
        setCommentsLoading(false);
      },
      (err) => {
        console.error('Помилка завантаження коментарів:', err);
        setCommentsLoading(false);
      },
    );

    return () => unsubscribe();
  }, []);

  const activeTopic = topics.find((t) => t.id === activeTopicId) || topics[0] || FALLBACK_TOPICS[0];
  const topicComments = allComments.filter((c) => c.topicId === activeTopic.id);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!user) return;

    const trimmed = commentText.trim();
    if (!trimmed) {
      setError('Введіть текст повідомлення перед відправкою.');
      return;
    }

    try {
      setSubmitting(true);
      await addDoc(collection(db, 'Comments'), {
        topicId: activeTopic.id,
        uid: user.uid,
        author: user.displayName || user.email,
        role: 'Учасник клубу',
        text: trimmed,
        likes: 0,
        likedBy: [],
        createdAt: Date.now(),
      });

      setCommentText('');
      setError('');
    } catch (err) {
      console.error('Помилка збереження коментаря:', err);
      setError('Не вдалося зберегти коментар. Спробуйте ще раз.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLike = async (comment) => {
    if (!user) return;

    const likedBy = Array.isArray(comment.likedBy) ? comment.likedBy : [];
    const alreadyLiked = likedBy.includes(user.uid);
    const updatedLikedBy = alreadyLiked
      ? likedBy.filter((id) => id !== user.uid)
      : [...likedBy, user.uid];

    try {
      await updateDoc(doc(db, 'Comments', comment.id), {
        likedBy: updatedLikedBy,
        likes: updatedLikedBy.length,
      });
    } catch (err) {
      console.error('Помилка оновлення лайку:', err);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await deleteDoc(doc(db, 'Comments', commentId));
    } catch (err) {
      console.error('Помилка видалення коментаря:', err);
    }
  };

  const sortedComments = [...topicComments].sort((a, b) => {
    if (sortBy === 'popular') return (b.likes || 0) - (a.likes || 0);
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.pageHeader}>
          <h1>Обговорення футбольних новин</h1>
          <p>Актуальні новини дня для обговорення та обміну думками з іншими вболівальниками</p>
        </header>

        <div className={styles.layout}>
          <main className={styles.mainCol}>
            <article className={styles.topicCard}>
              {topicsLoading ? (
                <p className={styles.topicDesc}>Завантаження актуальної новини...</p>
              ) : (
                <>
                  <div className={styles.topicMeta}>
                    <span className={styles.badge}>{activeTopic.category}</span>
                    <span>{activeTopic.date}</span>
                    <span>• Джерело: {activeTopic.author}</span>
                  </div>

                  <h2 className={styles.topicTitle}>{activeTopic.title}</h2>
                  <p className={styles.topicDesc}>{activeTopic.description}</p>

                  {activeTopic.url && (
                    <a
                      href={activeTopic.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-block',
                        marginTop: '12px',
                        color: 'var(--gold, #e8a317)',
                        fontWeight: 600,
                        fontSize: '0.92rem',
                        textDecoration: 'none',
                      }}
                    >
                      Читати повну новину на сайті першоджерела ↗
                    </a>
                  )}
                </>
              )}
            </article>

            <section className={styles.formCard}>
              {user ? (
                <>
                  <div className={styles.formTop}>
                    <h3>Залишити коментар</h3>
                    <span className={styles.userBadge}>
                      Ви увійшли як: <b>{user.displayName || user.email}</b>
                    </span>
                  </div>

                  <form onSubmit={handleAddComment}>
                    <textarea
                      className={styles.textarea}
                      rows="3"
                      placeholder="Напишіть вашу думку щодо цієї новини..."
                      value={commentText}
                      onChange={(e) => {
                        setCommentText(e.target.value);
                        if (error) setError('');
                      }}
                    />
                    {error && <div className={styles.errorMsg}>{error}</div>}

                    <div className={styles.formActions}>
                      <span className={styles.charCount}>{commentText.length} / 500</span>
                      <button
                        type="submit"
                        className={styles.submitBtn}
                        disabled={submitting || commentText.length > 500}
                      >
                        {submitting ? 'Збереження...' : 'Опублікувати'}
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                <div className={styles.authGate}>
                  <div>
                    <h3>Долучайтеся до обговорення</h3>
                    <p>Писати коментарі можуть лише зареєстровані користувачі сайту MatchPoint.</p>
                  </div>
                  <div className={styles.authGateBtns}>
                    <Link to="/login" className={styles.loginBtn}>
                      Увійти
                    </Link>
                    <Link to="/register" className={styles.regBtn}>
                      Реєстрація
                    </Link>
                  </div>
                </div>
              )}
            </section>

            <section className={styles.commentsSection}>
              <div className={styles.commentsHeader}>
                <h3>Коментарі ({topicComments.length})</h3>
                <div className={styles.sortBtns}>
                  <button
                    type="button"
                    className={sortBy === 'newest' ? styles.activeSort : ''}
                    onClick={() => setSortBy('newest')}
                  >
                    Найновіші
                  </button>
                  <button
                    type="button"
                    className={sortBy === 'popular' ? styles.activeSort : ''}
                    onClick={() => setSortBy('popular')}
                  >
                    Популярні
                  </button>
                </div>
              </div>

              {commentsLoading ? (
                <div className={styles.emptyComments}>Завантаження коментарів...</div>
              ) : sortedComments.length === 0 ? (
                <div className={styles.emptyComments}>
                  Поки що немає коментарів. Будьте першим, хто висловить думку!
                </div>
              ) : (
                <div className={styles.commentList}>
                  {sortedComments.map((comment) => {
                    const isOwn = user && comment.uid === user.uid;
                    const isLiked =
                      user && Array.isArray(comment.likedBy) && comment.likedBy.includes(user.uid);

                    return (
                      <div key={comment.id} className={styles.commentCard}>
                        <div className={styles.avatar}>
                          {(comment.author || 'U').charAt(0).toUpperCase()}
                        </div>

                        <div className={styles.commentBody}>
                          <div className={styles.commentHead}>
                            <div>
                              <strong className={styles.commentAuthor}>{comment.author}</strong>
                              <span className={styles.commentRole}>
                                {comment.role || 'Учасник клубу'}
                              </span>
                            </div>
                            <span className={styles.commentTime}>
                              {formatCommentTime(comment.createdAt)}
                            </span>
                          </div>

                          <p className={styles.commentText}>{comment.text}</p>

                          <div className={styles.commentFooter}>
                            <button
                              type="button"
                              disabled={!user}
                              title={!user ? 'Увійдіть, щоб оцінити коментар' : ''}
                              className={`${styles.likeBtn} ${isLiked ? styles.liked : ''}`}
                              onClick={() => handleToggleLike(comment)}
                            >
                              ▲ Підтримую ({comment.likes || 0})
                            </button>

                            {isOwn && (
                              <button
                                type="button"
                                className={styles.deleteBtn}
                                onClick={() => handleDeleteComment(comment.id)}
                              >
                                Видалити
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </main>

          <aside className={styles.sideCol}>
            <div className={styles.sideCard}>
              <h3>Актуальні новини</h3>
              <div className={styles.topicList}>
                {topics.map((topic) => {
                  const isActive = topic.id === activeTopic.id;
                  const count = allComments.filter((c) => c.topicId === topic.id).length;

                  return (
                    <button
                      key={topic.id}
                      type="button"
                      className={`${styles.topicSwitchBtn} ${isActive ? styles.activeTopic : ''}`}
                      onClick={() => {
                        setActiveTopicId(topic.id);
                        setError('');
                      }}
                    >
                      <span className={styles.switchCat}>{topic.category}</span>
                      <span className={styles.switchTitle}>{topic.title}</span>
                      <span className={styles.switchCount}>💬 {count} коментарів</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={styles.sideCard}>
              <h3>Правила спільноти</h3>
              <ul className={styles.rulesList}>
                <li>Залишати коментарі можуть лише зареєстровані учасники.</li>
                <li>Поважайте думку інших вболівальників.</li>
                <li>Заборонено спам, образи та нецензурну лексику.</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default Obgovorenna;
