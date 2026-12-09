#!/usr/bin/env node
import express from 'express';
import cors from 'cors';
import iconv from 'iconv-lite';
import tmocksvrDao from '../dao/tmocksvrDao.js';
import tmocTotalsvrDao from '../dao/tmocGloblDao.js';
import logger from '../lib/aqtLogger.js';
const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
const port = process.argv[2] ?? 10004;
const svrno = process.argv[3] ?? 0;
const lable = "FEP [" + port + "]  HTTP";
const logLabel = { label: lable };
let svrnm;


if (svrno) {
    const originalWrite = process.stdout.write;
    // stdout.write 가로채기
    process.stdout.write = process.stderr.write = function (chunk, encoding, callback) {
        tmocksvrDao.saveLogs(svrno, chunk.toString());
        return originalWrite.apply(process.stdout, arguments);
    };
}

app.use(cors());
app.set('trust proxy', true);
app.use(express.urlencoded({ extended: false }));
app.use(express.raw({
    type: '*/*'
}));
app.get('/', (req, res) => {

    res.format({
        'application/json': () => {
            res.json({ message: 'Hello, JSON!' });
        },
        'text/html': () => {
            res.send('<h1>Hello, HTML!</h1>');
        },
        'text/plain': () => {
            res.send('Hello, Plain Text!');
        },
        'default': () => {
            res.status(406).send('Not Acceptable');
        }
    });
});
const isJsonString = (str) => {
    try { JSON.parse(str); return true; } catch { return false; }
};

app.use(async function (req, res, next) {
    try {

        /*const isWhiteListed = whiteLists.some(check => {
          return check.path == req.path && check.method == req.method;
        });  
        if(!isWhiteListed) {
          res.status(404).json({"code":"404", "message":"요청 url, method를 확인해 주세요."}); 
        }*/
        logger.debug("URI:" + req.path, logLabel);
        const row = await tmocTotalsvrDao.searchhttpglblFepResult(req);
        const body = (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) ? req.body : JSON.parse(req.body?.toString?.() || req.body);
        let TLM_REQ_DTM = body.STD_Message.SH_HEDR.TLM_REQ_DTM;
        let rdata = row.length > 0 ? row[0].rdata : "";
        //DB 조회한 binary(buffer) 데이터 디코드
        //rdata = Buffer.isBuffer(rdata) ? iconv.decode(rdata, "CP949") : rdata;
        //binary(buffer) 데이터 문자열 변경
        //rdata = rdata.toString();
        //rdata.replace(/(?<="TLM_RSP_DTM":")\d*?(?=")/, getStrDate());
        if (rdata && isJsonString(rdata)) {
            let result = JSON.parse(rdata);
            result.STD_Message.SH_HEDR.TLM_REQ_DTM = TLM_REQ_DTM;
            result.STD_Message.SH_HEDR.TLM_RSP_DTM = getStrDate();
            logger.debug(JSON.stringify(result), logLabel);
            //result = iconv.encode(JSON.stringify(result), "CP949");
            res.send(result);
        } else {
            res.send(rdata);
        }
    } catch (error) {
        logger.error(error.message, logLabel);
        res.status(500).json({ "code": "500", "message": "서버 내부 오류가 발생했습니다. 잠시 후 다시 시도해주세요." });
    }
});



app.use((req, res, next) => {
    res.status(404).send(`������ - Not Found -> ${req.originalUrl}`);
});
app.listen(port, () => {
    if (svrno > 0) update_status(svrno);
    else logger.info(`금결원 모의서버 listening on Port:${port}`, logLabel);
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
function getStrDate() {
    const date = new Date();
    const pad = (num) => String(num).padStart(2, '0');
    const ms = String(date.getMilliseconds()).padStart(3, '0');
    const formatted = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}${ms}`;
    return formatted;
}
process.on('SIGINT', endfunc);
process.on('SIGTERM', endfunc);
process.on('uncaughtException', (err) => { endfunc(); logger.error(err.message, logLabel) });