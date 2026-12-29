import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Bookmark, Check, ChevronDown, Compass, FileText, Flag, Heart, Leaf, LogOut, MapPin, Menu, NotebookPen, Search, Send, Sparkles, Stamp, UserRound, X } from 'lucide-react';
import { api } from './services/api.js';
import { useAuth } from './context/AuthContext.jsx';
import demoDestinations from './data/demoDestinations.json';
import { editorialStories, hiddenPlaces } from '../../shared/editorial-content.js';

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

function StyledSelect({ value, options, onChange, label, icon: Icon }) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);
  const selected = options.find((option) => option.value === value) || options[0];

  function choose(option) {
    onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  }
  function openAt(index = Math.max(0, options.findIndex((option) => option.value === value))) {
    setActiveIndex(index);
    setOpen(true);
    requestAnimationFrame(() => optionRefs.current[index]?.focus());
  }
  function handleTriggerKeyDown(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      openAt(Math.max(0, options.findIndex((option) => option.value === value)));
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) setOpen(true);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  }
  function handleOptionKeyDown(event, index) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next = (index + (event.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length;
      setActiveIndex(next);
      optionRefs.current[next]?.focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : options.length - 1;
      setActiveIndex(next);
      optionRefs.current[next]?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose(options[index]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }
  }

  return <div className={`styled-select ${open ? 'is-open' : ''}`}
    onMouseEnter={() => { if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) setOpen(true); }}
    onMouseLeave={() => { if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) setOpen(false); }}
    onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <button ref={triggerRef} type="button" className="styled-select-trigger" aria-label={label}
      aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(true)} onKeyDown={handleTriggerKeyDown}>
      {Icon && <Icon size={16} aria-hidden="true" />}
      <span>{selected?.label || label}</span><ChevronDown size={15} aria-hidden="true" />
    </button>
    {open && <div className="styled-select-options" role="listbox" aria-label={label}>
      {options.map((option, index) => <div key={option.value} id={`${label.replace(/\s+/g, '-')}-option-${index}`}
        ref={(element) => { optionRefs.current[index] = element; }} role="option" tabIndex={index === activeIndex ? 0 : -1}
        aria-selected={option.value === value} className={option.value === value ? 'is-selected' : ''}
        onFocus={() => setActiveIndex(index)} onClick={() => choose(option)}
        onKeyDown={(event) => handleOptionKeyDown(event, index)}>{option.label}</div>)}
    </div>}
  </div>;
}

function Header() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const closeNavigation = () => { setActiveMenu(''); setMenuOpen(false); };
  const toggleMenu = (name) => setActiveMenu((current) => current === name ? '' : name);
  const activateMenu = (name) => {
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) setActiveMenu(name);
    else toggleMenu(name);
  };
  const hoverMenu = (name) => {
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) setActiveMenu(name);
  };
  async function onLogout() {
    setBusy(true);
    try { await logout(); navigate('/'); } catch (error) { window.alert(error.message); } finally { setBusy(false); }
  }
  return <header className="site-header">
    <Link className="brand" to="/" aria-label="VietStamp trang chủ"><span className="brand-mark">V</span><span>vietstamp<small>VIỆT NAM, THE WAY YOU FEEL</small></span></Link>
    <button className="menu-toggle" aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'} aria-expanded={menuOpen} onClick={() => { setMenuOpen(!menuOpen); setActiveMenu(''); }}>{menuOpen ? <X /> : <Menu />}</button>
    <nav className={menuOpen ? 'nav open' : 'nav'} onKeyDown={(event) => { if (event.key === 'Escape') setActiveMenu(''); }}>
      <div className={`nav-menu ${activeMenu === 'discover' ? 'is-open' : ''}`} onMouseEnter={() => hoverMenu('discover')} onMouseLeave={() => setActiveMenu('')}>
        <button type="button" className="nav-menu-trigger" aria-expanded={activeMenu === 'discover'} aria-controls="nav-discover" onClick={() => activateMenu('discover')}>Khám phá <ChevronDown size={14} /></button>
        <div className="nav-dropdown" id="nav-discover">
          <Link to="/destinations" onClick={closeNavigation}>Điểm đến</Link>
          <Link to="/stories" onClick={closeNavigation}>Chuyện & văn hóa</Link>
          <Link to="/hidden-vietnam" onClick={closeNavigation}>Góc ít người biết</Link>
        </div>
      </div>
      <div className={`nav-menu ${activeMenu === 'community' ? 'is-open' : ''}`} onMouseEnter={() => hoverMenu('community')} onMouseLeave={() => setActiveMenu('')}>
        <button type="button" className="nav-menu-trigger" aria-expanded={activeMenu === 'community'} aria-controls="nav-community" onClick={() => activateMenu('community')}>Cộng đồng <ChevronDown size={14} /></button>
        <div className="nav-dropdown" id="nav-community">
          <Link to="/community" onClick={closeNavigation}>Bảng tin cộng đồng</Link>
          {user && !STATIC_DEMO && <Link to="/community/new" onClick={closeNavigation}>Viết bài</Link>}
          {user && !STATIC_DEMO && <Link to="/contribute/content" onClick={closeNavigation}>Đề xuất nội dung</Link>}
        </div>
      </div>
      {!STATIC_DEMO && user && <div className={`nav-menu ${activeMenu === 'personal' ? 'is-open' : ''}`} onMouseEnter={() => hoverMenu('personal')} onMouseLeave={() => setActiveMenu('')}>
        <button type="button" className="nav-menu-trigger" aria-expanded={activeMenu === 'personal'} aria-controls="nav-personal" onClick={() => activateMenu('personal')}>Cá nhân <ChevronDown size={14} /></button>
        <div className="nav-dropdown" id="nav-personal">
          <Link to="/passport" onClick={closeNavigation}>Hộ chiếu của tôi</Link>
          <Link to="/library" onClick={closeNavigation}>Thư viện</Link>
          <Link to="/journal" onClick={closeNavigation}>Nhật ký</Link>
          <Link to="/itinerary" onClick={closeNavigation}>Lên hành trình</Link>
          <Link to="/profile" onClick={closeNavigation}>Hồ sơ</Link>
        </div>
      </div>}
      {!STATIC_DEMO && user && ['moderator', 'admin'].includes(user.role) && <div className={`nav-menu ${activeMenu === 'admin' ? 'is-open' : ''}`} onMouseEnter={() => hoverMenu('admin')} onMouseLeave={() => setActiveMenu('')}>
        <button type="button" className="nav-menu-trigger" aria-expanded={activeMenu === 'admin'} aria-controls="nav-admin" onClick={() => activateMenu('admin')}>Quản trị <ChevronDown size={14} /></button>
        <div className="nav-dropdown" id="nav-admin">
          <Link to="/moderation" onClick={closeNavigation}>Duyệt bài</Link>
          <Link to="/moderation/content-submissions" onClick={closeNavigation}>Duyệt đề xuất nội dung</Link>
          {user.role === 'admin' && <Link to="/admin/content" onClick={closeNavigation}>Quản trị nội dung</Link>}
        </div>
      </div>}
      {STATIC_DEMO ? <span className="demo-badge">BẢN XEM TRƯỚC</span> : user ? <div className="nav-user"><Link to="/profile" className="avatar" aria-label="Hồ sơ">{user.displayName?.[0] || 'V'}</Link><button className="text-button" onClick={onLogout} disabled={busy}><LogOut size={15} /> Thoát</button></div>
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

function EditorialCard({ story, index = 0 }) {
  const destination = story.destinationName
    ? { name: story.destinationName }
    : demoDestinations.find((item) => item.slug === story.destinationSlug);
  return <article className="editorial-card">
    <div className="editorial-card-meta"><span>{String(index + 1).padStart(2, '0')}</span><span>{story.category}</span></div>
    <h3><Link to={`/stories/${story.slug}`}>{story.title}</Link></h3>
    <p>{story.excerpt}</p>
    <div className="editorial-card-footer"><span><MapPin size={14} /> {destination?.name || 'Việt Nam'}</span><span>{story.readingMinutes} phút đọc</span></div>
    <Link className="card-link" to={`/stories/${story.slug}`}>Đọc câu chuyện <ArrowUpRight size={15} /></Link>
  </article>;
}

function CommunityPostCard({ post, onLike, onBookmark }) {
  return <article className="community-post-card"><div className="community-post-meta"><span>{post.category?.name || 'Cộng đồng'}</span><span>{post.destination?.name || 'Việt Nam'}</span></div><h2><Link to={`/community/${post.id}`}>{post.revision.title}</Link></h2><p>{post.revision.body.length > 260 ? `${post.revision.body.slice(0, 260)}…` : post.revision.body}</p><div className="community-post-byline"><span>{post.author.displayName}</span><time dateTime={post.createdAt}>{new Date(post.createdAt).toLocaleDateString('vi-VN')}</time><Link className="text-link" to={`/community/${post.id}`}>Đọc bài viết <ArrowRight size={14} /></Link></div><div className="community-card-actions"><button type="button" className={`text-button ${post.isLiked ? 'is-active' : ''}`} aria-label={post.isLiked ? 'Bỏ thích bài viết' : 'Thích bài viết'} onClick={() => onLike(post)}><Heart size={15} fill={post.isLiked ? 'currentColor' : 'none'} /> {post.likeCount}</button><Link className="text-button" to={`/community/${post.id}#comments`}><NotebookPen size={15} /> {post.commentCount}</Link><button type="button" className={`text-button ${post.isBookmarked ? 'is-active' : ''}`} aria-label={post.isBookmarked ? 'Bỏ lưu bài viết' : 'Lưu bài viết'} onClick={() => onBookmark(post)}><Bookmark size={15} fill={post.isBookmarked ? 'currentColor' : 'none'} /> {post.isBookmarked ? 'Đã lưu' : 'Lưu'}</button></div></article>;
}

function HomePage() {
  const [destinations, setDestinations] = useState([]);
  const [stories, setStories] = useState(STATIC_DEMO ? editorialStories : []);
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
  useEffect(() => {
    if (STATIC_DEMO) return;
    api('/stories').then(({ stories: rows }) => setStories(rows)).catch((e) => setError(e.message));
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
        <div className="hero-note"><span className="note-star">✳</span><span>{destinations.length || 8} điểm đến<br /><b>đang chờ bạn</b></span><span className="note-sep" /><span>4 tâm trạng<br /><b>để bắt đầu</b></span></div>
      </div>
      <div className="hero-visual"><div className="hero-photo"><Image src="https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1400&q=85" alt="Ruộng bậc thang miền núi Việt Nam" /><div className="photo-caption"><span>01 — HÀ GIANG</span><span>VẺ ĐẸP TRÊN NHỮNG CUNG ĐƯỜNG</span></div></div><div className="hero-stamp"><span>VIỆT NAM</span><strong>VN</strong><small>20° 15' N · 105° 58' E</small></div><div className="hero-side-note">MADE FOR THE<br />WAY YOU FEEL <ArrowDown size={15} /></div></div>
    </section>
    <section className="mood-section section-pad"><div className="wrap"><div className="section-heading"><div><p className="eyebrow">01 / TÂM TRẠNG CỦA BẠN</p><h2>Hôm nay, bạn muốn<br /><em>đi theo cách nào?</em></h2></div><Link className="text-link" to="/destinations">Tất cả điểm đến <ArrowUpRight size={15} /></Link></div><div className="mood-grid">{moods.map((mood, i) => <Link to={`/destinations?mood=${mood.slug}`} className={`mood-card mood-${i}`} key={mood.slug}><span className="mood-icon">{mood.icon}</span><span className="mood-en">{mood.en}</span><h3>{mood.name}</h3><p>{mood.copy}</p><ArrowUpRight className="mood-arrow" size={18} /></Link>)}</div></div></section>
    <section className="featured-section section-pad"><div className="wrap"><div className="section-heading"><div><p className="eyebrow">02 / NHỮNG ĐIỂM DỪNG ĐẦU TIÊN</p><h2>Việt Nam, qua<br /><em>những điều thân quen.</em></h2></div><Link className="text-link" to="/destinations">Xem tất cả {destinations.length || 8} điểm đến <ArrowUpRight size={15} /></Link></div>{error && <p className="form-error" role="alert">{error}</p>}<div className="destination-grid">{destinations.slice(0, 4).map((destination, i) => <DestinationCard key={destination.id} destination={destination} index={i} favoriteIds={favoriteIds} onFavorite={toggleFavorite} />)}</div></div></section>
    <section className="editorial-preview section-pad"><div className="wrap"><div className="section-heading"><div><p className="eyebrow">03 / CHUYỆN & VĂN HÓA</p><h2>Đọc một miền đất<br /><em>qua những câu chuyện.</em></h2></div><Link className="text-link" to="/stories">Tất cả câu chuyện <ArrowUpRight size={15} /></Link></div><div className="editorial-grid">{stories.slice(0, 3).map((story, i) => <EditorialCard key={story.slug} story={story} index={i} />)}</div><div className="hidden-teaser"><div><p className="eyebrow">RẼ KHỎI LỐI QUEN</p><h3>Thử tìm một Việt Nam <em>ít người biết.</em></h3></div><Link className="button button-outline" to="/hidden-vietnam">Khám phá những góc lặng <ArrowRight size={16} /></Link></div></div></section>
    <section className="passport-promo"><div className="promo-inner wrap"><div className="passport-illustration"><div className="passport-cover"><span>THE SOCIALIST REPUBLIC OF VIETNAM</span><div className="passport-emblem">✳</div><strong>HỘ CHIẾU<br />DU LỊCH</strong><span>PASSPORT · VIETNAM</span></div><span className="floating-stamp stamp-one">✳<small>HÀ NỘI</small></span><span className="floating-stamp stamp-two">⌂<small>HỘI AN</small></span></div><div className="promo-copy"><p className="eyebrow">04 / NHẬT KÝ CỦA RIÊNG BẠN</p><h2>Mỗi dấu mộc,<br /><em>một câu chuyện.</em></h2><p>Trả lời một vài câu hỏi nhỏ, mang về dấu mộc của riêng mình. Gom góp những cuộc gặp gỡ với Việt Nam trong cuốn hộ chiếu số.</p><Link className="button button-light" to={user ? '/passport' : '/register'}>Mở hộ chiếu của bạn <ArrowRight size={17} /></Link></div></div></section>
    <section className="how-section section-pad"><div className="wrap"><div className="section-heading"><div><p className="eyebrow">05 / BẮT ĐẦU THẬT DỄ</p><h2>Một hành trình nhỏ,<br /><em>ba bước thôi.</em></h2></div></div><div className="steps">{[['01','Chọn cảm xúc','Bạn muốn nghỉ ngơi, phiêu lưu, tìm về ký ức hay ngắm cảnh?'],['02','Khám phá một miền','Đọc câu chuyện, tìm hiểu văn hoá và những điều thú vị ở nơi ấy.'],['03','Giữ lại dấu mộc','Trả lời quiz, sưu tập dấu mộc và viết tiếp cuốn hộ chiếu của riêng mình.']].map(([no,title,copy]) => <div className="step" key={no}><span>{no}</span><h3>{title}</h3><p>{copy}</p></div>)}</div></div></section>
    <section className="closing-cta"><p className="eyebrow">VẪN CÒN NHIỀU ĐIỀU ĐANG ĐỢI</p><h2>Việt Nam đẹp nhất<br /><em>khi bạn thật sự hiện diện.</em></h2><Link className="button" to="/destinations">Chọn điểm đến đầu tiên <ArrowRight size={17} /></Link></section>
  </Layout>;
}

function DestinationsPage() {
  const [destinations, setDestinations] = useState([]);
  const [filterOptions, setFilterOptions] = useState({ provinces: [], durations: [] });
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0 });
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const search = searchParams.get('search') || '';
  const mood = searchParams.get('mood') || '';
  const budget = searchParams.get('budget') || '';
  const province = searchParams.get('province') || '';
  const duration = searchParams.get('duration') || '';
  const page = Number(searchParams.get('page') || 1);
  const [searchText, setSearchText] = useState(search);
  useEffect(() => {
    if (STATIC_DEMO) {
      setDestinations(demoDestinations);
      setFilterOptions({
        provinces: [...new Set(demoDestinations.map((item) => item.province).filter(Boolean))].sort(),
        durations: [...new Set(demoDestinations.map((item) => item.duration).filter(Boolean))].sort(),
      });
      setPagination({ page: 1, limit: 12, total: demoDestinations.length });
      setLoading(false);
      return;
    }
    let active = true;
    const query = new URLSearchParams({ page: String(page), limit: '12' });
    if (search) query.set('search', search);
    if (mood) query.set('mood', mood);
    if (budget) query.set('budget', budget);
    if (province) query.set('province', province);
    if (duration) query.set('duration', duration);
    setLoading(true);
    api(`/destinations?${query}`).then(({ destinations: rows, pagination: pageInfo }) => {
      if (!active) return;
      setDestinations(rows);
      setPagination(pageInfo);
      setError('');
    }).catch((requestError) => {
      if (active) setError(requestError.message);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [search, mood, budget, province, duration, page]);
  useEffect(() => {
    if (STATIC_DEMO) return;
    api('/destination-filters').then(setFilterOptions).catch((requestError) => setError(requestError.message));
  }, []);
  useEffect(() => setSearchText(search), [search]);
  useEffect(() => { if (!STATIC_DEMO && user) api('/users/me/favorites').then(({ favorites }) => setFavoriteIds(favorites.map((f) => f.destinationId))).catch((e) => setError(e.message)); }, [user]);
  const filtered = useMemo(() => STATIC_DEMO ? destinations.filter((d) =>
    (!search || `${d.name} ${d.province}`.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi'))) &&
    (!mood || d.moods?.some((m) => m.slug === mood)) && (!budget || d.budget === budget) &&
    (!province || d.province === province) && (!duration || d.duration === duration)) : destinations, [destinations, search, mood, budget, province, duration]);
  const pageCount = Math.max(1, Math.ceil((STATIC_DEMO ? filtered.length : pagination.total) / pagination.limit));
  const visibleDestinations = STATIC_DEMO ? filtered.slice((page - 1) * pagination.limit, page * pagination.limit) : filtered;
  function updateFilter(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    next.delete('page');
    setSearchParams(next);
  }
  function updatePage(nextPage) {
    const next = new URLSearchParams(searchParams);
    if (nextPage > 1) next.set('page', String(nextPage)); else next.delete('page');
    setSearchParams(next);
  }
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
    <section className="collection wrap"><div className="filters"><label className="search-box"><Search size={17} /><input value={searchText} placeholder="Tìm điểm đến..." onChange={(e) => { setSearchText(e.target.value); updateFilter('search', e.target.value); }} /></label>
      <StyledSelect label="Lọc theo tâm trạng" icon={Compass} value={mood} onChange={(value) => updateFilter('mood', value)} options={[{ value: '', label: 'Mọi tâm trạng' }, ...moods.map((item) => ({ value: item.slug, label: item.name }))]} />
      <StyledSelect label="Lọc theo ngân sách" value={budget} onChange={(value) => updateFilter('budget', value)} options={['', 'Tiết kiệm', 'Trung bình', 'Cao cấp'].map((item, index) => ({ value: item, label: item || 'Mọi ngân sách' }))} />
      <StyledSelect label="Lọc theo tỉnh thành" value={province} onChange={(value) => updateFilter('province', value)} options={[{ value: '', label: 'Mọi tỉnh/thành' }, ...filterOptions.provinces.map((item) => ({ value: item, label: item }))]} />
      <StyledSelect label="Lọc theo thời lượng" value={duration} onChange={(value) => updateFilter('duration', value)} options={[{ value: '', label: 'Mọi thời lượng' }, ...filterOptions.durations.map((item) => ({ value: item, label: item }))]} />
      <span className="results-count">{STATIC_DEMO ? filtered.length : pagination.total} điểm đến</span>{(search || mood || budget || province || duration) && <button className="reset-link" onClick={() => { setSearchText(''); setSearchParams({}); }}>Xóa bộ lọc <X size={14} /></button>}</div>
      {error && <p className="form-error" role="alert">{error}</p>}{loading ? <div className="loading">Đang tìm điểm đến...</div> : visibleDestinations.length ? <><div className="destination-grid collection-grid">{visibleDestinations.map((destination, i) => <DestinationCard key={destination.id} destination={destination} index={i} favoriteIds={favoriteIds} onFavorite={toggleFavorite} />)}</div>{pageCount > 1 && <nav className="pagination" aria-label="Phân trang điểm đến"><button className="text-button" disabled={page <= 1} onClick={() => updatePage(page - 1)}>Trước</button><span>Trang {page} / {pageCount}</span><button className="text-button" disabled={page >= pageCount} onClick={() => updatePage(page + 1)}>Tiếp</button></nav>}</> : !error && <div className="empty-state"><Compass size={30} /><h3>Chưa tìm thấy nơi phù hợp</h3><p>Thử thay đổi từ khoá hoặc bộ lọc nhé.</p><button className="text-link" onClick={() => { setSearchText(''); setSearchParams({}); }}>Xóa bộ lọc</button></div>}
    </section>
  </Layout>;
}

function StoriesPage() {
  const [stories, setStories] = useState(STATIC_DEMO ? editorialStories : []);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: editorialStories.length });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => {
    if (STATIC_DEMO) {
      setStories(editorialStories);
      setCategories([...new Set(editorialStories.map((story) => story.category))].sort());
      setPagination({ page, limit: 12, total: editorialStories.length });
      setLoading(false);
      return;
    }
    let active = true;
    const query = new URLSearchParams({ page: String(page), limit: '12' });
    if (search) query.set('search', search);
    if (category) query.set('category', category);
    setLoading(true);
    api(`/stories?${query}`).then(({ stories: rows, categories: allCategories, pagination: pageInfo }) => {
      if (!active) return;
      setStories(rows);
      setCategories(allCategories);
      setPagination(pageInfo);
      setError('');
    }).catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [search, category, page]);
  const filtered = useMemo(() => STATIC_DEMO ? stories.filter((story) =>
    (!category || story.category === category)
    && (!search || `${story.title} ${story.excerpt} ${story.category}`.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi')))) : stories, [stories, category, search]);
  const totalStories = STATIC_DEMO ? filtered.length : pagination.total;
  const visibleStories = STATIC_DEMO ? filtered.slice((page - 1) * pagination.limit, page * pagination.limit) : filtered;
  const pageCount = Math.max(1, Math.ceil(totalStories / pagination.limit));
  function updateSearch(value) { setSearch(value); setPage(1); }
  function updateCategory(value) { setCategory(value); setPage(1); }
  return <Layout><section className="editorial-hero wrap"><p className="eyebrow">SỔ TAY KHÁM PHÁ / 02</p><h1>Chuyện kể<br /><em>từ những miền đất.</em></h1><p>Gặp gỡ âm nhạc, di sản và cảnh quan Việt Nam qua những bài viết ngắn có dẫn nguồn.</p><Link className="text-link" to="/hidden-vietnam">Muốn rẽ khỏi lối quen? Tìm những góc ít người biết <ArrowRight size={15} /></Link></section>
    <section className="editorial-list wrap"><div className="editorial-filters"><label className="search-box"><Search size={17} /><input aria-label="Tìm câu chuyện" value={search} placeholder="Tìm câu chuyện..." onChange={(e) => updateSearch(e.target.value)} /></label><StyledSelect label="Lọc theo chủ đề" value={category} onChange={updateCategory} options={[{ value: '', label: 'Mọi chủ đề' }, ...categories.map((item) => ({ value: item, label: item }))]} /><span className="results-count">{totalStories} câu chuyện</span></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {loading ? <div className="loading">Đang mở sổ tay câu chuyện...</div> : visibleStories.length ? <><div className="editorial-grid">{visibleStories.map((story, i) => <EditorialCard key={story.slug} story={story} index={(page - 1) * pagination.limit + i} />)}</div>{pageCount > 1 && <nav className="pagination" aria-label="Phân trang câu chuyện"><button className="text-button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Trước</button><span>Trang {page} / {pageCount}</span><button className="text-button" disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)}>Tiếp</button></nav>}</> : <div className="empty-state"><Search size={30} /><h3>Chưa tìm thấy câu chuyện</h3><p>Thử một từ khóa hoặc chủ đề khác nhé.</p></div>}
    </section>
  </Layout>;
}

function StoryDetailPage() {
  const { slug } = useParams();
  const [story, setStory] = useState(STATIC_DEMO ? editorialStories.find((item) => item.slug === slug) || null : null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    setError('');
    if (STATIC_DEMO) {
      setStory(editorialStories.find((item) => item.slug === slug) || null);
      setLoading(false);
      return;
    }
    api(`/stories/${encodeURIComponent(slug)}`).then(({ story: item }) => setStory(item)).catch((e) => { setStory(null); setError(e.message); }).finally(() => setLoading(false));
  }, [slug]);
  function calculateDistance() {
    if (!destination?.latitude || !destination?.longitude) {
      setDistanceInfo('Tọa độ điểm đến đang được cập nhật.');
      return;
    }
    if (!navigator.geolocation) {
      setDistanceInfo('Trình duyệt không hỗ trợ vị trí.');
      return;
    }
    navigator.geolocation.getCurrentPosition((position) => {
      const toRadians = (value) => value * Math.PI / 180;
      const lat1 = position.coords.latitude;
      const lon1 = position.coords.longitude;
      const lat2 = Number(destination.latitude);
      const lon2 = Number(destination.longitude);
      const dLat = toRadians(lat2 - lat1);
      const dLon = toRadians(lon2 - lon1);
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
      const km = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      setDistanceInfo(`Khoảng cách đường chim bay: khoảng ${Math.round(km).toLocaleString('vi-VN')} km.`);
    }, () => setDistanceInfo('Không thể truy cập vị trí hiện tại.'));
  }
  if (loading) return <Layout><div className="loading">Đang mở câu chuyện...</div></Layout>;
  if (!story) return <Layout><div className="empty-state"><p className="eyebrow">SỔ TAY KHÁM PHÁ</p><h2>{error || 'Không tìm thấy câu chuyện.'}</h2><Link className="button" to="/stories">Quay lại câu chuyện <ArrowRight size={16} /></Link></div></Layout>;
  const destination = story.destinationName
    ? { name: story.destinationName }
    : demoDestinations.find((item) => item.slug === story.destinationSlug);
  const destinationLink = story.destinationSlug
    ? <Link className="text-link" to={`/destinations/${story.destinationSlug}`}>Mở trang điểm đến <ArrowRight size={15} /></Link>
    : <span className="muted-copy">Câu chuyện chưa gắn với một điểm đến cụ thể.</span>;
  return <Layout><article className="story-detail-page wrap"><div className="breadcrumbs"><Link to="/">Trang chủ</Link><span>/</span><Link to="/stories">Chuyện & văn hóa</Link><span>/</span><span>{story.category}</span></div>
    <header className="story-detail-heading"><p className="eyebrow">{story.category}</p><h1>{story.title}</h1><p className="story-lead">{story.excerpt}</p><div className="story-meta"><span>{story.readingMinutes} phút đọc</span><span><MapPin size={14} /> {destination?.name || 'Việt Nam'}</span></div></header>
    {story.coverImage && <Image className="story-detail-cover" src={story.coverImage} alt={story.title} />}
    <div className="story-detail-grid"><div className="story-article">{story.sections.map((section) => <section key={section.heading}><h2>{section.heading}</h2>{section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</section>)}</div>
      <aside className="story-aside"><p className="eyebrow">ĐỌC TIẾP</p><h2>Ghé thăm<br /><em>{destination?.name || 'nơi này'}.</em></h2><p>Tìm hiểu thêm về điểm đến và những trải nghiệm tại địa phương.</p>{destinationLink}<div className="source-list"><h3>Nguồn tham khảo</h3>{story.sources.map((source) => <a href={source.url} key={source.url} target="_blank" rel="noreferrer">{source.title} <ArrowUpRight size={13} /></a>)}</div></aside>
    </div>
  </article></Layout>;
}

function HiddenVietnamPage() {
  const [places, setPlaces] = useState(STATIC_DEMO ? hiddenPlaces : []);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: hiddenPlaces.length });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  useEffect(() => {
    if (STATIC_DEMO) {
      setPlaces(hiddenPlaces);
      setPagination({ page, limit: 12, total: hiddenPlaces.length });
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    api(`/hidden-vietnam?page=${page}&limit=12`).then(({ places: rows, pagination: pageInfo }) => {
      if (!active) return;
      setPlaces(rows);
      setPagination(pageInfo);
      setError('');
    }).catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page]);
  const pageCount = Math.max(1, Math.ceil((STATIC_DEMO ? hiddenPlaces.length : pagination.total) / pagination.limit));
  const visiblePlaces = STATIC_DEMO ? places.slice((page - 1) * pagination.limit, page * pagination.limit) : places;
  return <Layout><section className="hidden-hero wrap"><p className="eyebrow">SỔ TAY KHÁM PHÁ / 03</p><h1>Việt Nam<br /><em>ngoài lối quen.</em></h1><p>Vài gợi ý để đi chậm, mở rộng hành trình và tìm thêm những nơi chốn đáng nhớ.</p><p className="muted-copy">Thông tin tham khảo từ Vietnam Tourism. Hãy kiểm tra điều kiện tham quan và hướng dẫn tại địa phương trước khi đi.</p></section>
    <section className="hidden-list wrap">{error && <p className="form-error" role="alert">{error}</p>}{loading ? <div className="loading">Đang tìm những góc lặng...</div> : visiblePlaces.length ? <><div className="hidden-grid">{visiblePlaces.map((place, i) => {
      const destination = place.destinationName
        ? { name: place.destinationName }
        : demoDestinations.find((item) => item.slug === place.destinationSlug);
      return <article className="hidden-card" key={place.slug}>{place.coverImage && <Image className="hidden-card-image" src={place.coverImage} alt={place.title} />}<div className="hidden-card-meta"><span>{String((page - 1) * pagination.limit + i + 1).padStart(2, '0')}</span><span>{destination?.name || place.province || 'Việt Nam'}</span></div><h2>{place.title}</h2><p>{place.summary}</p><div className="hidden-card-links">{place.destinationSlug ? <Link className="text-link" to={`/destinations/${place.destinationSlug}`}>Khám phá khu vực <ArrowRight size={15} /></Link> : <span className="muted-copy">{place.province || 'Việt Nam'}</span>}{place.source?.url && <a href={place.source.url} target="_blank" rel="noreferrer">Nguồn tham khảo <ArrowUpRight size={13} /></a>}</div></article>;
    })}</div>{pageCount > 1 && <nav className="pagination" aria-label="Phân trang gợi ý"><button className="text-button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Trước</button><span>Trang {page} / {pageCount}</span><button className="text-button" disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)}>Tiếp</button></nav>}</> : <div className="empty-state"><h3>Chưa có gợi ý nào</h3></div>}</section>
  </Layout>;
}

function CommunityFeedPage() {
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (STATIC_DEMO) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const query = category ? `?category=${encodeURIComponent(category)}` : '';
    api(`/posts${query}`).then(({ posts: rows }) => { setPosts(rows); setError(''); }).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [category, user?.id]);
  useEffect(() => {
    if (!STATIC_DEMO) api('/post-categories').then(({ categories: rows }) => setCategories(rows)).catch((e) => setError(e.message));
  }, []);
  async function toggleInteraction(post, interaction) {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    const isActive = interaction === 'like' ? post.isLiked : post.isBookmarked;
    const route = `/posts/${post.id}/${interaction === 'like' ? 'like' : 'bookmark'}`;
    try {
      await api(route, { method: isActive ? 'DELETE' : 'POST' });
      setPosts((current) => current.map((item) => item.id !== post.id ? item : {
        ...item,
        isLiked: interaction === 'like' ? !isActive : item.isLiked,
        isBookmarked: interaction === 'bookmark' ? !isActive : item.isBookmarked,
        likeCount: interaction === 'like' ? item.likeCount + (isActive ? -1 : 1) : item.likeCount,
      }));
    } catch (e) { setError(e.message); }
  }
  if (STATIC_DEMO) return <Layout><section className="static-feature wrap"><p className="eyebrow">CỘNG ĐỒNG VIETSTAMP</p><h1>Bài viết cộng đồng<br /><em>cần backend hoạt động.</em></h1><p>Bản GitHub Pages không kết nối PostgreSQL nên không thể tải bài viết. Chạy ứng dụng local để sử dụng cộng đồng.</p><Link className="button" to="/">Về trang chủ <ArrowRight size={16} /></Link></section></Layout>;
  return <Layout><section className="community-page wrap"><header className="community-heading"><div><p className="eyebrow">NHỮNG CHUYẾN ĐI ĐƯỢC KỂ LẠI</p><h1>Cộng đồng<br /><em>người lữ hành.</em></h1><p>Chia sẻ trải nghiệm cá nhân, khám phá từ địa phương và những câu chuyện trên đường đi.</p></div><Link className="button" to="/community/new"><FileText size={16} /> Viết bài</Link></header>
    <div className="community-toolbar"><span>{category ? categories.find((item) => item.slug === category)?.name : 'Bài viết đã được duyệt'}</span><label className="select-box"><select aria-label="Lọc bài viết theo chủ đề" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">Mọi chủ đề</option>{categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select><ChevronDown size={15} /></label></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {loading ? <div className="loading">Đang mở cộng đồng...</div> : posts.length ? <div className="community-post-list">{posts.map((post) => <CommunityPostCard key={post.id} post={post} onLike={(item) => toggleInteraction(item, 'like')} onBookmark={(item) => toggleInteraction(item, 'bookmark')} />)}</div> : <div className="empty-state"><Compass size={30} /><h2>Chưa có bài viết được duyệt</h2><p>Bài gửi lên sẽ xuất hiện sau khi được kiểm duyệt.</p>{user && <Link className="text-link" to="/community/new">Chia sẻ chuyến đi của bạn <ArrowRight size={15} /></Link>}</div>}
  </section></Layout>;
}

function CommunityPostPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentBody, setCommentBody] = useState('');
  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState('other');
  const [reportDetails, setReportDetails] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    api(`/posts/${encodeURIComponent(id)}`).then(async ({ post: item }) => {
      setPost(item);
      setError('');
      if (item.likeCount !== undefined) {
        try {
          const { comments: rows } = await api(`/posts/${encodeURIComponent(id)}/comments`);
          setComments(rows);
        } catch (e) { setError(e.message); }
      } else setComments([]);
    }).catch((e) => { setPost(null); setError(e.message); }).finally(() => setLoading(false));
  }, [id]);
  async function toggleInteraction(interaction) {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    const isActive = interaction === 'like' ? post.isLiked : post.isBookmarked;
    const route = `/posts/${post.id}/${interaction === 'like' ? 'like' : 'bookmark'}`;
    setBusy(true);
    setError('');
    try {
      await api(route, { method: isActive ? 'DELETE' : 'POST' });
      const { post: refreshed } = await api(`/posts/${post.id}`);
      setPost(refreshed);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  async function addComment(event) {
    event.preventDefault();
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { comment } = await api(`/posts/${post.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body: commentBody }),
      });
      setComments((current) => [...current, comment]);
      setPost((current) => ({ ...current, commentCount: current.commentCount + 1 }));
      setCommentBody('');
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  async function deleteComment(commentId) {
    setBusy(true);
    setError('');
    try {
      await api(`/posts/${post.id}/comments/${commentId}`, { method: 'DELETE' });
      setComments((current) => current.filter((comment) => comment.id !== commentId));
      setPost((current) => ({ ...current, commentCount: Math.max(0, current.commentCount - 1) }));
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  async function submitReport(event) {
    event.preventDefault();
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    const path = reportTarget?.commentId
      ? `/posts/${post.id}/comments/${reportTarget.commentId}/reports`
      : `/posts/${post.id}/reports`;
    try {
      await api(path, {
        method: 'POST',
        body: JSON.stringify({ reason: reportReason, details: reportDetails }),
      });
      setNotice('Cảm ơn bạn đã gửi báo cáo. Moderator sẽ xem xét nội dung này.');
      setReportTarget(null);
      setReportDetails('');
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  if (loading) return <Layout><div className="loading">Đang mở bài viết...</div></Layout>;
  if (!post) return <Layout><div className="empty-state"><p className="eyebrow">CỘNG ĐỒNG VIETSTAMP</p><h2>{error || 'Không tìm thấy bài viết.'}</h2><Link className="button" to="/community">Quay lại cộng đồng <ArrowRight size={16} /></Link></div></Layout>;
  const revision = post.revision;
  const isOwner = (post.author?.id || post.authorId) === user?.id;
  const statusNames = { draft: 'BẢN NHÁP RIÊNG TƯ', pending: 'ĐANG CHỜ DUYỆT', rejected: 'CẦN CHỈNH SỬA' };
  const isPublished = post.likeCount !== undefined;
  return <Layout><article className="community-detail wrap"><div className="breadcrumbs"><Link to="/">Trang chủ</Link><span>/</span><Link to="/community">Cộng đồng</Link><span>/</span><span>{revision.title}</span></div>{isOwner && revision.status !== 'approved' && <p className="eyebrow community-status">{statusNames[revision.status] || 'BÀI VIẾT RIÊNG TƯ'}</p>}<header><p className="eyebrow">{post.category?.name || 'CHUYỆN CỦA NGƯỜI LỮ HÀNH'}{post.destination?.name ? ` · ${post.destination.name}` : ''}</p><h1>{revision.title}</h1><p className="community-byline">{post.author?.displayName || 'Bài viết của bạn'} · {new Date(post.createdAt).toLocaleDateString('vi-VN')}</p></header>{isOwner && revision.rejectionReason && <p className="form-error">Góp ý kiểm duyệt: {revision.rejectionReason}</p>}<div className="community-article-body">{revision.body.split(/\n{2,}/).map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 20)}`}>{paragraph}</p>)}</div>
    {error && <p className="form-error" role="alert">{error}</p>}{notice && <p className="form-success" role="status">{notice}</p>}
    {isPublished && <><div className="community-engagement"><button type="button" className={`text-button ${post.isLiked ? 'is-active' : ''}`} onClick={() => toggleInteraction('like')} disabled={busy} aria-label={post.isLiked ? 'Bỏ thích bài viết' : 'Thích bài viết'}><Heart size={16} fill={post.isLiked ? 'currentColor' : 'none'} /> {post.likeCount} lượt thích</button><button type="button" className={`text-button ${post.isBookmarked ? 'is-active' : ''}`} onClick={() => toggleInteraction('bookmark')} disabled={busy} aria-label={post.isBookmarked ? 'Bỏ lưu bài viết' : 'Lưu bài viết'}><Bookmark size={16} fill={post.isBookmarked ? 'currentColor' : 'none'} /> {post.isBookmarked ? 'Đã lưu' : 'Lưu vào thư viện'}</button><button type="button" className="text-button" onClick={() => setReportTarget({ post: true })}><Flag size={15} /> Báo cáo</button></div>
      {reportTarget?.post && <form className="community-report-form" onSubmit={submitReport}><label>LÝ DO BÁO CÁO<select value={reportReason} onChange={(event) => setReportReason(event.target.value)}><option value="spam">Spam hoặc quảng cáo</option><option value="harassment">Quấy rối hoặc thù ghét</option><option value="misinformation">Thông tin sai lệch</option><option value="other">Lý do khác</option></select></label><label>CHI TIẾT (KHÔNG BẮT BUỘC)<textarea maxLength="1000" rows="3" value={reportDetails} onChange={(event) => setReportDetails(event.target.value)} /></label><div className="community-form-actions"><button type="button" className="text-button" onClick={() => setReportTarget(null)}>Hủy</button><button className="button" disabled={busy}>Gửi báo cáo <Flag size={15} /></button></div></form>}
      <section className="community-comments" id="comments"><div className="personal-section-heading"><div><p className="eyebrow">GHI LẠI LỜI CHIA SẺ</p><h2>Bình luận <em>{comments.length}.</em></h2></div></div>
        {user ? <form className="community-comment-form" onSubmit={addComment}><label htmlFor="community-comment">Chia sẻ suy nghĩ của bạn</label><textarea id="community-comment" required minLength="1" maxLength="2000" rows="3" value={commentBody} onChange={(event) => setCommentBody(event.target.value)} /><button className="button" disabled={busy || !commentBody.trim()}>Gửi bình luận <Send size={15} /></button></form> : <p className="muted-copy"><Link to={`/login?next=${encodeURIComponent(window.location.pathname)}`}>Đăng nhập</Link> để tham gia cuộc trò chuyện.</p>}
        {comments.length ? <div className="community-comment-list">{comments.map((comment) => <article className="community-comment" key={comment.id}><div><b>{comment.authorName}</b><time dateTime={comment.createdAt}>{new Date(comment.createdAt).toLocaleDateString('vi-VN')}</time></div><p>{comment.body}</p><div className="community-comment-actions">{user?.id !== comment.authorId && <button type="button" className="text-button" onClick={() => { setReportTarget({ commentId: comment.id }); setReportDetails(''); }}><Flag size={13} /> Báo cáo</button>}{user?.id === comment.authorId && <button type="button" className="text-button" disabled={busy} onClick={() => deleteComment(comment.id)}>Xóa</button>}</div></article>)}</div> : <p className="muted-copy">Chưa có bình luận. Hãy là người đầu tiên chia sẻ.</p>}
        {reportTarget?.commentId && <form className="community-report-form" onSubmit={submitReport}><label>LÝ DO BÁO CÁO BÌNH LUẬN<select value={reportReason} onChange={(event) => setReportReason(event.target.value)}><option value="spam">Spam hoặc quảng cáo</option><option value="harassment">Quấy rối hoặc thù ghét</option><option value="misinformation">Thông tin sai lệch</option><option value="other">Lý do khác</option></select></label><label>CHI TIẾT (KHÔNG BẮT BUỘC)<textarea maxLength="1000" rows="3" value={reportDetails} onChange={(event) => setReportDetails(event.target.value)} /></label><div className="community-form-actions"><button type="button" className="text-button" onClick={() => setReportTarget(null)}>Hủy</button><button className="button" disabled={busy}>Gửi báo cáo <Flag size={15} /></button></div></form>}
      </section></>}
    <Link className="text-link" to="/community">Trở về cộng đồng <ArrowLeft size={15} /></Link></article></Layout>;
}

function CommunityComposerPage() {
  const [categories, setCategories] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [categorySlug, setCategorySlug] = useState('');
  const [destinationId, setDestinationId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    Promise.all([api('/post-categories'), api('/destinations')])
      .then(([categoryData, destinationData]) => {
        setCategories(categoryData.categories);
        setDestinations(destinationData.destinations);
        setCategorySlug(categoryData.categories[0]?.slug || '');
      })
      .catch((e) => setError(e.message));
  }, []);
  async function save(action) {
    setBusy(true);
    setError('');
    try {
      const { post } = await api('/posts', {
        method: 'POST',
        body: JSON.stringify({
          title,
          body,
          categorySlug,
          destinationId: destinationId ? Number(destinationId) : null,
          action,
        }),
      });
      navigate(`/community/${post.id}`);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  if (STATIC_DEMO) return <Layout><div className="empty-state"><h2>Chức năng này cần backend.</h2><Link to="/community" className="text-link">Quay lại cộng đồng <ArrowRight size={15} /></Link></div></Layout>;
  return <Layout><section className="community-composer wrap"><div className="breadcrumbs"><Link to="/">Trang chủ</Link><span>/</span><Link to="/community">Cộng đồng</Link><span>/</span><span>Viết bài</span></div><header><p className="eyebrow">MỘT CÂU CHUYỆN CỦA RIÊNG BẠN</p><h1>Ghi lại chuyến đi<br /><em>theo cách của bạn.</em></h1><p>Bài gửi duyệt chỉ xuất hiện công khai sau khi được moderator hoặc admin phê duyệt.</p></header>
    <form className="community-form" onSubmit={(e) => { e.preventDefault(); save('submit'); }}><label>TIÊU ĐỀ<input required minLength="3" maxLength="180" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Một điều bạn muốn kể" /></label><label>CHỦ ĐỀ<select required value={categorySlug} onChange={(e) => setCategorySlug(e.target.value)}>{categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label><label>ĐIỂM ĐẾN (KHÔNG BẮT BUỘC)<select value={destinationId} onChange={(e) => setDestinationId(e.target.value)}><option value="">Chưa gắn điểm đến</option>{destinations.map((item) => <option key={item.id} value={item.id}>{item.name} — {item.province}</option>)}</select></label><label>NỘI DUNG<textarea required minLength="20" maxLength="20000" rows="12" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Chia sẻ trải nghiệm cá nhân của bạn..." /></label>{error && <p className="form-error" role="alert">{error}</p>}<div className="community-form-actions"><button className="button button-outline" type="button" onClick={() => save('draft')} disabled={busy}>{busy ? 'Đang lưu...' : 'Lưu bản nháp'} <Bookmark size={15} /></button><button className="button" type="submit" disabled={busy || !categories.length}>{busy ? 'Đang gửi...' : 'Gửi kiểm duyệt'} <Send size={15} /></button></div></form>
  </section></Layout>;
}

function ModerationPage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [reports, setReports] = useState([]);
  const [reasons, setReasons] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const canModerate = user && ['moderator', 'admin'].includes(user.role);
  useEffect(() => {
    if (!canModerate) { setLoading(false); return; }
    Promise.all([api('/moderation/posts/pending'), api('/moderation/reports/pending')])
      .then(([postData, reportData]) => { setPosts(postData.posts); setReports(reportData.reports); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [canModerate]);
  async function review(postId, action) {
    setBusyId(postId);
    setError('');
    try {
      await api(`/moderation/posts/${postId}/${action}`, {
        method: 'PATCH',
        ...(action === 'reject' ? { body: JSON.stringify({ reason: reasons[postId] || '' }) } : {}),
      });
      setPosts((current) => current.filter((post) => post.id !== postId));
    } catch (e) { setError(e.message); } finally { setBusyId(null); }
  }
  async function reviewReport(reportId, action) {
    setBusyId(reportId);
    setError('');
    try {
      await api(`/moderation/reports/${reportId}/resolve`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      setReports((current) => current.filter((report) => report.id !== reportId));
    } catch (e) { setError(e.message); } finally { setBusyId(null); }
  }
  if (!canModerate) return <Layout><div className="empty-state"><p className="eyebrow">KIỂM DUYỆT</p><h2>Bạn không có quyền truy cập.</h2><Link className="text-link" to="/community">Quay lại cộng đồng <ArrowRight size={15} /></Link></div></Layout>;
  return <Layout><section className="moderation-page wrap"><header className="community-heading"><div><p className="eyebrow">KHÔNG GIAN KIỂM DUYỆT</p><h1>Bài viết<br /><em>đang chờ.</em></h1></div><span>{posts.length} bài cần xem · {reports.length} báo cáo</span></header>{error && <p className="form-error" role="alert">{error}</p>}{loading ? <div className="loading">Đang tải hàng chờ...</div> : <><section className="moderation-section"><div className="personal-section-heading"><div><p className="eyebrow">NỘI DUNG MỚI</p><h2>Bài gửi duyệt.</h2></div></div>{posts.length ? <div className="moderation-list">{posts.map((post) => <article className="moderation-card" key={post.id}><p className="eyebrow">BÀI #{post.id} · {post.authorName} · BẢN {post.revisionNumber}</p><h2>{post.title}</h2><p>{post.body}</p><label>GÓP Ý KHI TỪ CHỐI<textarea rows="2" value={reasons[post.id] || ''} onChange={(e) => setReasons((current) => ({ ...current, [post.id]: e.target.value }))} /></label><div className="community-form-actions"><button className="button button-outline" onClick={() => review(post.id, 'reject')} disabled={busyId === post.id || (reasons[post.id] || '').trim().length < 3}>Từ chối</button><button className="button" onClick={() => review(post.id, 'approve')} disabled={busyId === post.id}>{busyId === post.id ? 'Đang xử lý...' : 'Phê duyệt'} <Check size={15} /></button></div></article>)}</div> : <p className="muted-copy">Không có bài viết mới chờ duyệt.</p>}</section><section className="moderation-section"><div className="personal-section-heading"><div><p className="eyebrow">CỘNG ĐỒNG BÁO CÁO</p><h2>Nội dung <em>cần xem xét.</em></h2></div></div>{reports.length ? <div className="moderation-list">{reports.map((report) => <article className="moderation-card" key={report.id}><p className="eyebrow">BÁO CÁO #{report.id} · {report.reporterName} · {report.reason}</p><h2>{report.postTitle}</h2>{report.commentBody && <blockquote>{report.commentBody}</blockquote>}{report.details && <p>{report.details}</p>}<div className="community-form-actions"><button className="button button-outline" onClick={() => reviewReport(report.id, 'dismiss')} disabled={busyId === report.id}>Bỏ qua</button><button className="button" onClick={() => reviewReport(report.id, 'hide')} disabled={busyId === report.id}>Ẩn nội dung <Flag size={15} /></button></div></article>)}</div> : <p className="muted-copy">Không có báo cáo chờ xử lý.</p>}</section></>}</section></Layout>;
}

function DetailPage() {
  const { slug } = useParams();
  const [destination, setDestination] = useState(null);
  const [relatedStories, setRelatedStories] = useState([]);
  const [storiesError, setStoriesError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [distanceInfo, setDistanceInfo] = useState('');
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
  useEffect(() => {
    setStoriesError('');
    if (STATIC_DEMO) {
      setRelatedStories(editorialStories.filter((story) => story.destinationSlug === slug));
      return;
    }
    api(`/stories?destination=${encodeURIComponent(slug)}`).then(({ stories }) => setRelatedStories(stories)).catch((error) => { setRelatedStories([]); setStoriesError(error.message); });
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
    <section className="detail-hero"><div><div className="detail-image"><Image src={destination.coverImage} alt={`${destination.name} — ${imageAttributions[destination.slug]?.place || destination.province}`} /><span className="image-label">VIỆT NAM · {destination.province}</span></div>{imageAttributions[destination.slug] && <p className="photo-credit">Ảnh: <a href={imageAttributions[destination.slug].source} target="_blank" rel="noreferrer">{imageAttributions[destination.slug].creator} · {imageAttributions[destination.slug].license}</a></p>}</div><div className="detail-intro"><p className="eyebrow">{destination.province} / {destination.moods?.[0]?.name || 'KHÁM PHÁ'}</p><h1>{destination.name}<br /><em>đang chờ bạn.</em></h1><p>{destination.description}</p><div className="fact-row"><div><span>THỜI ĐIỂM ĐẸP</span><b>{destination.bestTime || 'Quanh năm'}</b></div><div><span>THỜI GIAN GỢI Ý</span><b>{destination.duration || '2–3 ngày'}</b></div><div><span>NGÂN SÁCH</span><b>{destination.budget || 'Trung bình'}</b></div>        </div>{(destination.latitude && destination.longitude) || destination.transportation ? <div className="destination-travel-info">{destination.latitude && destination.longitude && <><a className="text-link" href={`https://www.openstreetmap.org/?mlat=${destination.latitude}&mlon=${destination.longitude}#map=10/${destination.latitude}/${destination.longitude}`} target="_blank" rel="noreferrer">Mở bản đồ <ArrowUpRight size={15} /></a><button type="button" className="text-link" onClick={calculateDistance}>Tính khoảng cách từ vị trí tôi</button>{distanceInfo && <p>{distanceInfo}</p>}</>}<p>{destination.transportation?.recommendation || 'Nội dung phương tiện di chuyển đang được biên tập.'}</p>{destination.transportation?.options && <ul>{destination.transportation.options.map((option) => <li key={option}>{option}</li>)}</ul>}</div> : null}<button className="button" onClick={startQuiz}><Stamp size={17} /> Thử thách nhận dấu mộc</button></div></section>
    <section className="story-section"><div><p className="eyebrow">MỘT CHÚT VỀ NƠI NÀY</p><h2>Không chỉ là<br /><em>một điểm đến.</em></h2></div><p>{destination.description} {destination.shortDescription} Hãy dành thời gian đi chậm, trò chuyện với người địa phương và lưu lại những khoảnh khắc của riêng bạn.</p></section>
    {destination.highlights && <section className="destination-notes"><div className="destination-note-grid"><div><p className="eyebrow">ĐỪNG BỎ LỠ</p><h3>Những nơi <em>đáng ghé.</em></h3><ul>{destination.highlights.attractions?.map((place) => <li key={place}><MapPin size={14} /> {place}</li>)}</ul></div><div><p className="eyebrow">NẾM THỬ ĐỊA PHƯƠNG</p><h3>Một chút <em>hương vị.</em></h3><ul>{destination.highlights.cuisine?.map((food) => <li key={food}><Leaf size={14} /> {food}</li>)}</ul></div></div></section>}
    {storiesError && <p className="form-error" role="alert">{storiesError}</p>}{relatedStories.length > 0 && <section className="related-stories"><div className="section-heading"><div><p className="eyebrow">CÂU CHUYỆN VỀ NƠI NÀY</p><h2>Đọc thêm <em>một chút.</em></h2></div><Link className="text-link" to="/stories">Tất cả câu chuyện <ArrowUpRight size={15} /></Link></div><div className="editorial-grid">{relatedStories.map((story, i) => <EditorialCard key={story.slug} story={story} index={i} />)}</div></section>}
    <section className="detail-callout"><div><p className="eyebrow">MANG THEO MỘT KỶ NIỆM</p><h2>Bạn đã sẵn sàng<br /><em>nhận dấu mộc chưa?</em></h2><p>Trả lời 10 câu hỏi về nơi này. Đạt từ 70% để thêm dấu mộc vào hộ chiếu.</p></div><div className="quiz-card" id="quiz">{STATIC_DEMO ? <div className="quiz-start"><span className="quiz-seal"><Stamp /></span><p className="eyebrow">BẢN XEM TRƯỚC TĨNH</p><h3>Quiz và dấu mộc cần<br /><em>backend hoạt động.</em></h3><p>Bạn có thể xem giao diện, nhưng bản GitHub Pages không lưu tài khoản hoặc điểm quiz.</p></div> : result ? <div className="quiz-result"><span className="result-icon">{result.passed ? <Check /> : <Stamp />}</span><p className="eyebrow">{result.passed ? 'DẤU MỘC ĐÃ ĐƯỢC GHI NHẬN' : 'THỬ LẠI LẦN NỮA NHÉ'}</p><h3>{result.score}%</h3><p>{result.correct}/{result.totalQuestions} câu trả lời đúng. {result.passed ? 'Hãy mở hộ chiếu để xem bộ sưu tập.' : 'Bạn cần đạt ít nhất 70%.'}</p><button className="text-link" onClick={startQuiz}>Làm lại quiz <ArrowRight size={15} /></button></div> : quiz ? <form onSubmit={submitQuiz}><div className="quiz-card-top"><span>QUIZ / {quiz.questions.length} CÂU</span><button type="button" className="icon-button" onClick={() => setQuiz(null)} aria-label="Đóng quiz"><X size={17} /></button></div><h3>{quiz.title}</h3><div className="quiz-questions">{quiz.questions.map((q, i) => <fieldset key={q.id}><legend><span>{String(i+1).padStart(2,'0')}</span>{q.question}</legend>{q.options.map((option) => <label className="quiz-option" key={option.id}><input type="radio" name={`question-${q.id}`} checked={answers[q.id] === option.id} onChange={() => setAnswers((a) => ({ ...a, [q.id]: option.id }))} /><span>{option.optionText}</span></label>)}</fieldset>)}</div><button className="button" disabled={quizLoading || Object.keys(answers).length < quiz.questions.length}>{quizLoading ? 'Đang chấm...' : 'Nộp câu trả lời'} <ArrowRight size={16} /></button></form> : <div className="quiz-start"><span className="quiz-seal"><Stamp /></span><p className="eyebrow">THỬ THÁCH KHÁM PHÁ</p><h3>10 câu hỏi nhỏ,<br /><em>một dấu mộc của riêng bạn.</em></h3><p>Đạt 70% để lưu dấu mộc vào hộ chiếu số.</p><button className="button" onClick={startQuiz}>Bắt đầu quiz <ArrowRight size={16} /></button></div>}</div></section>
  </div></Layout>;
}

function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const [message, setMessage] = useState('Đang xác minh email...');
  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) { setMessage('Liên kết xác minh không hợp lệ.'); return; }
    api('/auth/verify-email/confirm', { method: 'POST', body: JSON.stringify({ token }) })
      .then((data) => setMessage(data.message))
      .catch((error) => setMessage(error.message));
  }, [searchParams]);
  return <Layout><section className="static-feature wrap"><p className="eyebrow">XÁC MINH EMAIL</p><h1><em>{message}</em></h1><Link className="button" to="/profile">Mở hồ sơ <ArrowRight size={16} /></Link></section></Layout>;
}

function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setNotice('');
    try { const data = await api('/auth/password/forgot', { method: 'POST', body: JSON.stringify({ email }) }); setNotice(data.message); }
    catch (error) { setNotice(error.message); } finally { setBusy(false); }
  }
  return <Layout><section className="auth-page wrap"><div className="auth-form-wrap"><p className="eyebrow">KHÔI PHỤC TÀI KHOẢN</p><h1>Quên<br /><em>mật khẩu?</em></h1><form className="auth-form" onSubmit={submit}><label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>{notice && <p className={notice.startsWith('Resend đã chấp nhận') ? 'form-success' : 'form-error'} role="status">{notice}</p>}<button className="button auth-submit" disabled={busy}>{busy ? 'Đang xử lý...' : 'Gửi yêu cầu'} <ArrowRight size={16} /></button></form><Link className="text-link" to="/login">Quay lại đăng nhập</Link></div></section></Layout>;
}

function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [notice, setNotice] = useState('');
  async function submit(e) {
    e.preventDefault(); setNotice('');
    try {
      const data = await api('/auth/password/reset', { method: 'POST', body: JSON.stringify({ token: searchParams.get('token'), ...form }) });
      setNotice(data.message);
    } catch (error) { setNotice(error.message); }
  }
  return <Layout><section className="auth-page wrap"><div className="auth-form-wrap"><p className="eyebrow">ĐẶT LẠI MẬT KHẨU</p><h1>Tạo mật khẩu<br /><em>mới.</em></h1><form className="auth-form" onSubmit={submit}><label>Mật khẩu mới<input type="password" required minLength="8" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label><label>Xác nhận mật khẩu mới<input type="password" required value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} /></label>{notice && <p className={notice.includes('đã') ? 'form-success' : 'form-error'}>{notice}</p>}<button className="button auth-submit">Cập nhật mật khẩu <ArrowRight size={16} /></button></form></div></section></Layout>;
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
  return <Layout><section className="auth-page wrap"><div className="auth-art"><Image src="https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1000&q=80" alt="Cảnh đẹp Việt Nam" /><div className="auth-art-copy"><span>✳ VIETNAM, ONE MEMORY AT A TIME</span><h2>Đi để hiểu,<br /><em>hiểu để yêu.</em></h2></div></div><div className="auth-form-wrap"><p className="eyebrow">{isRegister ? 'BẮT ĐẦU HÀNH TRÌNH' : 'CHÀO MỪNG BẠN TRỞ LẠI'}</p><h1>{isRegister ? <>Tạo cuốn hộ chiếu<br /><em>của riêng bạn.</em></> : <>Tiếp tục câu chuyện<br /><em>của bạn.</em></>}</h1><form className="auth-form" onSubmit={submit}>{isRegister && <><label>Tên hiển thị<input required minLength="2" maxLength="100" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} placeholder="Tên bạn muốn mọi người gọi" /></label><label>Tên đăng nhập<input required minLength="3" maxLength="50" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="vd: linh.nguyen" /></label><label>Email<input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="ban@email.com" /></label></>}{!isRegister && <label>Email hoặc tên đăng nhập<input required value={form.identifier} onChange={(e) => setForm({ ...form, identifier: e.target.value })} placeholder="Email hoặc username" /></label>}<label>Mật khẩu<input type="password" required minLength="8" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Ít nhất 8 ký tự" /></label>{isRegister && <label>Nhập lại mật khẩu<input type="password" required value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} placeholder="Nhập lại mật khẩu" /></label>}{error && <p className="form-error">{error}</p>}<button className="button auth-submit" disabled={busy}>{busy ? 'Đang xử lý...' : isRegister ? 'Tạo tài khoản' : 'Đăng nhập'} <ArrowRight size={16} /></button></form>{!isRegister && <p className="auth-switch"><Link to="/forgot-password">Quên mật khẩu?</Link></p>}<p className="auth-switch">{isRegister ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Đăng nhập' : 'Tạo tài khoản'}</Link></p></div></section></Layout>;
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

function AdminContentPage() {
  const [destinations, setDestinations] = useState([]);
  const [stories, setStories] = useState([]);
  const [places, setPlaces] = useState([]);
  const [tab, setTab] = useState('destinations');
  const [selectedId, setSelectedId] = useState(null);
  const [formReady, setFormReady] = useState(false);
  const [form, setForm] = useState({});
  const [notice, setNotice] = useState('');
  async function reload() {
    const [destinationsData, storiesData, placesData] = await Promise.all([
      api('/admin/destinations'),
      api('/admin/editorial-stories'),
      api('/admin/hidden-places'),
    ]);
    setDestinations(destinationsData.destinations);
    setStories(storiesData.stories);
    setPlaces(placesData.places);
  }
  useEffect(() => { reload().catch((error) => setNotice(error.message)); }, []);
  const collections = { destinations, stories, hidden_places: places };
  const activeItems = collections[tab] || [];

  function emptyForm(type) {
    if (type === 'destinations') return {
      slug: '', name: '', province: '', shortDescription: '', description: '', coverImage: '',
      bestTime: '', budget: '', duration: '', latitude: '', longitude: '', highlightsText: '', transportationText: '', sourceNotes: '',
      status: 'draft', reviewStatus: 'draft',
    };
    if (type === 'stories') return {
      slug: '', title: '', category: '', excerpt: '', destinationId: '', readingMinutes: 3,
      body: '', sourcesText: '', coverImage: '', sourceNotes: '', status: 'draft', reviewStatus: 'draft',
    };
    return {
      slug: '', title: '', province: '', destinationId: '', summary: '', sourceTitle: '',
      sourceUrl: '', coverImage: '', sourceNotes: '', status: 'draft', reviewStatus: 'draft',
    };
  }
  function editRecord(type, record) {
    setSelectedId(record.id);
    setFormReady(true);
    if (type === 'destinations') {
      setForm({
        ...emptyForm(type),
        ...record,
        coverImage: record.coverImage || '',
        highlightsText: record.highlights ? JSON.stringify(record.highlights, null, 2) : '',
        transportationText: record.transportation ? JSON.stringify(record.transportation, null, 2) : '',
      });
    } else if (type === 'stories') {
      setForm({
        ...emptyForm(type),
        ...record,
        destinationId: record.destinationId || '',
        body: (record.sections || []).map((section) => `## ${section.heading}\n\n${(section.paragraphs || []).join('\n\n')}`).join('\n\n'),
        sourcesText: (record.sources || []).map((source) => `${source.title} | ${source.url}`).join('\n'),
        coverImage: record.coverImage || '',
      });
    } else {
      setForm({ ...emptyForm(type), ...record, destinationId: record.destinationId || '', coverImage: record.coverImage || '' });
    }
    setNotice('');
  }
  function newRecord(type = tab) {
    setTab(type);
    setSelectedId(null);
    setForm(emptyForm(type));
    setFormReady(true);
    setNotice('');
  }
  async function save(e) {
    e.preventDefault();
    try {
      let payload = { ...form };
      if (tab === 'destinations') {
        try {
          payload.highlights = form.highlightsText.trim() ? JSON.parse(form.highlightsText) : null;
          payload.transportation = form.transportationText.trim() ? JSON.parse(form.transportationText) : null;
        } catch {
          throw new Error('Địa điểm nổi bật và phương tiện di chuyển phải là JSON hợp lệ.');
        }
        delete payload.highlightsText;
        delete payload.transportationText;
      } else if (tab === 'stories') {
        const sections = form.body.split(/\n(?=##\s)/).map((section) => {
          const [headingLine, ...bodyLines] = section.trim().split('\n');
          const heading = headingLine.startsWith('## ') ? headingLine.slice(3).trim() : form.title;
          const paragraphs = (headingLine.startsWith('## ') ? bodyLines : [headingLine, ...bodyLines])
            .join('\n')
            .split(/\n\s*\n/)
            .map((item) => item.trim())
            .filter(Boolean);
          return { heading, paragraphs };
        }).filter((section) => section.paragraphs.length);
        const sources = form.sourcesText.split('\n').map((line) => {
          const separator = line.indexOf('|');
          return separator < 0 ? null : { title: line.slice(0, separator).trim(), url: line.slice(separator + 1).trim() };
        }).filter((source) => source?.title && source.url);
        payload = {
          ...payload,
          destinationId: Number(form.destinationId) || null,
          readingMinutes: Number(form.readingMinutes),
          sections,
          sources,
        };
        delete payload.body;
        delete payload.sourcesText;
      } else if (tab === 'hidden_places') {
        payload.destinationId = Number(form.destinationId) || null;
      }
      if (!payload.coverImage) payload.coverImage = '';
      if (selectedId) {
        await api(`/admin/${tab === 'destinations' ? 'destinations' : tab === 'stories' ? 'editorial-stories' : 'hidden-places'}/${selectedId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setNotice('Đã lưu nội dung.');
      } else {
        const { id, ...createPayload } = payload;
        await api(`/admin/${tab === 'destinations' ? 'destinations' : tab === 'stories' ? 'editorial-stories' : 'hidden-places'}`, {
          method: 'POST',
          body: JSON.stringify(createPayload),
        });
        setNotice('Đã tạo bản ghi mới.');
      }
      await reload();
      setSelectedId(null);
      setForm(emptyForm(tab));
      setFormReady(false);
    } catch (error) { setNotice(error.message); }
  }
  const collectionLabels = { destinations: 'Điểm đến', stories: 'Stories & văn hóa', hidden_places: 'Góc ít người biết' };
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const destinationOptions = [{ id: '', name: 'Không gắn điểm đến' }, ...destinations];
  const routeBase = tab === 'destinations' ? 'destinations' : tab === 'stories' ? 'editorial-stories' : 'hidden-places';
  const field = (title, key, type = 'text', options = {}) => <label className="cms-field" key={key}>{title}{type === 'textarea'
    ? <textarea required={options.required} rows={options.rows || 4} value={form[key] || ''} onChange={(event) => update(key, event.target.value)} placeholder={options.placeholder} />
    : <input required={options.required} type={type} min={options.min} maxLength={options.maxLength} step={options.step} value={form[key] ?? ''} onChange={(event) => update(key, type === 'number' ? Number(event.target.value) : event.target.value)} placeholder={options.placeholder} />}</label>;
  return <Layout><section className="cms-page wrap">
    <header className="cms-heading"><p className="eyebrow">BIÊN TẬP / VIETSTAMP</p><h1>Quản trị<br /><em>nội dung.</em></h1><p>Thêm và biên tập nội dung theo cùng một quy trình; nội dung nháp chưa hiển thị công khai.</p></header>
    {notice && <p className={notice.startsWith('Đã') ? 'form-success' : 'form-error'} role="status">{notice}</p>}
    <div className="cms-tabs" role="tablist" aria-label="Loại nội dung">
      {Object.entries(collectionLabels).map(([key, title]) => <button key={key} type="button" role="tab" aria-selected={tab === key} className={tab === key ? 'is-active' : ''} onClick={() => newRecord(key)}>{title}</button>)}
    </div>
    <div className="cms-layout">
      <aside className="cms-sidebar"><div className="cms-sidebar-heading"><div><span className="eyebrow">{activeItems.length} BẢN GHI</span><h2>{collectionLabels[tab]}</h2></div><button type="button" className="button button-small" onClick={() => newRecord()}>Thêm mới</button></div>
        <div className="cms-record-list">{activeItems.map((record) => <button type="button" key={record.id} className={`cms-record ${selectedId === record.id ? 'is-active' : ''}`} onClick={() => editRecord(tab, record)}><strong>{record.name || record.title}</strong><span>{record.province || record.category || record.destinationName || 'Chưa phân loại'}</span><small>{record.status} · {record.reviewStatus}</small></button>)}
          {!activeItems.length && <p className="muted-copy">Chưa có bản ghi. Hãy tạo nội dung đầu tiên.</p>}
        </div>
      </aside>
      <div className="cms-editor">
        {!formReady
          ? <div className="cms-empty"><p className="eyebrow">BẮT ĐẦU BIÊN TẬP</p><h2>Chọn nội dung<br /><em>hoặc thêm mới.</em></h2><p>Điểm đến, câu chuyện và địa danh ít người biết được quản lý riêng, có liên kết với nhau khi cần.</p></div>
          : <form className="cms-form" onSubmit={save}>
            <div className="cms-form-heading"><div><p className="eyebrow">{selectedId ? 'ĐANG BIÊN TẬP' : 'BẢN GHI MỚI'}</p><h2>{selectedId ? 'Chỉnh sửa nội dung' : 'Tạo nội dung'}</h2></div><span className="cms-status">{form.status || 'draft'}</span></div>
            {field('Đường dẫn (slug)', 'slug', 'text', { required: true, maxLength: 160, placeholder: 'vi-du-dia-diem' })}
            {tab === 'destinations' && <>
              {field('Tên điểm đến', 'name', 'text', { required: true, maxLength: 100 })}
              {field('Tỉnh/thành', 'province', 'text', { required: true, maxLength: 100 })}
              {field('Mô tả ngắn', 'shortDescription', 'textarea', { required: true, rows: 3 })}
              {field('Mô tả chi tiết', 'description', 'textarea', { required: true, rows: 7 })}
              {field('Ảnh bìa (URL)', 'coverImage', 'url')}
              <div className="cms-field-grid">{field('Thời điểm tham quan', 'bestTime')}{field('Ngân sách', 'budget')}{field('Thời lượng gợi ý', 'duration')}{field('Vĩ độ', 'latitude')}{field('Kinh độ', 'longitude')}</div>
              {field('Địa điểm nổi bật (JSON)', 'highlightsText', 'textarea', { rows: 4, placeholder: '{"attractions":["Địa điểm"],"cuisine":["Món ăn"]}' })}
              {field('Phương tiện di chuyển (JSON)', 'transportationText', 'textarea', { rows: 4, placeholder: '{"recommendation":"Mô tả","options":["Xe khách"]}' })}
              {field('Nguồn / ghi chú biên tập', 'sourceNotes', 'textarea')}
            </>}
            {tab === 'stories' && <>
              {field('Chủ đề', 'category', 'text', { required: true, maxLength: 100 })}
              {field('Mô tả ngắn', 'excerpt', 'textarea', { required: true, rows: 3 })}
              <label className="cms-field">Điểm đến liên quan<select value={form.destinationId || ''} onChange={(event) => update('destinationId', event.target.value)}>{destinationOptions.map((destination) => <option key={destination.id} value={destination.id}>{destination.name || destination.title}</option>)}</select></label>
              {field('Thời gian đọc (phút)', 'readingMinutes', 'number', { required: true, min: 1 })}
              {field('Nội dung (dùng ## Tiêu đề để mở từng phần, dòng trống để ngăn cách đoạn)', 'body', 'textarea', { required: true, rows: 12, placeholder: '## Phần mở đầu\n\nNội dung đoạn thứ nhất.\n\nNội dung đoạn thứ hai.\n\n## Phần tiếp theo\n\nNội dung tiếp theo.' })}
              {field('Nguồn tham khảo (mỗi dòng: Tên nguồn | https://...)', 'sourcesText', 'textarea', { required: true, rows: 4 })}
              {field('Ảnh bìa (URL)', 'coverImage', 'url')}
              {field('Ghi chú biên tập', 'sourceNotes', 'textarea')}
            </>}
            {tab === 'hidden_places' && <>
              {field('Tên địa điểm', 'title', 'text', { required: true, maxLength: 160 })}
              {field('Tỉnh/thành', 'province', 'text', { maxLength: 100 })}
              <label className="cms-field">Điểm đến liên quan<select value={form.destinationId || ''} onChange={(event) => update('destinationId', event.target.value)}>{destinationOptions.map((destination) => <option key={destination.id} value={destination.id}>{destination.name || destination.title}</option>)}</select></label>
              {field('Mô tả', 'summary', 'textarea', { required: true, rows: 6 })}
              {field('Tên nguồn', 'sourceTitle', 'text', { required: true, maxLength: 255 })}
              {field('URL nguồn HTTPS', 'sourceUrl', 'url', { required: true })}
              {field('Ảnh bìa (URL)', 'coverImage', 'url')}
              {field('Ghi chú biên tập', 'sourceNotes', 'textarea')}
            </>}
            <div className="cms-field-grid">
              <label className="cms-field">Trạng thái<select value={form.status || 'draft'} onChange={(event) => update('status', event.target.value)}><option value="draft">Nháp</option><option value="pending">Chờ duyệt</option><option value="published">Xuất bản</option><option value="archived">Lưu trữ</option></select></label>
              <label className="cms-field">Kiểm duyệt<select value={form.reviewStatus || 'draft'} onChange={(event) => update('reviewStatus', event.target.value)}><option value="draft">Nháp</option><option value="pending">Chờ duyệt</option><option value="approved">Đã duyệt</option><option value="rejected">Từ chối</option></select></label>
            </div>
            <div className="cms-form-actions"><button className="button" type="submit">{selectedId ? 'Lưu thay đổi' : 'Tạo bản ghi'} <Check size={16} /></button>{selectedId && <button className="text-button" type="button" onClick={() => { setSelectedId(null); setForm(emptyForm(tab)); }}>Hủy</button>}</div>
          </form>}
      </div>
    </div>
    <p className="cms-footnote">Bản nháp chỉ được hiển thị trong trang quản trị. Nội dung công khai cần đồng thời ở trạng thái “Xuất bản” và “Đã duyệt”.</p>
  </section></Layout>;
}

function ContentProposalPage() {
  const [destinations, setDestinations] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [form, setForm] = useState({ contentType: 'destination', title: '', province: '', destinationId: '', category: '', summary: '', details: '', sourceTitle: '', sourceUrl: '' });
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  async function loadSubmissions() {
    const [{ destinations: rows }, { submissions: items }] = await Promise.all([
      api('/destinations'),
      api('/users/me/content-submissions'),
    ]);
    setDestinations(rows);
    setSubmissions(items);
  }
  useEffect(() => { loadSubmissions().catch((error) => setNotice(error.message)); }, []);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      const data = await api('/content-submissions', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          destinationId: Number(form.destinationId) || null,
          province: form.province.trim() || undefined,
          category: form.category.trim() || undefined,
          details: form.details.trim() || undefined,
        }),
      });
      setNotice(data.message);
      setForm({ contentType: form.contentType, title: '', province: '', destinationId: '', category: '', summary: '', details: '', sourceTitle: '', sourceUrl: '' });
      await loadSubmissions();
    } catch (error) { setNotice(error.message); } finally { setBusy(false); }
  }
  const typeNames = { destination: 'Đề xuất điểm đến', story: 'Câu chuyện', hidden_place: 'Góc ít người biết' };
  return <Layout><section className="proposal-page wrap"><header className="proposal-heading"><p className="eyebrow">GÓP CHUYỆN / VIETSTAMP</p><h1>Gợi ý một miền đất<br /><em>để mọi người cùng khám phá.</em></h1><p>Đề xuất sẽ được biên tập viên xem xét trước khi xuất hiện trên website. Vui lòng dẫn nguồn đáng tin cậy; gửi đề xuất không đồng nghĩa nội dung sẽ được xuất bản.</p></header>
    {notice && <p className={notice.includes('đã được gửi') ? 'form-success' : 'form-error'} role="status">{notice}</p>}
    <div className="proposal-layout"><form className="proposal-form" onSubmit={submit}>
      <label>Loại đề xuất<select value={form.contentType} onChange={(event) => update('contentType', event.target.value)}><option value="destination">Điểm đến mới</option><option value="story">Câu chuyện văn hóa</option><option value="hidden_place">Góc ít người biết</option></select></label>
      <label>Tiêu đề<input required minLength="3" maxLength="180" value={form.title} onChange={(event) => update('title', event.target.value)} /></label>
      {form.contentType !== 'story' && <label>Tỉnh/thành<input required maxLength="100" value={form.province} onChange={(event) => update('province', event.target.value)} /></label>}
      {form.contentType === 'story' && <label>Chủ đề<input required maxLength="100" value={form.category} onChange={(event) => update('category', event.target.value)} placeholder="Ví dụ: Di sản, ẩm thực, đời sống" /></label>}
      {form.contentType !== 'destination' && <label>Điểm đến liên quan (không bắt buộc)<select value={form.destinationId} onChange={(event) => update('destinationId', event.target.value)}><option value="">Chưa gắn điểm đến</option>{destinations.map((destination) => <option key={destination.id} value={destination.id}>{destination.name} — {destination.province}</option>)}</select></label>}
      <label>Mô tả ngắn<input required minLength="20" maxLength="3000" value={form.summary} onChange={(event) => update('summary', event.target.value)} /></label>
      <label>Thông tin chi tiết<textarea rows="7" value={form.details} onChange={(event) => update('details', event.target.value)} placeholder="Thông tin, trải nghiệm hoặc nội dung câu chuyện bạn muốn đề xuất." /></label>
      <div className="proposal-source"><p className="eyebrow">NGUỒN KIỂM CHỨNG</p><label>Tên nguồn<input required maxLength="255" value={form.sourceTitle} onChange={(event) => update('sourceTitle', event.target.value)} /></label><label>Đường dẫn HTTPS<input required type="url" value={form.sourceUrl} onChange={(event) => update('sourceUrl', event.target.value)} placeholder="https://" /></label></div>
      <button className="button" disabled={busy}>{busy ? 'Đang gửi...' : 'Gửi để xét duyệt'} <Send size={16} /></button>
    </form><aside className="proposal-history"><p className="eyebrow">ĐỀ XUẤT CỦA BẠN</p><h2>Theo dõi<br /><em>trạng thái.</em></h2>{submissions.length ? submissions.map((item) => <article key={item.id}><span>{typeNames[item.contentType]} · {new Date(item.createdAt).toLocaleDateString('vi-VN')}</span><h3>{item.title}</h3><strong className={`submission-status status-${item.status}`}>{item.status === 'pending' ? 'Đang xem xét' : item.status === 'accepted' ? 'Đã tiếp nhận · đang biên tập' : 'Chưa được tiếp nhận'}</strong>{item.reviewerNote && <p>{item.reviewerNote}</p>}</article>) : <p className="muted-copy">Các đề xuất bạn gửi sẽ hiển thị ở đây.</p>}</aside></div>
  </section></Layout>;
}

function ContentSubmissionReviewPage() {
  const [submissions, setSubmissions] = useState([]);
  const [notes, setNotes] = useState({});
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  async function load() {
    const { submissions: records } = await api('/admin/content-submissions');
    setSubmissions(records);
  }
  useEffect(() => { load().catch((failure) => setError(failure.message)); }, []);
  async function review(item, status) {
    setBusyId(item.id);
    setError('');
    try {
      await api(`/admin/content-submissions/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reviewerNote: notes[item.id] || '' }),
      });
      await load();
    } catch (failure) { setError(failure.message); } finally { setBusyId(null); }
  }
  const typeNames = { destination: 'Điểm đến', story: 'Stories & văn hóa', hidden_place: 'Góc ít người biết' };
  return <Layout><section className="proposal-review-page wrap"><p className="eyebrow">KIỂM DUYỆT / ĐÓNG GÓP CỘNG ĐỒNG</p><h1>Đề xuất<br /><em>từ người lữ hành.</em></h1><p>Tiếp nhận sẽ tạo bản nháp trong công cụ quản trị; chưa tự động xuất bản lên trang công khai.</p>{error && <p className="form-error" role="alert">{error}</p>}
    <div className="submission-review-list">{submissions.length ? submissions.map((item) => <article className="submission-review-card" key={item.id}><header><div><span className="eyebrow">{typeNames[item.contentType]} · {item.contributorName} · {new Date(item.createdAt).toLocaleDateString('vi-VN')}</span><h2>{item.title}</h2></div><strong className={`submission-status status-${item.status}`}>{item.status === 'pending' ? 'Chờ xem xét' : item.status === 'accepted' ? 'Đã tiếp nhận' : 'Từ chối'}</strong></header><p>{item.summary}</p>{item.details && <blockquote>{item.details}</blockquote>}<p>{item.province || item.destinationName || item.category || ''}</p>{item.sourceUrl && <a className="text-link" href={item.sourceUrl} target="_blank" rel="noreferrer">{item.sourceTitle || 'Mở nguồn tham khảo'} <ArrowUpRight size={14} /></a>}{item.linkedContentId && <p className="form-success">Đã tạo bản nháp nội dung #{item.linkedContentId}; quản trị viên có thể hoàn thiện trong trang quản trị nội dung.</p>}{item.status === 'pending' && <><label className="review-note">Ghi chú cho người gửi<textarea rows="2" value={notes[item.id] || ''} onChange={(event) => setNotes((current) => ({ ...current, [item.id]: event.target.value }))} /></label><div className="cms-form-actions"><button className="button" type="button" disabled={busyId === item.id} onClick={() => review(item, 'accepted')}>Tiếp nhận thành bản nháp <Check size={15} /></button><button className="button button-outline" type="button" disabled={busyId === item.id} onClick={() => review(item, 'rejected')}>Từ chối</button></div></>}</article>) : <div className="empty-state"><h2>Chưa có đề xuất</h2><p>Khi thành viên gửi gợi ý, chúng sẽ xuất hiện tại đây để được xét duyệt.</p></div>}</div></section></Layout>;
}

function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const [displayName, setDisplayName] = useState(user.displayName);
  const [username, setUsername] = useState(user.username);
  const [avatar, setAvatar] = useState(user.avatar || '');
  const [notice, setNotice] = useState('');
  const [passwordNotice, setPasswordNotice] = useState('');
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', password: '', confirmPassword: '' });
  const [sessions, setSessions] = useState([]);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    api('/users/me/sessions').then(({ sessions: rows }) => setSessions(rows)).catch((error) => setPasswordNotice(error.message));
  }, []);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setNotice('');
    try { const { user: updated } = await api('/users/me/profile', { method: 'PUT', body: JSON.stringify({ displayName, username, avatar }) }); updateUser(updated); setNotice('Hồ sơ đã được cập nhật.'); }
    catch (error) { setNotice(error.message); } finally { setBusy(false); }
  }
  async function changePassword(e) {
    e.preventDefault();
    setPasswordNotice('');
    try {
      const data = await api('/users/me/password', { method: 'PUT', body: JSON.stringify(passwordForm) });
      setPasswordForm({ currentPassword: '', password: '', confirmPassword: '' });
      setPasswordNotice(data.message);
    } catch (error) { setPasswordNotice(error.message); }
  }
  async function requestVerification() {
    setPasswordNotice('');
    try { const data = await api('/auth/verify-email/request', { method: 'POST', body: '{}' }); setPasswordNotice(data.message); }
    catch (error) { setPasswordNotice(error.message); }
  }
  async function revokeSession(id) {
    try {
      await api(`/users/me/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });
      setSessions((current) => current.filter((session) => session.id !== id));
      if (sessions.find((session) => session.id === id)?.isCurrent) {
        await logout();
        navigate('/login');
      }
    } catch (error) { setPasswordNotice(error.message); }
  }
  async function revokeAllSessions() {
    if (!window.confirm('Đăng xuất tất cả thiết bị? Phiên hiện tại cũng sẽ kết thúc.')) return;
    try {
      await api('/users/me/sessions', { method: 'DELETE' });
      setSessions([]);
      await logout();
      navigate('/login');
    } catch (error) { setPasswordNotice(error.message); }
  }
  async function deleteAccount() {
    if (!window.confirm('Xóa tài khoản và toàn bộ dữ liệu cá nhân? Thao tác này không thể hoàn tác.')) return;
    const password = window.prompt('Nhập mật khẩu hiện tại để xác nhận xóa tài khoản');
    if (!password) return;
    try {
      await api('/users/me/account', { method: 'DELETE', body: JSON.stringify({ password }) });
      await logout();
      navigate('/');
    } catch (error) { setPasswordNotice(error.message); }
  }
  return <Layout><section className="profile-page wrap"><p className="eyebrow">THÔNG TIN CÁ NHÂN</p><h1>Chân dung<br /><em>người lữ hành.</em></h1><div className="profile-layout"><aside className="profile-card"><div className="profile-avatar">{avatar ? <Image src={avatar} alt="Ảnh đại diện" /> : user.displayName[0]}</div><h2>{user.displayName}</h2><span>@{user.username}</span><Link to="/passport" className="text-link">Xem hộ chiếu <ArrowRight size={15} /></Link></aside><div><form className="profile-form" onSubmit={submit}><h3>Chỉnh sửa thông tin</h3><label>Tên hiển thị<input required minLength="2" maxLength="100" value={displayName} onChange={(e) => setDisplayName(e.target.value)} /></label><label>Tên đăng nhập<input required minLength="3" maxLength="50" value={username} onChange={(e) => setUsername(e.target.value)} /></label><label>Ảnh đại diện (URL)<input type="url" value={avatar} onChange={(e) => setAvatar(e.target.value)} placeholder="https://..." /></label><label>Email<input disabled value={user.email} /></label><div>{user.emailVerified ? <p className="form-success">Email đã xác minh.</p> : <button type="button" className="text-link" onClick={requestVerification}>Gửi yêu cầu xác minh email</button>}</div>{notice && <p className={notice.includes('cập nhật') ? 'form-success' : 'form-error'}>{notice}</p>}<button className="button" disabled={busy}>{busy ? 'Đang lưu...' : 'Lưu thay đổi'} <Check size={16} /></button></form><form className="profile-form" onSubmit={changePassword}><h3>Đổi mật khẩu</h3><label>Mật khẩu hiện tại<input type="password" required value={passwordForm.currentPassword} onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} /></label><label>Mật khẩu mới<input type="password" required minLength="8" value={passwordForm.password} onChange={(e) => setPasswordForm({ ...passwordForm, password: e.target.value })} /></label><label>Xác nhận mật khẩu mới<input type="password" required value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })} /></label>{passwordNotice && <p className={passwordNotice.includes('đã') ? 'form-success' : 'form-error'}>{passwordNotice}</p>}<button className="button" type="submit">Cập nhật mật khẩu <Check size={16} /></button></form><section className="profile-form"><h3>Phiên đăng nhập</h3>{sessions.map((session) => <div className="saved-actions" key={session.id}><span>{session.isCurrent ? 'Phiên hiện tại' : 'Thiết bị khác'} · {session.expiresAt ? new Date(session.expiresAt).toLocaleDateString('vi-VN') : 'Không giới hạn'}</span><button type="button" className="text-button" onClick={() => revokeSession(session.id)}>Đăng xuất</button></div>)}<button type="button" className="text-button" onClick={revokeAllSessions}>Đăng xuất tất cả thiết bị</button></section><section className="profile-form"><h3>Xóa tài khoản</h3><p>Xóa hồ sơ, dấu mộc, hành trình, yêu thích và nội dung cá nhân.</p><button type="button" className="text-button" onClick={deleteAccount}>Xóa tài khoản vĩnh viễn</button></section></div></div></section></Layout>;
}

function LibraryPage() {
  const [destinations, setDestinations] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [itineraries, setItineraries] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    Promise.all([api('/destinations'), api('/users/me/favorites'), api('/users/me/itineraries'), api('/users/me/bookmarks')])
      .then(([destinationData, favoriteData, itineraryData, bookmarkData]) => {
        setDestinations(destinationData.destinations);
        setFavorites(favoriteData.favorites);
        setItineraries(itineraryData.itineraries);
        setBookmarks(bookmarkData.bookmarks);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  const savedDestinations = destinations.filter((destination) => favorites.some((favorite) => favorite.destinationId === destination.id));
  if (loading) return <Layout><div className="loading">Đang mở thư viện của bạn...</div></Layout>;
  return <Layout><section className="library-page wrap"><header className="personal-page-heading"><p className="eyebrow"><BookOpen size={15} /> KHÔNG GIAN CỦA BẠN</p><h1>Thư viện<br /><em>đã gom góp.</em></h1><p>Nơi lưu lại những điểm đến, câu chuyện và hành trình muốn nhớ.</p></header>
    {error && <p className="form-error" role="alert">{error}</p>}
    <section className="library-section"><div className="personal-section-heading"><div><p className="eyebrow">NHỮNG NƠI BẠN ĐÃ ĐÁNH DẤU</p><h2>Điểm đến <em>yêu thích.</em></h2></div><span>{savedDestinations.length} địa điểm</span></div>
      {savedDestinations.length ? <div className="library-place-grid">{savedDestinations.map((destination) => <Link className="library-place" key={destination.id} to={`/destinations/${destination.slug}`}><span className="library-place-mark"><MapPin size={18} /></span><span><b>{destination.name}</b><small>{destination.province}</small></span><ArrowUpRight size={16} /></Link>)}</div> : <div className="personal-empty"><p>Bạn chưa lưu điểm đến nào.</p><Link className="text-link" to="/destinations">Tìm một nơi để bắt đầu <ArrowRight size={15} /></Link></div>}
    </section>
    <section className="library-section"><div className="personal-section-heading"><div><p className="eyebrow">NHỮNG CÂU CHUYỆN BẠN GIỮ LẠI</p><h2>Bài viết <em>đã lưu.</em></h2></div><span>{bookmarks.length} bài viết</span></div>
      {bookmarks.length ? <div className="library-itinerary-list">{bookmarks.map((post) => <article className="library-itinerary" key={post.id}><div><p className="eyebrow">{post.category?.name || 'CỘNG ĐỒNG'} · {post.destination?.name || 'VIỆT NAM'}</p><h3>{post.revision.title}</h3><p>{post.author.displayName} · Đã lưu {new Date(post.savedAt).toLocaleDateString('vi-VN')}</p></div><Link className="text-link" to={`/community/${post.id}`}>Đọc bài viết <ArrowRight size={15} /></Link></article>)}</div> : <div className="personal-empty"><p>Bài viết bạn lưu sẽ xuất hiện ở đây.</p><Link className="text-link" to="/community">Khám phá cộng đồng <ArrowRight size={15} /></Link></div>}
    </section>
    <section className="library-section"><div className="personal-section-heading"><div><p className="eyebrow">NHỮNG TRANG ĐÃ GẤP LẠI</p><h2>Hành trình <em>đã lưu.</em></h2></div><span>{itineraries.length} hành trình</span></div>
      {itineraries.length ? <div className="library-itinerary-list">{itineraries.map((itinerary) => {
        const destination = destinations.find((item) => item.id === itinerary.destinationId);
        return <article className="library-itinerary" key={itinerary.id}><div><p className="eyebrow">{destination?.name || 'VIỆT NAM'} · {itinerary.days} NGÀY</p><h3>{itinerary.title}</h3><p>{itinerary.style || 'Hành trình cá nhân'}</p></div>{destination && <Link className="text-link" to={`/destinations/${destination.slug}`}>Mở điểm đến <ArrowRight size={15} /></Link>}</article>;
      })}</div> : <div className="personal-empty"><p>Hành trình bạn lưu sẽ xuất hiện ở đây.</p><Link className="text-link" to="/itinerary">Lên một hành trình <ArrowRight size={15} /></Link></div>}
    </section>
  </section></Layout>;
}

function JournalPage() {
  const [data, setData] = useState({ passport: null, attempts: [], achievements: [], itineraries: [], destinations: [] });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    Promise.all([
      api('/users/me/passport'),
      api('/users/me/quiz-history'),
      api('/users/me/achievements'),
      api('/users/me/itineraries'),
      api('/destinations'),
    ])
      .then(([passport, attemptData, achievementData, itineraryData, destinationData]) => setData({
        passport,
        attempts: attemptData.attempts,
        achievements: achievementData.achievements,
        itineraries: itineraryData.itineraries,
        destinations: destinationData.destinations,
      }))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  const entries = useMemo(() => {
    const stamps = (data.passport?.stamps || []).map((stamp) => ({
      id: `stamp-${stamp.id}`,
      date: stamp.earnedAt,
      label: 'DẤU MỘC',
      title: `Đã nhận dấu mộc: ${stamp.name}`,
      detail: 'Một dấu mộc mới được ghi vào hộ chiếu của bạn.',
      to: `/destinations/${stamp.slug}`,
    }));
    const attempts = data.attempts.map((attempt) => ({
      id: `quiz-${attempt.id}`,
      date: attempt.attemptedAt,
      label: 'QUIZ',
      title: `Khám phá ${attempt.destinationName}`,
      detail: `${attempt.score}% · ${attempt.isPassed ? 'Đã đạt' : 'Có thể thử lại'}`,
      to: `/destinations/${attempt.destinationSlug}`,
    }));
    const achievements = data.achievements.map((achievement) => ({
      id: `achievement-${achievement.id}`,
      date: achievement.unlockedAt,
      label: 'HUY HIỆU',
      title: `Mở khóa: ${achievement.name}`,
      detail: achievement.description,
      to: '/passport',
    }));
    const itineraries = data.itineraries.map((itinerary) => {
      const destination = data.destinations.find((item) => item.id === itinerary.destinationId);
      return {
        id: `itinerary-${itinerary.id}`,
        date: itinerary.updatedAt,
        label: 'HÀNH TRÌNH',
        title: `Đã lưu: ${itinerary.title}`,
        detail: `${itinerary.days} ngày${destination ? ` · ${destination.name}` : ''}`,
        to: destination ? `/destinations/${destination.slug}` : '/itinerary',
      };
    });
    return [...stamps, ...attempts, ...achievements, ...itineraries]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [data]);
  if (loading) return <Layout><div className="loading">Đang lật lại nhật ký...</div></Layout>;
  return <Layout><section className="journal-page wrap"><header className="personal-page-heading"><p className="eyebrow"><NotebookPen size={15} /> DẤU VẾT CỦA RIÊNG BẠN</p><h1>Nhật ký<br /><em>những chuyến đi.</em></h1><p>Dấu mộc, lần thử thách và hành trình bạn đã lưu — theo dòng thời gian.</p></header>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="journal-summary"><div><strong>{data.passport?.count || 0}</strong><span>DẤU MỘC</span></div><div><strong>{data.attempts.length}</strong><span>LẦN THỬ QUIZ</span></div><div><strong>{data.itineraries.length}</strong><span>HÀNH TRÌNH</span></div></div>
    {entries.length ? <ol className="journal-timeline">{entries.map((entry) => <li className="journal-entry" key={entry.id}><span className="journal-entry-mark"><Sparkles size={16} /></span><div className="journal-entry-copy"><p className="eyebrow">{entry.label} · {new Date(entry.date).toLocaleDateString('vi-VN', { year: 'numeric', month: 'long', day: 'numeric' })}</p><h2>{entry.title}</h2><p>{entry.detail}</p><Link className="text-link" to={entry.to}>Xem thêm <ArrowRight size={14} /></Link></div></li>)}</ol> : <div className="personal-empty"><p>Nhật ký sẽ dần đầy lên khi bạn khám phá, nhận dấu mộc và lưu hành trình.</p><Link className="text-link" to="/destinations">Bắt đầu khám phá <ArrowRight size={15} /></Link></div>}
  </section></Layout>;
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
  const [printTarget, setPrintTarget] = useState(null);
  useEffect(() => { api('/destinations').then(({ destinations: rows }) => { setDestinations(rows); if (rows[0]) setSelected(String(rows[0].id)); }).catch((error) => setNotice(error.message)); api('/users/me/itineraries').then(({ itineraries }) => setSaved(itineraries)).catch((error) => setNotice(error.message)); }, []);
  useEffect(() => {
    if (!printTarget) return undefined;
    const finishPrint = () => setPrintTarget(null);
    window.addEventListener('afterprint', finishPrint);
    const frame = window.requestAnimationFrame(() => window.print());
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('afterprint', finishPrint);
    };
  }, [printTarget]);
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
  async function share(id) {
    try {
      const data = await api(`/users/me/itineraries/${id}/share`, { method: 'POST' });
      const url = `${window.location.origin}${data.url}`;
      if (navigator.share) await navigator.share({ title: 'Hành trình VietStamp', url });
      else {
        await navigator.clipboard.writeText(url);
        setNotice('Đã sao chép liên kết hành trình.');
      }
    } catch (error) {
      if (error.name !== 'AbortError') setNotice(error.message);
    }
  }
  async function revokeShare(id) {
    try {
      await api(`/users/me/itineraries/${id}/share`, { method: 'DELETE' });
      setNotice('Liên kết chia sẻ đã được thu hồi.');
    } catch (error) { setNotice(error.message); }
  }
  const printableDestination = printTarget && destinations.find((item) => item.id === printTarget.destinationId);
  return <Layout><div className="print-container"><section className="itinerary-page wrap"><p className="eyebrow">CUỐN SỔ LÊN ĐƯỜNG / 01</p><h1>Chuyến đi của bạn,<br /><em>bắt đầu từ đây.</em></h1><p className="itinerary-lead">Chọn một nơi chốn, nhịp điệu và số ngày. Một lịch trình gợi ý sẽ giúp bạn khởi đầu.</p><div className="itinerary-builder"><div className="planner-controls"><label>ĐI ĐÂU?<select value={selected} onChange={(e) => setSelected(e.target.value)}>{destinations.map((d) => <option key={d.id} value={d.id}>{d.name} — {d.province}</option>)}</select></label><label>BAO NHIÊU NGÀY?<select value={days} onChange={(e) => setDays(e.target.value)}>{[1,2,3,4,5].map((n) => <option key={n} value={n}>{n} ngày</option>)}</select></label><label>NHỊP ĐIỆU CHUYẾN ĐI<select value={style} onChange={(e) => setStyle(e.target.value)}>{Object.keys(templates).map((x) => <option key={x}>{x}</option>)}</select></label><button className="button" onClick={save} disabled={busy || !destination}>{busy ? 'Đang lưu...' : editingId ? 'Cập nhật hành trình' : 'Lưu hành trình'} <Bookmark size={16} /></button>{editingId && <button className="text-button" onClick={() => setEditingId(null)}>Hủy chỉnh sửa</button>}{notice && <p className={notice.startsWith('Đã lưu') || notice.startsWith('Đã cập nhật') ? 'form-success' : 'form-error'} role="status">{notice}</p>}</div><div className="planner-preview"><div className="planner-image">{destination && <Image src={destination.coverImage} alt={destination.name} />}<span>{destination?.province}</span></div><div className="timeline">{Array.from({ length: Number(days) }, (_,i) => <div className="day-plan" key={i}><span>NGÀY {String(i+1).padStart(2,'0')}</span><div><h3>{i===0 ? `Chào ${destination?.name || 'bạn'} nhé!` : `${destination?.name || 'Hành trình'} · ngày ${i+1}`}</h3><p><b>Sáng</b> {templates[style][i%3]}</p><p><b>Chiều</b> {templates[style][(i+1)%3]}</p><p><b>Tối</b> Thưởng thức món ngon địa phương và ghi lại một kỷ niệm.</p></div></div>)}</div></div></div><section className="saved-itineraries"><div className="section-heading compact"><div><p className="eyebrow">NHỮNG TRANG ĐÃ GẤP LẠI</p><h2>Hành trình <em>đã lưu.</em></h2></div></div>{saved.length ? <div className="saved-list">{saved.map((item) => {const d=destinations.find((x) => x.id===item.destinationId); return <article key={item.id}><div><span className="eyebrow">{d?.name || 'VIỆT NAM'} · {item.days} NGÀY</span><h3>{item.title}</h3><span>{item.style}</span></div>  <div className="saved-actions"><button className="text-button" onClick={() => edit(item)}>Sửa</button><button className="text-button" onClick={() => share(item.id)}>Chia sẻ</button><button className="text-button" onClick={() => revokeShare(item.id)}>Thu hồi</button><button className="text-button" onClick={() => setPrintTarget(item)}>Xuất PDF / In</button><button className="text-button" onClick={() => remove(item.id)}>Xóa</button></div></article>;})}</div> : <p className="muted-copy">Hành trình bạn lưu sẽ được giữ lại ở đây.</p>}</section>
    </section>{printTarget && <article className="itinerary-print-sheet print-sheet"><header><p className="eyebrow">VIETSTAMP · HÀNH TRÌNH CỦA BẠN</p><h1>{printTarget.title}</h1><p>{printableDestination?.name || 'Việt Nam'} · {printableDestination?.province || ''} · {printTarget.days} ngày · {printTarget.style || 'Cân bằng'}</p></header>{printableDestination?.coverImage && <Image src={printableDestination.coverImage} alt={printableDestination.name} />}{(printTarget.schedule || []).map((day) => <section className="print-day" key={day.day}><p className="eyebrow">NGÀY {String(day.day).padStart(2, '0')}</p><h2>{printableDestination?.name || 'Hành trình'} · ngày {day.day}</h2><p><b>Sáng</b> {day.morning}</p><p><b>Chiều</b> {day.afternoon}</p><p><b>Tối</b> {day.evening}</p></section>)}<footer>VietStamp · Đi để hiểu, hiểu để yêu</footer></article>}
  </div></Layout>;
}

function SharedItineraryPage() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api(`/shared/itineraries/${encodeURIComponent(token)}`)
      .then(setData)
      .catch((error) => setError(error.message));
  }, [token]);
  if (error) return <Layout><div className="empty-state"><h1>Liên kết không khả dụng</h1><p>{error}</p></div></Layout>;
  if (!data) return <Layout><div className="loading">Đang mở hành trình được chia sẻ...</div></Layout>;
  return <Layout><div className="print-container wrap"><article className="itinerary-page shared-itinerary print-sheet"><p className="eyebrow">HÀNH TRÌNH ĐƯỢC CHIA SẺ</p><h1>{data.itinerary.title}</h1><p>{data.destination?.name || 'Việt Nam'} · {data.destination?.province || ''} · {data.itinerary.days} ngày · {data.itinerary.style || 'Cân bằng'}</p><button className="button print-hidden" onClick={() => window.print()}>Xuất PDF / In</button><div className="timeline">{data.itinerary.schedule?.map((day) => <div className="day-plan print-day" key={day.day}><span>NGÀY {String(day.day).padStart(2, '0')}</span><div><p><b>Sáng</b> {day.morning}</p><p><b>Chiều</b> {day.afternoon}</p><p><b>Tối</b> {day.evening}</p></div></div>)}</div><footer className="print-footer">VietStamp · Đi để hiểu, hiểu để yêu</footer></article></div></Layout>;
}

function NotFound() { return <Layout><div className="empty-state"><p className="eyebrow">404 / LẠC MẤT RỒI</p><h1>Trang này chưa có<br /><em>trên bản đồ.</em></h1><Link className="button" to="/">Quay về trang chủ <ArrowRight size={16} /></Link></div></Layout>; }

export default function App() {
  const { user, loading } = useAuth();
  return <Routes><Route path="/" element={<HomePage />} /><Route path="/shared/itinerary/:token" element={<SharedItineraryPage />} /><Route path="/destinations" element={<DestinationsPage />} /><Route path="/destinations/:slug" element={<DetailPage />} /><Route path="/stories" element={<StoriesPage />} /><Route path="/stories/:slug" element={<StoryDetailPage />} /><Route path="/hidden-vietnam" element={<HiddenVietnamPage />} /><Route path="/community" element={<CommunityFeedPage />} /><Route path="/community/new" element={<Protected><CommunityComposerPage /></Protected>} /><Route path="/community/:id" element={<CommunityPostPage />} /><Route path="/contribute/content" element={<Protected><ContentProposalPage /></Protected>} /><Route path="/moderation" element={<Protected><ModerationPage /></Protected>} /><Route path="/moderation/content-submissions" element={<Protected><ContentSubmissionReviewPage /></Protected>} /><Route path="/admin/content" element={<Protected><AdminContentPage /></Protected>} /><Route path="/login" element={loading ? <div className="loading">Đang tải...</div> : <AuthPage />} /><Route path="/register" element={loading ? <div className="loading">Đang tải...</div> : <AuthPage mode="register" />} /><Route path="/forgot-password" element={<ForgotPasswordPage />} /><Route path="/reset-password" element={<ResetPasswordPage />} /><Route path="/verify-email" element={<VerifyEmailPage />} /><Route path="/passport" element={<Protected><PassportPage /></Protected>} /><Route path="/profile" element={<Protected><ProfilePage /></Protected>} /><Route path="/library" element={<Protected><LibraryPage /></Protected>} /><Route path="/journal" element={<Protected><JournalPage /></Protected>} /><Route path="/itinerary" element={<Protected><ItineraryPage /></Protected>} /><Route path="*" element={<NotFound />} /></Routes>;
}
