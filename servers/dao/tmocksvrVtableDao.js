import aqtdb from '../db/dbconn.js';
import logger from '../lib/aqtLogger.js';
import {
  GLBL_ID_PATHS, LOWER_BOUND_PATHS, CUSCI_NO_PATHS,
  INTL_CUSCI_PATHS, MBH_IDF_PATHS, CI_NO_PATHS,
  TXN_ID_PATHS, ACCESS_ID_PATHS, TPY_ITM_PATHS,
  H_AUTH_TOKEN_PATHS, USER_CI_PATHS, ENC_CIS, CA_AUTH_NOS,
  SIGNED_CAS, INTL_ENCDATA_PATHS, INIT_CADNO_PATH, INIT_AFLCAPVNO, INIT_HMAC, INIT_EMPTY, INIT_EXT_TRANSACTION_ID, INIT_NORES, INIT_JSONS
  , INIT_CLIENT_SECRET, GLBL_ID_PATH_VARIABLE, INIT_CBSOR0000055, INIT_DCPOR0000005, INIT_UBSOR0000077
} from '../mocksvr/kftc/pathConstants.js';
const logLabel = { label: 'FEP DB' };

const tmocksvrVtableDao = {
  searchFepResult: async (req) => {
    const params = getParams(req);


    if (req.method == "POST") {
      logger.info('req.path:' + req.path, logLabel);
      logger.info('GLBL_ID_PATHS.includes(req.path):' + GLBL_ID_PATHS.includes(req.path), logLabel);

      const body = (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) ? req.body : JSON.parse(req.body?.toString?.() || req.body);
      let com_col = "";
      if (GLBL_ID_PATHS.includes(req.path)) {
        //let sql = `SELECT CONVERT(rdata USING utf8mb4) rdata FROM aqtdb.tloaddata where uri = '${req.path}' and glbl_id = '${body.STD_Message.SH_HEDR.GLBL_ID}'  limit 1`;
        //logger.info("executed sql : " + sql, logLabel);
        //return await aqtdb.query(sql);
        return await aqtdb.query("SELECT rdata FROM aqtdb.tloaddata where glbl_id = ?  and uri = ? limit 1", [body.STD_Message.SH_HEDR.GLBL_ID, req.path]);
      } else if (GLBL_ID_PATH_VARIABLE.some(pattern => pattern.test(req.path))) {
        //let sql = `SELECT CONVERT(rdata USING utf8mb4) rdata FROM aqtdb.tloaddata where uri = '${req.path}' and glbl_id = '${body.STD_Message.SH_HEDR.GLBL_ID}'  limit 1`;
        //logger.info("executed sql : " + sql, logLabel);
        //return await aqtdb.query(sql);
        return await aqtdb.query("SELECT rdata FROM aqtdb.tloaddata where glbl_id = ?  and uri = ? limit 1", [body.STD_Message.SH_HEDR.GLBL_ID, req.path]);
      }
      else {
        if (LOWER_BOUND_PATHS.includes(req.path)) {
          com_col = req.body.lower_bound;
        } else if (INTL_CUSCI_PATHS.includes(req.path)) {
          com_col = body.cusCiNo;
        } else if (CUSCI_NO_PATHS.includes(req.path)) {
          com_col = body.CUS_CI_NO;
        } else if (MBH_IDF_PATHS.includes(req.path)) {
          com_col = body.mbhIdfRefno;
        } else if (CI_NO_PATHS.includes(req.path)) {
          com_col = body.ciNo;
        } else if (TXN_ID_PATHS.includes(req.path)) {
          com_col = body.transaction_id;
        } else if (ACCESS_ID_PATHS.includes(req.path)) {
          com_col = body.access_id;
        } else if (TPY_ITM_PATHS.includes(req.path)) {
          com_col = body.tpyItm;
        } else if (H_AUTH_TOKEN_PATHS.includes(req.path)) {
          com_col = body.hAuthToken;
        } else if (USER_CI_PATHS.includes(req.path)) {
          com_col = body.userCi;
        } else if (ENC_CIS.includes(req.path)) {
          com_col = body.encCI;
        } else if (CA_AUTH_NOS.includes(req.path)) {
          com_col = body.caAuthNo;
        }
        else if (SIGNED_CAS.includes(req.path)) {
          com_col = body.signedCa;
        } else if (INTL_ENCDATA_PATHS.includes(req.path)) {
          com_col = body.encData;
        }
        else if (INIT_CADNO_PATH.includes(req.path)) {
          com_col = body.cadNo;
        }
        else if (INIT_CADNO_PATH.includes(req.path)) {
          com_col = body.cadNo;
        } else if (INIT_AFLCAPVNO.includes(req.path)) {
          com_col = body.aflcApvNo;
        } else if (INIT_HMAC.includes(req.path)) {
          com_col = body.hmac;
        } else if (INIT_EMPTY.includes(req.path)) {
          com_col = "{}";
        } else if (INIT_EXT_TRANSACTION_ID.includes(req.path)) {
          com_col = body.ext_transaction_id;
        } else if (INIT_NORES.includes(req.path)) {
          com_col = body.noRes;
        } else if (INIT_JSONS.includes(req.path)) {
          com_col = JSON.stringify(params);
        } else if (INIT_CLIENT_SECRET.includes(req.path)) {
          com_col = objectToQueryString(params);
        } else if (INIT_CBSOR0000055.some(pattern => pattern.test(req.path))) {
          com_col = body.STNT_IDF_NO;
        } else if (INIT_DCPOR0000005.some(pattern => pattern.test(req.path))) {
          com_col = body.dataBody.reqTxId;
        } else if (INIT_UBSOR0000077.some(pattern => pattern.test(req.path))) {
          com_col = body.affcPdcd;
        }

        let sql = `select CONVERT(rdata USING utf8mb4) as rdata from(
                       select a.* from aqtvdb.tsvrdata a  where a.com_col = '${com_col}' ) a
                       join aqtdb.tloaddata b on a.pkey = b.pkey
                       where b.uri = '${req.path}'  limit 1`;
        logger.info("executed sql : " + sql, logLabel);
        return await aqtdb.query(sql);
      }
    } else if (req.method == "GET") {
      if (req.path == "/POPBILL_TEST/Point") {
        let p = req.originalUrl.split('?')[1] || '';
        let auth = req.headers.authorization;
        //let sql = `SELECT CONVERT(rdata USING utf8mb4) rdata FROM aqtdb.tloaddata where uri = '${req.path}' and headers like concat ('%', '${auth}', '%')  limit 1`;
        //logger.info("executed sql : " + sql, logLabel);
        //return await aqtdb.query(sql);
        return await aqtdb.query("SELECT rdata  FROM aqtdb.tloaddata where uri = ? and headers like concat ('%', ?, '%')  limit 1 = ?  ", [req.path, auth]);
      } else {
        let p = req.originalUrl.split('?')[1] || '';
        logger.info("param : " + p + " uri:" + req.path, logLabel);
        return await aqtdb.query("SELECT rdata  FROM aqtdb.tloaddata where uri = ? and params = ?  limit 1", [req.path, req.originalUrl.split('?')[1] || '']);
      }

    }
  },


  searchTcpResult: async (key) => {
    // let glbl_id = key.substr(13, 32);
    //let glbl_id = key.substr(5, 32);
    let glbl_id = key.substr(37, 32);
    //let seqno = key.substr(77, 4);
    let seqno = key.substr(69, 4);
    seqno = Number(seqno);
    // const sql = `SELECT rdata FROM aqtdb.tloaddata where glbl_id = '${glbl_id}'  and seqno = ${seqno} limit 1`;

    //logger.info("executed sql : " + sql, logLabel);
    //return await aqtdb.query(sql);
    logger.info("glbl_id : " + glbl_id, logLabel);
    logger.info("seqno : " + seqno, logLabel);
    return await aqtdb.query("SELECT rdata FROM aqtdb.tloaddata where glbl_id = ?  and seqno = ? limit 1", [glbl_id, seqno]);
  },

  searchTcpResultBACK: async (key) => {
    let value = key.substr(194, 8);
    logger.info(`value: ${value}`, logLabel);
    return await aqtdb.query("SELECT rdata FROM aqtvdb.tvsvrdata WHERE tlm_chs_no = ?  limit 1", [value]);

  },
}

/**
* JSON 객체를 쿼리 문자열로 변환합니다.
* @param {Object} obj - 변환할 객체
* @param {boolean} [includeEmpty=true] - 빈 값 포함 여부
* @returns {string} 쿼리 문자열
*/
function objectToQueryString(obj, includeEmpty = true) {
  if (obj === null || typeof obj !== 'object') {
    return '';
  }

  const parts = [];

  for (const [key, value] of Object.entries(obj)) {
    if (value === null || value === undefined) {
      if (includeEmpty) {
        parts.push(encodeURIComponent(key) + '=');
      }
      continue;
    }

    if (Array.isArray(value)) {
      // 배열인 경우: key[]=value1&key[]=value2 형식
      value.forEach((item, index) => {
        if (item === null || item === undefined) {
          if (includeEmpty) {
            parts.push(`${encodeURIComponent(key)}[${index}]=`);
          }
        } else if (typeof item === 'object' && item !== null) {
          // 중첩 객체 처리
          const nestedStr = objectToQueryString({ [`${key}[${index}]`]: item }, includeEmpty);
          if (nestedStr) {
            parts.push(nestedStr);
          }
        } else {
          parts.push(
            `${encodeURIComponent(key)}[${index}]=${encodeURIComponent(item)}`
          );
        }
      });
    } else if (typeof value === 'object') {
      // 중첩 객체 처리
      const nestedStr = objectToQueryString({ [key]: value }, includeEmpty);
      if (nestedStr) {
        parts.push(nestedStr);
      }
    } else {
      parts.push(
        `${encodeURIComponent(key)}=${encodeURIComponent(value)}`
      );
    }
  }

  return parts.join('&');
}
function getParams(req) {

  const rawQuery = req.originalUrl.split('?')[1] || '';
  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : req.body;
  const params = rawQuery || rawBody;
  logger.info("request info:" + JSON.stringify({
    method: req.method,
    query: rawQuery,
    body: rawBody,
    headers: req.headers,
    params: params,
    path: req.path
  }), logLabel);


  return params;
}

export default tmocksvrVtableDao;




