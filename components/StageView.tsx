"use client";
import { useTranslator } from "@/components/LanguageProvider";
import { useEffect, useRef, useState } from "react";

export type FeedItem = { id: string; text: string; at: string; bad: boolean };

// The pitch screen: huge QR, unique vs payments, and a live feed of what Proof catches
export default function StageView({ title, qr, url, unique, raw, feed }: { title: string; qr: string; url: string; unique: number; raw: number; feed: FeedItem[] }) {
  const t = useTranslator();
  const last = useRef({ unique, raw });
  const [bumpU, setBumpU] = useState(0);
  const [bumpR, setBumpR] = useState(0);
  useEffect(() => {
    if (unique !== last.current.unique) setBumpU((x) => x + 1);
    if (raw !== last.current.raw) setBumpR((x) => x + 1);
    last.current = { unique, raw };
  }, [unique, raw]);

  return (
    <div className="grid h-full grid-cols-[auto_1fr] gap-[5vw]">
      <div className="flex flex-col justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={t("QR code")} className="aspect-square h-[55vh] bg-white p-[1.2vh]" />
        <p className="num mt-[1.5vh] text-[2.2vh] text-white/70">{url.replace(/^https?:\/\//, "")}</p>
        <p className="mt-[0.5vh] text-[2.4vh] text-white/90">{t("Scan to back ")}{title}</p>
      </div>
      <div className="flex min-w-0 flex-col justify-center">
        <div className="grid grid-cols-2 gap-[3vw]">
          <div>
            <div key={bumpU} className={`num text-[22vh] font-semibold leading-none ${bumpU ? "bump text-stage-green" : ""}`}>{unique}</div>
            <div className="label !text-[1.8vh] !text-white/70">{t("Unique people")}</div>
          </div>
          <div>
            <div key={bumpR} className={`num text-[22vh] leading-none text-white/45 ${bumpR ? "bump" : ""}`}>{raw}</div>
            <div className="label !text-[1.8vh] !text-white/50">{t("Payments")}</div>
          </div>
        </div>
        <div className="mt-[4vh] border-t border-white/20 pt-[2vh]">
          <p className="label !text-[1.6vh] !text-white/50">{t("Live: what Proof catches")}</p>
          <ul className="mt-[1vh] space-y-[1vh]">
            {feed.slice(0, 4).map((f) => (
              <li key={f.id} className={`slidein flex justify-between gap-4 text-[2.6vh] ${f.bad ? "text-stage-red" : "text-white/85"}`}>
                <span className="min-w-0 truncate">{f.text}</span><span className="num shrink-0 text-white/40">{f.at}</span>
              </li>
            ))}
            {!feed.length && <li className="text-[2.4vh] text-white/40">{t("Waiting for the first payment...")}</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
