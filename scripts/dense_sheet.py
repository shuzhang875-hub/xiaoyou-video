# -*- coding: utf-8 -*-
"""动作密抽：每个动作从开始到结束，每 3 帧抽一张，拼成一张图，一个动作一行。
半秒一张的抽帧，常常只抽到动作的起点和终点，看不出中间怎么变、快不快。

用法（帧号照镜头表每一行的 开始-结束 抄）：
  python dense_sheet.py out/raw.mp4 out/dense.jpg 10-36 90-116 175-200
可选：--step 3（隔几帧抽一张）  --pad 6（动作前后各多看几帧）
要先装 ffmpeg。
"""
import argparse
import os
import subprocess
import sys
import tempfile


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("out")
    ap.add_argument("ranges", nargs="+", help="起帧-止帧，照镜头表抄")
    ap.add_argument("--step", type=int, default=3)
    ap.add_argument("--pad", type=int, default=6)
    ap.add_argument("--width", type=int, default=320)
    a = ap.parse_args()

    rows = []
    for r in a.ranges:
        s, e = (int(x) for x in r.split("-"))
        rows.append(list(range(max(0, s - a.pad), e + a.pad + 1, a.step)))
    cols = max(len(r) for r in rows)

    with tempfile.TemporaryDirectory() as tmp:
        lines = []
        for i, frames in enumerate(rows):
            frames = frames + [frames[-1]] * (cols - len(frames))   # 不够一行的用最后一帧补齐
            expr = "+".join(f"eq(n\\,{f})" for f in sorted(set(frames)))
            pics = os.path.join(tmp, f"r{i}_%03d.png")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.video, "-vf",
                            f"select='{expr}',scale={a.width}:-1",
                            "-fps_mode", "passthrough", pics], check=True)
            got = sorted(p for p in os.listdir(tmp) if p.startswith(f"r{i}_"))
            while len(got) < cols:   # 重复帧被 select 合并了，补齐
                got.append(got[-1])
            line = os.path.join(tmp, f"line{i}.png")
            inputs = []
            for g in got[:cols]:
                inputs += ["-i", os.path.join(tmp, g)]
            subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex",
                            f"hstack=inputs={cols}" if cols > 1 else "null", line], check=True)
            lines.append(line)
        inputs = []
        for l in lines:
            inputs += ["-i", l]
        subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex",
                        f"vstack=inputs={len(lines)}" if len(lines) > 1 else "null", "-q:v", "3", a.out], check=True)
    print(f"拼好了：{a.out}（{len(rows)} 个动作，一个动作一行，从左到右是这些帧）：")
    for r in rows:
        print("  " + " ".join(str(f) for f in r))


if __name__ == "__main__":
    main()
