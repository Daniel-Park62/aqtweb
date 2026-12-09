#!/usr/bin/env node
// tcp 기본서버 
import net from 'net';
import logger from '../lib/aqtLogger.js';
import iconv from 'iconv-lite';
import tmocksvrDao from '../dao/tmocksvrDao.js';
import tmockkftcsvrDao from '../dao/tmockkftcsvrDao.js';
const port = process.argv[2] ?? 10002;
const svrno = process.argv[3] ?? 0;

let lable = "FEP 전자망 TCP [" + port + "]";
const logLabel = { label: lable };

const HLEN = 4;
// const TARGET_HOST = '10.232.58.13'; //  개발 서버 IP로 변경
const TARGET_HOST = '10.232.62.13';    //  테스트 서버 IP로 변경
//const TARGET_PORT = 42000;
const TARGET_PORT = 8888;
if (svrno) {
    const originalWrite = process.stdout.write;

    // stdout.write 가로채기
    process.stdout.write = process.stderr.write = function (chunk, encoding, callback) {
        tmocksvrDao.saveLogs(svrno, chunk.toString());
        return originalWrite.apply(process.stdout, arguments);
    };
}
const server = new net.Server();
let con, svrnm;

// target_socket — 서버 시작 시 한 번만 연결
let target_socket = net.createConnection({
    host: TARGET_HOST,
    port: TARGET_PORT
});

let cConnected = false;
let reconnectTimer = null;
const RECONNECT_INTERVAL = 5000; // 5초마다 재연결 시도

function reconnect() {
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(() => {
        logger.info('[target_socket] 재연결 시도...', logLabel);
        const sock = net.createConnection({
            host: TARGET_HOST,
            port: TARGET_PORT
        });

        sock.on('connect', () => {
            cConnected = true;
            sock.setKeepAlive(true, 30000);
            logger.error('target_socket 연결 완료 (재연결)', logLabel);
            if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
        });
        sock.on('end', () => {
            cConnected = false;
            logger.info('[target_socket] end', logLabel);
            reconnect();
        });
        sock.on('timeout', () => {
            cConnected = false;
            logger.info('[target_socket] timeout', logLabel);
            sock.destroy();
            reconnect();
        });
        sock.on('error', (err) => {
            cConnected = false;
            logger.info('[target_socket] error code: ' + err.code + ' error msg: ' + err.message, logLabel);
            sock.destroy();
            reconnect();
        });
        sock.on('close', (hadError) => {
            cConnected = false;
            logger.info('[target_socket] close msg: ' + hadError, logLabel);
            if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
            reconnect();
        });

        // 새 소켓으로 참조 교체
        target_socket.destroy();
        target_socket = sock;
    }, RECONNECT_INTERVAL);
}

target_socket.on('connect', () => {
    cConnected = true;
    target_socket.setKeepAlive(true, 30000);
    logger.info('target_socket 연결 완료', logLabel);
});
target_socket.on('end', () => {
    cConnected = false;
    logger.info('[target_socket] end', logLabel);
    reconnect();
});
target_socket.on('timeout', () => {
    cConnected = false;
    logger.info('[target_socket] timeout', logLabel);
    target_socket.destroy();
    reconnect();
});
target_socket.on('error', (err) => {
    cConnected = false;
    logger.info('[target_socket] error code: ' + err.code + ' error msg: ' + err.message, logLabel);
    target_socket.destroy();
    reconnect();
});
target_socket.on('close', (hadError) => {
    cConnected = false;
    logger.info('[target_socket] close msg: ' + hadError, logLabel);
    reconnect();
});

server.listen(port, function () {
    if (svrno > 0) update_status(svrno);
    else logger.debug(`Server listening on Port:${port}`, logLabel);
});

server.on('connection', function (client_socket) {

    logger.debug('client_socket port:' + client_socket.remotePort, logLabel);
    let buf = Buffer.alloc(0);
    client_socket.on('data', async (data) => {
        let lastData = '';
        let lastTime = 0;
        buf = Buffer.concat([buf, data]);
        while (buf.length >= HLEN + 9) {
            const currentData = data.toString('hex');
            const now = Date.now();

            lastData = currentData;
            lastTime = now;

            //앞에 8자리를 가져와 앞8자리를 제외한 length 구하기
            const LENSTR = buf.subarray(9, 9 + HLEN).toString();
            //logger.debug('LENSTR:' + LENSTR, logLabel);
            //숫자형으로 파싱 00000938 -> 983
            const dlen = parseInt(LENSTR, 10);
            //logger.debug('dlen:' + dlen, logLabel);
            if (Number.isNaN(dlen) || dlen <= 0) {
                let errMsg = Buffer.from(buf);
                buf = Buffer.alloc(0);  // buffer 초기화
                break;
            }
            //실제 전문에 총길이 
            const tlen = HLEN + dlen;

            logger.info('tlen:' + tlen + ' dlen:' + dlen + ' buf.length:' + buf.length, logLabel);

            //실제 전문에 크기보다 데이터가 부족하면 대기
            if (buf.length < tlen) break;

            //const msg = buf.subarray(0, tlen);
            const msg = buf.subarray(0, tlen + 9);
            buf = buf.subarray(tlen);

            let odata = iconv.decode(msg, 'euc-kr');
            logger.info("input data:[" + odata + "]", logLabel);


            let responseBuffer = Buffer.alloc(0);
            responseBuffer = Buffer.from(odata);
            responseBuffer.write("1", 21);

            let rdata = Buffer.from(iconv.encode(responseBuffer, 'euc-kr'));


            // 입력 데이터 21번 값이 "1"이면 target 전송 건너뜀
            //HIBEPNKR 0059HDRELB08003010002000   202610141000100000056820261014020000 input
            //HIBEPNKR 0059HDRELB08103010003000000202610141000100000056820261014020000 output
            if (odata.substr(21, 1) == "1") {// 타발
                logger.info('타발', logLabel);
                let cnt = tmockkftcsvrDao.updateExtdata(rdata);
                buf = Buffer.alloc(0);  // 버퍼 초기화
            } else { //당발
                logger.info('당발', logLabel);
                const res = await tmockkftcsvrDao.searchTcpResult(odata);
                logger.info(`result length: ${res.length}`, logLabel);

                // Array 를 string 으로 변환하여 전송
                if (res.length > 0) {
                    logger.info(`result[0].rdata.length: ${result[0].rdata.length}`, logLabel);
                    logger.info("result data:[" + iconv.decode(res[0].rdata, 'euc-kr') + "]", logLabel);
                    while (target_socket.write(res[0].rdata) === false) {
                        await new Promise((resolve) => {
                            target_socket.once('drain', resolve);
                        });
                    }

                } else {
                    target_socket.write("@@");
                }
                buf = Buffer.alloc(0);  // 버퍼 초기화
            }
        }

    });
    client_socket.on('end', () => logger.debug('[client_socket] end', logLabel));
    client_socket.on('timeout', () => logger.debug('[client_socket] timeout', logLabel));
    client_socket.on('error', (err) => logger.debug('[client_socket] error code:' + err.code + 'error msg: ' + err.message, logLabel));
    client_socket.on('close', (hadError) => logger.debug('[client_socket] close msg: ' + hadError, logLabel));

    // target_socket는 외부에서 이미 생성됨 — 여기서는 재사용만 함
});

async function update_status(svrno) {
    try {
        const row = await tmocksvrDao.statusUpd(svrno, 2, process.pid);
        if (row[0].svrnm) {
            svrnm = row[0].svrnm
            logger.info(`${svrnm} 서버 port:${port} start`, logLabel);
        }
    } catch (error) {
        logger.error(error.message, logLabel);
        throw ('uncaughtException');
    }
}
async function endfunc() {
    if (svrno > 0) {
        try {
            logger.debug(`${svrnm} 서버종료`, logLabel);
            await tmocksvrDao.statusUpd(svrno, 0);

        } catch (error) {
            logger.debug(error.message, logLabel);
            throw ('uncaughtException');
        }
    } else {
        logger.debug(`Port:${port} 서버종료`, logLabel);
    }
    process.exit(0);
}

process.on('SIGINT', endfunc);
process.on('SIGTERM', endfunc);
process.on('uncaughtException', (err) => { endfunc(); logger.debug(err.message, logLabel) });
