#!/usr/bin/env node
// tcp 기본서버 
import Net from 'net';
import logger from '../lib/aqtLogger.js';
import iconv from 'iconv-lite';
const lable = "FEP 오픈뱅킹 TCP";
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
        while (buf.length >= HLEN + 9) {
            const LENSTR = buf.subarray(3, 3 + HLEN).toString();
            //logger.info('LENSTR:' + LENSTR, logLabel);
            //숫자형으로 파싱 00000938 -> 983
            const dlen = parseInt(LENSTR, 10);
            //logger.info('dlen:' + dlen, logLabel);

            if (Number.isNaN(dlen)) {
                let errMsg = Buffer.from(buf);
                logger.error("errMsg:" + errMsg.toString());
                //logger.error("전문 길이정의 X", logLabel);
                //  break;
            }

            //실제 전문에 총길이 
            const tlen = HLEN + dlen;

            //logger.info('tlen:' + tlen + ' dlen:' + dlen + ' buf.length:' + buf.length, logLabel);
            //실제 전문에 크기보다 데이터가 부족하면 대기
            if (buf.length < tlen) break;

            const msg = Buffer.from(buf);
            buf = buf.subarray(tlen);



            //await getdata(socket, msg);

            logger.debug("getdataReconnect: ok", logLabel);
            let odata = iconv.decode(msg, 'euc-kr');
            let responseBuffer = Buffer.alloc(0);
            logger.info("o req:" + odata, logLabel);


            responseBuffer = Buffer.from(odata);
            responseBuffer.write("1", 21);

            logger.debug("getdataReconnect:" + 1, logLabel);
            let rdata = Buffer.from(iconv.encode(responseBuffer, 'euc-kr'));
        }
        while (socket.write(rdata) === false) {
            await new Promise((resolve) => {
                socket.once('drain', resolve);
            });
        }

    });

    socket.on('end', () => console.log('[socket] end'));
    socket.on('timeout', () => console.log('[socket] timeout'));
    socket.on('error', (err) => console.error('[socket] error', err.code, err.message));
    socket.on('close', (hadError) => console.log('[socket] close', hadError));
});

//상대서버 재접속후 실제 데이터 전달 
async function getdata(socket, msg) {
    try {

        logger.debug("getdataReconnect: ok", logLabel);
        let odata = iconv.decode(msg, 'euc-kr');
        let responseBuffer = Buffer.alloc(0);
        logger.info("o req:" + odata, logLabel);


        responseBuffer = Buffer.from(odata);
        responseBuffer.write("1", 21);

        logger.debug("getdataReconnect:" + 1, logLabel);
        let rdata = Buffer.from(iconv.encode(responseBuffer, 'euc-kr'));
        //await requestTcp("127.0.0.1", "16511", rdata);
        //requestTcp("10.244.201.27", "16511", rdata);
        while (socket.write(rdata) === false) {
            await new Promise((resolve) => {
                socket.once('drain', resolve);
            });
        }
        logger.debug("getdataReconnect:" + 2, logLabel);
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
