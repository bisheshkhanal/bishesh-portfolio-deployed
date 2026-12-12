import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { IconType } from 'react-icons';
import { FaAws, FaJava } from 'react-icons/fa';
import { FiArrowUpRight } from 'react-icons/fi';
import { SiDjango, SiDocker, SiGithub, SiJavascript, SiMongodb, SiNodedotjs, SiPostgresql, SiPython, SiReact, SiThreedotjs, SiTypescript, SiWebgl } from 'react-icons/si';
import { skillsData } from '../data/skillsData';
import { projects } from '../data/projectsData';

const symbols: Record<string, [IconType, string]> = {
  python: [SiPython, '#69acde'], java: [FaJava, '#f59862'], javascript: [SiJavascript, '#f7df1e'],
  typescript: [SiTypescript, '#408bdb'], react: [SiReact, '#61dafb'], node: [SiNodedotjs, '#84c85e'],
  django: [SiDjango, '#44b789'], threejs: [SiThreedotjs, '#fff'], r3f: [SiReact, '#d7e4ff'],
  webgl: [SiWebgl, '#ef6264'], postgres: [SiPostgresql, '#74a7d2'], mongodb: [SiMongodb, '#47a248'],
  docker: [SiDocker, '#2496ed'], aws: [FaAws, '#ff9900'], github: [SiGithub, '#fff'],
};

// A bundle of signal paths joins the three families. Each path terminates at
// a row, so highlighting a group also lights its connections.
function Signals({ active }: { active: number }) {
  return <svg className="signals" viewBox="0 0 300 300" aria-hidden="true">
    {skillsData.map((group, i) => <g key={group.label} className={active === i ? 'lit' : ''}>
      {Array.from({ length: 41 }, (_, j) => {
        const phase = j / 40 * Math.PI * 2;
        const y = 50 + 100 * i;
        return <path key={j} d={`M 0 ${150+Math.sin(phase)*24} C 115 ${50+185*Math.cos(phase+i)}, 143 ${y+130*Math.sin(phase)}, 298 ${y}`} />;
      })}
      <circle cx="296" cy={50 + 100*i} r="3" />
    </g>)}
  </svg>;
}

export function Skills() {
  const [active, setActive] = useState(0);
  const [selected, select] = useState('');
  const related = projects.filter(p => p.technologies.some(t => t.split(' ')[0] === selected));
  return <section id="skills" className="chapter">
    <h2>Skills</h2>
    <div className="toolkit">
      <Signals active={active} />
      <div>{skillsData.map((group, i) => <div key={group.label} className="skill-row"
        onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)}>
        <h3>{group.label}</h3>
        <ul>{group.skills.map(({id,name}) => {
          const [Icon, color] = symbols[id];
          const linked = projects.some(p => p.technologies.some(t => t.split(' ')[0] === name));
          const label = <><Icon aria-hidden="true" />{name}</>;
          return <li key={id} style={{'--brand':color} as CSSProperties}>{linked ?
            <button aria-expanded={selected === name} onClick={() => select(selected === name ? '' : name)}>
              {label}<span aria-hidden="true">{selected === name ? '−' : '+'}</span>
            </button> : label}</li>;
        })}</ul>
        {group.skills.some(s => selected === s.name) && <div className="related" aria-live="polite">
          {related.map(p => <Link key={p.id} to={`/work/${p.id}`}>{p.title} <FiArrowUpRight /></Link>)}
        </div>}
      </div>)}</div>
    </div>
  </section>;
}
