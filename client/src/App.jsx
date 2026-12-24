import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUpRight, Bookmark, Check, ChevronDown, Compass, Heart, Leaf, LogOut, MapPin, Menu, Search, Sparkles, Stamp, UserRound, X } from 'lucide-react';
import { api } from './services/api.js';
import { useAuth } from './context/AuthContext.jsx';
import demoDestinations from './data/demoDestinations.json';

const STATIC_DEMO = import.meta.env.VITE_STATIC_DEMO === 'true';

const moods = [
  { slug: 'relax', name: 'Chậm lại một chút', en: 'RELAX', icon: '☼', copy: 'Một chuyến đi để thở sâu và nghỉ ngơi.' },
  { slug: 'adventure', name: 'Đi xa hơn', en: 'ADVENTURE', icon: '↟', copy: 'Tìm một con đường chưa từng đi.' },
  { slug: 'nostalgia', name: 'Chạm vào ký ức', en: 'NOSTALGIA', icon: '⌂', copy: 'Nghe những câu chuyện của đất và người.' },
  { slug: 'scenic', name: 'Ngắm nhìn thật lâu', en: 'SCENIC', icon: '◒', copy: 'Để thiên nhiên kể câu chuyện của mình.' },
];

const imageAttributions = {
  'da-lat': { place: 'Hồ Xuân Hương', creator: 'Diane Selwyn', license: 'CC BY-SA 3.0', source: 'https://commons.wikimedia.org/wiki/File:Xuan_Huong_Lake_11.jpg' },
  'phu-quoc': { place: 'Bãi Sao, Phú Quốc', creator: 'Trantuonglam', license: 'CC BY-SA 4.0', source: 'https://commons.wikimedia.org/wiki/File:Bai-sao-phu-quoc-tuonglamphotos.jpg' },
  'ha-giang': { place: 'Đèo Mã Pí Lèng', creator: 'haithanh', license: 'CC BY 2.0', source: 'https://commons.wikimedia.org/wiki/File:%C4%90%C3%A8o_M%C3%A3_P%C3%AC_L%C3%A8ng.jpg' },
  'sa-pa': { place: 'Thị trấn Sa Pa', creator: 'Bùi Thụy Đào Nguyên', license: 'Public domain', source: 'https://commons.wikimedia.org/wiki/File:Sa_Pa.jpg' },
  'hoi-an': { place: 'Phố cổ Hội An', creator: 'xiquinhosilva', license: 'CC BY 2.0', source: 'https://commons.wikimedia.org/wiki/File:10549-Hoi-An_(37621348460).jpg' },
  'hue': { place: 'Ngọ Môn, Đại Nội Huế', creator: 'Chainwit.', license: 'CC BY 4.0', source: 'https://commons.wikimedia.org/wiki/File:Hu%E1%BA%BF_(2024)_-_Meridian_Gate_-_Ng%E1%BB%8D_M%C3%B4n_(Ho%C3%A0ng_th%C3%A0nh_Hu%E1%BA%BF)_-_img_02.jpg' },
  'ha-long': { place: 'Vịnh Hạ Long', creator: 'Taewangkorea', license: 'CC BY-SA 4.0', source: 'https://commons.wikimedia.org/wiki/File:Ha_Long_Bay_in_2019.jpg' },
  'ninh-binh': { place: 'Tam Cốc – Bích Động', creator: 'Kien1980v', license: 'Public domain', source: 'https://commons.wikimedia.org/wiki/File:Muaxuantamcoc.jpg' },
};

const photoFallback = 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=80';

function Image({ src, alt, className = '', ...props }) {
  const imageSrc = src?.startsWith('/images/') ? `${import.meta.env.BASE_URL}${src.slice(1)}` : src;
  const fallbackSrc = photoFallback;
  return <img className={className} src={imageSrc || fallbackSrc} alt={alt} loading="lazy" onError={(e) => { if (e.currentTarget.dataset.fallback) { e.currentTarget.style.visibility = 'hidden'; return; } e.currentTarget.dataset.fallback = 'true'; e.currentTarget.src = fallbackSrc; }} {...props} />;
}

function Header() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  async function onLogout() {
    setBusy(true);
    try { await logout(); navigate('/'); } catch (error) { window.alert(error.message); } finally { setBusy(false); }
  }
  return <header className="site-header">
    <Link className="brand" to="/" aria-label="VietStamp trang chủ"><span className="brand-mark">V</span><span>vietstamp<small>VIỆT NAM, THE WAY YOU FEEL</small></span></Link>
    <button className="menu-toggle" aria-label="Mở menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
    <nav className={menuOpen ? 'nav open' : 'nav'}>
      <Link to="/destinations">Điểm đến</Link>{!STATIC_DEMO && <><Link to="/itinerary">Lên hành trình</Link><Link to="/passport">Hộ chiếu của tôi</Link></>}
      {STATIC_DEMO ? <span className="demo-badge">BẢN XEM TRƯỚC</span> : user ? <div className="nav-user"><Link to="/profile" className="avatar">{user.displayName?.[0] || 'V'}</Link><button className="text-button" onClick={onLogout} disabled={busy}><LogOut size={15} /> Thoát</button></div>
        : <Link className="button button-small" to="/login">Đăng nhập <ArrowUpRight size={15} /></Link>}
    </nav>
  </header>;
}

function Footer() {
  return <footer className="footer"><div className="footer-top"><Link className="brand" to="/"><span className="brand-mark">V</span><span>vietstamp<small>ĐI ĐỂ HIỂU, HIỂU ĐỂ YÊU.</small></span></Link><p>Mỗi hành trình bắt đầu<br />từ một cảm xúc.</p><Link className="button button-light" to="/destinations">Bắt đầu khám phá <ArrowRight size={16} /></Link></div><div className="footer-bottom"><span>© VietStamp 2026</span><span>Một cuốn nhật ký nhỏ về Việt Nam</span></div></footer>;
}

function Layout({ children }) {
  const { authError, loading } = useAuth();
  return <><Header />{!loading && authError && <div className="service-alert" role="status">Chưa kiểm tra được phiên đăng nhập: {authError}</div>}<main>{children}</main><Footer /></>;
}

function DestinationCard({ destination, index = 0, favoriteIds = [], onFavorite }) {
  const isFavorite = favoriteIds.includes(destination.id);
  const credit = imageAttributions[destination.slug];
  return <article className={`destination-card card-${index % 3}`}>
    <Link to={`/destinations/${destination.slug}`} className="destination-image">
      <Image src={destination.coverImage} alt={`${destination.name} — ${credit?.place || destination.province}`} />
      <span className="image-count"><MapPin size={13} /> {destination.province}</span>
    </Link>
    {credit && <p className="photo-credit">Ảnh: <a href={credit.source} target="_blank" rel="noreferrer">{credit.creator} · {credit.license}</a></p>}
    <div className="destination-content"><div className="card-meta"><span>{destination.moods?.[0]?.name || 'VIỆT NAM'}</span>{!STATIC_DEMO && <button className={`icon-button ${isFavorite ? 'is-favorite' : ''}`} aria-label={isFavorite ? 'Bỏ yêu thích' : 'Thêm yêu thích'} onClick={() => onFavorite?.(destination)}><Heart size={18} fill={isFavorite ? 'currentColor' : 'none'} /></button>}</div>
      <Link to={`/destinations/${destination.slug}`}><h3>{destination.name}</h3></Link><p>{destination.shortDescription}</p><Link className="card-link" to={`/destinations/${destination.slug}`}>Khám phá <ArrowUpRight size={15} /></Link>
    </div>
  </article>;
}

function HomePage() {
  const [destinations, setDestinations] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [error, setError] = useState('');
  const { user } = useAuth();
  useEffect(() => {
    if (STATIC_DEMO) {
      setDestinations(demoDestinations);
      return;
    }
    api('/destinations').then(({ destinations: rows }) => { setDestinations(rows); setError(''); }).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { if (!STATIC_DEMO && user) api('/users/me/favorites').then(({ favorites }) => setFavoriteIds(favorites.map((f) => f.destinationId))).catch((e) => setError(e.message)); }, [user]);
  async function toggleFavorite(destination) {
    if (!user) return window.location.assign('/login');
    try {
      if (favoriteIds.includes(destination.id)) {
        await api(`/favorites/${destination.id}`, { method: 'DELETE' });
        setFavoriteIds((current) => current.filter((id) => id !== destination.id));
      } else {
        await api(`/favorites/${destination.id}`, { method: 'POST' });
        setFavoriteIds((current) => [...current, destination.id]);
      }
    } catch (error) { window.alert(error.message); }
  }
  return <Layout>
    <section className="hero wrap">
      <div className="hero-copy"><p className="eyebrow"><span className="eyebrow-line" /> MỘT VIỆT NAM, NHIỀU CẢM XÚC</p><h1>Đi để hiểu,<br /><em>hiểu để yêu.</em></h1><p className="hero-intro">Có những nơi chốn chỉ cần đặt chân đến, bạn sẽ biết mình thuộc về đâu. Hãy chọn một cảm xúc, VietStamp sẽ dẫn lối.</p>
        <div className="hero-actions"><Link className="button" to="/destinations">Tìm nơi mình thuộc về <ArrowRight size={17} /></Link><Link className="quiet-link" to="/passport"><Stamp size={17} /> Khám phá hộ chiếu số</Link></div>
        <div className="hero-note"><span className="note-star">✳</span><span>8 điểm đến<br /><b>đang chờ bạn</b></span><span className="note-sep" /><span>4 tâm trạng<br /><b>để bắt đầu</b></span></div>
      </div>
      <div className="hero-visual"><div className="hero-photo"><Image src="https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1400&q=85" alt="Ruộng bậc thang miền núi Việt Nam" /><div className="photo-caption"><span>01 — HÀ GIANG</span><span>VẺ ĐẸP TRÊN NHỮNG CUNG ĐƯỜNG</span></div></div><div className="hero-stamp"><span>VIỆT NAM</span><strong>VN</strong><small>20° 15' N · 105° 58' E</small></div><div className="hero-side-note">MADE FOR THE<br />WAY YOU FEEL <ArrowDown size={15} /></div></div>
    </section>
    <section className="mood-section section-pad"><div className="wrap"><div className="section-heading"><div><p className="eyebrow">01 / TÂM TRẠNG CỦA BẠN</p><h2>Hôm nay, bạn muốn<br /><em>đi theo cách nào?</em></h2></div><Link className="text-link" to="/destinations">Tất cả điểm đến <ArrowUpRight size={15} /></Link></div><div className="mood-grid">{moods.map((mood, i) => <Link to={`/destinations?mood=${mood.slug}`} className={`mood-card mood-${i}`} key={mood.slug}><span className="mood-icon">{mood.icon}</span><span className="mood-en">{mood.en}</span><h3>{mood.name}</h3><p>{mood.copy}</p><ArrowUpRight className="mood-arrow" size={18} /></Link>)}</div></div></section>
    <section className="featured-section section-pad"><div className="wrap"><div className="section-heading"><div><p className="eyebrow">02 / NHỮNG ĐIỂM DỪNG ĐẦU TIÊN</p><h2>Việt Nam, qua<br /><em>những điều thân quen.</em></h2></div><Link className="text-link" to="/destinations">Xem tất cả 8 điểm đến <ArrowUpRight size={15} /></Link></div>{error && <p className="form-error" role="alert">{error}</p>}<div className="destination-grid">{destinations.slice(0, 4).map((destination, i) => <DestinationCard key={destination.id} destination={destination} index={i} favoriteIds={favoriteIds} onFavorite={toggleFavorite} />)}</div></div></section>
    <section className="passport-promo"><div className="promo-inner wrap"><div className="passport-illustration"><div className="passport-cover"><span>THE SOCIALIST REPUBLIC OF VIETNAM</span><div className="passport-emblem">✳</div><strong>HỘ CHIẾU<br />DU LỊCH</strong><span>PASSPORT · VIETNAM</span></div><span className="floating-stamp stamp-one">✳<small>HÀ NỘI</small></span><span className="floating-stamp stamp-two">⌂<small>HỘI AN</small></span></div><div className="promo-copy"><p className="eyebrow">03 / NHẬT KÝ CỦA RIÊNG BẠN</p><h2>Mỗi dấu mộc,<br /><em>một câu chuyện.</em></h2><p>Trả lời một vài câu hỏi nhỏ, mang về dấu mộc của riêng mình. Gom góp những cuộc gặp gỡ với Việt Nam trong cuốn hộ chiếu số.</p><Link className="button button-light" to={user ? '/passport' : '/register'}>Mở hộ chiếu của bạn <ArrowRight size={17} /></Link></div></div></section>
    <section className="how-section section-pad"><div className="wrap"><div className="section-heading"><div><p className="eyebrow">04 / BẮT ĐẦU THẬT DỄ</p><h2>Một hành trình nhỏ,<br /><em>ba bước thôi.</em></h2></div></div><div className="steps">{[['01','Chọn cảm xúc','Bạn muốn nghỉ ngơi, phiêu lưu, tìm về ký ức hay ngắm cảnh?'],['02','Khám phá một miền','Đọc câu chuyện, tìm hiểu văn hoá và những điều thú vị ở nơi ấy.'],['03','Giữ lại dấu mộc','Trả lời quiz, sưu tập dấu mộc và viết tiếp cuốn hộ chiếu của riêng mình.']].map(([no,title,copy]) => <div className="step" key={no}><span>{no}</span><h3>{title}</h3><p>{copy}</p></div>)}</div></div></section>
    <section className="closing-cta"><p className="eyebrow">VẪN CÒN NHIỀU ĐIỀU ĐANG ĐỢI</p><h2>Việt Nam đẹp nhất<br /><em>khi bạn thật sự hiện diện.</em></h2><Link className="button" to="/destinations">Chọn điểm đến đầu tiên <ArrowRight size={17} /></Link></section>
  </Layout>;
}

function DestinationsPage() {
  const [destinations, setDestinations] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [error, setError] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const search = searchParams.get('search') || '';
  const mood = searchParams.get('mood') || '';
  const budget = searchParams.get('budget') || '';
  const [searchText, setSearchText] = useState(search);
  useEffect(() => {
    if (STATIC_DEMO) {
      setDestinations(demoDestinations);
      return;
    }
    api('/destinations').then(({ destinations: rows }) => { setDestinations(rows); setError(''); }).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { if (!STATIC_DEMO && user) api('/users/me/favorites').then(({ favorites }) => setFavoriteIds(favorites.map((f) => f.destinationId))).catch((e) => setError(e.message)); }, [user]);
  const filtered = useMemo(() => destinations.filter((d) =>
    (!search || `${d.name} ${d.province}`.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi'))) &&
    (!mood || d.moods?.some((m) => m.slug === mood)) && (!budget || d.budget === budget)), [destinations, search, mood, budget]);
  function updateFilter(key, value) { const next = new URLSearchParams(searchParams); if (value) next.set(key, value); else next.delete(key); setSearchParams(next); }
  async function toggleFavorite(destination) {
    if (!user) return window.location.assign('/login');
    try {
      if (favoriteIds.includes(destination.id)) {
        await api(`/favorites/${destination.id}`, { method: 'DELETE' }); setFavoriteIds((ids) => ids.filter((id) => id !== destination.id));
      } else {
        await api(`/favorites/${destination.id}`, { method: 'POST' }); setFavoriteIds((ids) => [...ids, destination.id]);
      }
    } catch (error) { window.alert(error.message); }
  }
  return <Layout><section className="collection-hero wrap"><p className="eyebrow">SỔ TAY KHÁM PHÁ / 01</p><h1>Những nơi chốn<br /><em>đang gọi tên bạn.</em></h1><p>Mỗi vùng đất là một câu chuyện. Chọn nơi chốn hợp với cảm xúc của bạn hôm nay.</p></section>
    <section className="collection wrap"><div className="filters"><label className="search-box"><Search size={17} /><input value={searchText} placeholder="Tìm điểm đến..." onChange={(e) => { setSearchText(e.target.value); updateFilter('search', e.target.value); }} /></label><label className="select-box"><Compass size={16} /><select value={mood} onChange={(e) => updateFilter('mood', e.target.value)}><option value="">Mọi tâm trạng</option>{moods.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}</select><ChevronDown size={15} /></label><label className="select-box"><select value={budget} onChange={(e) => updateFilter('budget', e.target.value)}><option value="">Mọi ngân sách</option><option>Tiết kiệm</option><option>Trung bình</option><option>Cao cấp</option></select><ChevronDown size={15} /></label><span className="results-count">{filtered.length} điểm đến</span>{(search || mood || budget) && <button className="reset-link" onClick={() => { setSearchText(''); setSearchParams({}); }}>Xóa bộ lọc <X size={14} /></button>}</div>
      {error && <p className="form-error" role="alert">{error}</p>}{filtered.length ? <div className="destination-grid collection-grid">{filtered.map((destination, i) => <DestinationCard key={destination.id} destination={destination} index={i} favoriteIds={favoriteIds} onFavorite={toggleFavorite} />)}</div> : !error && <div className="empty-state"><Compass size={30} /><h3>Chưa tìm thấy nơi phù hợp</h3><p>Thử thay đổi từ khoá hoặc bộ lọc nhé.</p><button className="text-link" onClick={() => { setSearchText(''); setSearchParams({}); }}>Xóa bộ lọc</button></div>}
    </section>
  </Layout>;
}

function DetailPage() {
  const { slug } = useParams();
  const [destination, setDestination] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const { user } = useAuth();
  useEffect(() => {
    setLoading(true);
    setLoadError('');
    if (STATIC_DEMO) {
      const item = demoDestinations.find((row) => row.slug === slug);
      setDestination(item || null);
      if (!item) setLoadError('Không tìm thấy điểm đến');
      setLoading(false);
      return;
    }
    api(`/destinations/${slug}`).then(({ destination: item }) => setDestination(item)).catch((error) => { setDestination(null); setLoadError(error.message); }).finally(() => setLoading(false));
  }, [slug]);
  async function startQuiz() {
    if (STATIC_DEMO) {
      document.getElementById('quiz')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (!user) return window.location.assign('/login');
    try { const { quiz: data } = await api(`/destinations/${slug}/quiz`); setQuiz(data); setAnswers({}); setResult(null); document.getElementById('quiz')?.scrollIntoView({ behavior: 'smooth' }); }
    catch (error) { window.alert(error.message); }
  }
  async function submitQuiz(e) {
    e.preventDefault(); setQuizLoading(true);
    try { const data = await api(`/quizzes/${quiz.id}/submit`, { method: 'POST', body: JSON.stringify({ answers }) }); setResult(data); }
    catch (error) { window.alert(error.message); } finally { setQuizLoading(false); }
  }
  if (loading) return <Layout><div className="loading">Đang mở trang nhật ký...</div></Layout>;
  if (!destination) return <Layout><div className="empty-state"><h2>{loadError || 'Không tìm thấy điểm đến'}</h2><Link className="button" to="/destinations">Quay lại danh sách</Link></div></Layout>;
  return <Layout><div className="detail-page wrap"><div className="breadcrumbs"><Link to="/">Trang chủ</Link><span>/</span><Link to="/destinations">Điểm đến</Link><span>/</span><span>{destination.name}</span></div>
    <section className="detail-hero"><div><div className="detail-image"><Image src={destination.coverImage} alt={`${destination.name} — ${imageAttributions[destination.slug]?.place || destination.province}`} /><span className="image-label">VIỆT NAM · {destination.province}</span></div>{imageAttributions[destination.slug] && <p className="photo-credit">Ảnh: <a href={imageAttributions[destination.slug].source} target="_blank" rel="noreferrer">{imageAttributions[destination.slug].creator} · {imageAttributions[destination.slug].license}</a></p>}</div><div className="detail-intro"><p className="eyebrow">{destination.province} / {destination.moods?.[0]?.name || 'KHÁM PHÁ'}</p><h1>{destination.name}<br /><em>đang chờ bạn.</em></h1><p>{destination.description}</p><div className="fact-row"><div><span>THỜI ĐIỂM ĐẸP</span><b>{destination.bestTime || 'Quanh năm'}</b></div><div><span>THỜI GIAN GỢI Ý</span><b>{destination.duration || '2–3 ngày'}</b></div><div><span>NGÂN SÁCH</span><b>{destination.budget || 'Trung bình'}</b></div></div><button className="button" onClick={startQuiz}><Stamp size={17} /> Thử thách nhận dấu mộc</button></div></section>
    <section className="story-section"><div><p className="eyebrow">MỘT CHÚT VỀ NƠI NÀY</p><h2>Không chỉ là<br /><em>một điểm đến.</em></h2></div><p>{destination.description} {destination.shortDescription} Hãy dành thời gian đi chậm, trò chuyện với người địa phương và lưu lại những khoảnh khắc của riêng bạn.</p></section>
    {destination.highlights && <section className="destination-notes"><div className="destination-note-grid"><div><p className="eyebrow">ĐỪNG BỎ LỠ</p><h3>Những nơi <em>đáng ghé.</em></h3><ul>{destination.highlights.attractions?.map((place) => <li key={place}><MapPin size={14} /> {place}</li>)}</ul></div><div><p className="eyebrow">NẾM THỬ ĐỊA PHƯƠNG</p><h3>Một chút <em>hương vị.</em></h3><ul>{destination.highlights.cuisine?.map((food) => <li key={food}><Leaf size={14} /> {food}</li>)}</ul></div></div></section>}
    <section className="detail-callout"><div><p className="eyebrow">MANG THEO MỘT KỶ NIỆM</p><h2>Bạn đã sẵn sàng<br /><em>nhận dấu mộc chưa?</em></h2><p>Trả lời 10 câu hỏi về nơi này. Đạt từ 70% để thêm dấu mộc vào hộ chiếu.</p></div><div className="quiz-card" id="quiz">{STATIC_DEMO ? <div className="quiz-start"><span className="quiz-seal"><Stamp /></span><p className="eyebrow">BẢN XEM TRƯỚC TĨNH</p><h3>Quiz và dấu mộc cần<br /><em>backend hoạt động.</em></h3><p>Bạn có thể xem giao diện, nhưng bản GitHub Pages không lưu tài khoản hoặc điểm quiz.</p></div> : result ? <div className="quiz-result"><span className="result-icon">{result.passed ? <Check /> : <Stamp />}</span><p className="eyebrow">{result.passed ? 'DẤU MỘC ĐÃ ĐƯỢC GHI NHẬN' : 'THỬ LẠI LẦN NỮA NHÉ'}</p><h3>{result.score}%</h3><p>{result.correct}/{result.totalQuestions} câu trả lời đúng. {result.passed ? 'Hãy mở hộ chiếu để xem bộ sưu tập.' : 'Bạn cần đạt ít nhất 70%.'}</p><button className="text-link" onClick={startQuiz}>Làm lại quiz <ArrowRight size={15} /></button></div> : quiz ? <form onSubmit={submitQuiz}><div className="quiz-card-top"><span>QUIZ / {quiz.questions.length} CÂU</span><button type="button" className="icon-button" onClick={() => setQuiz(null)} aria-label="Đóng quiz"><X size={17} /></button></div><h3>{quiz.title}</h3><div className="quiz-questions">{quiz.questions.map((q, i) => <fieldset key={q.id}><legend><span>{String(i+1).padStart(2,'0')}</span>{q.question}</legend>{q.options.map((option) => <label className="quiz-option" key={option.id}><input type="radio" name={`question-${q.id}`} checked={answers[q.id] === option.id} onChange={() => setAnswers((a) => ({ ...a, [q.id]: option.id }))} /><span>{option.optionText}</span></label>)}</fieldset>)}</div><button className="button" disabled={quizLoading || Object.keys(answers).length < quiz.questions.length}>{quizLoading ? 'Đang chấm...' : 'Nộp câu trả lời'} <ArrowRight size={16} /></button></form> : <div className="quiz-start"><span className="quiz-seal"><Stamp /></span><p className="eyebrow">THỬ THÁCH KHÁM PHÁ</p><h3>10 câu hỏi nhỏ,<br /><em>một dấu mộc của riêng bạn.</em></h3><p>Đạt 70% để lưu dấu mộc vào hộ chiếu số.</p><button className="button" onClick={startQuiz}>Bắt đầu quiz <ArrowRight size={16} /></button></div>}</div></section>
  </div></Layout>;
}

function AuthPage({ mode = 'login' }) {
  const { user, login, register } = useAuth();
  const [form, setForm] = useState({ username: '', email: '', displayName: '', identifier: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const isRegister = mode === 'register';
  if (user) return <Navigate to="/passport" replace />;
  if (STATIC_DEMO) return <Layout><section className="static-feature wrap"><p className="eyebrow">GITHUB PAGES / BẢN XEM TRƯỚC</p><h1>Đây là bản<br /><em>trình diễn giao diện.</em></h1><p>GitHub Pages chỉ lưu trữ frontend tĩnh. Đăng nhập, hộ chiếu cá nhân, quiz và lưu hành trình cần backend Express cùng PostgreSQL đang chạy.</p><Link className="button" to="/destinations">Tiếp tục khám phá <ArrowRight size={16} /></Link></section></Layout>;
  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      if (form.password !== form.confirmPassword && isRegister) throw new Error('Mật khẩu xác nhận chưa khớp.');
      if (isRegister) await register(form); else await login(form.identifier, form.password);
      navigate('/passport');
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return <Layout><section className="auth-page wrap"><div className="auth-art"><Image src="https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1000&q=80" alt="Cảnh đẹp Việt Nam" /><div className="auth-art-copy"><span>✳ VIETNAM, ONE MEMORY AT A TIME</span><h2>Đi để hiểu,<br /><em>hiểu để yêu.</em></h2></div></div><div className="auth-form-wrap"><p className="eyebrow">{isRegister ? 'BẮT ĐẦU HÀNH TRÌNH' : 'CHÀO MỪNG BẠN TRỞ LẠI'}</p><h1>{isRegister ? <>Tạo cuốn hộ chiếu<br /><em>của riêng bạn.</em></> : <>Tiếp tục câu chuyện<br /><em>của bạn.</em></>}</h1><form className="auth-form" onSubmit={submit}>{isRegister && <><label>Tên hiển thị<input required minLength="2" maxLength="100" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} placeholder="Tên bạn muốn mọi người gọi" /></label><label>Tên đăng nhập<input required minLength="3" maxLength="50" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="vd: linh.nguyen" /></label><label>Email<input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="ban@email.com" /></label></>}{!isRegister && <label>Email hoặc tên đăng nhập<input required value={form.identifier} onChange={(e) => setForm({ ...form, identifier: e.target.value })} placeholder="Email hoặc username" /></label>}<label>Mật khẩu<input type="password" required minLength="8" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Ít nhất 8 ký tự" /></label>{isRegister && <label>Nhập lại mật khẩu<input type="password" required value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} placeholder="Nhập lại mật khẩu" /></label>}{error && <p className="form-error">{error}</p>}<button className="button auth-submit" disabled={busy}>{busy ? 'Đang xử lý...' : isRegister ? 'Tạo tài khoản' : 'Đăng nhập'} <ArrowRight size={16} /></button></form><p className="auth-switch">{isRegister ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Đăng nhập' : 'Tạo tài khoản'}</Link></p></div></section></Layout>;
}

function Protected({ children }) {
  const { user, loading } = useAuth();
  const location = window.location.pathname;
  if (loading) return <Layout><div className="loading">Đang kiểm tra hộ chiếu...</div></Layout>;
  return user ? children : <Navigate to={`/login?next=${encodeURIComponent(location)}`} replace />;
}

function PassportPage() {
  const { user } = useAuth();
  const [passport, setPassport] = useState(null);
  const [destinations, setDestinations] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [itineraries, setItineraries] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => { Promise.all([api('/users/me/passport'), api('/destinations'), api('/users/me/favorites'), api('/users/me/quiz-history'), api('/users/me/itineraries'), api('/users/me/achievements')]).then(([p,d,f,a,i,h]) => { setPassport(p); setDestinations(d.destinations); setFavorites(f.favorites); setAttempts(a.attempts); setItineraries(i.itineraries); setAchievements(h.achievements); }).catch((e) => setError(e.message)); }, []);
  const stampIds = new Set(passport?.stamps.map((s) => s.destinationId) || []);
  return <Layout><section className="passport-page wrap"><div className="passport-heading"><div><p className="eyebrow">HỘ CHIẾU DU LỊCH CỦA BẠN</p><h1>Xin chào, {user.displayName.split(' ')[0]}.</h1><p>Mỗi dấu mộc là một nơi bạn đã thật sự chạm đến.</p></div><Link className="button button-outline" to="/profile"><UserRound size={16} /> Hồ sơ của tôi</Link></div>{error && <p className="form-error">{error}</p>}<div className="passport-summary"><div className="passport-cover-small"><span>VIETNAM</span><div>✳</div><b>PASSPORT</b><small>TRAVEL JOURNAL</small></div><div className="summary-info"><p className="eyebrow">TRAVELER NO. {String(user.id).padStart(5, '0')}</p><h2>{user.displayName}</h2><span>@{user.username}</span><div className="summary-stats"><div><strong>{passport?.count ?? '—'}</strong><span>DẤU MỘC</span></div><div><strong>{attempts.length || 0}</strong><span>QUIZ ĐÃ LÀM</span></div><div><strong>{itineraries.length || 0}</strong><span>HÀNH TRÌNH</span></div></div></div><span className="passport-watermark">VIỆT NAM</span></div>
    <section className="stamp-collection"><div className="section-heading compact"><div><p className="eyebrow">BỘ SƯU TẬP / 08</p><h2>Những dấu mộc <em>đã ghi.</em></h2></div><Link className="text-link" to="/destinations">Tìm dấu mộc mới <ArrowRight size={15} /></Link></div><div className="stamp-grid">{destinations.map((d,i) => <Link key={d.id} to={`/destinations/${d.slug}`} className={`stamp-cell ${stampIds.has(d.id) ? 'earned' : ''}`}><span className="stamp-art">{stampIds.has(d.id) ? <><span>VIETNAM</span><strong>{d.name.slice(0,1)}</strong><small>COLLECTED</small></> : <span className="locked-stamp">?</span>}</span><b>{d.name}</b><small>{stampIds.has(d.id) ? 'ĐÃ SƯU TẬP' : 'CHƯA KHÁM PHÁ'}</small></Link>)}</div></section>
    <section className="passport-lower"><div className="paper-panel"><div className="panel-heading"><h3><Bookmark size={17} /> Nơi đã lưu</h3><Link to="/destinations">Xem thêm</Link></div>{favorites.length ? favorites.map((f) => { const d=destinations.find((x) => x.id===f.destinationId); return d && <Link className="saved-row" key={d.id} to={`/destinations/${d.slug}`}><Image src={d.coverImage} alt="" /><span><b>{d.name}</b><small>{d.province}</small></span><ArrowUpRight size={15} /></Link>; }) : <p className="muted-copy">Những nơi bạn yêu thích sẽ xuất hiện ở đây.</p>}</div><div className="paper-panel"><div className="panel-heading"><h3><Sparkles size={17} /> Huy hiệu</h3></div>{achievements.length ? achievements.map((achievement) => <div className="achievement-row" key={achievement.id}><span>✳</span><div><b>{achievement.name}</b><small>{achievement.description}</small></div><small>ĐÃ MỞ</small></div>) : <p className="muted-copy">Hoàn thành quiz để mở khóa huy hiệu.</p>}</div></section>
    <section className="quiz-history"><div className="section-heading compact"><div><p className="eyebrow">NHỮNG LẦN BẠN ĐÃ THỬ</p><h2>Lịch sử <em>khám phá.</em></h2></div></div>{attempts.length ? <div className="saved-list">{attempts.slice().reverse().slice(0,5).map((attempt) => <article key={attempt.id}><div><span className="eyebrow">{attempt.destinationName} · {new Date(attempt.attemptedAt).toLocaleDateString('vi-VN')}</span><h3>{attempt.score}% · {attempt.isPassed ? 'Đạt' : 'Thử lại nhé'}</h3><span>{attempt.totalQuestions} câu hỏi</span></div><Link className="text-link" to={`/destinations/${attempt.destinationSlug}`}>Xem điểm đến <ArrowRight size={15} /></Link></article>)}</div> : <p className="muted-copy">Lịch sử quiz sẽ xuất hiện sau lần thử đầu tiên.</p>}</section>
  </section></Layout>;
}

function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [displayName, setDisplayName] = useState(user.displayName);
  const [username, setUsername] = useState(user.username);
  const [avatar, setAvatar] = useState(user.avatar || '');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setNotice('');
    try { const { user: updated } = await api('/users/me/profile', { method: 'PUT', body: JSON.stringify({ displayName, username, avatar }) }); updateUser(updated); setNotice('Hồ sơ đã được cập nhật.'); }
    catch (error) { setNotice(error.message); } finally { setBusy(false); }
  }
  return <Layout><section className="profile-page wrap"><p className="eyebrow">THÔNG TIN CÁ NHÂN</p><h1>Chân dung<br /><em>người lữ hành.</em></h1><div className="profile-layout"><aside className="profile-card"><div className="profile-avatar">{avatar ? <Image src={avatar} alt="Ảnh đại diện" /> : user.displayName[0]}</div><h2>{user.displayName}</h2><span>@{user.username}</span><Link to="/passport" className="text-link">Xem hộ chiếu <ArrowRight size={15} /></Link></aside><form className="profile-form" onSubmit={submit}><h3>Chỉnh sửa thông tin</h3><label>Tên hiển thị<input required minLength="2" maxLength="100" value={displayName} onChange={(e) => setDisplayName(e.target.value)} /></label><label>Tên đăng nhập<input required minLength="3" maxLength="50" value={username} onChange={(e) => setUsername(e.target.value)} /></label><label>Ảnh đại diện (URL)<input type="url" value={avatar} onChange={(e) => setAvatar(e.target.value)} placeholder="https://..." /></label><label>Email<input disabled value={user.email} /></label>{notice && <p className={notice.includes('cập nhật') ? 'form-success' : 'form-error'}>{notice}</p>}<button className="button" disabled={busy}>{busy ? 'Đang lưu...' : 'Lưu thay đổi'} <Check size={16} /></button></form></div></section></Layout>;
}

function ItineraryPage() {
  const [destinations, setDestinations] = useState([]);
  const [saved, setSaved] = useState([]);
  const [selected, setSelected] = useState('');
  const [days, setDays] = useState(2);
  const [style, setStyle] = useState('Cân bằng');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState(null);
  useEffect(() => { api('/destinations').then(({ destinations: rows }) => { setDestinations(rows); if (rows[0]) setSelected(String(rows[0].id)); }).catch((error) => setNotice(error.message)); api('/users/me/itineraries').then(({ itineraries }) => setSaved(itineraries)).catch((error) => setNotice(error.message)); }, []);
  const destination = destinations.find((d) => String(d.id) === selected);
  const templates = {
    'Cân bằng': ['Đến nơi, làm quen với phố xá','Khám phá điểm đến và thưởng thức đặc sản','Buổi sáng chậm rãi, mua quà địa phương'],
    'Thiên nhiên': ['Ngắm bình minh và khám phá thiên nhiên','Đi bộ giữa cảnh quan bản địa','Thư giãn, ngắm hoàng hôn'],
    'Văn hóa': ['Tìm hiểu di sản và câu chuyện địa phương','Ghé thăm kiến trúc, bảo tàng hoặc làng nghề','Thưởng thức ẩm thực và nghệ thuật bản địa'],
  };
  async function save() {
    if (!destination) return;
    setBusy(true); setNotice('');
    try {
      const schedule = Array.from({ length: Number(days) }, (_,i) => ({ day:i+1, morning:templates[style][i%3], afternoon:templates[style][(i+1)%3], evening:'Thưởng thức món ngon địa phương và ghi lại một kỷ niệm.' }));
      const payload = { destinationId: destination.id, title: `${days} ngày ở ${destination.name}`, days: Number(days), style, schedule };
      const { itinerary } = await api(editingId ? `/users/me/itineraries/${editingId}` : '/users/me/itineraries', { method: editingId ? 'PUT' : 'POST', body: JSON.stringify(payload) });
      setSaved((current) => editingId ? current.map((item) => item.id === itinerary.id ? itinerary : item) : [itinerary, ...current]);
      setNotice(editingId ? 'Đã cập nhật hành trình.' : 'Đã lưu hành trình vào hộ chiếu.');
      setEditingId(null);
    } catch (error) { setNotice(error.message); } finally { setBusy(false); }
  }
  function edit(item) {
    setEditingId(item.id);
    setSelected(String(item.destinationId));
    setDays(item.days);
    setStyle(item.style || 'Cân bằng');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  async function remove(id) { try { await api(`/users/me/itineraries/${id}`, { method: 'DELETE' }); setSaved((current) => current.filter((x) => x.id !== id)); } catch (error) { setNotice(error.message); } }
  return <Layout><section className="itinerary-page wrap"><p className="eyebrow">CUỐN SỔ LÊN ĐƯỜNG / 01</p><h1>Chuyến đi của bạn,<br /><em>bắt đầu từ đây.</em></h1><p className="itinerary-lead">Chọn một nơi chốn, nhịp điệu và số ngày. Một lịch trình gợi ý sẽ giúp bạn khởi đầu.</p><div className="itinerary-builder"><div className="planner-controls"><label>ĐI ĐÂU?<select value={selected} onChange={(e) => setSelected(e.target.value)}>{destinations.map((d) => <option key={d.id} value={d.id}>{d.name} — {d.province}</option>)}</select></label><label>BAO NHIÊU NGÀY?<select value={days} onChange={(e) => setDays(e.target.value)}>{[1,2,3,4,5].map((n) => <option key={n} value={n}>{n} ngày</option>)}</select></label><label>NHỊP ĐIỆU CHUYẾN ĐI<select value={style} onChange={(e) => setStyle(e.target.value)}>{Object.keys(templates).map((x) => <option key={x}>{x}</option>)}</select></label><button className="button" onClick={save} disabled={busy || !destination}>{busy ? 'Đang lưu...' : editingId ? 'Cập nhật hành trình' : 'Lưu hành trình'} <Bookmark size={16} /></button>{editingId && <button className="text-button" onClick={() => setEditingId(null)}>Hủy chỉnh sửa</button>}{notice && <p className={notice.startsWith('Đã lưu') || notice.startsWith('Đã cập nhật') ? 'form-success' : 'form-error'} role="status">{notice}</p>}</div><div className="planner-preview"><div className="planner-image">{destination && <Image src={destination.coverImage} alt={destination.name} />}<span>{destination?.province}</span></div><div className="timeline">{Array.from({ length: Number(days) }, (_,i) => <div className="day-plan" key={i}><span>NGÀY {String(i+1).padStart(2,'0')}</span><div><h3>{i===0 ? `Chào ${destination?.name || 'bạn'} nhé!` : `${destination?.name || 'Hành trình'} · ngày ${i+1}`}</h3><p><b>Sáng</b> {templates[style][i%3]}</p><p><b>Chiều</b> {templates[style][(i+1)%3]}</p><p><b>Tối</b> Thưởng thức món ngon địa phương và ghi lại một kỷ niệm.</p></div></div>)}</div></div></div><section className="saved-itineraries"><div className="section-heading compact"><div><p className="eyebrow">NHỮNG TRANG ĐÃ GẤP LẠI</p><h2>Hành trình <em>đã lưu.</em></h2></div></div>{saved.length ? <div className="saved-list">{saved.map((item) => {const d=destinations.find((x) => x.id===item.destinationId); return <article key={item.id}><div><span className="eyebrow">{d?.name || 'VIỆT NAM'} · {item.days} NGÀY</span><h3>{item.title}</h3><span>{item.style}</span></div><div className="saved-actions"><button className="text-button" onClick={() => edit(item)}>Sửa</button><button className="text-button" onClick={() => remove(item.id)}>Xóa</button></div></article>;})}</div> : <p className="muted-copy">Hành trình bạn lưu sẽ được giữ lại ở đây.</p>}</section></section></Layout>;
}

function NotFound() { return <Layout><div className="empty-state"><p className="eyebrow">404 / LẠC MẤT RỒI</p><h1>Trang này chưa có<br /><em>trên bản đồ.</em></h1><Link className="button" to="/">Quay về trang chủ <ArrowRight size={16} /></Link></div></Layout>; }

export default function App() {
  const { user, loading } = useAuth();
  return <Routes><Route path="/" element={<HomePage />} /><Route path="/destinations" element={<DestinationsPage />} /><Route path="/destinations/:slug" element={<DetailPage />} /><Route path="/login" element={loading ? <div className="loading">Đang tải...</div> : <AuthPage />} /><Route path="/register" element={loading ? <div className="loading">Đang tải...</div> : <AuthPage mode="register" />} /><Route path="/passport" element={<Protected><PassportPage /></Protected>} /><Route path="/profile" element={<Protected><ProfilePage /></Protected>} /><Route path="/itinerary" element={<Protected><ItineraryPage /></Protected>} /><Route path="*" element={<NotFound />} /></Routes>;
}
