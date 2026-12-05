import os

OUT_FILE = 'ВСЁ_В_ОДНОМ.txt'


def pack_all_to_single_txt():
    files = ['main.py', 'database.py']

    if os.path.exists('templates'):
        for name in sorted(os.listdir('templates')):
            if name.endswith('.html'):
                files.append(os.path.join('templates', name))

    if os.path.exists('static'):
        for name in sorted(os.listdir('static')):
            full_path = os.path.join('static', name)
            if os.path.isfile(full_path) and name.endswith(('.js', '.css', '.json')):
                files.append(full_path)

    bundle = []
    for path in files:
        if os.path.exists(path):
            with open(path, 'r', encoding='utf-8', errors='replace') as f:
                bundle.append(f"=== ФАЙЛ: {path} ===\n{f.read()}\n")

    with open(OUT_FILE, 'w', encoding='utf-8') as out:
        out.write('\n'.join(bundle))

    print(f"✅ Готово! Весь проект ({len(bundle)} файлов) собран в один файл: {OUT_FILE}")


if __name__ == '__main__':
    pack_all_to_single_txt()
