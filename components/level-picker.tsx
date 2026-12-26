"use client";
import { useEffect, useRef } from "react";
import { Close, Eye } from "./marks";
import { useSite } from "./state";

export interface LevelOption {
  level: number;
  title: string;
}

/** The question everything else depends on. */
export function LevelOptions({ options, current, onChoose }: { options: LevelOption[]; current?: number | null; onChoose: (level: number) => void }) {
  return (
    <ul className="grid gap-2">
      {options.map(({ level, title }) => (
        <li key={level}>
          <button type="button" onClick={() => onChoose(level)} aria-pressed={current === level} className="group flex w-full items-center gap-3 rounded-2xl border-3 border-transparent bg-soft p-1.5 pr-4 text-left transition hover:border-black hover:bg-user aria-pressed:border-black aria-pressed:bg-user">
            <span className="tag grid h-10 min-w-10 place-items-center rounded-xl border-3 border-black bg-yel text-lg text-black">{level}</span>
            <span className="min-w-0 flex-1 font-semibold leading-snug">{title}</span>
            {current === level && <span className="text-sm text-mute">You are here</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function LevelPill() {
  const { level, setPicker } = useSite();
  return (
    <button type="button" onClick={() => setPicker(true)} className="btn min-h-[2.6rem]! gap-1.5! rounded-full! px-2.5! text-[0.95rem]! sm:px-3!" title="Change how far you have watched">
      <Eye className="text-lg" />
      {level === null ? "Ep ?" : level === 0 ? "Ep 0" : `Ep ${level}`}
    </button>
  );
}

export function LevelDialog({ options }: { options: LevelOption[] }) {
  const { level, chooseLevel, picker, setPicker } = useSite();
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (picker) box.current?.showModal();
    else box.current?.close();
  }, [picker]);
  return (
    <dialog ref={box} onClose={() => setPicker(false)} onClick={(e) => e.target === box.current && setPicker(false)} aria-labelledby="level-title" className="box m-auto w-[min(94vw,30rem)] p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 id="level-title" className="big text-xl">
            How far are you?
          </h2>
          <p className="mt-2 text-[0.95rem] text-mute">Everything after your episode stays hidden, in the chat too.</p>
        </div>
        <button type="button" onClick={() => setPicker(false)} aria-label="Close" className="round">
          <Close />
        </button>
      </div>
      <LevelOptions options={options} current={level} onChoose={chooseLevel} />
    </dialog>
  );
}
