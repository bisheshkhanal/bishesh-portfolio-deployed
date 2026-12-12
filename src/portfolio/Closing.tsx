import { useEffect, useRef, useState } from 'react';
import { FiArrowUp, FiArrowUpRight, FiCheck, FiCopy } from 'react-icons/fi';
import { socialLinks } from '../data/socialData';
import { mountField } from '../features/intro/field';
import { Plate } from './Plate';

const email = socialLinks.find(s => s.type === 'email')!.url;

export function Contact({ paused, reduced }: { paused: boolean; reduced: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ReturnType<typeof mountField>>(undefined);
  const [fallback, setFallback] = useState(false);
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (fallback) return;
    const node = canvas.current!;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !renderer.current) {
        renderer.current = mountField(node, node.parentElement!, reduced, () => setFallback(true), 'closing');
        renderer.current?.pause(true);
      }
      setVisible(entry.isIntersecting);
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      renderer.current?.dispose();
      renderer.current = undefined;
    };
  }, [fallback, reduced]);

  useEffect(() => renderer.current?.pause(!visible || paused), [visible, paused, reduced]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 2600);
    return () => clearTimeout(timer);
  }, [message]);

  async function copy() {
    try { await navigator.clipboard.writeText(email.slice(7)); setMessage('Copied'); }
    catch { setMessage('Select the address to copy it.'); }
  }

  return <footer className="chapter" id="contact">
    {fallback ? <Plate name="contact" /> : <canvas className="return-ring" ref={canvas} aria-hidden="true" />}
    <div className="invitation">
      <h2>Get in touch<span>.</span></h2>
      <div className="address">
        <a className="mail" href={email}>{email.slice(7)} <FiArrowUpRight /></a>
        <button onClick={copy} aria-label="Copy email address">{message === 'Copied' ? <FiCheck /> : <FiCopy />}</button>
        <span role="status">{message}</span>
      </div>
    </div>
    <div className="links">
      {socialLinks.filter(s => s.type !== 'email').map(s => <a key={s.type} href={s.url}>{s.name}<FiArrowUpRight /></a>)}
      <a className="top" href="#content" aria-label="Back to top"><FiArrowUp /></a>
    </div>
  </footer>;
}
