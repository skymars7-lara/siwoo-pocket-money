from pathlib import Path
import base64
import sys

from PIL import Image


def main(source: str, output: str, html_output: str) -> None:
    image = Image.open(source).convert("RGBA")
    image.thumbnail((768, 768), Image.Resampling.LANCZOS)
    image.save(output, "WEBP", quality=88, method=6)
    encoded = base64.b64encode(Path(output).read_bytes()).decode("ascii")
    Path(html_output).write_text(f"data:image/webp;base64,{encoded}", encoding="utf-8")
    size = Path(output).stat().st_size
    print(f"Wrote {output}: {image.width}x{image.height}, mode={image.mode}, bytes={size}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3])
