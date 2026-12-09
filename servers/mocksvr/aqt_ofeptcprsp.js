#!/usr/bin/env node
// tcp 기본서버 
import Net from 'net';
import logger from '../lib/aqtLogger.js';
import iconv from 'iconv-lite';
const lable = "FEP 전자망 TCP";
const logLabel = { label: lable };
import { getCon } from '../db/db_con1.js';
import tmocksvrDao from '../dao/tmocksvrDao.js';
import tmockkftcsvrDao from '../dao/tmockkftcsvrDao.js'
import { requestHttp, requestTcp } from './common.js';
const port = process.argv[2] ?? 10002;
const svrno = process.argv[3] ?? 0;
const HLEN = 7;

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
    logger.info('connection.', logLabel);

    let buf = Buffer.alloc(0);
    socket.on('data', async (data) => {
        //HIBEPNKR 0603HDRELB02003500001000   202606221747022217470220260622020FM0765691202008455370880000000150000016125    
        buf = Buffer.concat([buf, data]);
        logger.info(buf.toString());

    });

    socket.on('end', function () {
        logger.debug(`[DEBUG] end: destroyed = ${socket.destroyed} writable = ${socket.writable} ← 상대측에서 FIN`, logLabel);
    });
    socket.on('close', function (hadError) {
        logger.debug(`[DEBUG] close: hadError = ${hadError} ← 연결 완전히 종료`, logLabel);
    });
    socket.on('error', function (err) {
        logger.error(err.message, logLabel);
    });
});

//상대서버 재접속후 실제 데이터 전달 
async function getdataReconnect(msg) {
    try {

        logger.debug("getdataReconnect: ok", logLabel);
        let odata = iconv.decode(msg, 'euc-kr');
        let responseBuffer = Buffer.alloc(0);
        logger.info("o req:" + odata, logLabel);


        responseBuffer = Buffer.from(odata);
        responseBuffer.write("1", 21);

        logger.info("getdataReconnect:" + 1, logLabel);
        let rdata = Buffer.from(iconv.encode(responseBuffer, 'euc-kr'));
        requestTcp("127.0.0.1", "16511", rdata);
        //requestTcp("10.244.201.27", "16511", rdata);
        logger.info("getdataReconnect:" + 2, logLabel);
    } catch (error) {
        logger.error(error.message, logLabel);
        throw ('uncaughtException');
    }
}
function getStrDate() {
    const date = new Date();
    const pad = (num) => String(num).padStart(2, '0');
    const ms = String(date.getMilliseconds()).padStart(3, '0');
    return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}${ms}`;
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
        throw ('uncaughtException');
    }
}
async function endfunc() {
    if (svrno > 0) {
        try {
            logger.info(`${svrnm} 서버종료`, logLabel);
            await tmocksvrDao.statusUpd(svrno, 0);

        } catch (error) {
            logger.error(error.message, logLabel);
            throw ('uncaughtException');
        }
    } else {
        logger.info(`Port:${port} 서버종료`, logLabel);
    }
    process.exit(0);
}

process.on('SIGINT', endfunc);
process.on('SIGTERM', endfunc);
process.on('uncaughtException', (err) => { endfunc(); logger.error(err.message, logLabel) });
