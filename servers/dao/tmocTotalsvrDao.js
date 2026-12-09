import aqtdb from '../db/dbconn.js';
import logger from '../lib/aqtLogger.js';
const logLabel = { label: 'FEP 통합뱅킹 DB' };

const tmocTotalsvrDao = {

  //통합FEP http 요청
  searchFepResult: async (req) => {
    const params = getParams(req);

    if (req.method == "POST") {
      const body = (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) ? req.body : JSON.parse(req.body?.toString?.() || req.body);
      /*
        htttp curl 테스트 항목
        select uri -- JSON_KEYS(convert(sdata using euckr))
            ,count(tcode) as cnt
            ,method
           -- ,headers
           -- ,intf_id
            ,convert(concat(if(`method` = "GET", concat('curl ', ' \'http://10.232.218.62:9988',uri, '?',params, '\''), concat('curl -X POST', ' http://10.232.218.62:9988',uri,' -H "Content-Type: application/json"   -d \'',sdata ,' \' '))) using euckr) curl
            ,convert(max(sdata) using euckr) sdata 
            ,convert(max(rdata) using euckr) rdata
            ,uri
            ,params
            from tloaddata
            where tcode like 'R%' 
            -- and method = "POST"
            and proto = 1
                group by uri,method
            order by sdata ;
      */


      const jsonData = JSON.stringify(body);

      const selectSql = `
        WITH input_data AS (SELECT ? AS jdata)
        SELECT CONVERT(rdata USING euckr) AS rdata
        FROM TLOADDATA t, input_data
        WHERE t.TCODE LIKE 'RTN%'
          AND (
            (JSON_CONTAINS_PATH(jdata, 'one', '$.cusCiNo') AND JSON_VALUE(t.sdata, '$.cusCiNo') = JSON_VALUE(jdata, '$.cusCiNo'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.hAuthToken') AND JSON_VALUE(t.sdata, '$.hAuthToken') = JSON_VALUE(jdata, '$.hAuthToken'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.lower_bound') AND JSON_VALUE(t.sdata, '$.lower_bound') = JSON_VALUE(jdata, '$.lower_bound'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.CUS_CI_NO') AND JSON_VALUE(t.sdata, '$.CUS_CI_NO') = JSON_VALUE(jdata, '$.CUS_CI_NO'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.mbhIdfRefno') AND JSON_VALUE(t.sdata, '$.mbhIdfRefno') = JSON_VALUE(jdata, '$.mbhIdfRefno'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.ciNo') AND JSON_VALUE(t.sdata, '$.ciNo') = JSON_VALUE(jdata, '$.ciNo'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.transaction_id') AND JSON_VALUE(t.sdata, '$.transaction_id') = JSON_VALUE(jdata, '$.transaction_id'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.access_id') AND JSON_VALUE(t.sdata, '$.access_id') = JSON_VALUE(jdata, '$.access_id'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.tpyItm') AND JSON_VALUE(t.sdata, '$.tpyItm') = JSON_VALUE(jdata, '$.tpyItm'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.userCi') AND JSON_VALUE(t.sdata, '$.userCi') = JSON_VALUE(jdata, '$.userCi'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.encCI') AND JSON_VALUE(t.sdata, '$.encCI') = JSON_VALUE(jdata, '$.encCI'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.caAuthNo') AND JSON_VALUE(t.sdata, '$.caAuthNo') = JSON_VALUE(jdata, '$.caAuthNo'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.signedCa') AND JSON_VALUE(t.sdata, '$.signedCa') = JSON_VALUE(jdata, '$.signedCa'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.encData') AND JSON_VALUE(t.sdata, '$.encData') = JSON_VALUE(jdata, '$.encData'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.cadNo') AND JSON_VALUE(t.sdata, '$.cadNo') = JSON_VALUE(jdata, '$.cadNo'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.aflcApvNo') AND JSON_VALUE(t.sdata, '$.aflcApvNo') = JSON_VALUE(jdata, '$.aflcApvNo'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.hmac') AND JSON_VALUE(t.sdata, '$.hmac') = JSON_VALUE(jdata, '$.hmac'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.ext_transaction_id') AND JSON_VALUE(t.sdata, '$.ext_transaction_id') = JSON_VALUE(jdata, '$.ext_transaction_id'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.noRes') AND JSON_VALUE(t.sdata, '$.noRes') = JSON_VALUE(jdata, '$.noRes'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.STNT_IDF_NO') AND JSON_VALUE(t.sdata, '$.STNT_IDF_NO') = JSON_VALUE(jdata, '$.STNT_IDF_NO'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.dataBody.reqTxId') AND JSON_VALUE(t.sdata, '$.dataBody.reqTxId') = JSON_VALUE(jdata, '$.dataBody.reqTxId'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.affcPdcd') AND JSON_VALUE(t.sdata, '$.affcPdcd') = JSON_VALUE(jdata, '$.affcPdcd'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.opnFltOrgCd') AND JSON_VALUE(t.sdata, '$.opnFltOrgCd') = JSON_VALUE(jdata, '$.opnFltOrgCd'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.CI') AND JSON_VALUE(t.sdata, '$.CI') = JSON_VALUE(jdata, '$.CI'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.client_id') AND JSON_VALUE(t.sdata, '$.client_id') = JSON_VALUE(jdata, '$.client_id'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.TR_SEQ') AND JSON_VALUE(t.sdata, '$.TR_SEQ') = JSON_VALUE(jdata, '$.TR_SEQ'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.txTknInf') AND JSON_VALUE(t.sdata, '$.txTknInf') = JSON_VALUE(jdata, '$.txTknInf'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.AFFC_PDCD') AND JSON_VALUE(t.sdata, '$.AFFC_PDCD') = JSON_VALUE(jdata, '$.AFFC_PDCD'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.Common.Auth_key') AND JSON_VALUE(t.sdata, '$.Common.Auth_key') = JSON_VALUE(jdata, '$.Common.Auth_key') AND JSON_CONTAINS_PATH(jdata, 'one', '$.Common.Tr_seq') AND JSON_VALUE(t.sdata, '$.Common.Tr_seq') = JSON_VALUE(jdata, '$.Common.Tr_seq'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.sign_tx_id') AND JSON_VALUE(t.sdata, '$.sign_tx_id') = JSON_VALUE(jdata, '$.sign_tx_id') AND JSON_CONTAINS_PATH(jdata, 'one', '$.cert_tx_id') AND JSON_VALUE(t.sdata, '$.cert_tx_id') = JSON_VALUE(jdata, '$.cert_tx_id'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.NORMAL_USED_COUNT_ATTEMPT') AND JSON_VALUE(t.sdata, '$.NORMAL_USED_COUNT_ATTEMPT') = JSON_VALUE(jdata, '$.NORMAL_USED_COUNT_ATTEMPT'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.crtfTknInf') AND JSON_VALUE(t.sdata, '$.crtfTknInf') = JSON_VALUE(jdata, '$.crtfTknInf'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.CUMULATIVE_ISSUED_COUNT') AND JSON_VALUE(t.sdata, '$.CUMULATIVE_ISSUED_COUNT') = JSON_VALUE(jdata, '$.CUMULATIVE_ISSUED_COUNT'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.settleCost') AND JSON_VALUE(t.sdata, '$.settleCost') = JSON_VALUE(jdata, '$.settleCost') AND JSON_CONTAINS_PATH(jdata, 'one', '$.settlerEmail') AND JSON_VALUE(t.sdata, '$.settlerEmail') = JSON_VALUE(jdata, '$.settlerEmail'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.ContactEmail') AND JSON_VALUE(t.sdata, '$.ContactEmail') = JSON_VALUE(jdata, '$.ContactEmail'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.DATA_COUNT') AND JSON_VALUE(t.sdata, '$.DATA_COUNT') = JSON_VALUE(jdata, '$.DATA_COUNT') AND JSON_CONTAINS_PATH(jdata, 'one', '$.DATE') AND JSON_VALUE(t.sdata, '$.DATE') = JSON_VALUE(jdata, '$.DATE'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.header.tcMemberID') AND JSON_VALUE(t.sdata, '$.header.tcMemberID') = JSON_VALUE(jdata, '$.header.tcMemberID'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.header.memberID') AND JSON_VALUE(t.sdata, '$.header.memberID') = JSON_VALUE(jdata, '$.header.memberID'))
            OR (JSON_CONTAINS_PATH(jdata, 'one', '$.tran_id') AND JSON_VALUE(t.sdata, '$.tran_id') = JSON_VALUE(jdata, '$.tran_id') AND JSON_CONTAINS_PATH(jdata, 'one', '$.ci') AND JSON_VALUE(t.sdata, '$.ci') = JSON_VALUE(jdata, '$.ci'))
          )
          AND rlen > 0
          AND uri = ?
          AND rdata IS NOT NULL
        LIMIT 1
      `;
      logger.info("jsonData : " + jsonData, logLabel);
      logger.info("uri : " + req.path, logLabel);
      logger.info("executed sql : " + selectSql, logLabel);
      // 파라미터: [JSON 데이터, URI 경로]
      const result = await aqtdb.execute(selectSql, [jsonData, req.path]);
      console.log("=== DAO DEBUG ===", "rows:", result.length, "keys:", result[0] ? Object.keys(result[0]) : 'N/A', "row:", JSON.stringify(result[0]));
      return result;
    } else if (req.method == "GET") {
      if (req.path == "/POPBILL_TEST/Point") {
        let p = req.originalUrl.split('?')[1] || '';
        let auth = req.headers.authorization;
        let sql = `SELECT CONVERT(rdata USING euckr) rdata FROM aqtdb.tloaddata where uri = '${req.path}' and headers like concat ('%', '${auth}', '%')`;
        logger.info("params : " + p, logLabel);
        logger.info("uri : " + req.path, logLabel);
        logger.info("executed sql : " + sql, logLabel);
        return await aqtdb.query(sql);
      } else {
        logger.info("params : " + p, logLabel);
        logger.info("uri : " + req.path, logLabel);
        let p = req.originalUrl.split('?')[1] || '';
        logger.info("param : " + p + " uri:" + req.path, logLabel);
        return await aqtdb.query("SELECT CONVERT(rdata USING euckr) rdata FROM aqtdb.tloaddata where uri = ? and params = ? ", [req.path, req.originalUrl.split('?')[1] || '']);
      }

    }
  },

  // 통합 FEP TCP 요청
  searchTcpResult: async (key) => {
    let org_glbl_id = key.substr(5, 32);
    let glbl_id = key.substr(37, 32);
    let seqno = key.substr(69, 4);
    let trn_syn_dscd = key.substr(195, 1);
    seqno = Number(seqno);
    // logger.info("GLBL_ID : " + glbl_id, logLabel);
    // logger.info("SEQNO   : " + seqno, logLabel);
    // logger.info("TRN_SYN_DSCD   : " + trn_syn_dscd, logLabel);

    let sql = "SELECT rdata "
    sql += "  FROM aqtdb.tloaddata where glbl_id = ?  and seqno = ? limit 1";

    try {
      return await aqtdb.query(sql, [glbl_id, seqno]);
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




