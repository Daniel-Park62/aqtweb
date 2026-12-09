
import http from 'http';
import net from 'net';
import logger from '../lib/aqtLogger.js';

let lable = "common requestTcp";
const logLabel = { label: lable };
/**
* HTTP 요청
*/
function requestHttp(options, body = '') {

  return new Promise((resolve, reject) => {

    const req = http.request(options, (res) => {

      const chunks = [];

      res.on('data', chunk => {
        chunks.push(chunk);
      });

      res.on('end', () => {

        const response = Buffer.concat(chunks);

        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: response
        });
      });
    });

    req.on('error', err => {
      //reject(err);
      logger.error(err, lable);
    });

    if (body) {
      req.write(body);
    }

    req.end();
  });
}


/**
* TCP 요청
*/
function requestTcp(host, port, data) {
  try {
    return new Promise((resolve, reject) => {

      const socket = net.createConnection({
        host,
        port
      });

      const chunks = [];

      let timer = null;

      socket.on('connect', async () => {
        logger.debug("requestTcp connect", logLabel);
        logger.debug("requestTcp data:" + data, logLabel);
        let result = Buffer.alloc(0);
        result = Buffer.concat([result, data]);
        //socket.write(data);

        logger.debug("requestTcp data length:" + data.length, logLabel);
        logger.debug("requestTcp result length:" + result.length, logLabel);
        while (socket.write(result) === false) {
          await new Promise((resolve) => {
            socket.once('drain', resolve);
          });
        }
      });

      socket.on('data', chunk => {
        logger.debug("data 1", logLabel);
        chunks.push(chunk);

        logger.debug("requestTcp connect");
        clearTimeout(timer);
        timer = setTimeout(() => {
          socket.destroy();
        }, 20);

        logger.debug("data 2", logLabel);
      });

      socket.on('end', () => {

        logger.debug("end 1", logLabel);
        clearTimeout(timer);

        const response = Buffer.concat(chunks);

        resolve(response);

        logger.debug("end 2", logLabel);
      });

      socket.on('close', () => {

        logger.debug("close 1", logLabel);
        clearTimeout(timer);


        /*if (chunks.length > 0) {
          logger.debug("close 1-1", logLabel);
          resolve(Buffer.concat(chunks));
        } else {
          logger.debug("close 1-2", logLabel);
          reject(new Error('Connection closed without data'));
        }*/
        resolve("전송완료");
        logger.debug("close 2", logLabel);
      });

      socket.on('error', err => {

        logger.debug("error 1", logLabel);
        logger.error(err);
        clearTimeout(timer);
        // reject(err);
        logger.debug("error 2", logLabel);
      });

      socket.setTimeout(50, () => {
        socket.destroy();
      });
    });
  } catch (error) {
    logger.error(error);
  }
}
export { requestHttp, requestTcp };