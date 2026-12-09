import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import trDao from './dao/trDao.js';
import texecjobDao from './dao/texecjobDao.js';
import tmocksvrDao from './dao/tmocksvrDao.js';
import { fork } from 'child_process';
import { platform } from 'os';
const osname = platform();

const WMOCK = process.env.MOCKSVR ?? '10.232.178.76:5973';

/**
 * type 1: 대쉬보드의 테스트현황건수 
 * type 2: 실행중인 작업의 진행건수 { kind : [8 or 9]}
 * type 8: 모의서버 시작 exec 수행 { pkey, port }
 * type 9: 모의서버 종료 { procid }
 */
let wmock;
let ircnt = 0;
mockConn();
function mockConn() {
  wmock = new WebSocket(`ws://${WMOCK}`);
  wmock.on('open', () => {
    aqtinfo(`** Mock관리서버 연결됨(${WMOCK}) **`);
    ircnt=0;
  });
  wmock.on('message', (data) => {

  });
  wmock.on('close', (code, reason) => {
    aqtinfo('## Mock 관리서버 연결종료 :', code, reason.toString());
  });
  wmock.on('error', (err) => {
    aqterr('!! Mock 관리서버 오류:', WMOCK, err.code);
    if (ircnt < 10 && err.code === 'ETIMEDOUT' ) {
      setTimeout(mockConn, 3_000 + (3000 * ircnt) );
      ircnt++;
    }
  });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
async function mockSts() {
  const rows = await tmocksvrDao.listSts();
  return JSON.stringify(rows);
}

async function dashboard() {
  const rows = await trDao.summary();
  return JSON.stringify(rows);
}
async function jobing(kind) {
  const rows = await texecjobDao.ing(kind);
  return JSON.stringify(rows);
}

async function mocksvrStart(body) {
  const mockhome = path.join(import.meta.dirname, 'mocksvr');

  const child = fork(`aqt_${body.srcnm}`, [body.port, body.pkey], { cwd: mockhome, detached: true, stdio: 'pipe' });
  child.stdout.on('data', (data) => {
    aqtinfo(data.toString().trim());
  });
  child.unref();
  await sleep(3000);
  return `${body.port} port pid:${child.pid} 시작됨`;
}

async function reqProcess(ws, msg) {
  switch (msg.type) {
    case 1:
      ws.intl = setInterval(async () => {
        const rdata = await dashboard();
        ws.send(rdata);
      }, 3000);
      break;
    case 2:
      ws.intl = setInterval(async () => {
        const rdata = await jobing(msg.payload?.kind);
        // aqtinfo("send data");
        ws.send(rdata);
      }, 2000);
      break;
    case 8:
    case 9:
      wmock.send(JSON.stringify(msg));
      break;
    default:
      aqtinfo(msg);
  }
}
export default (server) => {
  const wss = new WebSocketServer({ server });

  wss.on('connection', (ws, req) => {
    aqtinfo(`클라이언트 연결 ${req.socket.remoteAddress} ${req.url}`);
    // aqtinfo(`req:${JSON.stringify(req)}`)
    ws.isAlive = true;
    ws.on('error', aqterr);
    ws.on('pong', () => ws.isAlive = true);

    ws.on('message', (message) => {
      const msg = JSON.parse(message);
      aqtinfo(`받은 메시지: ${message} `);
      if (!msg.type) {
        aqterr('type 지정 오류');
        return;
      }
      if (msg.type == 8 || msg.type == 9) {
        wmock.send(message);
        ws.intl = setInterval(async () => {
          const rdata = await mockSts();
          ws.send(rdata);
        }, 3000);

      } else {
        reqProcess(ws, msg);
      }
      // ws.send(`서버 응답: ${message}`); // 에코
    });
    ws.on('close', () => {
      if (ws?.intl) clearInterval(ws.intl);
      aqtinfo('byebye~~');
    })
  });

  const intl = setInterval(function ping() {
    wss.clients.forEach(function each(ws) {
      if (ws.isAlive === false) return ws.terminate();

      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  wss.on('close', () => {
    clearInterval(intl);
    wss.clients.forEach(ws => ws.terminate());
  });
};