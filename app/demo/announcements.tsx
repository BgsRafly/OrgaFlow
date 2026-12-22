"use client";

import { useState } from "react";
import { play } from "@/lib/sfx";
import { Btn, INPUT } from "./_kit";
import { Petak } from "@/app/_components/papan";
import { useCan } from "./role";
import { announcements as store } from "./store";

export function Announcements({ className = "" }: { className?: string }) {
  const { core } = useCan();
  const list = store.use();
  const [text, setText] = useState("");
  return (
    <Petak judul="Pengumuman" className={className}>
      <ul className="space-y-2">
        {list.map((a, i) => <li key={list.length - i} className="rounded-md border border-line bg-canvas p-3.5">{a}</li>)}
      </ul>
      {core && (
        <form className="mt-auto flex flex-wrap gap-2 pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return play("error");
            store.set((l) => [text.trim(), ...l]);
            setText("");
            play("success");
          }}>
          <input aria-label="Pengumuman baru" placeholder="Tulis pengumuman" value={text} onChange={(e) => setText(e.target.value)} className={`${INPUT} h-11 min-w-0 flex-1 basis-40`} />
          <Btn type="submit" variant="primary" data-sfx="off">Umumkan</Btn>
        </form>
      )}
    </Petak>
  );
}
