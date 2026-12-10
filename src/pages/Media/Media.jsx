import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  addDoc,
  deleteDoc,
  updateDoc,
  doc,
  getDoc,
  setDoc,
  onSnapshot,
} from 'firebase/firestore';
import { auth, db } from '../../firebase';
import styles from './Media.module.css';

const MEDIA_CACHE_TTL_MS = 25 * 60 * 1000; // Оновлення кожні 25 хвилин

// Канали різних країн із дозволеним вбудовуванням
const COUNTRY_FEEDS = [
  {
    url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCBJeMCIe2PGkv1f13gZ5h2w',
    country: 'ІТАЛІЯ',
    category: 'ІТАЛІЯ • ФУТБОЛ',
  },
  {
    url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UC6UL29nnLNe4jfxf3DugK1w',
    country: 'НІМЕЧЧИНА',
    category: 'НІМЕЧЧИНА • ФУТБОЛ',
  },
  {
    url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCSZbXT5TLLW_i-5W8FZpFsg',
    country: 'США',
    category: 'США • ФУТБОЛ',
  },
  {
    url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UC14UlmYlSNiQCBe9Eookf_A',
    country: 'ІСПАНІЯ',
    category: 'ІСПАНІЯ • ФУТБОЛ',
  },
  {
    url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCpryVRk_VDudG8SHXgWcG0w',
    country: 'АНГЛІЯ',
    category: 'АНГЛІЯ • ФУТБОЛ',
  },
];

// Резервні відео з різних країн українською мовою
const FALLBACK_VIDEOS = [
  {
    id: 'video-1',
    youtubeId: '3XviR7esUvo',
    category: 'БРАЗИЛІЯ • ФУТБОЛ',
    duration: '04:12',
    date: '09 грудня 2026',
    title: 'Яскравий футбольний поєдинок: техніка, фінти та видовищні удари',
    description:
      'Динамічний футбольний матч із ефектними комбінаціями, швидкими контратаками та напруженою боротьбою біля воріт до фінального свистка.',
  },
  {
    id: 'video-2',
    youtubeId: 'Iy1rumAE9Tw',
    category: 'ІТАЛІЯ • ФУТБОЛ',
    duration: '05:27',
    date: '08 грудня 2026',
    title: 'Тактична дуель на полі: нестандартні рішення проти суворої оборони',
    description:
      'Видовищний футбольний сюжет про те, як індивідуальна майстерність та ризик у вирішальні хвилини змінюють перебіг матчу.',
  },
  {
    id: 'video-3',
    youtubeId: 'S0Q4gqBUs7c',
    category: 'ЯПОНІЯ • ФУТБОЛ',
    duration: '03:45',
    date: '07 грудня 2026',
    title: 'Найкращі голи та рятівні сейви голкіперів ігрового тижня',
    description:
      'Добірка найефектніших дальніх пострілів, точних передач у штрафний майданчик та видовищних моментів туру.',
  },
];

// Резервні фото для галереї українською мовою
const FALLBACK_PHOTOS = [
  {
    id: 'photo-1',
    url: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=900&q=80',
    title: 'Вечірній матч під прожекторами стадіону',
    caption: 'Єврокубки • Атмосфера перед стартовим свистком',
  },
  {
    id: 'photo-2',
    url: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=900&q=80',
    title: 'Офіційний м’яч турніру на газоні',
    caption: 'Підготовка поля до центрального туру чемпіонату',
  },
  {
    id: 'photo-3',
    url: 'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?auto=format&fit=crop&w=900&q=80',
    title: 'Вирішальний удар по воротах у штрафному майданчику',
    caption: 'Момент гольової атаки у другому таймі',
  },
  {
    id: 'photo-4',
    url: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=900&q=80',
    title: 'Переповнені трибуни вболівальників',
    caption: 'Підтримка команд під час принципового дербі',
  },
];

const hasCyrillic = (text = '') => /[а-яіїєґА-ЯІЇЄҐ]/.test(text);

// Переклад заголовків та описів українською мовою
async function translateToUk(text, fallbackUk = '') {
  const cleaned = (text || '').trim();
  if (!cleaned) return fallbackUk;
  if (hasCyrillic(cleaned)) return cleaned;

  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=uk&dt=t&q=${encodeURIComponent(
        cleaned.slice(0, 320),
      )}`,
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.[0])) {
        const translated = data[0]
          .map((part) => part[0])
          .join('')
          .trim();
        if (translated && hasCyrillic(translated)) {
          return translated;
        }
      }
    }
  } catch {
    // Використовуємо український запасний текст
  }

  return fallbackUk || cleaned;
}

const formatDateUa = (rawDate) => {
  if (!rawDate) return 'Сьогодні';
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return 'Сьогодні';
  return parsed.toLocaleDateString('uk-UA', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
};

const formatCommentTime = (timestamp) => {
  if (!timestamp) return 'Щойно';
  return new Date(timestamp).toLocaleString('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const extractYoutubeId = (link = '', guid = '') => {
  const linkMatch = link.match(/(?:v=|\/embed\/|youtu\.be\/)([0-9A-Za-z_-]{11})/);
  if (linkMatch?.[1]) return linkMatch[1];
  const guidMatch = guid.match(/yt:video:([0-9A-Za-z_-]{11})/);
  return guidMatch?.[1] || null;
};

// Перемішування масиву для вибору випадкових країн
const shuffleArray = (arr) => [...arr].sort(() => Math.random() - 0.5);

// Завантаження відео з випадкових країн із перекладом українською
async function fetchLiveVideos() {
  const randomFeeds = shuffleArray(COUNTRY_FEEDS);
  const collected = [];

  for (const feed of randomFeeds) {
    try {
      const rssUrl = encodeURIComponent(feed.url);
      const res = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${rssUrl}`);
      if (!res.ok) continue;

      const data = await res.json();
      if (data.status === 'ok' && Array.isArray(data.items) && data.items.length > 0) {
        // Беремо по 1–2 випадкових відео з кожної країни
        const randomItems = shuffleArray(data.items.slice(0, 6)).slice(0, 2);

        for (const item of randomItems) {
          const ytId = extractYoutubeId(item.link, item.guid);
          if (!ytId || collected.some((v) => v.youtubeId === ytId)) continue;

          const rawDesc = (item.description || '')
            .replace(/<[^>]*>?/gm, '')
            .replace(/\s+/g, ' ')
            .trim();

          const countryLower = feed.country.charAt(0) + feed.country.slice(1).toLowerCase();

          const [ukTitle, ukDesc] = await Promise.all([
            translateToUk(
              item.title,
              `Футбольний огляд (${countryLower}): голи та найкращі моменти матчу`,
            ),
            translateToUk(
              rawDesc.slice(0, 220),
              `Свіжі футбольні моменти, небезпечні атаки та ключові епізоди поєдинку з чемпіонату (${countryLower}).`,
            ),
          ]);

          collected.push({
            id: `yt-${ytId}`,
            youtubeId: ytId,
            category: feed.category,
            duration: 'HD',
            date: formatDateUa(item.pubDate),
            title: ukTitle,
            description: ukDesc,
          });

          if (collected.length >= 6) break;
        }
      }
    } catch {
      // Переходимо до наступної країни
    }
    if (collected.length >= 6) break;
  }

  return collected.length > 0 ? shuffleArray(collected) : FALLBACK_VIDEOS;
}

// Завантаження свіжих фотографій матчів із перекладом підписів українською
async function fetchLivePhotos() {
  const endpoints = [
    {
      url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/news',
      league: 'Ліга чемпіонів',
    },
    {
      url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/news',
      league: 'Англія',
    },
    {
      url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/news',
      league: 'Іспанія',
    },
    {
      url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.1/news',
      league: 'Італія',
    },
  ];

  const photos = [];

  for (const ep of shuffleArray(endpoints)) {
    try {
      const res = await fetch(ep.url);
      if (!res.ok) continue;
      const data = await res.json();

      for (const art of data.articles || []) {
        const img = art.images?.[0];
        if (!img?.url || photos.some((p) => p.url === img.url)) continue;

        const [ukTitle, ukCaption] = await Promise.all([
          translateToUk(art.headline, `Яскравий ігровий епізод футбольного матчу (${ep.league})`),
          translateToUk(
            img.caption || img.alt || '',
            `Фоторепортаж поєдинку • ${formatDateUa(art.published)}`,
          ),
        ]);

        photos.push({
          id: `photo-${art.dataSourceIdentifier || photos.length}`,
          url: img.url,
          title: ukTitle,
          caption: `${ep.league} • ${ukCaption}`,
        });

        if (photos.length >= 8) break;
      }
    } catch {
      // Переходимо до іншого чемпіонату
    }
    if (photos.length >= 8) break;
  }

  return photos.length >= 4 ? photos : FALLBACK_PHOTOS;
}

export function Media() {
  const [user, setUser] = useState(null);
  const [videos, setVideos] = useState(FALLBACK_VIDEOS);
  const [photos, setPhotos] = useState(FALLBACK_PHOTOS);
  const [mediaLoading, setMediaLoading] = useState(true);
  const [activeVideoId, setActiveVideoId] = useState(FALLBACK_VIDEOS[0].id);

  const [allComments, setAllComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  // Відстеження авторизованого користувача
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Автоматичне завантаження та оновлення відео і фото кожні 25 хвилин
  useEffect(() => {
    let isMounted = true;

    async function loadMedia() {
      // Новий ключ кешу, щоб одразу оновити дані українською мовою
      const cacheRef = doc(db, 'MediaCache', 'football-media-uk-v2');

      // 1. Перевіряємо свіжий кеш у Firestore
      try {
        const cachedSnap = await getDoc(cacheRef);
        if (cachedSnap.exists()) {
          const cached = cachedSnap.data();
          const isFresh = cached.updatedAt && Date.now() - cached.updatedAt < MEDIA_CACHE_TTL_MS;

          if (
            isFresh &&
            Array.isArray(cached.videos) &&
            cached.videos.length > 0 &&
            Array.isArray(cached.photos) &&
            cached.photos.length > 0
          ) {
            if (isMounted) {
              setVideos(cached.videos);
              setPhotos(cached.photos);
              setActiveVideoId((prev) =>
                cached.videos.some((v) => v.id === prev) ? prev : cached.videos[0].id,
              );
              setMediaLoading(false);
            }
            return;
          }
        }
      } catch (cacheReadErr) {
        console.warn('Пропуск читання кешу медіа:', cacheReadErr.message);
      }

      // 2. Завантажуємо свіжі відео та фото українською мовою
      const [liveVideos, livePhotos] = await Promise.all([fetchLiveVideos(), fetchLivePhotos()]);

      if (isMounted) {
        setVideos(liveVideos);
        setPhotos(livePhotos);
        setActiveVideoId((prev) =>
          liveVideos.some((v) => v.id === prev) ? prev : liveVideos[0].id,
        );
        setMediaLoading(false);
      }

      // 3. Зберігаємо у Firestore на наступні 25 хвилин
      try {
        await setDoc(cacheRef, {
          videos: liveVideos,
          photos: livePhotos,
          updatedAt: Date.now(),
        });
      } catch (saveErr) {
        console.warn('Не вдалося зберегти кеш медіа у Firestore:', saveErr.message);
      }
    }

    loadMedia();

    const interval = setInterval(loadMedia, MEDIA_CACHE_TTL_MS);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Завантаження коментарів до відео з Cloud Firestore
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'VideoComments'),
      (snapshot) => {
        const loaded = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        setAllComments(loaded);
        setCommentsLoading(false);
      },
      (err) => {
        console.error('Помилка завантаження коментарів до відео:', err);
        setCommentsLoading(false);
      },
    );

    return () => unsubscribe();
  }, []);

  const activeVideo = videos.find((v) => v.id === activeVideoId) || videos[0];

  const videoComments = allComments
    .filter((c) => c.videoId === activeVideo.id)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  // Публікація коментаря під відео (тільки для зареєстрованих)
  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!user) return;

    const trimmed = commentText.trim();
    if (!trimmed) {
      setError('Введіть текст коментаря перед відправкою.');
      return;
    }

    try {
      setSubmitting(true);
      await addDoc(collection(db, 'VideoComments'), {
        videoId: activeVideo.id,
        uid: user.uid,
        author: user.displayName || user.email,
        text: trimmed,
        likes: 0,
        likedBy: [],
        createdAt: Date.now(),
      });

      setCommentText('');
      setError('');
    } catch (err) {
      console.error('Помилка збереження коментаря:', err);
      setError('Не вдалося зберегти коментар. Перевірте з’єднання.');
    } finally {
      setSubmitting(false);
    }
  };

  // Лайк коментаря
  const handleToggleLike = async (comment) => {
    if (!user) return;

    const likedBy = Array.isArray(comment.likedBy) ? comment.likedBy : [];
    const alreadyLiked = likedBy.includes(user.uid);
    const updatedLikedBy = alreadyLiked
      ? likedBy.filter((id) => id !== user.uid)
      : [...likedBy, user.uid];

    try {
      await updateDoc(doc(db, 'VideoComments', comment.id), {
        likedBy: updatedLikedBy,
        likes: updatedLikedBy.length,
      });
    } catch (err) {
      console.error('Помилка оновлення лайку:', err);
    }
  };

  // Видалення власного коментаря
  const handleDeleteComment = async (commentId) => {
    try {
      await deleteDoc(doc(db, 'VideoComments', commentId));
    } catch (err) {
      console.error('Помилка видалення коментаря:', err);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.pageHeader}>
          <h1>Відео та Фото</h1>
          <p>
            {mediaLoading
              ? 'Оновлення футбольних відеооглядів та фотогалереї...'
              : 'Футбольні відеоогляди з різних країн, яскраві моменти матчів та обговорення'}
          </p>
        </header>

        {/* Блок відеоплеєра та плейлиста */}
        <div className={styles.videoLayout}>
          <main className={styles.mainCol}>
            {/* Картка активного відео */}
            <section className={styles.playerCard}>
              <div className={styles.videoWrapper}>
                <iframe
                  src={`https://www.youtube.com/embed/${activeVideo.youtubeId}`}
                  title={activeVideo.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>

              <div className={styles.videoInfo}>
                <div className={styles.videoMeta}>
                  <span className={styles.badge}>{activeVideo.category}</span>
                  <span>{activeVideo.date}</span>
                  <span>• Тривалість: {activeVideo.duration}</span>
                </div>

                <h2 className={styles.videoTitle}>{activeVideo.title}</h2>
                <p className={styles.videoDesc}>{activeVideo.description}</p>
              </div>
            </section>

            {/* Форма коментарів під відео (тільки для зареєстрованих) */}
            <section className={styles.commentsCard}>
              <div className={styles.commentsTop}>
                <h3>Коментарі до відео ({videoComments.length})</h3>
                {user && (
                  <span className={styles.userBadge}>
                    Ваш профіль: <b>{user.displayName || user.email}</b>
                  </span>
                )}
              </div>

              {user ? (
                <form onSubmit={handleAddComment} className={styles.commentForm}>
                  <textarea
                    className={styles.textarea}
                    rows="3"
                    placeholder="Поділіться враженнями від цього відео..."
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
                      {submitting ? 'Публікація...' : 'Залишити коментар'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className={styles.authGate}>
                  <div>
                    <h4>Бажаєте прокоментувати відео?</h4>
                    <p>
                      Залишати коментарі під відео можуть лише зареєстровані користувачі MatchPoint.
                    </p>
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

              {/* Список збережених коментарів під відео */}
              {commentsLoading ? (
                <div className={styles.emptyState}>Завантаження коментарів...</div>
              ) : videoComments.length === 0 ? (
                <div className={styles.emptyState}>
                  Під цим відео ще немає коментарів. Будьте першим!
                </div>
              ) : (
                <div className={styles.commentList}>
                  {videoComments.map((comment) => {
                    const isOwn = user && comment.uid === user.uid;
                    const isLiked =
                      user && Array.isArray(comment.likedBy) && comment.likedBy.includes(user.uid);

                    return (
                      <div key={comment.id} className={styles.commentItem}>
                        <div className={styles.avatar}>
                          {(comment.author || 'U').charAt(0).toUpperCase()}
                        </div>

                        <div className={styles.commentBody}>
                          <div className={styles.commentHead}>
                            <strong className={styles.commentAuthor}>{comment.author}</strong>
                            <span className={styles.commentTime}>
                              {formatCommentTime(comment.createdAt)}
                            </span>
                          </div>

                          <p className={styles.commentText}>{comment.text}</p>

                          <div className={styles.commentFooter}>
                            <button
                              type="button"
                              disabled={!user}
                              title={!user ? 'Увійдіть, щоб оцінити' : ''}
                              className={`${styles.likeBtn} ${isLiked ? styles.liked : ''}`}
                              onClick={() => handleToggleLike(comment)}
                            >
                              ▲ Подобається ({comment.likes || 0})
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

          {/* Права колонка: Плейлист відео */}
          <aside className={styles.sideCol}>
            <div className={styles.playlistCard}>
              <h3>Інші футбольні відео</h3>
              <div className={styles.playlist}>
                {videos.map((video) => {
                  const isActive = video.id === activeVideo.id;
                  const count = allComments.filter((c) => c.videoId === video.id).length;

                  return (
                    <button
                      key={video.id}
                      type="button"
                      className={`${styles.playlistItem} ${isActive ? styles.activeVideo : ''}`}
                      onClick={() => {
                        setActiveVideoId(video.id);
                        setError('');
                      }}
                    >
                      <div className={styles.thumbBox}>
                        <img
                          src={`https://img.youtube.com/vi/${video.youtubeId}/mqdefault.jpg`}
                          alt={video.title}
                        />
                        <span className={styles.durationTag}>{video.duration}</span>
                      </div>

                      <div className={styles.playlistMeta}>
                        <span className={styles.playlistCat}>{video.category}</span>
                        <span className={styles.playlistTitle}>{video.title}</span>
                        <span className={styles.playlistComments}>💬 {count} коментарів</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>

        {/* Секція фотогалереї */}
        <section className={styles.gallerySection}>
          <div className={styles.galleryHeader}>
            <h2>Фотогалерея футбольних матчів</h2>
            <span>Натисніть на фото, щоб відкрити у повному розмірі</span>
          </div>

          <div className={styles.photoGrid}>
            {photos.map((photo) => (
              <div
                key={photo.id}
                className={styles.photoCard}
                onClick={() => setSelectedPhoto(photo)}
              >
                <div className={styles.photoImgWrap}>
                  <img src={photo.url} alt={photo.title} loading="lazy" />
                </div>
                <div className={styles.photoCaption}>
                  <h4>{photo.title}</h4>
                  <p>{photo.caption}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Модальне вікно перегляду фото */}
      {selectedPhoto && (
        <div className={styles.lightbox} onClick={() => setSelectedPhoto(null)}>
          <div className={styles.lightboxContent} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={styles.closeBtn}
              onClick={() => setSelectedPhoto(null)}
            >
              ✕
            </button>
            <img src={selectedPhoto.url} alt={selectedPhoto.title} />
            <div className={styles.lightboxInfo}>
              <h3>{selectedPhoto.title}</h3>
              <p>{selectedPhoto.caption}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Media;
