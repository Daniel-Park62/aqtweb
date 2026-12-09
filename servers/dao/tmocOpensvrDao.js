import aqtdb from '../db/dbconn.js';
import logger from '../lib/aqtLogger.js';
const logLabel = { label: 'FEP 오픈뱅킹 DB' };

const tmocOpensvrDao = {

  //통합FEP http 요청
  searchOpenFepResult: async (req) => {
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
            ,convert(concat(if(`method` = "GET", concat('curl ', ' \'http://10.232.218.62:15002',uri, '?',params, '\''), concat('curl -X POST', ' http://10.232.218.62:15002',uri,' -H "Content-Type: application/json"   -d \'',sdata ,' \' '))) using euckr) curl
            ,convert(max(sdata) using euckr) sdata 
            ,convert(max(rdata) using euckr) rdata
            ,uri
            ,params
            from tloaddata
            where tcode like 'S%' 
            -- and method = "POST"
            and proto = 1
                group by uri,method
            order by sdata ;


            set @data = '{"bank_tran_id":"T991587790UK11087381","user_seq_no":"1100035850","scope":"fintechinfo","bank_code_std":"F36"}';


WITH input_data AS (SELECT @data AS jdata)
          SELECT CONVERT(sdata USING euckr) AS sdata
                ,CONVERT(rdata USING euckr) AS rdata
          FROM tloaddata t, input_data
          WHERE t.TCODE LIKE 'STN1%'
           and t.proto = 1
            AND rlen > 0
            and uri = '/v2.0/pays/info'
            and (case 
              when uri = '/oauth/2.0/token' then JSON_VALUE(t.sdata, '$.client_secret') = JSON_VALUE(jdata, '$.client_secret')
              when uri = '/v1/cld-auth/sub-auth' then JSON_VALUE(t.sdata, '$.phone') = JSON_VALUE(jdata, '$.phone') and JSON_VALUE(t.sdata, '$.birthday') = JSON_VALUE(jdata, '$.birthday') 
              when uri = '/v2.0/account/balance/acnt_num' then JSON_VALUE(t.sdata, '$.bank_tran_id') = JSON_VALUE(jdata, '$.bank_tran_id') and JSON_VALUE(t.sdata, '$.account_num') = JSON_VALUE(jdata, '$.account_num') 
              when uri = '/v2.0/account/cancel' then JSON_VALUE(t.sdata, '$.fintech_use_num') = JSON_VALUE(jdata, '$.fintech_use_num') and JSON_VALUE(t.sdata, '$.bank_tran_id') = JSON_VALUE(jdata, '$.bank_tran_id') 
        when uri = '/v2.0/account/corp/balance' then JSON_VALUE(t.sdata, '$.bank_tran_id') = JSON_VALUE(jdata, '$.bank_tran_id') and JSON_VALUE(t.sdata, '$.account_num') = JSON_VALUE(jdata, '$.account_num') 
              when uri = '/v2.0/account/corp/cancel' then JSON_VALUE(t.sdata, '$.bank_tran_id') = JSON_VALUE(jdata, '$.bank_tran_id') and JSON_VALUE(t.sdata, '$.user_seq_no') = JSON_VALUE(jdata, '$.user_seq_no') 
              when uri = '/v2.0/account/corp/balance' then JSON_VALUE(t.sdata, '$.bank_tran_id') = JSON_VALUE(jdata, '$.bank_tran_id') and JSON_VALUE(t.sdata, '$.account_num') = JSON_VALUE(jdata, '$.account_num') 
              when uri = '/v2.0/user/re_agmt' then JSON_VALUE(t.sdata, '$.fintech_use_num') = JSON_VALUE(jdata, '$.fintech_use_num') and JSON_VALUE(t.sdata, '$.bank_tran_id') = JSON_VALUE(jdata, '$.bank_tran_id') 
              when uri = '/v2.0/user/register_pay' then JSON_VALUE(t.sdata, '$.user_ci') = JSON_VALUE(jdata, '$.user_ci') and JSON_VALUE(t.sdata, '$.bank_tran_id') = JSON_VALUE(jdata, '$.bank_tran_id') 
              when uri = '/v2.0/user/register_card' then JSON_VALUE(t.sdata, '$.user_ci') = JSON_VALUE(jdata, '$.user_ci') and JSON_VALUE(t.sdata, '$.bank_tran_id') = JSON_VALUE(jdata, '$.bank_tran_id')
              when uri = '/v2.0/user/register' then JSON_VALUE(t.sdata, '$.user_ci') = JSON_VALUE(jdata, '$.user_ci') and JSON_VALUE(t.sdata, '$.bank_tran_id') = JSON_VALUE(jdata, '$.bank_tran_id')  
              when uri = '/v2.0/user/corp/close' then JSON_VALUE(t.sdata, '$.client_use_code') = JSON_VALUE(jdata, '$.client_use_code') and JSON_VALUE(t.sdata, '$.user_seq_no') = JSON_VALUE(jdata, '$.user_seq_no')  
              when uri = '/v2.0/user/close' then JSON_VALUE(t.sdata, '$.user_seq_no') = JSON_VALUE(jdata, '$.user_seq_no') and JSON_VALUE(t.sdata, '$.client_use_code') = JSON_VALUE(jdata, '$.client_use_code')   
              when uri = '/v2.0/transfer/withdraw/acnt_num' then JSON_VALUE(t.sdata, '$.user_seq_no') = JSON_VALUE(jdata, '$.user_seq_no') and JSON_VALUE(t.sdata, '$.bank_tran_id') = JSON_VALUE(jdata, '$.bank_tran_id') 
              when uri = '/v2.0/transfer/result' then JSON_VALUE(t.sdata ,'$.req_list[0].org_bank_tran_id')  = JSON_VALUE(jdata, '$.req_list[0].org_bank_tran_id') and JSON_VALUE(t.sdata, '$.req_list[0].org_tran_amt') = JSON_VALUE(jdata, '$.req_list[0].org_tran_amt') 
        when uri = '/v2.0/transfer/deposit/acnt_num' then JSON_VALUE(t.sdata ,'$.req_list[0].withdraw_bank_tran_id')  = JSON_VALUE(jdata, '$.req_list[0].withdraw_bank_tran_id') and JSON_VALUE(t.sdata, '$.req_list[0].bank_tran_id') = JSON_VALUE(jdata, '$.req_list[0].bank_tran_id') 
              when uri = '/v2.0/return/result' then JSON_VALUE(t.sdata, '$.claim_bank_tran_id') = JSON_VALUE(jdata, '$.claim_bank_tran_id')
              when uri = '/v2.0/return/claim' then JSON_VALUE(t.sdata, '$.bank_tran_id') = JSON_VALUE(jdata, '$.bank_tran_id')
              when uri = '/v2.0/pays/update' then JSON_VALUE(t.sdata, '$.bank_tran_id') = JSON_VALUE(jdata, '$.bank_tran_id')
              when uri = '/v2.0/pays/info' then JSON_VALUE(t.sdata, '$.bank_tran_id') = JSON_VALUE(jdata, '$.bank_tran_id')
              else false
                end)
            
      */


      const jsonData = JSON.stringify(body);

      const selectSql = `
          WITH input_data AS (SELECT ? AS jdata)
          SELECT CONVERT(sdata USING euckr) AS sdata
                ,CONVERT(rdata USING euckr) AS rdata
          FROM tloaddata t, input_data
          WHERE t.TCODE LIKE 'STN1%'
           and t.proto = 1
            AND rlen > 0
            and uri = ?
            and (case 
            	when uri    = '/v2.0/cards'
					or uri =  '/v2.0/cards/bills'
					or uri =  '/v2.0/cards/bills/detail'
					or uri =  '/v2.0/cards/issue_info'
					or uri =  '/v2.0/pays'
					or uri =  '/v2.0/pays/balances'
					or uri =  '/v2.0/pays/reload'
					or uri =  '/v2.0/pays/transactions'
					or uri =  '/v2.0/account/cancel'
					or uri =  '/v2.0/account/corp/balance'
					or uri =  '/v2.0/account/corp/cancel'
					or uri =  '/v2.0/account/corp/info'
					or uri =  '/v2.0/account/corp/transaction_list'
					or uri =  '/v2.0/account/corp/update'
					or uri =  '/v2.0/account/info'
					or uri =  '/v2.0/account/transaction_list/acnt_num'
					or uri =  '/v2.0/account/update'
					or uri =  '/v2.0/cards/cancel'
					or uri =  '/v2.0/cards/info'
					or uri =  '/v2.0/cards/update'
					or uri =  '/v2.0/inquiry/receive'
					or uri =  '/v2.0/inquiry/remit_list'
					or uri =  '/v2.0/pays/cancel'
					or uri =  '/v2.0/pays/info'
					or uri =  '/v2.0/pays/update'
					or uri =  '/v2.0/return/claim'
					or uri =  '/v2.0/transfer/deposit/acnt_num'
					or uri =  '/v2.0/transfer/withdraw/acnt_num'
					or uri =  '/v2.0/user/corp/register'
					or uri =  '/v2.0/user/register'
					or uri =  '/v2.0/user/register_card'
					or uri =  '/v2.0/user/register_pay'
					or uri =  '/v2.0/user/re_agmt' then JSON_VALUE(t.sdata, '$.bank_tran_id') = JSON_VALUE(jdata, '$.bank_tran_id')
					when uri = '/v2.0/transfer/result' then JSON_VALUE(t.sdata ,'$.req_list[0].org_bank_tran_id')  = JSON_VALUE(jdata, '$.req_list[0].org_bank_tran_id')
					when uri =  '/v2.0/return/result' then JSON_VALUE(t.sdata, '$.claim_bank_tran_id') = JSON_VALUE(jdata, '$.claim_bank_tran_id')
					when uri =  '/v2.0/user/close' or uri = '/v2.0/user/corp/close' then JSON_VALUE(t.sdata, '$.user_seq_no') = JSON_VALUE(jdata, '$.user_seq_no')
            	else false
                end) limit 1
        `;
      logger.info("jsonData : " + jsonData, logLabel);
      logger.info("uri : " + req.path, logLabel);
      logger.info("executed sql : " + selectSql, logLabel);
      // 파라미터: [JSON 데이터, URI 경로]
      const result = await aqtdb.execute(selectSql, [jsonData, req.path]);
      //console.log("=== DAO DEBUG ===", "rows:", result.length, "keys:", result[0] ? Object.keys(result[0]) : 'N/A', "row:", JSON.stringify(result[0]));
      return result;

    } else if (req.method == "GET") {
      if (
        req.path == "/v2.0/cards" ||
        req.path == "/v2.0/cards/bills" ||
        req.path == "/v2.0/cards/bills/detail" ||
        req.path == "/v2.0/cards/issue_info" ||
        req.path == "/v2.0/pays" ||
        req.path == "/v2.0/pays/balances" ||
        req.path == "/v2.0/pays/reload" ||
        req.path == "/v2.0/pays/transactions"
      ) {
        let p = params.bank_tran_id;
        let sql = `SELECT CONVERT(rdata USING euckr) rdata FROM aqtdb.tloaddata where uri = '${req.path}' and params like concat('%','${p}','%') AND rdata IS NOT NULL limit 1`;
        logger.info("params : " + p, logLabel);
        logger.info("uri : " + req.path, logLabel);
        logger.info("executed sql : " + sql, logLabel);
        const result = await aqtdb.query(sql);
        //console.log("=== DAO DEBUG ===", "rows:", result.length, "keys:", result[0] ? Object.keys(result[0]) : 'N/A', "row:", JSON.stringify(result[0]));
        return result;
      } else if (req.path == "/v2.0/user/me" || req.path == "/v2.0/user/corp/me" || req.path == "/v2.0/account/list" || req.path == "/v2.0/transfer/user_remain_amt") {
        // spr=T991587790
        let p = params.user_seq_no;
        let sql = `SELECT CONVERT(rdata USING euckr) rdata FROM aqtdb.tloaddata where uri = '${req.path}' and params like concat('%','${p}','%') AND rdata IS NOT NULL limit 1`;
        logger.info("params : " + p, logLabel);
        logger.info("uri : " + req.path, logLabel);
        logger.info("executed sql : " + sql, logLabel);
        const result = await aqtdb.query(sql);
        //console.log("=== DAO DEBUG ===", "rows:", result.length, "keys:", result[0] ? Object.keys(result[0]) : 'N/A', "row:", JSON.stringify(result[0]));
        return result;
      } else if (req.path == "/v2.0/bank/status") {
        // spr=T991587790
        let p = params.spr;
        let sql = `SELECT CONVERT(rdata USING euckr) rdata FROM aqtdb.tloaddata where uri = '${req.path}' and params like concat('%','${p}','%') AND rdata IS NOT NULL limit 1`;
        logger.info("params : " + p, logLabel);
        logger.info("uri : " + req.path, logLabel);
        logger.info("executed sql : " + sql, logLabel);
        const result = await aqtdb.query(sql);
        //console.log("=== DAO DEBUG ===", "rows:", result.length, "keys:", result[0] ? Object.keys(result[0]) : 'N/A', "row:", JSON.stringify(result[0]));
        return result;
      } else if (req.path == "/v2.0/bank/status") {
        // spr=T991587790
        let p = params.inquiry_date;
        let sql = `SELECT CONVERT(rdata USING euckr) rdata FROM aqtdb.tloaddata where uri = '${req.path}' and params like concat('%','${p}','%') AND rdata IS NOT NULL limit 1`;
        logger.info("params : " + p, logLabel);
        logger.info("uri : " + req.path, logLabel);
        logger.info("executed sql : " + sql, logLabel);
        const result = await aqtdb.query(sql);
        //console.log("=== DAO DEBUG ===", "rows:", result.length, "keys:", result[0] ? Object.keys(result[0]) : 'N/A', "row:", JSON.stringify(result[0]));
        return result;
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
  const result = {};

  // Query string 파싱
  const rawQuery = req.originalUrl.split('?')[1] || '';
  if (rawQuery) {
    const qp = new URLSearchParams(rawQuery);
    for (const [key, value] of qp.entries()) {
      result[key] = value;
    }
  }

  // Body 파싱
  if (req.body != null) {
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      Object.assign(result, req.body);
    } else {
      const str = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body);
      if (str) {
        try {
          const obj = JSON.parse(str);
          if (typeof obj === 'object' && obj !== null) {
            Object.assign(result, obj);
          }
        } catch {
          // JSON이 아니면 URLSearchParams로 파싱
          const qp = new URLSearchParams(str);
          for (const [key, value] of qp.entries()) {
            result[key] = value;
          }
        }
      }
    }
  }

  return result;
}

export default tmocOpensvrDao;




