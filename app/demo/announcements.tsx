"use client";

import { useState } from "react";
import { play } from "@/lib/sfx";
import { Btn, INPUT } from "./_kit";
import { useRole } from "./role";
import { Card } from "./_ui";

export function Announcements() {
  const role = useRole();
  const [list, setList] = useState(["Rapat pleno 20 Desember wajib dihadiri seluruh pengurus."]);
  const [text, setText] = useState("");
  return (
    <Card className="mb-6">
      <h2 className="text-lg font-bold">Pengumuman</h2>
      <ul className="mt-3 space-y-2">
        {list.map((a, i) => <li key={list.length - i} className="rounded-md border border-line bg-canvas p-3.5">{a}</li>)}
      </ul>
      {role === "Pengurus Inti" && (
        <form className="mt-3 flex flex-wrap gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return play("error");
            setList((l) => [text.trim(), ...l]);
            setText("");
            play("success");
          }}>
          <input aria-label="Pengumuman baru" placeholder="Tulis pengumuman" value={text} onChange={(e) => setText(e.target.value)} className={`${INPUT} h-10 min-w-0 flex-1`} />
          <Btn type="submit" variant="primary" data-sfx="off">Umumkan</Btn>
        </form>
      )}
    </Card>
  );
}
