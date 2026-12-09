#!/usr/bin/env node
// tcp 기본서버 
import Net from 'net';
import logger from '../lib/aqtLogger.js';
const logLabel = { label: 'FEP TCP' };
import { getCon } from '../db/db_con1.js';
import tmocksvrDao from '../dao/tmocksvrDao.js';
import tmocksvrVtableDao from '../dao/tmocksvrVtableDao.js'
const port = process.argv[2] ?? 10002;
const svrno = process.argv[3] ?? 0;
const HLEN = 8;

if (svrno) {
    const orgOut = process.stdout.write;
    const orgErr = process.stderr.write;

    // stdout.write 가로채기
    process.stdout.write = function (chunk, encoding, callback) {
        try {
            tmocksvrDao.saveLogs(svrno, chunk.toString().trim());
        } catch (error) {
            logger.error(`saveLogs error:${error.message}`, logLabel);
        }
        return orgOut.apply(process.stdout, arguments);
    };
    process.stderr.write = function (chunk, encoding, callback) {
        try {
            tmocksvrDao.saveLogs(svrno, chunk.toString().trim());
        } catch (error) {
            logger.error(`saveLogs error:${error.message}`, logLabel);
        }
        return orgErr.apply(process.stdout, arguments);
    };
}
const server = new Net.Server({ highWaterMark: 64 * 1024 });
let con, svrnm;

server.listen(port, function () {
    if (svrno > 0) update_status(svrno);
    else logger.info(`Server listening on Port:${port}`, logLabel);
});

server.on('connection', function (socket) {
    logger.info('connection.', logLabel);

    let buf = Buffer.alloc(0);
    socket.on('data', async (data) => {
        buf = Buffer.concat([buf, data]);
        while (buf.length >= HLEN) {
            const LENSTR = buf.subarray(0, HLEN).toString();
            logger.info("buf:" + buf.length, logLabel);
            logger.info("HLEN:" + HLEN), logLabel;
            const dlen = parseInt(LENSTR, 10);
            if (Number.isNaN(dlen)) {
                logger.info("length str:" + LENSTR, logLabel);
                break;
            }
            const tlen = HLEN + dlen;
            if (tlen > buf.length) break;
            const msg = buf.subarray(HLEN, tlen).toString("utf8");
            ///const msg = buf.subarray(0).toString("utf8");
            buf = buf.subarray(5);
            logger.info(`msg: ${msg}`, logLabel);

            // DB 조회
            //const res = await tmocksvrVtableDao.searchTcpResult(msg);
            const res = await tmocksvrVtableDao.searchTcpResult(msg);
            logger.info(`result length: ${res.length}`, logLabel);

            // Array 를 string 으로 변환하여 전송
            if (res.length > 0) {
                //logger.info(res[0].rdata, logLabel);
                //socket.write(res[0].rdata, "UTF-8");
                while (socket.write(res[0].rdata) === false) {
                    await new Promise((resolve) => {
                        socket.once('drain', resolve);
                    });
                }
            } else {
                socket.write("");
            }

            socket.end();



        }

    });

    socket.on('end', function () {
        logger.info(`[DEBUG] end: destroyed = ${socket.destroyed} writable = ${socket.writable} ← 상대측에서 FIN`, logLabel);
    });
    socket.on('close', function (hadError) {
        logger.info(`[DEBUG] close: hadError = ${hadError} ← 연결 완전히 종료`, logLabel);
    });
    socket.on('error', function (err) {
        logger.error(err.message, logLabel);
    });
});
async function searchTCP(msg) {
    try {

        let res = await tmocksvrVtableDao.searchTcpResult(msg);
        logger.info(res.length, logLabel);
        if (res.length > 0) {
            logger.info(res[0].rdata, logLabel);
            return res[0].rdata;
            //socket.write(res[0].rdata, "UTF-8");
        } else {
            //socket.write("");
            return "";
        }
    } catch (err) {
        logger.error(err.message, logLabel);
        //socket.write("");
        return "";
    } finally {
        socket.end(() => {
            logger.info('Closing connection with the client', logLabel);
        });
    }
}
async function update_status(svrno) {
    try {
        const con = await getCon();
        const rows = await con.query(`select svrnm from tmocksvr where pkey =?; update tmocksvr set status = 2, procid =? where pkey =? `, [svrno, process.pid, svrno]);
        if (rows[0][0]?.svrnm) {
            svrnm = rows[0][0].svrnm
            logger.info(`${svrnm} 서버 port:${port} start`, logLabel);
        }
        con.end();

    } catch (error) {
        logger.error(error.message, logLabel);
    }
}
async function endfunc() {
    if (svrno > 0) {
        try {
            const con = await getCon();
            await con.query(`update tmocksvr set status = 0 where pkey =? `, [svrno]);
            logger.info(`${svrnm} 서버종료`, logLabel);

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
