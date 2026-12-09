#!/usr/bin/env node

const net = require("net");

const argv = process.argv.slice(2);
const PORT = argv.shift() || 8080;
const HLEN = 6;

const server = net.createServer((socket) => {
  console.info(`${socket.remoteAddress}:${socket.remotePort}`, "클라이언트 왔네");
  let buf = Buffer.alloc(0);
  socket.on("data", (data) => {
    buf = Buffer.concat([buf, data]);
    while (buf.length >= HLEN) {
      const LENSTR = buf.subarray(0, HLEN).toString();

      const dlen = parseInt(LENSTR, 10);
      if (Number.isNaN(dlen)) {
        console.log("length str:", LENSTR);
        break;
      }
      const tlen = HLEN + dlen;
      if (tlen > buf.length) break;
      console.log(socket.remotePort, "size:", dlen);
      const msg = buf.subarray(HLEN, tlen).toString("utf8");
      buf = buf.subarray(tlen);

      console.info(`[${msg}]`);
      socket.write(msg);
    }
  });
  socket.on("end", () => {
    console.info(socket.remotePort, "연결종료");
  });
});

server.listen(PORT, () => {
  console.log(`*** 포트 ${PORT} 대기`);
});

process.on("SIGINT", () => {
  server.close(() => {
    console.log("*** 서버종료되었습니다.");
    process.exit(0);
  });
});
