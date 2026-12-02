"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Win = { days: number[]; start: string; end: string };
type ProfileLike = {
  live_schedule?: Win[] | null;
  watch_until?: string | null;
  [key: string]: unknown;
};

const DAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];
const MANUAL_WATCH_HOURS = 4;

/**
 * 방송 감시 시간대(요일별)와 "지금 방송 시작" 수동 감시.
 * 시간대는 부모 폼의 "저장하기"로 저장되고(profile.live_schedule), 수동 감시는 바로 저장된다.
 * 마이그레이션 007이 적용되지 않은 DB에서는 profile에 live_schedule 키가 없어 렌더하지 않는다.
 */
export default function LiveWatchSection({
  profile,
  setProfile,
  userId,
}: {
  profile: ProfileLike | null;
  setProfile: (p: ProfileLike) => void;
  userId: string;
}) {
  // 렌더 중 Date.now()를 쓰지 않도록 주기적으로 갱신하는 현재 시각
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  if (!profile || !("live_schedule" in profile)) return null;

  const windows: Win[] = Array.isArray(profile.live_schedule) ? profile.live_schedule : [];
  const watchUntil = profile.watch_until ? new Date(profile.watch_until) : null;
  const watching = !!watchUntil && watchUntil.getTime() > now;

  const setWindows = (next: Win[]) => setProfile({ ...profile, live_schedule: next });
  const patch = (i: number, w: Partial<Win>) =>
    setWindows(windows.map((x, idx) => (idx === i ? { ...x, ...w } : x)));
  const toggleDay = (i: number, d: number) => {
    const cur = windows[i].days;
    patch(i, { days: cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort() });
  };

  const setWatch = async (until: string | null) => {
    if (!profile) return;
    const { error } = await supabase
      .from("profiles")
      .update({ watch_until: until })
      .eq("id", userId);
    if (error) return alert(`저장 실패: ${error.message}`);
    setProfile({ ...profile, watch_until: until });
  };

  const startNow = () =>
    setWatch(new Date(Date.now() + MANUAL_WATCH_HOURS * 3600_000).toISOString());

  return (
    <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
      <div>
        <h3 className="font-black text-slate-900">방송 감시 시간대</h3>
        <p className="text-[11px] text-slate-400 mt-1">
          설정한 요일·시간(한국 시간)에는 라이브 시작을 30초 안에 감지하고, 그 밖의
          시간에는 5분마다 확인합니다. 시간대 밖에 방송을 시작해도 5분 안에는
          감지되지만, 바로 시작하려면 아래 「지금 방송 시작」을 누르세요.
        </p>
      </div>

      {windows.map((w, i) => (
        <div key={i} className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
          <div className="flex flex-wrap gap-2">
            {DAY_LABELS.map((label, d) => (
              <button
                key={d}
                type="button"
                onClick={() => toggleDay(i, d)}
                className={`w-9 h-9 rounded-full text-sm font-bold border ${
                  w.days.includes(d)
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-slate-500 border-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="time"
              value={w.start}
              onChange={(e) => patch(i, { start: e.target.value })}
              className="p-2 border border-slate-200 rounded-lg font-bold"
            />
            <span className="text-slate-400">~</span>
            <input
              type="time"
              value={w.end}
              onChange={(e) => patch(i, { end: e.target.value })}
              className="p-2 border border-slate-200 rounded-lg font-bold"
            />
            <button
              type="button"
              onClick={() => setWindows(windows.filter((_, idx) => idx !== i))}
              className="ml-auto text-xs font-bold text-red-500"
            >
              삭제
            </button>
          </div>
          <p className="text-[11px] text-slate-400">
            종료 시각이 시작보다 빠르거나 같으면 다음 날까지 이어집니다. (예: 22:00 ~ 02:00,
            24시까지는 00:00)
          </p>
        </div>
      ))}

      <button
        type="button"
        onClick={() =>
          setWindows([...windows, { days: [1, 2, 3, 4, 5], start: "20:00", end: "00:00" }])
        }
        className="w-full py-3 border border-dashed border-slate-300 rounded-xl text-sm font-bold text-slate-500 hover:bg-white"
      >
        + 시간대 추가
      </button>
      <p className="text-[11px] text-slate-400">
        시간대를 바꾼 뒤에는 아래 「저장하기」를 눌러야 반영됩니다.
      </p>

      <div className="pt-4 border-t border-slate-200 flex items-center gap-3">
        <div className="flex-1 text-sm">
          {watching ? (
            <span className="font-bold text-green-600">
              수동 감시 중 ({watchUntil!.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })}까지)
            </span>
          ) : (
            <span className="text-slate-500">수동 감시 꺼짐</span>
          )}
        </div>
        {watching ? (
          <button
            type="button"
            onClick={() => setWatch(null)}
            className="px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm font-bold"
          >
            감시 종료
          </button>
        ) : (
          <button
            type="button"
            onClick={startNow}
            className="px-4 py-3 bg-blue-600 text-white rounded-xl text-sm font-bold"
          >
            지금 방송 시작 ({MANUAL_WATCH_HOURS}시간)
          </button>
        )}
      </div>
    </div>
  );
}
