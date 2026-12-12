import { lazy, Suspense } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FiArrowDown, FiArrowLeft, FiArrowRight, FiArrowUp, FiArrowUpRight, FiGithub, FiLinkedin, FiMail } from 'react-icons/fi';
import { bio } from '../data/bioData';
import { socialLinks } from '../data/socialData';
import { projects, type Project } from '../data/projectsData';
import { experienceData } from '../data/experienceData';
import { skillsData } from '../data/skillsData';
import { formatPostDate, posts } from '../data/postsData';
import { Plate } from './Plate';

const Markdown = lazy(() => import('react-markdown'));
const icons = { github: FiGithub, linkedin: FiLinkedin, email: FiMail };
const email = socialLinks.find(s => s.type === 'email')!.url;

function Hero() {
  return <section id="hero">
    <div className="identity">
      <h1>{bio.name}</h1>
      <p>{bio.tagline}</p>
      <div className="shortcuts">
        {socialLinks.map(({name,type,url}) => {
          const Icon = icons[type as keyof typeof icons];
          return Icon && <a href={url} key={name} aria-label={name} title={name}><Icon /></a>;
        })}
      </div>
    </div>
    <a href="#projects" className="ladder">
      <svg viewBox="0 0 82 32" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
        <path d="M0 1H82 M0 8H50 M0 15H30 M0 22H16 M0 29H7" />
      </svg>
      Projects <FiArrowDown />
    </a>
  </section>;
}

function Status({ project }: { project: Project }) {
  return <span className={`status ${project.status}`}>{project.status === 'live' ? 'Live' : 'In progress'}</span>;
}

function Skills() {
  return <section id="skills" className="chapter">
    <h2>Skills</h2>
    {skillsData.map(group => <div key={group.label} className="skill-row">
      <h3>{group.label}</h3>
      <ul>{group.skills.map(skill => <li key={skill.id}>{skill.name}</li>)}</ul>
    </div>)}
  </section>;
}

export function Home() {
  return <>
    <Hero />
    <section id="projects" className="chapter">
      <div className="chapter-title"><h2>Projects</h2><Link to="/work">All work <FiArrowRight /></Link></div>
      <div className="gallery">
        {projects.filter(p => p.featured).map(project => <Link key={project.id} to={`/work/${project.id}`} className="project">
          <Plate name={project.id} />
          <div className="project-name"><h3>{project.title}</h3><FiArrowUpRight /></div>
          <p>{project.description}</p>
        </Link>)}
      </div>
    </section>
    <Skills />
    <section id="experience" className="chapter">
      <h2>Experience</h2>
      {experienceData.map(entry => <article className="entry" key={entry.id}>
        <div className="period">{entry.period}</div>
        <div><h3>{entry.role}</h3><strong>{entry.organization}</strong><p>{entry.description}</p></div>
      </article>)}
    </section>
  </>;
}

export function Work() {
  return <>
    <section className="index">
      <h1>Work</h1>
      {projects.map(p => <Link className="work-row" key={p.id} to={`/work/${p.id}`}>
        <Plate name={p.id} />
        <div><Status project={p} /><h2>{p.title}</h2><p>{p.technologies.join(' · ')}</p></div>
        <FiArrowUpRight />
      </Link>)}
    </section>
    <Skills />
  </>;
}

export function ProjectPage() {
  const {id} = useParams();
  const index = projects.findIndex(p => p.id === id);
  const p = projects[index];
  if (!p) return <Missing />;
  const next = projects[(index + 1) % projects.length];
  return <article className="detail">
    <Link className="back" to="/work"><FiArrowLeft />All work</Link>
    <div className="spread">
      <div>
        <h1>{p.title}</h1><Status project={p} />
        <p>{p.description}</p>
        <div className="links">
          {p.repoLink && <a href={p.repoLink}><FiGithub />Source code <FiArrowUpRight /></a>}
          {p.demoLink && <a href={p.demoLink}>Play <FiArrowUpRight /></a>}
        </div>
      </div>
      <Plate name={p.id} />
    </div>
    <div className="specs">
      <div><h2>Built with</h2><ul>{p.technologies.map(t => <li key={t}>{t}</li>)}</ul></div>
      <div><h2>How it works</h2><p>{p.details?.overview}</p>
        {p.details?.features?.map(f => <div key={f.title}><h3>{f.title}</h3><p>{f.description}</p></div>)}
      </div>
    </div>
    <Link className="next-project" to={`/work/${next.id}`}>Next project <span>{next.title} <FiArrowRight /></span></Link>
  </article>;
}

export function Writing() {
  return <section id="writing">
    <div className="spread">
      <div><h1>Writing</h1>
        <p>Notes on agentic engineering, AI infrastructure, and biotech. I write about things I'm building and things I'm still figuring out.</p>
      </div>
      <Plate name="writing" />
    </div>
    {posts.length === 0 && <p className="empty">Nothing published yet.</p>}
    {posts.map(p => <Link key={p.slug} className="note" to={`/writing/${p.slug}`}>
      <time dateTime={p.date}>{formatPostDate(p.date)}</time> · {p.category}
      <h2>{p.title}</h2><p>{p.summary}</p>
    </Link>)}
  </section>;
}

export function Post() {
  const {slug} = useParams();
  const post = posts.find(p => p.slug === slug);
  if (!post) return <Missing post />;
  return <article className="reader">
    <Link className="back" to="/writing"><FiArrowLeft />Writing</Link>
    <h1>{post.title}</h1>
    <time dateTime={post.date}>{formatPostDate(post.date)}</time> · {post.category}
    <p>{post.summary}</p>
    <div className="body-copy"><Suspense fallback="Loading…"><Markdown components={{h1: ({children}) => <h2>{children}</h2>}}>{post.body}</Markdown></Suspense></div>
  </article>;
}

export function Missing({post = false}: {post?: boolean}) {
  return <section className="missing"><h1>{post ? 'Post not found' : 'Page not found'}</h1>
    <Link className="back" to={post ? '/writing' : '/'}><FiArrowLeft />{post ? 'Back to Writing' : 'Back home'}</Link>
  </section>;
}

export function Contact() {
  return <footer className="chapter" id="contact">
    <h2>Contact</h2>
    <a className="mail" href={email}>{email.slice(7)} <FiArrowUpRight /></a>
    <div className="links">
      {socialLinks.filter(s => s.type !== 'email').map(s => <a key={s.type} href={s.url}>{s.name}<FiArrowUpRight /></a>)}
      <a className="top" href="#content" aria-label="Back to top"><FiArrowUp /></a>
    </div>
    <Plate name="contact" />
  </footer>;
}
