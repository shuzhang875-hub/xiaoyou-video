"""配音转字幕：用 faster-whisper 把配音转成 captions.json（[{start, end, text}]，单位秒）。

用法：
    pip install faster-whisper
    python transcribe.py public/voice.mp3 src/demo/captions.json --script 稿子.txt

--script 可选：把定稿稿子喂给识别当提示，产品名、专有名词会更准。转完仍要人对着稿子校一遍字。
第一次运行会下载模型（small 约 500MB），下载到 --model-dir 指定的地方（默认当前目录下 models/）。
"""
import argparse
import json
import re
import sys

from faster_whisper import WhisperModel

PUNCT = "，。！？；、,.!?;"
MAX_CHARS = 16  # 一条字幕最多多少字，超了在标点或词边上断开


def split_words(words):
    """按标点和长度把词串切成一条条字幕。"""
    out, cur = [], []
    for w in words:
        cur.append(w)
        text = "".join(x.word for x in cur).strip()
        if w.word.strip()[-1:] in PUNCT or len(text) >= MAX_CHARS:
            out.append(cur)
            cur = []
    if cur:
        out.append(cur)
    lines = []
    for seg in out:
        text = "".join(x.word for x in seg).strip().strip(PUNCT).strip()
        if text:
            lines.append({"start": round(seg[0].start, 3), "end": round(seg[-1].end, 3), "text": re.sub(r"\s+", " ", text)})
    return lines


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    ap = argparse.ArgumentParser()
    ap.add_argument("audio")
    ap.add_argument("out")
    ap.add_argument("--script", help="定稿稿子（txt），当识别提示")
    ap.add_argument("--model", default="small", help="tiny/base/small/medium/large-v3，越大越准越慢")
    ap.add_argument("--model-dir", default="models")
    args = ap.parse_args()

    prompt = None
    if args.script:
        with open(args.script, encoding="utf-8") as f:
            prompt = f.read()[:400]

    model = WhisperModel(args.model, device="auto", compute_type="int8", download_root=args.model_dir)
    segments, _ = model.transcribe(args.audio, language="zh", word_timestamps=True, initial_prompt=prompt, vad_filter=True)
    words = [w for s in segments for w in (s.words or [])]
    if not words:
        sys.exit("没识别出字，检查音频文件")
    lines = split_words(words)
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(lines, f, ensure_ascii=False, indent=2)
    print(f"写好了 {len(lines)} 条字幕 → {args.out}。记得对着稿子校一遍字（时间不动）。")


if __name__ == "__main__":
    main()
