#!/usr/bin/env node
// tcp 기본서버 
import Net from 'net';
import iconv from 'iconv-lite';
import logger from '../lib/aqtLogger.js';
import tmocksvrDao from '../dao/tmocksvrDao.js';
import tmocTotalsvrDao from '../dao/tmocTotalsvrDao.js';
import { requestHttp, requestTcp } from './common.js';
const port = process.argv[2] ?? 10002;
const svrno = process.argv[3] ?? 0;
let lable = "FEP " + (port == 9981 ? '통합 ' : port == 10002 ? '금결원 ' : port == 15000 ? '전자망 ' : '오픈뱅킹 ') + "TCP";
const logLabel = { label: lable };
const HLEN = 8;
// 클라이언트 세션 관리
const clients = new Map();
if (svrno) {
    const originalWrite = process.stdout.write;

    // stdout.write 가로채기
    process.stdout.write = process.stderr.write = function (chunk, encoding, callback) {
        tmocksvrDao.saveLogs(svrno, chunk.toString());
        return originalWrite.apply(process.stdout, arguments);
    };
}
const server = new Net.Server();
let con, svrnm;

server.listen(port, function () {
    if (svrno > 0) update_status(svrno);
    else logger.info(`Server listening on Port:${port}`, logLabel);
});

server.on('connection', function (socket) {
    // 세션 정보 초기화
    const sessionId = generateId();
    clients.set(sessionId, {
        socket,
        connectedAt: new Date(),
        lastActivity: new Date(),
        bytesSent: 0,
        bytesReceived: 0,
    });
    //log(sessionId, `connection`);
    const remoteIp = socket.remoteAddress;
    let buf = Buffer.alloc(0);
    socket.on('data', async (data) => {
        buf = Buffer.concat([buf, data]);
        while (buf.length >= HLEN) {
            //앞에 8자리를 가져와 앞8자리를 제외한 length 구하기
            const LENSTR = buf.subarray(0, HLEN).toString();
            //숫자형으로 파싱 00000938 -> 983
            const dlen = parseInt(LENSTR, 10);

            if (Number.isNaN(dlen)) {
                logger.error("전문 길이정의 X", logLabel);
                break;
            }

            //실제 전문에 총길이 
            const tlen = HLEN + dlen;

            //실제 전문에 크기보다 요청온 데이터가 더크면
            if (tlen > buf.length) break;

            const msg = buf.subarray(HLEN, tlen).toString("utf8");
            buf = buf.subarray(tlen);

            // trnSynDscd 값이
            // A ACK 응답, 재접속 조회응답
            // X ACK 응답
            // S 조회응답
            const tlmReqDtm = msg.substr(197, 17);
            const trnSynDscd = msg.substr(195, 1);
            //tlmReqDtm = "xxxxxxxxxxxxxxxxx";
            //log(sessionId, "rec data:" + msg);
            logger.debug("요청일시:" + tlmReqDtm, logLabel);

            //if (trnSynDscd != "S") { //A,K 연결종료
            //    await getAckData(sessionId, msg, socket);
            //}

            //if (trnSynDscd != "K") { //A,S만
            //await getdata(sessionId, msg, tlmReqDtm, socket);
            //}
            //if (trnSynDscd == "A") { //A 재접속 데이터 전송 
            await getdataReconnect(sessionId, msg, tlmReqDtm, remoteIp);
            //}
            //if (trnSynDscd == "S") { //S 데이터 전송 
            //    await getdata(sessionId, msg, tlmReqDtm, socket);
            //}
        }

    });

    // --- 데이터 전송 완료 이벤트 ---
    socket.on('drain', () => {
        //log(sessionId, `버퍼 비어짐 (drain)`);
    });

    // --- 오류 이벤트 ---
    socket.on('error', (err) => {
        log(sessionId, `소켓 오류: ${err.message}`);
        clients.delete(sessionId);
        // 상대방이 이미 소켓을 종료한 경우 에러를 억제하기 위해 안전하게 닫음
        if (!socket.destroyed) {
            socket.destroy();
        }
    });

    // --- 연결 종료 이벤트 ---
    socket.on('end', () => {
        //log(sessionId, `end`);
    });

    // --- 연결 닫힘 이벤트 (리소스 정리) ---
    socket.on('close', () => {
        //log(sessionId, `close`);

        const session = clients.get(sessionId);
        if (session) {
            const duration = new Date() - session.connectedAt;
            //log(sessionId, `=== 세션 통계 ===`);
            //log(sessionId, `  접속 시간: ${session.connectedAt.toISOString()}`);
            //log(sessionId, `  지속 시간: ${duration}ms`);
            //log(sessionId, `  수신 바이트: ${session.bytesReceived}`);
            //log(sessionId, `  전송 바이트: ${session.bytesSent}`);
            //log(sessionId, `================`);

            // 세션 정리
            clients.delete(sessionId);
        }

        // log(sessionId, `resouce close`);
    });

    // --- 전송 바이트 카운트 ---
    socket.on('finish', () => {
        //log(sessionId, `data transfer finish`);
    });
});

server.on('error', (err) => {
    console.error(`[SERVER] 서버 오류 발생: ${err.message}`);
});
// --- 프로세스 종료 처리 (리소스 정리) ---
function cleanup() {
    console.log('\n[SERVER] 종료 신호 수신...');

    // 모든 클라이언트 세션 정리
    for (const [sessionId, session] of clients) {
        //log(sessionId, `서버 종료로 인한 강제 연결 해제`);
        session.socket.destroy();
    }

    server.close(() => {
        //console.log('[SERVER] 서버 연결 종료 완료');
        process.exit(0);
    });

    // 5초 후 강제 종료
    setTimeout(() => {
        console.error('[SERVER] 서버 강제 종료');
        process.exit(1);
    }, 5000);
}

//ACK 응답
async function getAckData(sessionId, msg, socket) {
    let glbl_id = msg.substr(37, 32);
    let seqno = msg.substr(69, 4);
    let trnSynDscd = msg.substr(195, 1);

    const buff = Buffer.alloc(702, 0x20); //버퍼생성, 문자열이이 빈경우 공백 채우기
    buff.write("00000694", 0, 8);         //length 지정
    buff.write(msg, 8);                   //요청데이터 복사
    buff.write(getStrDate(), 235, 17);    //응답일자
    buff.write("K", 475, 1);              //출력전문유형코드
    buff.write("@@", 700, 2);             //전문마침
    //log(sessionId, "a data:" + buff.toString());
    if (!socket.destroyed) {
        log(sessionId, `glbl_id: ${glbl_id} seqno: ${seqno} trnSynDscd: ${trnSynDscd} ack response`);
        while (socket.write(buff) === false) {
            await new Promise((resolve) => {
                socket.once('drain', resolve);
            });
        }
    }
}

//실제 데이터 응답
async function getdata(sessionId, msg, tlmReqDtm, socket) {
    let glbl_id = msg.substr(37, 32);
    let seqno = msg.substr(69, 4);
    let trnSynDscd = msg.substr(195, 1);


    let res = await tmocTotalsvrDao.searchTcpResult(msg);

    if (res.length > 0 && res[0].rdata) {
        //let responseBuffer = Buffer.allocUnsafe(res[0].rdata.length);
        let responseBuffer = Buffer.alloc(res[0].rdata.length > 400 ? res[0].rdata.length : 400, 0x20);
        res[0].rdata.copy(responseBuffer);
        responseBuffer.write(tlmReqDtm, 205);
        responseBuffer.write(getStrDate(), 235);
        //log(sessionId, "s data:" + responseBuffer.toString());
        //const response = iconv.encode(responseBuffer.toString("utf8"), 'EUC-KR');
        //log(sessionId, `socket.destroyed: ${socket.destroyed}`);
        //if (!socket.destroyed) {
        // log(sessionId, `glbl_id: ${glbl_id} seqno: ${seqno} trnSynDscd: ${trnSynDscd} tlmReqDtm: ${tlmReqDtm} data response`);
        while (socket.write(responseBuffer) === false) {
            await new Promise((resolve) => {
                socket.once('drain', resolve);
            });
        }
        //}

    } else {
        if (!socket.destroyed) {
            socket.write("");
        }
    }
}

//상대서버 재접속후 실제 데이터 전달 
async function getdataReconnect(sessionId, msg, tlmReqDtm, remoteIp) {
    try {

        logger.debug("getdataReconnect: ok", logLabel);
        let glbl_id = msg.substr(37, 32);
        let seqno = msg.substr(69, 4);
        let trnSynDscd = msg.substr(195, 1);
        //log(sessionId, `glbl_id: ${glbl_id} seqno: ${seqno} trnSynDscd: ${trnSynDscd} tlmReqDtm: ${tlmReqDtm} data response`);

        let res = await tmocTotalsvrDao.searchTcpResult(msg);
        if (res.length > 0 && res[0].rdata) {
            let responseBuffer = Buffer.allocUnsafe(res[0].rdata.length);
            res[0].rdata.copy(responseBuffer);
            responseBuffer.write(tlmReqDtm, 205);
            responseBuffer.write(getStrDate(), 235);
            requestTcp("10.232.58.13", "42000", responseBuffer);
            //requestTcp("10.232.58.13", "16311", responseBuffer);
            //requestTcp(remoteIp, "42000", responseBuffer);
        } else {
            logger.debug("getdataReconnect: data not found", logLabel);
        }

    } catch (error) {
        logger.error(error.message, logLabel);
    }
}
function getStrDate() {
    const date = new Date();
    const pad = (num) => String(num).padStart(2, '0');
    const ms = String(date.getMilliseconds()).padStart(3, '0');
    return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}${ms}`;
}
// 고유 ID 생성 (uuid 패키지 필요, 없으면 간단 함수 사용)
function generateId() {
    return Math.random().toString(36).substring(2, 10);
}

// 로그 출력 헬퍼 - 세션 ID 기준으로 색상/형태 구분
function log(sessionId, message) {
    const timestamp = new Date().toISOString();
    // logger.info(`[${timestamp}] [SERVER] [${sessionId}] ${message}`, logLabel);
    logger.info(`[${sessionId}] ${message}`, logLabel);
}

async function update_status(svrno) {
    try {
        const row = await tmocksvrDao.statusUpd(svrno, 2, process.pid);
        if (row[0].svrnm) {
            svrnm = row[0].svrnm
            logger.info(`${svrnm} 서버 port:${port} start`, logLabel);
        }
    } catch (error) {
        logger.error(error.message, logLabel);
    }
}
async function endfunc() {
    if (svrno > 0) {
        try {
            logger.info(`${svrnm} 서버종료`, logLabel);
            await tmocksvrDao.statusUpd(svrno, 0);

        } catch (error) {
            logger.error(error.message, logLabel);
        }
    } else {
        logger.info(`Port:${port} 서버종료`, logLabel);
    }
    process.exit(0);
}

process.on('SIGINT', endfunc);
process.on('SIGTERM', endfunc);
process.on('uncaughtException', (err) => { endfunc(); logger.error(err.message, logLabel) });
