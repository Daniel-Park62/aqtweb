#!/usr/bin/env node

import { WebSocketServer } from 'ws';
import path from 'path';
import { fork } from 'child_process';
import { platform } from 'os';
import tmocksvrDao from './dao/tmocksvrDao.js';
import logger from './lib/aqtLogger.js';
const logLabel = {label:"wsocket"};
const osname = platform() ;

const argv = process.argv.slice(2);
const PORT = argv.shift() ?? 5973;

process.on('SIGINT',shutdownSvr);
process.on('SIGTERM',shutdownSvr);

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function mocksvrStart(body) {
  const mockhome = path.join(import.meta.dirname, 'mocksvr');
  logger.info(`start ${body.srcnm} `,logLabel) ;
  const child = fork(`aqt_${body.srcnm}`,[body.port,body.pkey ],{cwd : mockhome, detached: true,stdio: 'pipe'}) ;
  child.stdout.on('data', (data) => {
    logger.log(data.toString().trim(),logLabel);
  });
  child.unref();
  return `${body.port} port pid:${child.pid} started !!`;
}

async function reqProcess(ws, msg) {
  switch ( msg.type ) {
    case 8:
      ws.send( await mocksvrStart(msg.payload) );
      break;
    case 9:
      try {
        process.kill(msg.payload.pid, 'SIGINT') ;
        await sleep(1000);
        ws.send(`${msg.payload.pid} killed !!`)
      } catch (error) {
        tmocksvrDao.statusUpd(msg.payload.pkey,0) ;
        ws.send(error.message)  ;      
      }
      break;
    default:
      console.log(msg) ;
  }
}

const wss = new WebSocketServer({ port: PORT });
logger.info(`** mock Server Start Port:,${PORT}`);
wss.on('connection', (ws, req) => {
  logger.log(`client connected ${req.socket.remoteAddress} ${req.url}`,logLabel);
  // console.log(`req:${JSON.stringify(req)}`)
  ws.isAlive = true;
  ws.on('error', (e) => logger.error(e.message, logLabel));
  ws.on('pong', () => ws.isAlive = true );

  ws.on('message', (message) => {
    const msg = JSON.parse(message);
    logger.log(`receive Data: ${message} `,logLabel);
    if (! msg.type) {
      logger.error('type error',logLabel);
      return ;
    }
    reqProcess(ws, msg) ;
    // ws.send(`서버 응답: ${message}`); // 에코
  });
  ws.on('close',() => {
    if (ws?.intl) clearInterval(ws.intl);
    logger.log('byebye~~',logLabel);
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
  wss.clients.forEach( ws => ws.terminate() ) ;
});

function shutdownSvr() {
  logger.log("mock server shutdown ***",logLabel);
  wss.close(() => {
    process.exit(0);
  });
}