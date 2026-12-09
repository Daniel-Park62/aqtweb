import net from 'net';
import logger from '../lib/aqtLogger.js';
import tmocksvrDao from '../dao/tmocksvrDao.js';
const PORT = process.argv[2] ?? 10002;
const svrno = process.argv[3] ?? 0;
const logLabel = { label: `TMAX-TCP(${svrno})` };

const HEADER_LEN = 8; 

if (svrno) {
    const orgOut = process.stdout.write;
    const orgErr = process.stderr.write;

    // stdout.write 가로채기
    process.stdout.write = function (chunk, encoding, callback) {
        tmocksvrDao.saveLogs(svrno, chunk.trim());
        return orgOut.apply(process.stdout, arguments);
    };
    process.stderr.write = function (chunk, encoding, callback) {
        tmocksvrDao.saveLogs(svrno, chunk.trim());
        return orgErr.apply(process.stdout, arguments);
    };
}

async function processAsyncBusinessLogic(payload) { 
    return new Promise((resolve) => { 
        // 1~3초 랜덤 지연 시뮬레이션 (비동기 처리 확인용) 
        const delay = Math.floor(Math.random() * 2000) + 1000; 
        setTimeout(() => { 
            // 예: 요청 전문에서 식별자(앞 10자리)를 추출해 응답 전문 조립 
            const txId = payload.substring(0, 10); 
            const body = payload.substring(10); 
            const responsePayload = `${txId}OK_${body.trim()}_PROCESSED`; 
            resolve(responsePayload); 
        }, delay); 
    }); 
} 

function formatHeader(length) { 
    return String(length).padStart(HEADER_LEN, '0'); 
} 

const server = net.createServer((socket) => { 
    console.log(`[CONNECT] 연결됨: ${socket.remoteAddress}:${socket.remotePort}`); 

    // 소켓별 수신 버퍼 (패킷 조립용) 
    let rcvBuff = Buffer.alloc(0); 

    socket.on('data', (chunk) => { 
        if (chunk.length>=136 && chunk.readUInt32BE() == 0x90352082) chunk = chunk.slice(136) ;  // 102 4byte payload len?
        rcvBuff = Buffer.concat([rcvBuff, chunk]); 

        while (rcvBuff.length >= HEADER_LEN) { 
            // 헤더에서 본문 길이 추출 
            const lenStr = rcvBuff.subarray(0, HEADER_LEN).toString(); 
            const bodyLength = parseInt(lenStr, 10); 

            if (isNaN(bodyLength)) { 
                console.error(`[ERROR] 잘못된 헤더 형식: ${lenStr}`); 
                socket.destroy(); 
                return; 
            } 

            const totPacketLen = HEADER_LEN + bodyLength; 

            if (rcvBuff.length < totPacketLen) { 
                break; 
            } 

            const messageBuffer = rcvBuff.subarray(0, totPacketLen); 
            rcvBuff = rcvBuff.subarray(totPacketLen); 

            const payload = messageBuffer.toString('utf8'); 
            console.log(`[RECV] (${bodyLength} bytes): ${payload}`); 

            replyData(socket, payload); 
        } 
    }); 

    socket.on('end', () => { 
        console.log('[DISCONNECT] 연결 종료'); 
    }); 

    socket.on('error', (err) => { 
        console.error(`[SOCKET ERROR] ${err.message}`); 
    }); 
}); 

// 비동기 요청 처리 및 응답 전송 함수 
async function replyData(socket, payload) { 
    try { 
        // 비동기 작업 수행 (여러 요청이 동시에 들어와도 병렬로 처리됨) 
        const resultBody = await processAsyncBusinessLogic(payload); 

        if (!socket.destroyed && socket.writable) { 
            const bodyBuffer = Buffer.from(resultBody, 'utf8'); 
            const headerBuffer = Buffer.from(formatHeader(bodyBuffer.length), 'utf8'); 
            const fullPacket = Buffer.concat([headerBuffer, bodyBuffer]); 

            socket.write(fullPacket); 
            console.log(`[SEND] Node -> Tmax (${bodyBuffer.length} bytes): ${resultBody}`); 
        } 
    } catch (error) { 
        console.error(`[PROCESS ERROR] ${error.message}`); 
    } 
} 

server.listen(PORT, () => { 
    console.log(`Async TCP 서버가 ${PORT} 포트에서 대기 중입니다.`); 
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
