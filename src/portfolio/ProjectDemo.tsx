import { useState } from 'react';
import { FiArrowRight, FiCheck, FiRefreshCw } from 'react-icons/fi';
import { demoCrew, examples, stages } from '../data/projectExamples';

function Feed() {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const item = examples[index];
  return <>
    <blockquote>“{item.post}”</blockquote>
    <div aria-live="polite">{open && <p><strong>{item.issue}</strong> {item.question}</p>}</div>
    <button onClick={() => {
      if (open) setIndex((index + 1) % examples.length);
      setOpen(!open);
    }}>{open ? 'Next example' : 'Check the reasoning'} <FiArrowRight /></button>
  </>;
}

function Transfer() {
  const [step, setStep] = useState(0);
  return <>
    <div className="transfer">Sender <div aria-hidden="true" data-step={step}><i /></div> Receiver</div>
    <p aria-live="polite">{stages[step][1]}</p>
    <button onClick={() => setStep((step + 1) % stages.length)}>{stages[step][0]} <FiArrowRight /></button>
  </>;
}

function Clues() {
  const [target, setTarget] = useState(2);
  const [history, update] = useState<number[]>([]);
  const answer = demoCrew[target];
  const won = history.includes(target);
  return <>
    <p>Guess the missing crew member. These four names are made up for the demo.</p>
    <div aria-live="polite">{history.map(i => {
      const guess = demoCrew[i];
      return <div className="clue" key={i}><span>{guess.name}</span>
        <span>{guess.role} {guess.role === answer.role ? <FiCheck aria-label="match" /> : '×'}</span>
        <span>{guess.age} {guess.age === answer.age ? <FiCheck aria-label="match" /> : guess.age < answer.age ? '↑ Older' : '↓ Younger'}</span></div>;
    })}{won && <p>You found {answer.name}.</p>}</div>
    {won ? <button onClick={() => { update([]); setTarget((target+1)%demoCrew.length); }}>Play again <FiRefreshCw /></button> :
      demoCrew.map((member, i) => <button key={i} disabled={history.includes(i)} onClick={() => update([...history,i])}>{member.name}</button>)}
  </>;
}

function PassPhone() {
  const [step, setStep] = useState(0);
  const [vote, setVote] = useState(0);
  const [round, setRound] = useState(0);
  const odd = (round+1)%3+1;
  const player = Math.floor(step/2)+1;
  return <>
    {step < 6 ? <>
      <blockquote aria-live="polite">{step%2 ? player === odd ? 'You’re the impostor.' : ['Canyon','Satellite','Compass'][round] : `Pass to player ${player}`}</blockquote>
      <button onClick={() => setStep(step+1)}>{step%2 ? 'Hide my role' : 'Reveal my role'} <FiArrowRight /></button>
    </> : vote ? <>
      <p role="status">{vote === odd ? 'You caught the impostor.' : 'The impostor got away.'} It was player {odd}.</p>
      <button onClick={() => {setRound((round+1)%3); setVote(0); setStep(0);}}>New round <FiRefreshCw /></button>
    </> : <><p>Describe the word, then vote for the impostor.</p>{[1,2,3].map(n => <button key={n} onClick={() => setVote(n)}>Player {n}</button>)}</>}
  </>;
}

const demos: Record<string, [string, () => React.JSX.Element]> = {
  ragebaiter: ['A second look at a post', Feed], securewebsuite: ['What happens when a packet drops?', Transfer],
  onepiecedle: ['Follow the clues', Clues], betterimpostor: ['Three players, one phone', PassPhone],
};

export function ProjectDemo({ id }: { id: string }) {
  if (!demos[id]) return null;
  const [title, Demo] = demos[id];
  return <section className={`example ${id}`} aria-label="Interactive demo">
    <div><h2>{title}</h2><span>Interactive demo</span></div>
    <div className="demo-stage"><Demo /></div>
  </section>;
}
