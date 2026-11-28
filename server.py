#!/usr/bin/env python3
"""OyunArena sunucusu — ek kütüphane gerektirmez (yalnızca Python 3 standart kütüphanesi).

Çalıştır:  python3 server.py        (varsayılan port 8000)
           PORT=3000 python3 server.py
Statik dosyaları ./public klasöründen sunar, /ws adresinde WebSocket ile
oda / sohbet / karşılıklı oyun trafiğini yönetir.
"""
import asyncio
import base64
import hashlib
import json
import mimetypes
import os
import random
import string
import struct
from pathlib import Path

PUBLIC = (Path(__file__).parent / "public").resolve()
GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
MAX_PLAYERS = 2

mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("text/css", ".css")


# ---------------------------------------------------------------- WebSocket
class Client:
    def __init__(self, reader, writer):
        self.r, self.w = reader, writer
        self.id = "".join(random.choices(string.ascii_lowercase + string.digits, k=8))
        self.name = "Oyuncu"
        self.room = None
        self.closed = False
        self.lock = asyncio.Lock()

    async def send(self, obj):
        if self.closed:
            return
        data = json.dumps(obj, ensure_ascii=False).encode()
        n = len(data)
        hdr = bytearray([0x81])
        if n < 126:
            hdr.append(n)
        elif n < 65536:
            hdr.append(126)
            hdr += struct.pack(">H", n)
        else:
            hdr.append(127)
            hdr += struct.pack(">Q", n)
        try:
            async with self.lock:
                self.w.write(bytes(hdr) + data)
                await self.w.drain()
        except Exception:
            self.closed = True

    async def send_raw(self, opcode, payload=b""):
        try:
            async with self.lock:
                self.w.write(bytes([0x80 | opcode, len(payload)]) + payload)
                await self.w.drain()
        except Exception:
            self.closed = True


async def read_frame(reader):
    b1, b2 = await reader.readexactly(2)
    fin, op = b1 & 0x80, b1 & 0x0F
    masked, n = b2 & 0x80, b2 & 0x7F
    if n == 126:
        n = struct.unpack(">H", await reader.readexactly(2))[0]
    elif n == 127:
        n = struct.unpack(">Q", await reader.readexactly(8))[0]
    if n > 1 << 16:
        raise ValueError("çerçeve çok büyük")
    mask = await reader.readexactly(4) if masked else b"\0\0\0\0"
    data = await reader.readexactly(n)
    if masked:
        key = (mask * (n // 4 + 1))[:n]
        data = (int.from_bytes(data, "big") ^ int.from_bytes(key, "big")).to_bytes(n, "big") if n else b""
    return fin, op, data


# ---------------------------------------------------------------- Odalar
rooms = {}


class Room:
    def __init__(self, code):
        self.code = code
        self.players = []
        self.wins = {}
        self.invite = None  # {"game", "better", "from"}
        self.match = None   # {"game", "better", "ids", "results"}

    def other(self, c):
        return next((p for p in self.players if p is not c), None)

    async def broadcast(self, obj, skip=None):
        for p in list(self.players):
            if p is not skip:
                await p.send(obj)

    async def push_state(self):
        players = [{"id": p.id, "name": p.name, "wins": self.wins.get(p.id, 0)} for p in self.players]
        for p in self.players:
            await p.send({"t": "room", "code": self.code, "players": players, "you": p.id})


def new_code():
    while True:
        code = "".join(random.choices("ABCDEFGHJKLMNPRSTUVYZ23456789", k=4))
        if code not in rooms:
            return code


async def leave_room(c):
    room = c.room
    if not room:
        return
    c.room = None
    if c in room.players:
        room.players.remove(c)
    room.invite = None
    if room.match:
        room.match = None
        await room.broadcast({"t": "abort", "text": f"{c.name} odadan ayrıldı, oyun iptal."})
    room.wins.pop(c.id, None)
    if not room.players:
        rooms.pop(room.code, None)
        return
    await room.broadcast({"t": "sys", "text": f"{c.name} odadan ayrıldı."})
    await room.push_state()


def decide(match):
    ids = match["ids"]
    r = match["results"]
    a, b = r[ids[0]]["score"], r[ids[1]]["score"]
    try:
        a, b = float(a), float(b)
    except (TypeError, ValueError):
        return None
    if a == b:
        return None
    if match["better"] == "low":
        return ids[0] if a < b else ids[1]
    return ids[0] if a > b else ids[1]


async def finish_match(room, winner, forfeit=None):
    m = room.match
    room.match = None
    if winner:
        room.wins[winner] = room.wins.get(winner, 0) + 1
    names = {p.id: p.name for p in room.players}
    await room.broadcast({
        "t": "end", "game": m["game"], "results": m["results"], "winner": winner,
        "forfeit": forfeit, "names": names,
    })
    await room.push_state()


async def handle(c, msg):
    t = msg.get("t")
    room = c.room

    if t == "hello":
        c.name = (str(msg.get("name") or "Oyuncu").strip() or "Oyuncu")[:16]
        await c.send({"t": "hello", "id": c.id})
        if room:
            await room.push_state()

    elif t == "create":
        await leave_room(c)
        room = Room(new_code())
        rooms[room.code] = room
        room.players.append(c)
        c.room = room
        await room.push_state()

    elif t == "join":
        code = str(msg.get("code", "")).strip().upper()
        target = rooms.get(code)
        if not target:
            return await c.send({"t": "error", "text": "Böyle bir oda yok."})
        if room is target:
            return
        if len(target.players) >= MAX_PLAYERS:
            return await c.send({"t": "error", "text": "Oda dolu."})
        await leave_room(c)
        target.players.append(c)
        c.room = target
        await target.broadcast({"t": "sys", "text": f"{c.name} odaya katıldı!"})
        await target.push_state()

    elif t == "leave":
        await leave_room(c)
        await c.send({"t": "left"})

    elif not room:
        return

    elif t == "chat":
        text = str(msg.get("text", "")).strip()[:300]
        if text:
            await room.broadcast({"t": "chat", "id": c.id, "name": c.name, "text": text})

    elif t == "invite":
        other = room.other(c)
        if not other:
            return await c.send({"t": "error", "text": "Odada rakip yok. Kodu arkadaşına gönder!"})
        if room.match:
            return await c.send({"t": "error", "text": "Zaten bir oyun sürüyor."})
        room.invite = {"game": str(msg.get("game"))[:32], "better": "low" if msg.get("better") == "low" else "high", "from": c.id}
        await other.send({"t": "invite", "game": room.invite["game"], "name": c.name})
        await c.send({"t": "invited", "game": room.invite["game"]})

    elif t == "cancel":
        if room.invite and room.invite["from"] == c.id:
            room.invite = None
            await room.broadcast({"t": "invite_closed", "text": f"{c.name} daveti geri çekti."})

    elif t == "decline":
        if room.invite and room.invite["from"] != c.id:
            room.invite = None
            await room.broadcast({"t": "invite_closed", "text": f"{c.name} daveti reddetti."})

    elif t == "accept":
        inv = room.invite
        if not inv or inv["from"] == c.id or len(room.players) < 2 or room.match:
            return
        room.invite = None
        ids = [p.id for p in room.players]
        random.shuffle(ids)
        room.match = {"game": inv["game"], "better": inv["better"], "ids": ids, "results": {}}
        await room.broadcast({"t": "start", "game": inv["game"], "seed": random.randrange(1, 2**31), "order": ids})

    elif t == "move":
        if room.match:
            other = room.other(c)
            if other:
                await other.send({"t": "move", "data": msg.get("data")})

    elif t == "result":
        m = room.match
        if not m or c.id not in m["ids"] or c.id in m["results"]:
            return
        m["results"][c.id] = {"score": msg.get("score"), "text": str(msg.get("text", ""))[:60]}
        if len(m["results"]) == 2:
            await finish_match(room, decide(m))
        else:
            await room.broadcast({"t": "oppdone", "id": c.id, "text": m["results"][c.id]["text"]}, skip=c)

    elif t == "forfeit":
        m = room.match
        if not m or c.id not in m["ids"]:
            return
        other = room.other(c)
        m["results"].setdefault(c.id, {"score": None, "text": "Pes etti"})
        if other:
            m["results"].setdefault(other.id, {"score": None, "text": "Hükmen galip"})
        await finish_match(room, other.id if other else None, forfeit=c.id)


async def websocket_session(reader, writer, key):
    accept = base64.b64encode(hashlib.sha1((key + GUID).encode()).digest()).decode()
    writer.write((
        "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
        f"Sec-WebSocket-Accept: {accept}\r\n\r\n").encode())
    await writer.drain()
    c = Client(reader, writer)
    buf, buf_op = b"", 0
    try:
        while True:
            fin, op, data = await read_frame(reader)
            if op == 0x8:
                break
            if op == 0x9:
                await c.send_raw(0xA, data[:125])
                continue
            if op in (0x1, 0x2):
                buf, buf_op = data, op
            elif op == 0x0:
                buf += data
            else:
                continue
            if len(buf) > 1 << 16:
                break
            if fin:
                if buf_op == 0x1:
                    try:
                        msg = json.loads(buf.decode())
                        if isinstance(msg, dict):
                            await handle(c, msg)
                    except (ValueError, UnicodeDecodeError):
                        pass
                buf = b""
    except (asyncio.IncompleteReadError, ConnectionError, ValueError):
        pass
    finally:
        c.closed = True
        await leave_room(c)
        try:
            writer.close()
        except Exception:
            pass


# ---------------------------------------------------------------- HTTP
async def serve_static(writer, path):
    path = path.split("?", 1)[0].split("#", 1)[0]
    if path.endswith("/"):
        path += "index.html"
    target = (PUBLIC / path.lstrip("/")).resolve()
    if not target.is_relative_to(PUBLIC) or not target.is_file():
        body = "404 - Bulunamadı".encode()
        writer.write(b"HTTP/1.1 404 Not Found\r\nContent-Type: text/plain; charset=utf-8\r\n"
                     + f"Content-Length: {len(body)}\r\nConnection: close\r\n\r\n".encode() + body)
    else:
        body = target.read_bytes()
        ctype = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        if ctype.startswith("text/") or ctype.endswith("javascript"):
            ctype += "; charset=utf-8"
        writer.write((f"HTTP/1.1 200 OK\r\nContent-Type: {ctype}\r\nContent-Length: {len(body)}\r\n"
                      "Cache-Control: no-cache\r\nConnection: close\r\n\r\n").encode() + body)
    await writer.drain()
    writer.close()


async def on_connect(reader, writer):
    try:
        head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=15)
    except Exception:
        writer.close()
        return
    lines = head.decode("latin-1").split("\r\n")
    try:
        method, path, _ = lines[0].split(" ", 2)
    except ValueError:
        writer.close()
        return
    headers = {}
    for line in lines[1:]:
        if ":" in line:
            k, v = line.split(":", 1)
            headers[k.strip().lower()] = v.strip()
    if path.split("?")[0] == "/ws" and headers.get("upgrade", "").lower() == "websocket":
        await websocket_session(reader, writer, headers.get("sec-websocket-key", ""))
    elif method in ("GET", "HEAD"):
        await serve_static(writer, path)
    else:
        writer.write(b"HTTP/1.1 405 Method Not Allowed\r\nContent-Length: 0\r\nConnection: close\r\n\r\n")
        await writer.drain()
        writer.close()


async def main():
    port = int(os.environ.get("PORT", 8000))
    server = await asyncio.start_server(on_connect, "0.0.0.0", port)
    print(f"🎮 OyunArena çalışıyor →  http://localhost:{port}")
    print("   Aynı ağdaki arkadaşların için: http://<bilgisayarının-IP-adresi>:%d" % port)
    async with server:
        await server.serve_forever()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nKapatıldı.")
