"use client";

// One box to say or type something: a question to a character, or an answer to one of theirs.

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { unlock } from "@/lib/stage";
import { useCanRecord } from "./bits";

const MAX_SECONDS = 30;

function useRecorder(onDone: (b: Blob) => void) {
  const [on, setOn] = useState(false);
  const [left, setLeft] = useState(MAX_SECONDS);
  const [problem, setProblem] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setLeft((n) => {
      if (n <= 1) rec.current?.stop();
      return n - 1;
    }), 1000);
    return () => clearInterval(t);
  }, [on]);
  // leaving the page drops the recording: stopping the microphone would otherwise send half a sentence
  useEffect(() => () => {
    if (!rec.current) return;
    rec.current.onstop = null;
    rec.current.stream.getTracks().forEach((t) => t.stop());
  }, []);
  const start = async () => {
    unlock();
    setProblem(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      const parts: Blob[] = [];
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setOn(false);
        onDone(new Blob(parts, { type: r.mimeType }));
      };
      rec.current = r;
      setLeft(MAX_SECONDS);
      setOn(true);
      r.start();
    } catch {
      setProblem("No microphone access. Allow it in the browser, or type instead.");
    }
  };
  return { on, left, problem, start, stop: () => rec.current?.stop() };
}

export default function Composer({ label, placeholder, verb, disabled, onSend }: {
  label: string;
  placeholder: string;
  verb: string; // what sending does: "Ask", "Answer"
  disabled: boolean;
  onSend: (said: string | Blob) => Promise<boolean>;
}) {
  const [text, setText] = useState("");
  const canRecord = useCanRecord();
  const mic = useRecorder(onSend);
  const send = async () => {
    const said = text.trim();
    if (!said || disabled) return;
    setText("");
    if (!(await onSend(said))) setText(said);
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); send(); }}>
      {mic.problem && <p role="alert" className="mb-2 text-sm text-destructive">{mic.problem}</p>}
      <div className="flex items-end gap-2 rounded-2xl border border-input bg-card p-2 focus-within:border-ring">
        <textarea aria-label={label} rows={1} maxLength={500} value={mic.on ? "" : text} disabled={disabled || mic.on}
          placeholder={mic.on ? `Recording, ${mic.left} s left` : placeholder}
          className="field-sizing-content max-h-40 min-h-10 min-w-0 flex-1 resize-none bg-transparent px-3 py-2 text-base outline-none placeholder:text-muted-foreground"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
        {canRecord && (
          <Button type="button" variant={mic.on ? "destructive" : "ghost"} size="icon" className="size-10 rounded-full" disabled={disabled} onClick={mic.on ? mic.stop : mic.start} aria-label={mic.on ? `Stop and ${verb.toLowerCase()}` : `${verb} out loud`}>
            {mic.on ? <Square className="fill-current" /> : <Mic />}
          </Button>
        )}
        <Button type="submit" size="icon" className="size-10 rounded-full" disabled={disabled || mic.on || !text.trim()} aria-label={verb}><ArrowUp /></Button>
      </div>
    </form>
  );
}
