#!/usr/bin/env node

import net from 'net';
import logger from '../lib/aqtLogger.js';
import tmocksvrDao from '../dao/tmocksvrDao.js';

const port = process.argv[2] ?? 12001;   // 기본 포트 12001
const svrno = process.argv[3] ?? 0;      // 서버 번호
const HLEN = 8;                          // 헤더 길이: 8바이트
const MIN_MSG_SIZE = 204;                // 최소 메시지 크기
const TIMESTAMP_OFFSET = 205;            // 수정: 타임스탬프 오프셋을 205로 통일 (search_data와 일치)
const TIMESTAMP_LEN = 17;                // 타임스탬프 길이

let svrnm = `Port:${port} `;
let logLabel = { label: `TCPSVR-${svrnm}` };

if (svrno) {
    const orgOut = process.stdout.write;
    const orgErr = process.stderr.write;

    process.stdout.write = function (chunk, encoding, callback) {
        try {
            tmocksvrDao.saveLogs(svrno, chunk.toString().trim());
        } catch (error) {
            logger.error(`saveLogs error: ${error.message}`, logLabel);
        }

        return orgOut.apply(process.stdout, arguments);
    };

    process.stderr.write = function (chunk, encoding, callback) {
        try {
            tmocksvrDao.saveLogs(svrno, chunk.toString().trim());
        } catch (error) {
            logger.error(`saveLogs error: ${error.message}`, logLabel);
        }
        return orgErr.apply(process.stderr, arguments);
    };
}

const server = new net.Server({ highWaterMark: 64 * 1024 });

server.listen(port, function () {
    if (svrno > 0) {
        update_status(svrno);
    } else {
        logger.debug(`Server listening on Port:${port}`, logLabel);
    }
});

server.on('connection', function (socket) {
    socket.setKeepAlive(true, 30000);
    socket.setTimeout(0);

    let buf = Buffer.alloc(0);
    const MAX_BUFFER_SIZE = 10 * 1024 * 1024; // 최대 버퍼 크기: 10MB
    let isSocketDestroyed = false; // 소켓 파괴 상태 추적

    socket.on('data', async (data) => {
        buf = Buffer.concat([buf, data]);

        if (buf.length > MAX_BUFFER_SIZE) {
            logger.error(`Buffer size exceeded maximum limit (${MAX_BUFFER_SIZE} bytes). Closing connection.`, logLabel);
            buf = Buffer.alloc(0);
            socket.destroy();
            isSocketDestroyed = true;
            return;
        }

        while (buf.length >= HLEN && !isSocketDestroyed) {
            const LENSTR = buf.subarray(0, HLEN).toString();
            const dlen = parseInt(LENSTR, 10);

            if (Number.isNaN(dlen) || dlen < 0) {
                logger.error(`Invalid header length string: "${LENSTR}". Closing connection.`, logLabel);
                buf = Buffer.alloc(0);
                socket.destroy();
                isSocketDestroyed = true;
                return;
            }

            const tlen = HLEN + dlen;

            // 전체 메시지 크기가 버퍼에 완전히 담기지 않았으면 데이터 도착 대기
            if (tlen > buf.length) {
                break; // 데이터가 아직 다 오지 않음
            }

            // 최소 메시지 크기 검증
            if (tlen < MIN_MSG_SIZE) {
                logger.error(`Message too small: ${tlen} bytes. Closing connection.`, logLabel);
                buf = Buffer.alloc(0);
                socket.destroy();
                isSocketDestroyed = true;
                return;
            }

            const messageData = buf.subarray(0, tlen);
            buf = buf.subarray(tlen);

            const TRN_SYN_DSCD_COMP = messageData.subarray(203, 204).toString().trim();
            let responseBuffer = null;

            try {
                logger.debug(`TRN_SYN_DSCD_COMP:${TRN_SYN_DSCD_COMP}`, logLabel);

                if (TRN_SYN_DSCD_COMP === 'adfasdfasdfasdfasdfasdfasdf') {
                    const rdata_a = await search_data_a(messageData);
                    const respA = buildResponse(rdata_a);

                    if (respA && respA.length > 0) {
                        await sendResponse(socket, respA);
                    }
                  } else if (TRN_SYN_DSCD_COMP === 'adfasdfasdfasdfasdfasdfasdf') {
                    // A 타입: 두 번의 응답 순차 전송
                    // 첫 번째: ACK 응답 전송
                    const rdata_a = await search_data_a(messageData);
                    const respA = buildResponse(rdata_a);

                    if (respA && respA.length > 0) {
                        await sendResponse(socket, respA);
                    }

                    // 두 번째: 실제 결과 데이터 전송
                    // 역할 전환(서버 -> 클라이언트) 후 재연결하여 전송
                    const remoteIp = socket.remoteAddress;  // 상대방 IP
                    const normalizedIp = normalizeRemoteAddress(remoteIp);
                    const remotePort = '11201';   // 상대방 Port

                    const rdata = await search_data(messageData);
                    const respX = buildResponse(rdata);
                    if (respX && respX.length > 0) {
                        await sendResponse_A(socket, respX, normalizedIp, remotePort);
                    }
                } else {
                    const rdata = await search_data(messageData);
                    responseBuffer = buildResponse(rdata);

                    if (responseBuffer && responseBuffer.length > 0) {
                        await sendResponse(socket, responseBuffer);
                    }
                }
            } catch (error) {
                logger.error(`Message processing error: ${error.message}`, logLabel);
                buf = Buffer.alloc(0);
                socket.destroy();
                isSocketDestroyed = true;
                return;
            }
        }
    });

    socket.on('end', function () {
        if (!isSocketDestroyed && buf.length === 0) {
            // socket.end();
        }
    });

    socket.on('close', function (hadError) {
        if (hadError) {
            logger.debug('Connection closed due to error.', logLabel);
        }

        isSocketDestroyed = true;
    });

    socket.on('error', function (err) {
        logger.error(`Socket error: ${err.message}`, logLabel);
        socket.destroy();
        isSocketDestroyed = true;
    });
});

function buildResponse(rdata) {
    let responseBuffer = null;

    if (rdata && Buffer.isBuffer(rdata) && rdata.length > 0) {
        // DB에서 Buffer로 온 경우: 그대로 복사
        responseBuffer = Buffer.allocUnsafe(rdata.length);
        rdata.copy(responseBuffer);

        // 타임스탬프 업데이트 (통일된 오프셋 205번 위치)
        if (responseBuffer.length >= TIMESTAMP_OFFSET + TIMESTAMP_LEN) {
            responseBuffer.write(getStrDate(), TIMESTAMP_OFFSET, 'utf8');
        }
    } else if (rdata && typeof rdata === 'string' && rdata.length > 0) {
        // DB에서 String으로 온 경우: Buffer로 변환 (헤더 추가 X)
        const dataBuffer = Buffer.from(rdata, 'binary'); // 또는 'utf8' 등 DB 저장 형식에 맞게 조정
        
        responseBuffer = Buffer.allocUnsafe(dataBuffer.length);
        dataBuffer.copy(responseBuffer);

        // 타임스탬프 업데이트
        if (responseBuffer.length >= TIMESTAMP_OFFSET + TIMESTAMP_LEN) {
            responseBuffer.write(getStrDate(), TIMESTAMP_OFFSET, 'utf8');
        }
    } else {
        // 데이터가 없는 경우 에러 메시지 생성 (새로운 헤더 필요)
        logger.warn('No response data found in DB for the given criteria.', logLabel);
        const errorData = 'ERROR: No response data found';
        const errorHeader = String(errorData.length).padStart(HLEN, '0');
        responseBuffer = Buffer.from(errorHeader + errorData);
    }

    return responseBuffer;
}

function sendResponse(socket, data) {
    return new Promise((resolve, reject) => {
        if (!data || data.length === 0) {
            logger.warn('Attempted to send empty response buffer.', logLabel);
            resolve();
            return;
        }

        const success = socket.write(data);
        logger.debug(`data1 : ${data}`, logLabel);

        if (!success) {
            socket.once('drain', () => {
                resolve();
            });
        } else {
            resolve();
        }
    });
}

function sendResponse_A(socket, data, remoteIp, remotePort) {
    return new Promise((resolve, reject) => {
        if (!data || data.length === 0) {
            logger.warn('Attempted to send empty response buffer.', logLabel);
            resolve();
            return;
        }

        logger.debug(
            `Socket destroyed. Role reversal: connecting as client to ${remoteIp}:${remotePort} to resend data.`,
            logLabel
        );

        const clientSocket = net.connect(remotePort, remoteIp, () => {
            logger.debug(`Client socket connected to ${remoteIp}:${remotePort}. Sending second result data.`, logLabel);
            
            const success = clientSocket.write(data);
            logger.debug(`data2 : ${data}`, logLabel);

            if (!success) {
                clientSocket.once('drain', () => {
                    logger.debug('drain Data sent successfully.', logLabel);
                    clientSocket.destroy();
                    resolve();
                });
            } else {
                logger.debug('Data sent successfully. Waiting for ACT response...', logLabel);
                
// Clinet 에서 끊기 전까지는 계속 연결상태를 유지시켜 달라고 해서 timeout 설정하지 않음 
                  // ACT 응답 대기 (10000 : 10초)
//                clientSocket.setTimeout(10000, () => {
//                    logger.warn('Timeout waiting for ACT response.', logLabel);
//                    clientSocket.destroy();
//                    resolve();
//                });

                clientSocket.on('data', (actData) => {
                    logger.debug(`ACT response received from ${remoteIp}:${remotePort}.`, logLabel);
                    clientSocket.destroy();
                    resolve();
                });
            }
        });

        clientSocket.on('error', (err) => {
            logger.error(`Failed to reconnect as client: ${err.message}`, logLabel);
            reject(err);
        });
        
        clientSocket.on('timeout', () => {
             logger.error(`Client socket connection timeout`, logLabel);
             clientSocket.destroy();
             reject(new Error(`Connection timeout`));
        });
    });
}

async function update_status(svrno) {
    try {
        const row = await tmocksvrDao.statusUpd(svrno, 2, process.pid);
        if (row && row[0].svrnm) {
            svrnm = row[0].svrnm;
            logLabel = { label: `TCPSVR-${svrnm}` };
            logger.debug(`${svrnm} 서버 port:${port} start`, logLabel);
        }
    } catch (error) {
        logger.error(error.message, logLabel);
    }
}

let TRN_SYN_DSCD_ACK = '';

async function search_data_a(buf) {
    const ORG_GLBL_ID = buf.subarray(13, 45).toString().trim();
    const GLBL_ID = buf.subarray(45, 77).toString().trim();
    const GLBL_ID_PRG_SRNO = parseInt(buf.subarray(77, 81).toString(), 10) || 0;
    const INTF_ID = buf.subarray(155, 167).toString().trim();
    const TRN_SYN_DSCD = buf.subarray(203, 204).toString().trim();

    try {
        const dataStart = 8;        // 수신 전문의 데이터 본문 시작 위치 (헤더 8바이트 뒤)
        const dataPart1Len = 466;   // 데이터 1부 길이 (원본 rdata의 9~474번 위치, 466바이트)
        const separatorLen = 1;     // 구분자 'K' 길이
        const dataPart2Len = 225;   // 데이터 2부 길이 (원본 rdata의 476~700번 위치, 225바이트)
        const terminatorLen = 2;    // 종결자 '@@' 길이
        // 데이터 총 길이: 466 + 1 + 225 + 2 = 694바이트
        const dataContentLen = dataPart1Len + separatorLen + dataPart2Len + terminatorLen;

        logger.debug(
            `추출된 필드(search_data_a) - 데이터 총 길이 : ${dataContentLen}, ORG_GLBL_ID: ${ORG_GLBL_ID}, ` +
            `GLBL_ID: ${GLBL_ID}, GLBL_ID_PRG_SRNO: ${GLBL_ID_PRG_SRNO}, INTF_ID: ${INTF_ID}, TRN_SYN_DSCD: ${TRN_SYN_DSCD}`,
            logLabel
        );

        // 필수 최소 버퍼 크기 검증: 헤더(8) + 데이터1(466) + 구분자(1) + 데이터2(225) = 700바이트
        if (buf.length < dataStart + dataPart1Len + separatorLen + dataPart2Len) {
            logger.warn(
                `Buffer too small for ACK generation: ${buf.length} bytes`,
                logLabel
            );
            return null;
        }

        TRN_SYN_DSCD_ACK = buf.subarray(205, 222);
        logger.debug(`TRN_SYN_DSCD_ACK(search_data_a) : ${TRN_SYN_DSCD_ACK}`, logLabel);

        const ackDataPart1 = buf.subarray(dataStart, dataStart + dataPart1Len);
        const ackSeparator = Buffer.from('K');
        const ackDataPart2 = buf.subarray(dataStart + dataPart1Len + separatorLen, dataStart + dataPart1Len + separatorLen + dataPart2Len);
        const ackTerminator = Buffer.from('@@');
        
        const ackDataContent = Buffer.concat([ackDataPart1, ackSeparator, ackDataPart2, ackTerminator]);
        
        // ACK 응답은 새로 만드는 것이므로 헤더를 붙임
        const ackHeader = String(ackDataContent.length).padStart(HLEN, '0');

        // [8바이트 길이 헤더] + [694바이트 데이터] = 702바이트
        const ackResponse = Buffer.concat([Buffer.from(ackHeader), ackDataContent]);

        return ackResponse;
    } catch (error) {
        logger.error(`ACK 응답 생성 에러: ${error.message}`, logLabel);
        return null;
    }
}

async function search_data(buf) {
    const ORG_GLBL_ID = buf.subarray(13, 45).toString().trim();
    const GLBL_ID = buf.subarray(45, 77).toString().trim();
    const GLBL_ID_PRG_SRNO = parseInt(buf.subarray(77, 81).toString(), 10) || 0;
    const INTF_ID = buf.subarray(155, 167).toString().trim();
    const TRN_SYN_DSCD = buf.subarray(203, 204).toString().trim();

    logger.error(
        `추출된 필드(search_data) - ORG_GLBL_ID: ${ORG_GLBL_ID}, ` +
        `GLBL_ID: ${GLBL_ID}, GLBL_ID_PRG_SRNO: ${GLBL_ID_PRG_SRNO}, INTF_ID: ${INTF_ID}, TRN_SYN_DSCD: ${TRN_SYN_DSCD}`,
        logLabel
    );

    try {
        const row = await tmocksvrDao.rDataFind(ORG_GLBL_ID, GLBL_ID_PRG_SRNO, INTF_ID);
        
        if (row && row.length > 0 && row[0].rdata) {
            let rdata = row[0].rdata;
            
            // DB 컬럼 타입에 따라 Buffer 또는 String으로 올 수 있음
            let rdataBuf = Buffer.isBuffer(rdata) ? rdata : Buffer.from(String(rdata), 'binary');

            // 타임스탬프 영역(205~222)이 유효한지 확인
            if (rdataBuf.length >= 222) {
                const currentTimestamp = TRN_SYN_DSCD_ACK.toString().trim();
                logger.debug(`currentTimestamp(search_data) : ${currentTimestamp}`, logLabel);

                // 새로운 버퍼 생성
                const newData = Buffer.alloc(rdataBuf.length);
                
                // 1. 헤더 및 데이터 앞부분 복사 (0 ~ 205)
                rdataBuf.copy(newData, 0, 0, TIMESTAMP_OFFSET);
                
                // 2. 타임스탬프 삽입 (205 ~ 222)
                newData.write(currentTimestamp, TIMESTAMP_OFFSET, 'utf8');
                
                // 3. 나머지 데이터 복사 (222 ~ 끝)
                rdataBuf.copy(newData, 222, 222);

                return newData;
            } else {
                logger.warn(`rdata length 오류: ${rdataBuf.length}`, logLabel);
                return rdataBuf;
            }
        } else {
            return null;
        }
    } catch (error) {
        logger.error(`rDataFind 에러: ${error.message}`, logLabel);

        return null;
    }
}

function normalizeRemoteAddress(remoteAddress) {
    // IPv4-mapped IPv6 주소인 경우 (::ffff:x.x.x.x 형식), 접두사 제거
    if (remoteAddress && remoteAddress.startsWith('::ffff:')) {
        return remoteAddress.substring(7); // "::ffff:" 의 길이는 7
    }

    return remoteAddress;
}

async function endfunc() {
    logger.debug(`${svrnm} 서버종료`, logLabel);
    if (svrno > 0) {
        try {
            await tmocksvrDao.statusUpd(svrno, 0);
        } catch (error) {
            logger.error(error.message, logLabel);
        }
    }

    server.close(() => {
        process.exit(0);
    });
}

function getStrDate() {
    const date = new Date();
    const pad = (num) => String(num).padStart(2, '0');
    const ms = String(date.getMilliseconds()).padStart(3, '0');

    return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}${ms}`;
}

process.on('SIGINT', endfunc);
process.on('SIGTERM', endfunc);

process.on('uncaughtException', (err) => {
    logger.error(`Uncaught exception: ${err.message}`, { label: 'TCPSVR-ERROR' });
    endfunc();
});

