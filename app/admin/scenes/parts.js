"use client";
import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";

// A button that can't be pressed twice, and asks once more before anything is deleted.
export function Press({ children, busy = "One moment...", quiet, sure }) {
  const { pending } = useFormStatus(), [asked, ask] = useState(false);
  useEffect(() => { if (!asked) return; const t = setTimeout(() => ask(false), 4000); return () => clearTimeout(t); }, [asked]);
  return <button className={quiet ? "quiet" : ""} disabled={pending} onClick={e => { if (sure && !asked) { e.preventDefault(); ask(true); } }}>{pending ? busy : asked ? sure : children}</button>;
}

// Looks again every 20 seconds while something is on its way.
export function Again() { const r = useRouter(); useEffect(() => { const t = setInterval(() => { if (!document.hidden && !["INPUT"].includes(document.activeElement?.tagName) && ![...document.querySelectorAll("video")].some(v => !v.paused)) r.refresh(); }, 20000); return () => clearInterval(t); }, [r]); return null; }

const tenth = n => Math.round(n * 10) / 10;
export function Watch({ src, moment, start, seconds, children }) {
  const v = useRef(null), [m, setM] = useState(String(moment)), [s, setS] = useState(start ? String(start) : ""), [n, setN] = useState(""), [bad, setBad] = useState(false);
  useEffect(() => { if (n === "") return; const t = setInterval(() => { const left = Number(m) - v.current.currentTime; setN(left > 0 ? String(Math.ceil(left)) : left > -3 ? "0" : ""); if (left <= -3 || v.current.ended) { v.current.pause(); setN(""); } }, 80); return () => clearInterval(t); }, [n, m]);
  const mark = set => () => { v.current.pause(); set(String(tenth(v.current.currentTime))); };
  return (
    <div className="watch">
      <div><div className="frame"><video ref={v} src={src} controls preload="metadata" playsInline onError={() => setBad(true)} />{n !== "" && <span>{n}</span>}</div>
        {bad && <p className="bad"><b>This browser can&apos;t show it, or the link got old. Reload the page once.</b></p>}
        <div className="btns"><button type="button" onClick={() => { v.current.currentTime = Math.max(0, Number(m) - 5); v.current.play(); setN("5"); }}>Rehearse</button><button type="button" className="quiet" onClick={mark(setM)}>This is midnight</button><button type="button" className="quiet" onClick={mark(setS)}>Start here</button></div></div>
      <div className="fields">{children}
        <div className="two"><label>Midnight, in seconds<input name="moment" type="number" step="0.1" min="0" max={seconds} value={m} onChange={e => setM(e.target.value)} required /></label>
          <label>Starts at<input name="start" type="number" step="0.1" min="0" value={s} placeholder="15s before" onChange={e => setS(e.target.value)} /></label></div></div>
    </div>
  );
}
