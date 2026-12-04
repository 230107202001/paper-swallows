"""Render the local Three.js paper swallow animation to a constant-frame-rate MP4."""

import argparse
import json
import math
import shutil
import subprocess
from base64 import b64decode
from fractions import Fraction
from pathlib import Path
from tempfile import NamedTemporaryFile
from time import monotonic

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent

SETUP_ENCODER = """
async ({width, height, fps, bitrate, startTime}) => {
    const film = window.captureFilm;
    const config = {
        codec: 'avc1.640034',
        width, height, framerate: fps, bitrate,
        bitrateMode: 'variable',
        hardwareAcceleration: 'prefer-hardware',
        latencyMode: 'realtime',
        avc: {format: 'annexb'}
    };
    if (!(await VideoEncoder.isConfigSupported(config)).supported) {
        config.hardwareAcceleration = 'no-preference';
        if (!(await VideoEncoder.isConfigSupported(config)).supported) {
            throw new Error('Chrome does not have a compatible H.264 WebCodecs encoder.');
        }
    }

    let chunks = [];
    let frameCount = 0;
    let rejectOnError;
    let lastTimestamp = -1;
    const failure = new Promise((_, reject) => { rejectOnError = reject; });
    failure.catch(() => {});

    const encoder = new VideoEncoder({
        output(chunk) {
            if (chunk.timestamp <= lastTimestamp) {
                rejectOnError(new Error('Encoder output frames out of presentation order.'));
                return;
            }
            lastTimestamp = chunk.timestamp;
            const bytes = new Uint8Array(chunk.byteLength);
            chunk.copyTo(bytes);
            chunks.push(bytes);
            frameCount++;
        },
        error: rejectOnError
    });
    encoder.configure(config);

    const timestamp = index => Math.round(index * 1e6 / fps);
    const yieldToEncoder = () => new Promise(resolve => setTimeout(resolve, 0));
    function collectOutput() {
        const combined = new Uint8Array(chunks.reduce((size, chunk) => size + chunk.length, 0));
        let offset = 0;
        for (const chunk of chunks) {
            combined.set(chunk, offset);
            offset += chunk.length;
        }
        chunks = [];
        if (combined.toBase64) return combined.toBase64();
        const strings = [];
        for (let i = 0; i < combined.length; i += 0x4000) {
            strings.push(String.fromCharCode(...combined.subarray(i, i + 0x4000)));
        }
        return btoa(strings.join(''));
    }

    window.encodeFilmFrames = ({first, end, finalBatch}) => Promise.race([failure, (async () => {
        for (let index = first; index < end; index++) {
            const canvas = film.renderFilm(startTime + index / fps);
            if (canvas.width !== width || canvas.height !== height) {
                throw new Error('The renderer did not produce the requested capture size.');
            }
            const frame = new VideoFrame(canvas, {
                timestamp: timestamp(index),
                duration: timestamp(index + 1) - timestamp(index),
                alpha: 'discard'
            });
            try {
                encoder.encode(frame, {keyFrame: index % (2 * fps) === 0});
            } finally {
                frame.close();
            }
            while (encoder.encodeQueueSize > 5) await yieldToEncoder();
        }
        if (finalBatch) {
            await encoder.flush();
            encoder.close();
            if (frameCount !== end) throw new Error('Video encoder dropped one or more frames.');
        }
        return {data: collectOutput(), frameCount};
    })()]);
}
"""


def parse_args():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, nargs="?", default=ROOT / "paper-swallows-render.mp4")
    parser.add_argument("--html", type=Path, default=ROOT / "index.html")
    parser.add_argument("--chrome", type=Path, help="Path to Chrome if it is installed in a nonstandard location.")
    parser.add_argument("--width", type=int, default=3840)
    parser.add_argument("--height", type=int, default=2160)
    parser.add_argument("--fps", type=int, default=60)
    parser.add_argument("--start", type=float, default=0)
    parser.add_argument("--duration", type=float, help="Capture this many seconds from --start.")
    parser.add_argument("--bitrate", type=int, help="Target bitrate in megabits per second.")
    args = parser.parse_args()
    if min(args.width, args.height) < 16 or args.width % 2 or args.height % 2:
        parser.error("Video dimensions must be even integers of at least 16 pixels.")
    if args.fps < 1 or (args.bitrate is not None and args.bitrate < 1):
        parser.error("Frame rate and bitrate must be positive integers.")
    if not math.isfinite(args.start) or args.start < 0:
        parser.error("Start time must be finite and at least zero.")
    if args.duration is not None and (not math.isfinite(args.duration) or args.duration <= 0):
        parser.error("Clip duration must be finite and positive.")
    if args.output.suffix.lower() != ".mp4":
        parser.error("The output filename must end in .mp4.")
    return args


def verify_video(ffprobe, video, args, frames):
    metadata = subprocess.check_output([
        ffprobe, "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=codec_name,width,height,pix_fmt,avg_frame_rate,nb_frames",
        "-of", "json", str(video),
    ])
    streams = json.loads(metadata)["streams"]
    if not streams:
        raise RuntimeError("The MP4 contains no video stream.")
    result = streams[0]
    expected = {
        "codec_name": "h264", "width": args.width, "height": args.height,
        "pix_fmt": "yuv420p", "nb_frames": str(frames),
    }
    if any(result.get(key) != value for key, value in expected.items()) or Fraction(result["avg_frame_rate"]) != args.fps:
        raise RuntimeError(f"MP4 stream properties differ from the requested capture: {result}")


def export(args):
    ffmpeg = shutil.which("ffmpeg")
    ffprobe = shutil.which("ffprobe")
    if not ffmpeg or not ffprobe:
        raise RuntimeError("FFmpeg and FFprobe are required.")
    html = args.html.expanduser().resolve(strict=True)
    output = args.output.expanduser().resolve()
    if not output.parent.is_dir():
        raise FileNotFoundError(output.parent)
    bitrate = args.bitrate * 1_000_000 if args.bitrate else int(max(1_500_000, 55_000_000 * args.width * args.height * args.fps / (3840 * 2160 * 60)))
    with NamedTemporaryFile(dir=output.parent, prefix=f".{output.stem}-", suffix=".mp4", delete=False) as file:
        temporary = Path(file.name)

    try:
        with sync_playwright() as playwright:
            chrome = {"executable_path": str(args.chrome.expanduser())} if args.chrome else {"channel": "chrome"}
            browser = playwright.chromium.launch(
                **chrome,
                args=["--enable-webgl", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"],
            )
            try:
                page = browser.new_page(
                    viewport={"width": args.width, "height": args.height},
                    device_scale_factor=1, offline=True,
                )
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
                page.goto(f"{html.as_uri()}?capture&width={args.width}&height={args.height}")
                try:
                    page.wait_for_function(
                        "() => {const film = window.captureFilm; return typeof film?.renderFilm === 'function' && Number.isFinite(film.duration);}",
                        timeout=30_000,
                    )
                except Exception as error:
                    raise RuntimeError(f"The film capture API did not initialize. {' '.join(errors)}") from error
                end_time = page.evaluate("window.captureFilm.duration")
                span = end_time - args.start
                if args.duration is not None:
                    span = min(span, args.duration)
                frames = math.ceil(span * args.fps - 1e-9)
                if frames <= 0:
                    raise ValueError("The requested start time is past the end of the film.")

                page.evaluate(SETUP_ENCODER, {
                    "width": args.width, "height": args.height, "fps": args.fps,
                    "bitrate": bitrate, "startTime": args.start,
                })
                command = [
                    ffmpeg, "-nostdin", "-hide_banner", "-loglevel", "error", "-y",
                    "-fflags", "+genpts", "-r", str(args.fps), "-f", "h264", "-i", "pipe:0",
                    "-c:v", "copy", "-movflags", "+faststart", str(temporary),
                ]
                process = subprocess.Popen(command, stdin=subprocess.PIPE)
                began = monotonic()
                print(f"Rendering {frames} frames at {args.width}×{args.height}, {args.fps} fps", flush=True)
                try:
                    for first in range(0, frames, args.fps):
                        end = min(first + args.fps, frames)
                        result = page.evaluate(
                            "range => window.encodeFilmFrames(range)",
                            {"first": first, "end": end, "finalBatch": end == frames},
                        )
                        process.stdin.write(b64decode(result["data"]))
                        if errors:
                            raise RuntimeError("\n".join(errors))
                        elapsed = monotonic() - began
                        print(f"Rendered {end}/{frames} frames in {elapsed:.1f}s", flush=True)
                    process.stdin.close()
                    if process.wait() != 0:
                        raise RuntimeError("FFmpeg could not write the MP4.")
                finally:
                    if process.poll() is None:
                        process.kill()
                        process.wait()
                    if not process.stdin.closed:
                        process.stdin.close()
            finally:
                browser.close()

        verify_video(ffprobe, temporary, args, frames)
        temporary.replace(output)
        print(output, flush=True)
    finally:
        temporary.unlink(missing_ok=True)


if __name__ == "__main__":
    export(parse_args())
