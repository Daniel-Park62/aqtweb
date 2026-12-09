#!/usr/bin/env node

import net from 'net';
import logger from '../lib/aqtLogger.js';
import tmocksvrDao from '../dao/tmocksvrDao.js';

const port = process.argv[2] ?? 14001;   // 기본 포트 14001
const svrno = process.argv[3] ?? 0;      // 서버 번호 (0이면 로깅 저장 안함)
const HLEN = 8;                          // 헤더 길이: 8바이트
const MIN_MSG_SIZE = 204;                // 최소 메시지 크기 (필드 오프셋 204바이트 기준)
const TIMESTAMP_OFFSET_IN_DATA = 235;    // 데이터 본문 내 타임스탬프 오프셋
const TIMESTAMP_LEN = 17;                // 타임스탬프 길이 (YYYYMMDDHHmmssSSS = 17자)
const MIN_BUFFER_FOR_TIMESTAMP = TIMESTAMP_OFFSET_IN_DATA + TIMESTAMP_LEN; // 252바이트
let svrnm = `Port:${port} `;             // 서버 이름 변수 (DB에서 업데이트 가능)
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
        logger.info(`Server listening on Port:${port}`, logLabel);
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

            if (Number.isNaN(dlen)) {
                logger.error(`Invalid header length string: "${LENSTR}". Closing connection.`, logLabel);
                buf = Buffer.alloc(0);
                socket.destroy();
                isSocketDestroyed = true;
                return;
            }

            if (dlen < 0) {
                logger.error(`Invalid negative message length: ${dlen}. Closing connection.`, logLabel);
                buf = Buffer.alloc(0);
                socket.destroy();
                isSocketDestroyed = true;
                return;
            }

            const tlen = HLEN + dlen;
            // 전체 메시지 크기가 버퍼에 완전히 담기지 않았으면 데이터 도착 대기
            if (tlen > buf.length) {
                break;
            }

            // 최소 메시지 크기 검증
            if (tlen < MIN_MSG_SIZE) {
                logger.error(`Message too small: ${tlen} bytes (minimum: ${MIN_MSG_SIZE}). Closing connection.`, logLabel);
                buf = Buffer.alloc(0);
                socket.destroy();
                isSocketDestroyed = true;
                return;
            }

            // 메시지 추출 및 버퍼에서 제거
            const messageData = buf.subarray(0, tlen);
            buf = buf.subarray(tlen);

            const TRN_SYN_DSCD_COMP = messageData.subarray(203, 204).toString().trim();
            let responseBuffer = null;

            try {
                logger.info(`TRN_SYN_DSCD_COMP:${TRN_SYN_DSCD_COMP}`, logLabel);            

                if (TRN_SYN_DSCD_COMP === 'X') {

                    const rdata_a = await search_data_a(messageData);
                    const respA = buildResponse(rdata_a);

                    // if (respA && respA.length > 0 && !isSocketDestroyed) {
                    if (respA && respA.length > 0) {
                      await sendResponse(socket, respA);
                    }

                  } else if (TRN_SYN_DSCD_COMP === 'A') {
                    // A 타입: 두 번의 응답 순차 전송
                    // 첫 번째: ACK 응답 전송
                    const remoteIp = socket.remoteAddress;  // 상대방 IP
                    const normalizedIp = normalizeRemoteAddress(remoteIp);
                    const remotePort = '11304';   // 상대방 Port

                    const rdata_a = await search_data_a(messageData);
                    const respA = buildResponse(rdata_a);
                
                    if (respA && respA.length > 0) {
                        // socket의 remote address 정보를 sendResponse에 전달
                        // socket이 끊어지면 이 정보를 사용하여 클라이언트로 재연결
                        await sendResponse(nsocke, respA);
                    }
                
                    // 두 번째: 실제 결과 데이터 전송
                    // sendResponse 내부에서 socket이 끊어졌는지 자동으로 감지하여
                    // 역할 전환(서버 -> 클라이언트) 후 재연결하여 전송
                    const rdata = await search_data(messageData);
                    logger.info(`rdata: ${rdata}`, logLabel);
                    const respX = buildResponse(rdata);
                
                    if (respX && respX.length > 0) {
                        const nsocket = await newSocket(normalizedIp, remotePort);
                        await sendResponse(nsocket, respX);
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
            logger.info('Connection closed due to error.', logLabel);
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
        responseBuffer = Buffer.allocUnsafe(rdata.length);
        rdata.copy(responseBuffer);

        if (rdata.length >= MIN_BUFFER_FOR_TIMESTAMP) {
            responseBuffer.write(getStrDate(), TIMESTAMP_OFFSET_IN_DATA, 'utf8');
        }
    } else if (rdata && typeof rdata === 'string' && rdata.length > 0) {
        const headerPart = rdata.substring(0, HLEN);
        const headerLen = parseInt(headerPart, 10);
        const hasValidHeader = !isNaN(headerLen) && headerLen > 0 && headerLen === rdata.length - HLEN;
        const dataContent = hasValidHeader ? rdata.substring(HLEN) : rdata;
        const dataBuffer = Buffer.from(dataContent);
        const lenHeader = String(dataBuffer.length).padStart(HLEN, '0');
        responseBuffer = Buffer.concat([Buffer.from(lenHeader), dataBuffer]);
        const timestampOffset = hasValidHeader
            ? TIMESTAMP_OFFSET_IN_DATA
            : TIMESTAMP_OFFSET_IN_DATA + HLEN;
        if (responseBuffer.length >= timestampOffset + TIMESTAMP_LEN) {
            responseBuffer.write(getStrDate(), timestampOffset, 'utf8');
        }
    } else {
        logger.warn('No response data found in DB for the given criteria.');
        const errorData = 'ERROR: No response data found';
        const errorHeader = String(errorData.length).padStart(HLEN, '0');
        responseBuffer = Buffer.from(errorHeader + errorData);
    }
    return responseBuffer;
}

function sendResponse(socket, data) {
  return new Promise((resolve, reject) => {
      // 1. 데이터 유효성 검사
      if (!data || data.length === 0) {
          logger.warn('Attempted to send empty response buffer.', logLabel);
          resolve();
          return;
      }

      // 기존 socket이 아직 살아있다면 그대로 전송
      if (!socket.destroyed && socket.writable) {
          const success = socket.write(data);
          logger.warn(`data1 : ${data}`,logLabel);

          if (!success) {
              // 전송 버퍼가 가득 찬 경우, drain 이벤트 발생까지 대기
              socket.once('drain', () => {
                  resolve();
              });
          } else {
              resolve();
          }
      } else {
          logger.warn('Socket is not writable and no remote address provided for reconnection.', logLabel);
          resolve();
      }
  });
}

async function update_status(svrno) {
    try {
        const row = await tmocksvrDao.statusUpd(svrno, 2, process.pid);
        if (row && row[0].svrnm) {
            svrnm = row[0].svrnm;
            logLabel = { label: `TCPSVR-${svrnm}` };
            logger.info(`${svrnm} 서버 port:${port} start`, logLabel);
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

        logger.info(
            `추출된 필드(search_data_a) - 데이터 총 길이 : ${dataContentLen}, ORG_GLBL_ID: ${ORG_GLBL_ID}, ` +
            `GLBL_ID: ${GLBL_ID}, GLBL_ID_PRG_SRNO: ${GLBL_ID_PRG_SRNO}, INTF_ID: ${INTF_ID}, TRN_SYN_DSCD: ${TRN_SYN_DSCD}`,
            logLabel
        );

        // 필수 최소 버퍼 크기 검증: 헤더(8) + 데이터1(466) + 구분자(1) + 데이터2(225) = 700바이트
        if (buf.length < dataStart + dataPart1Len + separatorLen + dataPart2Len) {
            logger.warn(
                `Buffer too small for ACK generation: ${buf.length} bytes (required: ${dataStart + dataPart1Len + separatorLen + dataPart2Len} bytes)`,
                logLabel
            );
            return null;
        }

        TRN_SYN_DSCD_ACK = buf.subarray(205, 222);
        logger.info(`TRN_SYN_DSCD_ACK(search_data_a) : ${TRN_SYN_DSCD_ACK}`,logLabel);

        const ackDataPart1 = buf.subarray(dataStart, dataStart + dataPart1Len);
        const ackSeparator = Buffer.from('K');
        const ackDataPart2 = buf.subarray(dataStart + dataPart1Len + separatorLen, dataStart + dataPart1Len + separatorLen + dataPart2Len);
        const ackTerminator = Buffer.from('@@');
        const ackDataContent = Buffer.concat([ackDataPart1, ackSeparator, ackDataPart2, ackTerminator]);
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

    logger.info(
        `추출된 필드(search_data) - ORG_GLBL_ID: ${ORG_GLBL_ID}, ` +
        `GLBL_ID: ${GLBL_ID}, GLBL_ID_PRG_SRNO: ${GLBL_ID_PRG_SRNO}, INTF_ID: ${INTF_ID}, TRN_SYN_DSCD: ${TRN_SYN_DSCD}`,
        logLabel
    );

    try {
        const row = await tmocksvrDao.rDataFind(ORG_GLBL_ID, GLBL_ID_PRG_SRNO);
        if (row && row.length > 0 && row[0].rdata) {
            let rdata = row[0].rdata;

            let rdataBuf = Buffer.isBuffer(rdata) ? rdata : Buffer.from(String(rdata));

            // 205 + 17 = 222바이트
            if (rdataBuf.length >= 222) {
                // const currentTimestamp = getStrDate(); // 17자 (YYYYMMDDHHmmssSSS)
                // const currentTimestamp = buf.subarray(205, 222).toString().trim();
                const currentTimestamp = TRN_SYN_DSCD_ACK.toString().trim();
                logger.info(`currentTimestamp(search_data) : ${currentTimestamp}`,logLabel);
                
                const newData = Buffer.alloc(rdataBuf.length);

                // 처음 205바이트 (인덱스 0 ~ 204) 복사
                rdataBuf.copy(newData, 0, 0, 205);
                // 206번째 위치 (인덱스 205)부터 17자리를 현재 날짜로 작성
                newData.write(currentTimestamp, 205, 'utf8');
                // 222번째 위치 (인덱스 222)부터 나머지 데이터 복사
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
    // IPv4 주소 또는 기존 IPv6 주소는 그대로 반환
    return remoteAddress;
}

async function endfunc() {
    logger.info(`${svrnm} 서버종료`, logLabel);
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

function newSocket(host, port) {
  return new Promise((resolve, reject) => {
    const client = net.createConnection({ host, port }, () => {
      resolve(client);
    });
    let nbuf = Buffer.alloc(0);
    client.once('data', (chunk) => {
        nbuf = Buffer.concat([nbuf,chunk]);
        if (nbuf.length > 700) client.end() ;
    });
    client.once('timeout', () => client.destroy() );
    // 에러 발생 시 Reject
    client.on('error', (err) => {
      reject(err);
    });
  });
}

// 종료 시그널 핸들러
process.on('SIGINT', endfunc);
process.on('SIGTERM', endfunc);

// 처리되지 않은 예외 처리
process.on('uncaughtException', (err) => {
    logger.error(`Uncaught exception: ${err.message}`, { label: 'TCPSVR-ERROR' });
    endfunc();
});

