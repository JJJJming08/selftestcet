# -*- coding: utf-8 -*-
"""
本地 CORS 代理：把浏览器的请求转发到真正的大模型接口，绕开跨域限制。

用法：
    python proxy.py --target https://api.deepseek.com/v1 --port 8787

然后在本项目 API 设置页把「接口地址」填 http://127.0.0.1:8787/v1
（服务商选「自定义 / 本地代理」，API Key 仍然照常填写，由本代理原样转发）

仅标准库，无需安装依赖。
"""
import argparse
import json
import sys
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

TARGET = 'https://api.deepseek.com/v1'
TIMEOUT = 180


class Proxy(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def _cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.send_header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.send_header('Content-Length', '0')
        self.end_headers()

    def do_GET(self):
        if self.path.rstrip('/').endswith('/models'):
            return self._forward(b'', 'GET')
        self.send_response(200)
        self._cors()
        body = json.dumps({'ok': True, 'target': TARGET,
                           'hint': 'POST /v1/chat/completions 即可转发'}).encode()
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        length = int(self.headers.get('Content-Length') or 0)
        body = self.rfile.read(length)
        self._forward(body, 'POST')

    def _forward(self, body, method):
        path = self.path
        # 统一去掉前缀 /v1，避免 target 自带 /v1 时重复
        if path.startswith('/v1'):
            path = path[3:]
        url = TARGET.rstrip('/') + path
        headers = {'Content-Type': 'application/json'}
        auth = self.headers.get('Authorization')
        if auth:
            headers['Authorization'] = auth
        req = urllib.request.Request(url, data=body if body else None, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
                data = resp.read()
                code = resp.status
                ctype = resp.headers.get('Content-Type', 'application/json')
        except urllib.error.HTTPError as e:
            data = e.read()
            code = e.code
            ctype = e.headers.get('Content-Type', 'application/json')
        except Exception as e:  # 网络层错误
            data = json.dumps({'error': {'message': '代理转发失败：%s' % e}}).encode()
            code = 502
            ctype = 'application/json'
        self.send_response(code)
        self._cors()
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, fmt, *args):
        sys.stderr.write('[proxy] ' + fmt % args + '\n')


def main():
    global TARGET
    ap = argparse.ArgumentParser(description='本地 CORS 代理（大模型接口）')
    ap.add_argument('--target', default=TARGET, help='上游接口，如 https://api.deepseek.com/v1')
    ap.add_argument('--port', type=int, default=8787)
    args = ap.parse_args()
    TARGET = args.target
    srv = ThreadingHTTPServer(('127.0.0.1', args.port), Proxy)
    print('代理已启动： http://127.0.0.1:%d/v1  ->  %s' % (args.port, TARGET))
    print('在 API 设置页把接口地址填成 http://127.0.0.1:%d/v1 即可。Ctrl+C 退出。' % args.port)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print('\n已停止')


if __name__ == '__main__':
    main()
