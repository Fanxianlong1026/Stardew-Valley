"""
本地小型 HTTP 服务，专为 stardew_web/index.html（网页版星露谷农场）设计。

为什么需要它：
- <script type=module> / fetch 静态资源需要 http(s) 来源，直接双击 index.html 走
  file:// 协议会受限（模块脚本、贴图、localStorage 行为都可能异常）。
- 顺手开浏览器、自动选空闲端口（端口被占用就顺延，避免像旧版 particle_web 那样
  在后台线程直接报错）。

用法：
    python serve.py            # 默认 8770 端口，自动开浏览器
    python serve.py 9001       # 指定端口
"""

import http.server
import json
import socketserver
import subprocess
import sys
import threading
import time
import webbrowser
from pathlib import Path
from urllib.parse import urlparse, parse_qs

# 项目根（serve.py 在 stardew_web/ 下，根是其父目录），用于定位本地游戏脚本
PROJECT_ROOT = Path(__file__).resolve().parent.parent
# 网咖电脑可启动的本地游戏白名单：键 -> 固定脚本，绝不接受任意命令
LAUNCHABLE_GAMES = {
    "ball": "ball_game.py",       # 球球大作战
    "tank": "tank_game.py",       # 坦克大战
    "shooter": "shooter_game.py",  # 3D 射击训练场
}


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    # 显式声明 MIME，避免 Windows 上 .js/.png 被当成 octet-stream 加载失败
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".html": "text/html",
        ".css": "text/css",
        ".json": "application/json",
        ".png": "image/png",
        ".webp": "image/webp",
    }

    def do_GET(self):
        # 网咖电脑：GET /launch?game=ball|tank|shooter 启动对应本地游戏
        if urlparse(self.path).path == "/launch":
            self._handle_launch()
            return
        super().do_GET()

    def _handle_launch(self):
        game = (parse_qs(urlparse(self.path).query).get("game") or [""])[0]
        script = LAUNCHABLE_GAMES.get(game)
        if not script:
            body = {"ok": False, "error": f"未知游戏: {game}"}
        else:
            try:
                # 固定脚本 + shell=False，独立进程启动，不阻塞本服务
                subprocess.Popen([sys.executable, str(PROJECT_ROOT / script)],
                                 cwd=str(PROJECT_ROOT), shell=False)
                print(f"  >> 启动本地游戏：{script}")
                body = {"ok": True, "game": game}
            except Exception as e:  # noqa: BLE001
                body = {"ok": False, "error": str(e)}
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, fmt, *args):
        # 安静一点，只记录页面主请求
        if "GET / " in (fmt % args):
            super().log_message(fmt, *args)

    def end_headers(self):
        # 防缓存，方便边改边刷
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()


def _make_server(port: int, root: Path, tries: int = 12):
    """从 port 起逐个尝试，找到第一个能绑定的空闲端口。"""
    last_err = None
    for candidate in range(port, port + tries):
        try:
            handler = lambda *a, **kw: QuietHandler(*a, directory=str(root), **kw)
            return socketserver.TCPServer(("127.0.0.1", candidate), handler), candidate
        except OSError as e:  # 端口被占用，换下一个
            last_err = e
            continue
    raise last_err if last_err else OSError("no free port")


def serve(port: int = 8770):
    root = Path(__file__).resolve().parent
    httpd, port = _make_server(port, root)
    url = f"http://localhost:{port}/index.html"
    with httpd:
        print(f"\n  >> 星露谷农场 running at {url}")
        print("  >> Ctrl+C to stop\n")
        threading.Thread(
            target=lambda: (time.sleep(0.6), webbrowser.open(url)),
            daemon=True,
        ).start()
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n  >> bye")


def run_stardew():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8770
    serve(port)


if __name__ == "__main__":
    run_stardew()
