import aqtdb from '../db/dbconn.js';
import logger from '../lib/aqtLogger.js';
const logLabel = { label: 'FEP DB' };

const tmocTotalsvrDao = {
  searchhttpglblFepResult: async (req) => {
    const params = getParams(req);
    const body = (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) ? req.body : JSON.parse(req.body?.toString?.() || req.body);
    logger.info('URI:' + req.path, logLabel);
    logger.info('ORG_GLBL_ID:' + body.STD_Message.SH_HEDR.ORG_GLBL_ID, logLabel);
    logger.info('GLBL_ID:' + body.STD_Message.SH_HEDR.GLBL_ID, logLabel);
    logger.info('GLBL_ID_PRG_SRNO:' + body.STD_Message.SH_HEDR.GLBL_ID_PRG_SRNO, logLabel);
    logger.info('INTF_ID:' + body.STD_Message.SH_HEDR.INTF_ID, logLabel);


    //return await aqtdb.query("SELECT rdata  FROM aqtdb.tloaddata where glbl_id = ?  and uri = ? limit 1", [body.STD_Message.SH_HEDR.GLBL_ID, req.path]);
    return await aqtdb.query("SELECT rdata  FROM aqtdb.tloaddata where org_glbl_id = ?  and uri = ? limit 1", [body.STD_Message.SH_HEDR.ORG_GLBL_ID, req.path]);
  },


  searchTcpResult: async (key) => {
    let org_glbl_id = key.substr(5, 32);
    let glbl_id = key.substr(37, 32);
    let seqno = key.substr(69, 4);
    let intf_id = key.substr(147, 12);
    let trn_syn_dscd = key.substr(195, 1);
    seqno = Number(seqno);
    logger.info("ORG_GLBL_ID : " + org_glbl_id, logLabel);
    logger.info("GLBL_ID : " + glbl_id, logLabel);
    logger.info("SEQNO   : " + seqno, logLabel);
    logger.info("INTF_ID   : " + intf_id, logLabel);
    logger.info("TRN_SYN_DSCD   : " + trn_syn_dscd, logLabel);

    let sql = "SELECT rdata "
    sql += "  FROM aqtdb.tloaddata where org_glbl_id = ?  and seqno = ? limit 1";

    try {
      return await aqtdb.query(sql, [org_glbl_id, seqno]);
    } catch (e) {
      logger.info(e, logLabel);

    }
  },
}
//227 + 17 + 223 + 1 + 225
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
  /*logger.info("request info:" + JSON.stringify({
    method: req.method,
    query: rawQuery,
    body: rawBody,
    headers: req.headers,
    params: params,
    path: req.path
  }), logLabel);*/


  return params;
}

export default tmocTotalsvrDao;




