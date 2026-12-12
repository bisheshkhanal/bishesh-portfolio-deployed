import { useState, useLayoutEffect, useCallback, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate, NavLink, Link, useLocation, useNavigationType } from 'react-router-dom';
import { FiArrowUpRight, FiPause, FiPlay } from 'react-icons/fi';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { socialLinks } from '../data/socialData';
import { posts } from '../data/postsData';
import { IntroStudy } from '../features/intro/IntroStudy';
import { Rail } from '../portfolio/Rail';
import { Home, Work, ProjectPage, Writing, Post, Missing } from '../portfolio/Pages';
import { Contact } from '../portfolio/Closing';
import '../portfolio/portfolio.css';

const resume = socialLinks.find(s => s.type === 'resume')!;
const sessionKey = 'topology-intro-seen';
const positions = new Map<string, number>();
history.scrollRestoration = 'manual';

function Site() {
  const reduced = usePrefersReducedMotion();
  const location = useLocation();
  const action = useNavigationType();
  const home = location.pathname === '/';
  const [paused, setPaused] = useState(false);
  const [intro, setIntro] = useState(() => home && !location.hash && !reduced && !sessionStorage.getItem(sessionKey));
  const closeIntro = useCallback(() => {
    sessionStorage.setItem(sessionKey, 'done');
    setIntro(false);
  }, []);
  const trigger = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    if (intro) {
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = ''; trigger.current?.focus({preventScroll:true}); };
    }
  }, [intro]);

  useLayoutEffect(() => {
    const title = document.querySelector('.portfolio main h1')?.textContent;
    document.title = home ? 'Bishesh Khanal | Software & Agentic AI Engineer' : `${title} | Bishesh Khanal`;
    const target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView({behavior: action === 'POP' || reduced ? 'instant' : 'smooth'});
    else window.scrollTo({top: action === 'POP' ? positions.get(location.key) ?? 0 : 0, behavior: 'instant'});
    return () => { positions.set(location.key, scrollY); };
  }, [location, action, home, reduced]);

  return <>
    <div className="portfolio" inert={intro} data-paused={paused}>
      <a className="skip-link" href="#content">Skip to content</a>
      <header className="mast">
        <Link to="/" className="brand" aria-label="Bishesh Khanal home">
          <svg viewBox="0 0 53 32" fill="none" stroke="currentColor" strokeWidth="4" aria-hidden="true">
            <path d="M3 3v26h10a6.5 6.5 0 0 0 0-13H3h9a6.5 6.5 0 0 0 0-13H3Z M30 1v30m18-29L30 18m6-5 13 17" />
            <path d="M25 2v28" stroke="var(--cyan)" strokeWidth="1.5" />
          </svg>
        </Link>
        <nav aria-label="Primary">
          <NavLink to="/">Home</NavLink><NavLink to="/work">Work</NavLink>
          <NavLink to="/writing" className={posts.length ? '' : 'unpublished'}>Writing</NavLink>
          <button ref={trigger} onClick={() => setIntro(true)}><FiPlay aria-hidden="true" />Intro</button>
        </nav>
        <a className="resume" href={resume.url} target="_blank" rel="noreferrer">Resume <FiArrowUpRight /></a>
      </header>
      {home && <Rail reduced={reduced} paused={paused || intro} intro={intro} />}
      <main id="content" key={location.pathname} className={home ? 'home' : 'inner'}>
        <Routes>
          <Route index element={<Home />} />
          <Route path="work" element={<Work />} />
          <Route path="work/:id" element={<ProjectPage />} />
          <Route path="experiments" element={<Navigate to="/work" replace />} />
          <Route path="writing" element={<Writing />} />
          <Route path="writing/:slug" element={<Post />} />
          <Route path="*" element={<Missing />} />
        </Routes>
        <Contact paused={paused || intro} reduced={reduced} />
      </main>
      {!reduced && <button className="motion" onClick={() => setPaused(!paused)} aria-label={paused ? 'Play animation' : 'Pause animation'}>
        {paused ? <FiPlay /> : <FiPause />}
      </button>}
    </div>
    {intro && <IntroStudy onExit={closeIntro} />}
  </>;
}

export default function App() {
  return <BrowserRouter><Site /></BrowserRouter>;
}
