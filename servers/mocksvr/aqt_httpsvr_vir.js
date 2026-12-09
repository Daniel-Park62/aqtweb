import express from 'express';
import cors from 'cors';
import getRawBody from 'raw-body';
import logger from '../lib/aqtLogger.js';
import tmocksvrDao from '../dao/tmocksvrDao.js';
import iconv from 'iconv-lite';

const app = express();
const port = process.argv[2] ?? 11001;
const svrno = process.argv[3] ?? 0;
let svrnm = `Port:${port}`;

const logLabel = { label: 'HTTPSVR-'.concat(svrnm) };

if (svrno) {
    const originalStdoutWrite = process.stdout.write.bind(process.stdout);
    const originalStderrWrite = process.stderr.write.bind(process.stderr);

    process.stdout.write = function (chunk, encoding, callback) {
        try {
            Promise.resolve(tmocksvrDao.saveLogs(svrno, chunk.toString()))
                .catch((err) => {
                    originalStderrWrite(`[LOG_SAVE_ERR] ${err.message}\n`);
                });
        } catch (e) {
            originalStderrWrite(`[LOG_SAVE_ERR] ${e.message}\n`);
        }

        return originalStdoutWrite(chunk, encoding, callback);
    };

    process.stderr.write = function (chunk, encoding, callback) {
        try {
            Promise.resolve(tmocksvrDao.saveLogs(svrno, chunk.toString()))
                .catch((err) => {
                    originalStderrWrite(`[LOG_SAVE_ERR] ${err.message}\n`);
                });
        } catch (e) {
            originalStderrWrite(`[LOG_SAVE_ERR] ${e.message}\n`);
        }

        return originalStderrWrite(chunk, encoding, callback);
    };
}

app.set('trust proxy', true);
app.use(cors());

app.use(express.json({ limit: '10mb', type: 'application/json' }));
app.use(express.urlencoded({ extended: false, limit: '10mb', type: 'application/x-www-form-urlencoded' }));

app.use(async (req, res, next) => {
    if (typeof req.body === 'object' && req.body !== null && !Buffer.isBuffer(req.body)) {
        return next();
    }

    const contentType = req.headers['content-type'] || '';
    if (!contentType) return next();

    const mainType = contentType.split(';')[0].trim().toLowerCase();
    const shouldParseRaw =
        mainType === 'application/octet-stream' ||
        mainType.startsWith('text/') ||
        mainType === 'application/xml' ||
        mainType === 'multipart/form-data' ||
        mainType === 'application/x-raw' ||
        mainType === 'application/graphql';

    if (!shouldParseRaw) return next();

    try {
        const buffer = await getRawBody(req, {
            length: req.headers['content-length'],
            limit: '10mb',
            encoding: null,
        });

        const decodedString = iconv.decode(buffer, 'euc-kr');
        req.body = decodedString;

        if (typeof req.body === 'string' && req.body.length < 10000) {
            logger.debug(`[REQ_BODY_LOG1] ${req.body}`, logLabel);
        } else if (Buffer.isBuffer(req.body)) {
            logger.debug(`[REQ_BODY_LOG1] Buffer(${req.body.length} bytes)`, logLabel);
        }
    } catch (err) {
        logger.error(`[RAW_BODY_PARSE_ERR] ${err.message}`, logLabel);
        if (!res.headersSent) {
            return res.status(400).json({ error: 'Invalid body format' });
        }
    }

    next();
});

let bodyLogStr = '';

function getStrDate() {
    const date = new Date();
    const pad = (num) => String(num).padStart(2, '0');
    const ms = String(date.getMilliseconds()).padStart(3, '0');
    return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}${ms}`;
}

function createLengthHeader(dataBuffer) {
    const HLEN = 8;
    const dataLength = Buffer.byteLength(dataBuffer);
    const headerStr = String(dataLength).padStart(HLEN, '0');
    const headerBuffer = iconv.encode(headerStr, 'euc-kr');
    return Buffer.concat([headerBuffer, dataBuffer]);
}

async function search_data_a(logStr) {
    if (typeof logStr !== 'string') {
        if (Buffer.isBuffer(logStr)) {
            logStr = iconv.decode(logStr, 'euc-kr');
        } else {
            logStr = String(logStr);
        }
    }

    const dataStart = 8;
    const dataPart1Len = 466;
    const separatorLen = 1;
    const dataPart2Len = 225;
    const minRequiredLength = dataStart + dataPart1Len + separatorLen + dataPart2Len;

    if (logStr.length < minRequiredLength) {
        logger.warn(
            `Buffer too small for ACK generation: ${logStr.length} bytes (required: ${minRequiredLength} bytes)`,
            logLabel
        );
        return null;
    }

    const ORG_GLBL_ID = logStr.substring(13, 45).trim();
    const GLBL_ID = logStr.substring(45, 77).trim();
    const GLBL_ID_PRG_SRNO = parseInt(logStr.substring(77, 81), 10) || 0;
    const INTF_ID = logStr.substring(155, 167).trim();
    const TRN_SYN_DSCD = logStr.substring(203, 204).trim();

    try {
        logger.debug(
            `추출된 필드(search_data_a) - 데이터 총 길이 : ${
                466 + 1 + 225 + 2
            }, ORG_GLBL_ID: ${ORG_GLBL_ID}, ` +
            `GLBL_ID: ${GLBL_ID}, GLBL_ID_PRG_SRNO: ${GLBL_ID_PRG_SRNO}, INTF_ID: ${INTF_ID}, TRN_SYN_DSCD: ${TRN_SYN_DSCD}`,
            logLabel
        );

        const ackDataPart1 = iconv.encode(logStr.substring(dataStart, dataStart + dataPart1Len), 'euc-kr');
        const ackSeparator = iconv.encode('K', 'euc-kr');
        const ackDataPart2 = iconv.encode(
            logStr.substring(dataStart + dataPart1Len + separatorLen, dataStart + dataPart1Len + separatorLen + dataPart2Len),
            'euc-kr'
        );
        const ackTerminator = iconv.encode('@@', 'euc-kr');

        const ackDataContent = Buffer.concat([ackDataPart1, ackSeparator, ackDataPart2, ackTerminator]);

        const ackResponse = createLengthHeader(ackDataContent);
        return ackResponse;
    } catch (error) {
        logger.error(`ACK 응답 생성 에러: ${error.message}`, logLabel);
        return null;
    }
}

async function getProcessedRData(p_org_glbl_id, p_glbl_id_prg_srno, p_intf_id, p_tlm_req_dtm) {
    try {
        const result = await tmocksvrDao.rDataFind(p_org_glbl_id, p_glbl_id_prg_srno, p_intf_id);

        if (!result || result.length === 0 || !result[0].rdata) {
            return null;
        }

        let rdata = result[0].rdata;

        if (Buffer.isBuffer(rdata)) {
            rdata = iconv.decode(rdata, 'euc-kr');
        } else if (typeof rdata !== 'string') {
            rdata = String(rdata);
        }

        if (!rdata || rdata.length === 0) {
            logger.warn(`[RDATA_EMPTY] rdata is empty after decoding`, logLabel);
            return null;
        }

        if (rdata.length < 222) {
            logger.warn(`[RDATA_TOO_SHORT] rdata length ${rdata.length} is less than minimum required 222 bytes`, logLabel);
            return rdata;
        }

        if (rdata.length >= 222) {
            const reqDtm = p_tlm_req_dtm.trim();
            const newRdata = rdata.substring(0, 205) + reqDtm + rdata.substring(222);
            rdata = newRdata;
        }

        if (rdata.length >= 252) {
            const currentDate = getStrDate();
            const newRdata = rdata.substring(0, 235) + currentDate + rdata.substring(252);
            rdata = newRdata;
        }

        logger.debug(`[RDATA_FINAL] Processed rdata length: ${rdata.length}`, logLabel);
        return rdata;
    } catch (error) {
        logger.error(`[RDATA_FETCH_ERR] Failed to fetch and process rdata: ${error.message}`, logLabel);
        return null;
    }
}

function normalizeRemoteAddress(remoteAddress) {
    if (remoteAddress && remoteAddress.startsWith('::ffff:')) {
        return remoteAddress.substring(7);
    }
    return remoteAddress;
}

async function handleDataRequest(req, res, next) {
    try {
        if (typeof req.body === 'string') {
            bodyLogStr = req.body;
        } else if (typeof req.body === 'object' && req.body !== null) {
            try {
                bodyLogStr = JSON.stringify(req.body);
            } catch (jsonErr) {
                bodyLogStr = '[Object cannot be serialized]';
            }
        }

        logger.debug(`[REQ_BODY_LOG2] ${bodyLogStr}`, logLabel);

        let p_org_glbl_id = '';
        let p_glbl_id = '';
        let p_glbl_id_prg_srno = 0;
        let p_intf_id = '';
        let p_trn_syn_dscd = '';
        let p_tlm_req_dtm = '';
        let p_tlm_rsp_dtm = '';

        if (typeof req.body === 'string') {
            p_org_glbl_id = bodyLogStr.substring(13, 45).trim();
            p_glbl_id = bodyLogStr.substring(45, 77).trim();
            p_glbl_id_prg_srno = parseInt(bodyLogStr.substring(77, 81), 10) || 0;
            p_intf_id = bodyLogStr.substring(155, 167).trim();
            p_trn_syn_dscd = bodyLogStr.substring(203, 204).trim();
            p_tlm_req_dtm = bodyLogStr.substring(205, 222).trim();
            p_tlm_rsp_dtm = bodyLogStr.substring(235, 252).trim();
        } else if (typeof req.body === 'object' && req.body !== null) {
            p_org_glbl_id = req.body.org_glbl_id || req.body.STD_Message?.SH_HEDR?.ORG_GLBL_ID || '';
            p_glbl_id = req.body.glbl_id || req.body.STD_Message?.SH_HEDR?.GLBL_ID || '';
            p_glbl_id_prg_srno = req.body.glbl_id_prg_srno || req.body.STD_Message?.SH_HEDR?.GLBL_ID_PRG_SRNO || 0;
            p_intf_id = req.body.intf_id || req.body.STD_Message?.SH_HEDR?.INTF_ID || '';
            p_trn_syn_dscd = req.body.trn_syn_dscd || req.body.STD_Message?.SH_HEDR?.TRN_SYN_DSCD || '';
            p_tlm_req_dtm = req.body.tlm_req_dtm || req.body.STD_Message?.SH_HEDR?.TLM_REQ_DTM || '';
            p_tlm_rsp_dtm = req.body.tlm_rsp_dtm || req.body.STD_Message?.SH_HEDR?.TLM_RSP_DTM || '';
        }

        logger.error(
            `[PARAMS] org_glbl_id:${p_org_glbl_id}, glbl_id:${p_glbl_id}, ` +
            `glbl_id_prg_srno:${p_glbl_id_prg_srno}, intf_id:${p_intf_id}, ` +
            `trn_syn_dscd:${p_trn_syn_dscd}, p_tlm_req_dtm:${p_tlm_req_dtm}, p_tlm_rsp_dtm:${p_tlm_rsp_dtm}`,
            logLabel
        );

        // case 1: trn_syn_dscd === 'A' (ACK 처리 + DB 조회 + 포워딩)=> 수행되지 않게 수정
        if (p_trn_syn_dscd === 'adfasdfasdfasdfasdfasdfasdf') {        
            logger.debug(`[TRN_SYN_DSCD_A] ACK generation, DB query, and forward requested`, logLabel);

            // ACK 응답 생성 (search_data_a는 길이 헤더를 포함하여 반환)
            const ackResponse = await search_data_a(bodyLogStr);

            if (!ackResponse) {
                logger.error(`[TRN_SYN_DSCD_A_ERR] Failed to generate ACK response`, logLabel);
                if (!res.headersSent) {
                    return res.status(500).json({ message: 'ACK generation failed' });
                }
                return;
            }

            const clientIp = req.ip || req.connection.remoteAddress || req.socket.remoteAddress;
            logger.debug(`[TRN_SYN_DSCD_A] Client IP: ${clientIp}`, logLabel);

            // 클라이언트에게 ACK 응답 전송 (ackResponse는 이미 길이 헤더 포함)
            if (!res.headersSent) {
                res.set('Content-Type', 'application/octet-stream');
                res.status(200).send(ackResponse);
            }

            logger.debug(`[TRN_SYN_DSCD_A] ACK sent as HTTP response to client`, logLabel);

            // DB에서 rdata 조회
            try {
                const dbRdata = await getProcessedRData(p_org_glbl_id, p_glbl_id_prg_srno, p_intf_id, p_tlm_req_dtm);
                let forwardPayload = ackResponse;

                if (dbRdata) {
                    // DB 데이터를 Buffer로 인코딩
                    let dbBuffer;
                    if (typeof dbRdata === 'string') {
                        dbBuffer = iconv.encode(dbRdata, 'euc-kr');
                    } else if (Buffer.isBuffer(dbRdata)) {
                        dbBuffer = dbRdata;
                    }

                    if (dbBuffer) {
                        forwardPayload = dbBuffer;
                        logger.debug(`[TRN_SYN_DSCD_A] Using DB retrieved data (already has length header) for forwarding`, logLabel);
                    }
                }

                if (clientIp) {
                    const cleanIp = clientIp.replace(/[\[\]]/g, '');
                    const normalizedIp = normalizeRemoteAddress(cleanIp);
                    const postUrl = `http://${normalizedIp}:11304/HTTPIN`;
                    
                    const postData = Buffer.isBuffer(forwardPayload) ? forwardPayload : iconv.encode(String(forwardPayload), 'euc-kr');

                    logger.debug(`[TRN_SYN_DSCD_A] Forwarding data to ${postUrl}, size: ${postData.length} bytes`, logLabel);

                    try {
                        const fetchResponse = await fetch(postUrl, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/octet-stream',
                                'Content-Length': Buffer.byteLength(postData),
                            },
                            body: postData,
                            // signal: AbortSignal.timeout(5000),  // Client 에서 연결을 끊기 전까지 무한대기
                        });

                        logger.debug(
                            `[TRN_SYN_DSCD_A] ACK forwarded to ${postUrl}, response status: ${fetchResponse.status}`,
                            logLabel
                        );

                        if (fetchResponse.headers.get('content-length')) {
                            const responseBody = await fetchResponse.text();
                            logger.debug(
                                `[TRN_SYN_DSCD_A] Forward response body length: ${responseBody.length} bytes`,
                                logLabel
                            );
                        }
                    } catch (fetchErr) {
                        logger.error(
                            `[TRN_SYN_DSCD_A_ERR] Failed to forward ACK to ${postUrl}: ${fetchErr.message}`,
                            logLabel
                        );
                    }
                } else {
                    logger.warn(`[TRN_SYN_DSCD_A_WARN] Client IP is empty, skipping forward`, logLabel);
                }
            } catch (dbErr) {
                logger.error(`[TRN_SYN_DSCD_A_DB_ERR] DB query failed: ${dbErr.message}`, logLabel);
            }

            return;
        // case 2: trn_syn_dscd === 'X' (ACK만 전송, DB 조회 없음) => 수행되지 않게 수정
        } else if (p_trn_syn_dscd === 'adfasdfasdfasdfasdfasdfasdf') {        
            logger.debug(`[TRN_SYN_DSCD_X] ACK generation requested`, logLabel);

            const ackResponse = await search_data_a(bodyLogStr);

            if (!ackResponse) {
                logger.error(`[TRN_SYN_DSCD_X_ERR] Failed to generate ACK response`, logLabel);
                if (!res.headersSent) {
                    return res.status(500).json({ message: 'ACK generation failed' });
                }
                return;
            }

            if (!res.headersSent) {
                res.set('Content-Type', 'application/octet-stream');
                res.status(200).send(ackResponse);
            }

            logger.debug(`[TRN_SYN_DSCD_X] ACK sent as HTTP response`, logLabel);
            return;
        // case 3: Default (DB 데이터 조회 후 클라이언트에게 전송)
        } else {
            logger.debug(
                `[TRN_SYN_DSCD_DEFAULT] Default data query requested (trn_syn_dscd: ${p_trn_syn_dscd})`,
                logLabel
            );

            // DB에서 데이터 조회
            const rdataStr = await getProcessedRData(p_org_glbl_id, p_glbl_id_prg_srno, p_intf_id, p_tlm_req_dtm);

            if (!rdataStr) {
                logger.warn(`[NO_DATA] No data found for the given keys`, logLabel);
                if (!res.headersSent) {
                    return res.status(404).json({ message: 'Rdata no data ERROR', code: 'NO_DATA' });
                }
                return;
            }

            try {
                logger.debug(`[RESP_BODY_LOG] Response data length: ${rdataStr.length} bytes`, logLabel);

                // DB 데이터를 Buffer로 인코딩
                let responseBuffer;
                if (typeof rdataStr === 'string') {
                    responseBuffer = iconv.encode(rdataStr, 'euc-kr');
                } else if (Buffer.isBuffer(rdataStr)) {
                    responseBuffer = rdataStr;
                }

                if (responseBuffer) {
                    // DB 데이터는 이미 길이 헤더를 포함하고 있으므로 그대로 사용
                    const responseData = responseBuffer;

                    if (responseData.length > 1024 * 1024) {
                        logger.warn(
                            `[RESP_BODY_LOG] Large response data (${responseData.length} bytes) sent`,
                            logLabel
                        );
                    }

                    // JSON 여부 확인
                    const trimmedData = rdataStr.trim();
                    if ((trimmedData.startsWith('{') || trimmedData.startsWith('['))) {
                        try {
                            const parsed = JSON.parse(rdataStr);
                            if (!res.headersSent) {
                                res.json(parsed);
                            }
                        } catch (jsonParseErr) {
                            if (!res.headersSent) {
                                res.set('Content-Type', 'application/octet-stream');
                                res.send(responseData);
                            }
                        }
                    } else {
                        logger.debug(`[RESP_BODY_LOG] Plain text response sent`, logLabel);
                        if (!res.headersSent) {
                            res.set('Content-Type', 'application/octet-stream');
                            res.send(responseData);
                        }
                    }
                }
            } catch (parseErr) {
                logger.debug(`[RESP_BODY_LOG] Plain text response sent due to parse error: ${parseErr.message}`, logLabel);
                if (!res.headersSent) {
                    res.set('Content-Type', 'application/octet-stream');
                    res.send(iconv.encode(rdataStr, 'euc-kr'));
                }
            }
        }
    } catch (err) {
        logger.error(`[QUERY_ERROR] ${err.message}`, logLabel);
        logger.error(`[QUERY_ERROR_STACK] ${err.stack}`, logLabel);
        next(err);
    }
}

app.get('/', (req, res) => {
    logger.debug(`Health check: ${req.method} ${req.url}`, logLabel);
    res.status(200).send('Hello BLO dummy');
});

app.use(async (req, res, next) => {
    if (req.method === 'POST') {
        try {
            await handleDataRequest(req, res, next);
        } catch (err) {
            next(err);
        }
    } else {
        next();
    }
});

function notFound(req, res, next) {
    const error = new Error(`- Not Found - ${req.originalUrl}`);
    error.status = 404;
    next(error);
}

function errorHandler(err, req, res, next) {
    logger.error(`[ERROR_HANDLER] ${err.message}`, logLabel);
    const statusCode = err.status || err.statusCode || 500;

    if (!res.headersSent) {
        res.status(statusCode).json({
            message: err.message,
            stack: process.env.NODE_ENV === 'production' ? 'ERR' : err.stack,
        });
    }
}

app.use(notFound);
app.use(errorHandler);

app.listen(port, '0.0.0.0', () => {
    logger.debug(`Server is running on http://0.0.0.0:${port}`, logLabel);

    if (svrno > 0) {
        update_status(svrno).catch((err) => {
            logger.error(`[STATUS_UPDATE_ERR] Failed to update status: ${err.message}`, logLabel);
        });
    }
});

async function update_status(svrno) {
    try {
        const row = await tmocksvrDao.statusUpd(svrno, 2, process.pid);
        if (row && row[0] && row[0].svrnm) {
            svrnm = row[0].svrnm;
            logger.debug(`${svrnm} 서버 start (Port:${port}, PID:${process.pid})`, logLabel);
        } else {
            logger.debug(`Server start (Port:${port}, PID:${process.pid})`, logLabel);
        }
    } catch (error) {
        logger.error(`[STATUS_UPDATE_ERR] ${error.message}`, logLabel);
    }
}

async function endfunc() {
    logger.debug(`[SHUTDOWN] Server shutting down gracefully...`, logLabel);

    if (svrno > 0) {
        try {
            await tmocksvrDao.statusUpd(svrno, 0);
            logger.debug(`${svrnm} 서버 종료 (Status Update Success)`, logLabel);
        } catch (error) {
            logger.error(`[SHUTDOWN_ERR] Failed to update status: ${error.message}`, logLabel);
        }
    } else {
        logger.debug(`Port:${port} 서버 종료`, logLabel);
    }

    process.exit(0);
}

process.on('SIGINT', endfunc);
process.on('SIGTERM', endfunc);
process.on('uncaughtException', (err) => {
    logger.error(`[FATAL_ERROR] Uncaught Exception: ${err.message}`, logLabel);
    logger.error(`[FATAL_ERROR_STACK] ${err.stack}`, logLabel);
    process.exit(1);
});

export default app;


