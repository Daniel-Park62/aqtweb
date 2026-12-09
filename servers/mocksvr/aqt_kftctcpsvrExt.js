#!/usr/bin/env node
// tcp 기본서버 
import net from 'net';
import logger from '../lib/aqtLogger.js';
import iconv from 'iconv-lite';
import tmocksvrDao from '../dao/tmocksvrDao.js';
import tmockkftcsvrDao from '../dao/tmockkftcsvrDao.js';
const port = process.argv[2] ?? 10002;
const svrno = process.argv[3] ?? 0;

let lable = "FEP 전자망 TCP 타발 [" + port + "]";
const logLabel = { label: lable };

const HLEN = 4;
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



server.listen(port, function () {
    if (svrno > 0) update_status(svrno);
    else logger.error(`Server listening on Port:${port}`, logLabel);
});

server.on('connection', function (client_socket) {

    logger.error('client_socket port:' + client_socket.remotePort, logLabel);
    let buf = Buffer.alloc(0);
    client_socket.on('data', async (data) => {
        //HIBEPNKR 0603HDRELB02003500001000   202606221747022217470220260622020FM0765691202008455370880000000150000016125    
        buf = Buffer.concat([buf, data]);
        while (buf.length >= HLEN + 9) {
            //앞에 8자리를 가져와 앞8자리를 제외한 length 구하기
            const LENSTR = buf.subarray(9, 9 + HLEN).toString();
            logger.error('LENSTR:' + LENSTR, logLabel);
            //숫자형으로 파싱 00000938 -> 983
            const dlen = parseInt(LENSTR, 10);
            logger.error('dlen:' + dlen, logLabel);
            if (Number.isNaN(dlen) || dlen <= 0) {
                let errMsg = Buffer.from(buf);
                logger.error("errMsg:" + errMsg, logLabel);
                logger.error("Length field invalid: dlen=" + dlen, logLabel);
                buf = Buffer.alloc(0);  // buffer 초기화
                break;
            }
            //실제 전문에 총길이 
            const tlen = HLEN + dlen;

            logger.debug('tlen:' + tlen + ' dlen:' + dlen + ' buf.length:' + buf.length, logLabel);

            //실제 전문에 크기보다 데이터가 부족하면 대기
            if (buf.length < tlen) break;


            const msg = buf.subarray(0, tlen + 9);
            buf = buf.subarray(tlen);

            let rdata = iconv.decode(msg, 'euc-kr');
            logger.error("input data:" + rdata, logLabel);

            let cnt = await tmockkftcsvrDao.updateExtdata(rdata);
            buf = Buffer.alloc(0);


        }

    });
    client_socket.on('end', () => logger.error('[client_socket] end', logLabel));
    client_socket.on('timeout', () => logger.error('[client_socket] timeout', logLabel));
    client_socket.on('error', (err) => logger.error('[client_socket] error code:' + err.code + 'error msg: ' + err.message, logLabel));
    client_socket.on('close', (hadError) => logger.error('[client_socket] close msg: ' + hadError, logLabel));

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