"""Renders the Rive scene to ivory/images/logo-shine.webp, a looping image with see-through edges.

Rive's headless captures always have a solid backdrop, so every frame is rendered on black
and on white and the transparency is worked out from the difference.
"""
import os
import pathlib
import subprocess
import tempfile

HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parent.parent
OUT = REPO / "ivory" / "images" / "logo-shine.webp"
RIVE = pathlib.Path.home() / ".rive" / "bin" / "rive"
ENV = dict(os.environ, DO_NOT_TRACK="1")

FPS = 60
LOOP_END = 420
STILL_UNTIL = 64
MOVES_UNTIL = 162
STEP = 2
SCALE = 0.52

scene = (HERE / "logo-shine.rml").read_text().replace('file="../../assets/', f'file="{REPO}/assets/')
tag_end = scene.index(">", scene.index("<Artboard")) + 1

capture_frames = [0] + list(range(STILL_UNTIL, MOVES_UNTIL + 1, STEP))

with tempfile.TemporaryDirectory() as tmp:
    tmp = pathlib.Path(tmp)
    runs = []
    for bg in ("000000", "FFFFFF"):
        project = tmp / bg
        (project / "frames").mkdir(parents=True)
        (project / "rive.yaml").write_text("name: logo-shine\n")
        matte = f'<Fill name="Matte"><SolidColor colorValue="FF{bg}"/></Fill>'
        (project / "logo-shine.rml").write_text(scene[:tag_end] + matte + scene[tag_end:])
        commands, at = ["advance 0"], 0
        for i, frame in enumerate(capture_frames):
            if frame > at:
                commands.append(f"advance {frame - at}")
                at = frame
            commands.append(f"screenshot {project}/frames/f{i:03d}.png")
        (project / "commands.txt").write_text("\n".join(commands) + "\n")
        runs.append(subprocess.Popen(
            [RIVE, project, f"--commands={project}/commands.txt", f"--scale={SCALE}"],
            env=ENV, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL))
    for run in runs:
        if run.wait() != 0:
            raise SystemExit("rive failed")

    (tmp / "cut").mkdir()
    subprocess.run([
        "ffmpeg", "-nostdin", "-loglevel", "error", "-y",
        "-i", f"{tmp}/000000/frames/f%03d.png", "-i", f"{tmp}/FFFFFF/frames/f%03d.png",
        "-filter_complex",
        "[0:v]format=gbrp,split[b1][b2];[1:v]format=gbrp[w];"
        "[w][b1]blend=all_mode=difference,format=gray,negate[a];"
        "[b2][a]alphamerge,unpremultiply=inplace=1,format=rgba",
        "-start_number", "0", f"{tmp}/cut/f%03d.png"], check=True)

    ends = capture_frames[1:] + [LOOP_END]
    args = ["img2webp", "-loop", "0", "-min_size", "-lossy", "-q", "80", "-m", "6"]
    for i, (start, end) in enumerate(zip(capture_frames, ends)):
        ms = round(end * 1000 / FPS) - round(start * 1000 / FPS)
        args += ["-d", str(ms), f"{tmp}/cut/f{i:03d}.png"]
    subprocess.run(args + ["-o", OUT], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

print(f"{OUT.relative_to(REPO)}: {len(capture_frames)} frames, {OUT.stat().st_size // 1024} KB")
