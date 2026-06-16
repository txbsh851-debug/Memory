import os
from PIL import Image, ImageChops

def trim_card(im, bg_color):
    """カード単体の画像から背景色の余白を削除する"""
    # 背景色との差分を取得
    bg = Image.new(im.mode, im.size, bg_color)
    diff = ImageChops.difference(im, bg)
    # わずかなノイズを除去
    diff = ImageChops.add(diff, diff, 2.0, -100)
    bbox = diff.getbbox()
    if bbox:
        return im.crop(bbox)
    return im

def create_card_spritesheet(input_path, output_path):
    if not os.path.exists(input_path):
        print(f"Error: {input_path} が見つかりません。")
        return

    # 画像の読み込み
    img = Image.open(input_path).convert("RGBA")
    width, height = img.size

    cols, rows = 13, 4
    cell_w = width // cols
    cell_h = height // rows

    cards = []
    max_w, max_h = 0, 0

    # 背景色の取得（左上のピクセルを背景色と仮定）
    bg_color = img.getpixel((0, 0))

    # 各カードを切り出してトリミング
    for y in range(rows):
        for x in range(cols):
            left = x * cell_w
            top = y * cell_h
            right = left + cell_w
            bottom = top + cell_h
            
            card = img.crop((left, top, right, bottom))
            trimmed = trim_card(card, bg_color)
            
            cards.append(trimmed)
            max_w = max(max_w, trimmed.width)
            max_h = max(max_h, trimmed.height)

    # 新しいスプライトシートの作成（透明背景）
    # 余白なしで 13x4 に並べる
    new_sheet = Image.new("RGBA", (max_w * cols, max_h * rows), (0, 0, 0, 0))

    for i, card in enumerate(cards):
        row = i // cols
        col = i % cols
        
        # カードを中央配置したい場合はオフセットを計算
        off_x = (max_w - card.width) // 2
        off_y = (max_h - card.height) // 2
        
        new_sheet.paste(card, (col * max_w + off_x, row * max_h + off_y))

    # 保存
    new_sheet.save(output_path)
    print(f"成功: {output_path} を作成しました。サイズ: {new_sheet.size}")

# 実行
input_image = "./image/cards.jpg"
output_image = "cards.png"
create_card_spritesheet(input_image, output_image)
