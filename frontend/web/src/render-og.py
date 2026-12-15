"""Render static sharing cards with the site's logo and typefaces."""

import json
import shutil
import sys
from functools import lru_cache
from pathlib import Path
from tempfile import NamedTemporaryFile

from PIL import Image, ImageColor, ImageDraw, ImageFont


def wrap_title(draw, title, font, width, split_words=False):
    lines = []
    line = ''
    for word in title.split():
        candidate = f'{line} {word}' if line else word
        if draw.textlength(candidate, font=font) <= width:
            line = candidate
            continue
        if line:
            lines.append(line)
            line = ''
        if draw.textlength(word, font=font) <= width:
            line = word
        elif split_words:
            for letter in word:
                if draw.textlength(line + letter, font=font) > width:
                    lines.append(line)
                    line = ''
                line += letter
                if len(lines) > 3:
                    return lines
        else:
            return []
        if len(lines) > 3:
            return lines
    if line:
        lines.append(line)
    return lines


def heading_layout(draw, title, font_at, width, max_size, min_size):
    for size in range(max_size, min_size - 1, -2):
        font = font_at('albert-sans-500', size)
        lines = wrap_title(draw, title, font, width)
        if 0 < len(lines) <= 3:
            return font, lines, size + 8
    font = font_at('albert-sans-500', min_size)
    lines = wrap_title(draw, title, font, width, split_words=True)
    if len(lines) > 3:
        lines = lines[:3]
        while draw.textlength(lines[-1].rstrip() + '…', font=font) > width:
            lines[-1] = lines[-1][:-1]
        lines[-1] = lines[-1].rstrip() + '…'
    return font, lines, min_size + 8


def draw_heading(draw, spec, font_at, position, width, max_size, min_size):
    x, y = position
    font, lines, line_height = heading_layout(draw, spec['title'], font_at, width, max_size, min_size)
    for index, line in enumerate(lines):
        draw.text((x, y + index * line_height), line, font=font, fill=spec['ink'], anchor='lt')
    if lines:
        underline_y = y + (len(lines) - 1) * line_height + font.size + 12
        underline_width = max(draw.textlength(line, font=font) for line in lines)
        draw.line((x, underline_y, x + underline_width, underline_y), fill=spec['accent'], width=2)


def draw_logo(canvas, logo, accent, x, y, height):
    mask = logo.resize((round(height * logo.width / logo.height), height), Image.Resampling.LANCZOS)
    canvas.paste(ImageColor.getrgb(accent), (x, y), mask)


def render_card(spec, dimensions, media_directory, logo, font_at):
    canvas = Image.new('RGB', dimensions, spec['bg'])
    if spec['media']:
        with Image.open(media_directory / Path(spec['media']['file']).name) as cover:
            artwork = cover.convert('RGBA')
            if cover.size != dimensions:
                raise ValueError(f'Incorrect social image dimensions for {spec["file"]}')
        canvas.paste(artwork, (0, 0), artwork)
        width, height = dimensions
        strip = Image.new('L', (width, 1))
        strip.putdata([round(240 * (1 - x / width) ** 0.65) for x in range(width)])
        canvas.paste(ImageColor.getrgb(spec['bg']), (0, 0), strip.resize((width, height)))
        draw_logo(canvas, logo, spec['accent'], x=76, y=67, height=54)
        draw = ImageDraw.Draw(canvas)
        name = font_at('cormorant-garamond-400', 43)
        draw.text((143, 76), 'Darwin Core Protocol', font=name, fill=spec['ink'], anchor='lt')
        draw_heading(draw, spec, font_at, (76, 303), 670, 68, 42)
    else:
        draw = ImageDraw.Draw(canvas)
        draw_heading(draw, spec, font_at, (80, 80), 1040, 68, 42)
        draw_logo(canvas, logo, spec['accent'], x=93, y=341, height=191)
        name = font_at('cormorant-garamond-400', 80)
        for index, word in enumerate(('Darwin', 'Core', 'Protocol')):
            draw.text((270, 329 + index * 63), word, font=name, fill=spec['accent'])
    return canvas


def main():
    batch = json.load(sys.stdin)
    root = Path(batch['root'])
    assets = root / 'src/site/assets'
    cache = root / '.migration/og'
    rendered = cache / 'cards'
    rendered.mkdir(parents=True, exist_ok=True)
    with Image.open(assets / 'dwc-crab-crystal-v2.png') as image:
        logo = image.convert('RGBA').getchannel('A')

    @lru_cache(maxsize=None)
    def font_at(stem, size):
        return ImageFont.truetype(str(assets / f'fonts/{stem}.ttf'), size)

    dimensions = (batch['width'], batch['height'])
    for spec in batch['specs']:
        target = Path(batch['output']) / spec['file'].lstrip('/')
        target.parent.mkdir(parents=True, exist_ok=True)
        cached = rendered / target.name
        if not cached.is_file():
            canvas = render_card(spec, dimensions, cache / 'media', logo, font_at)
            with NamedTemporaryFile(dir=rendered, suffix='.png', delete=False) as temporary:
                try:
                    canvas.save(temporary, format='PNG', optimize=True)
                    temporary.flush()
                    Path(temporary.name).replace(cached)
                finally:
                    Path(temporary.name).unlink(missing_ok=True)
        shutil.copyfile(cached, target)


if __name__ == '__main__':
    main()
