import aqtdb from '../db/dbconn.js';
import logger from '../lib/aqtLogger.js';
import iconv from 'iconv-lite';

const logLabel = { label: 'FEP 금결원 DB' };

const tmockkftcsvrDao = {

  searchTcpResult: async (key) => {
    //logger.info('searchTcpResult start', logLabel);


    /*
    'CBSFR0003033',    0810    0800    NONE      전자금융공동망 통신망 관리 개시 재개시 취급
    'EXTFR0000314',    0710    0700    400000    전자금융공동망 거래집계 개설
    'EXTFR0002787',    0810    0800    NONE      전자금융공동망 통신망 관리 개시 재개시 개설
    'EXTFR0004000',    0710    0700    450000    한은금융망 연계이체 거래집계 개설
    'EXTFR0004001',    0710    0700    451000    한은금융망 연계이체 반대거래집계 개설
    'EXTFR0005066',    0710    0700    410000    물품대금 동행구매거래집계 개설
    'EXTFR0005067',    0710    0700    430000    물품대금 출금구매거래집계 개설
    'EXTFR0005068',    0710    0700    420000    물품대금 타행구매거래집계 개설
    'EXTFR0005070',    0710    0700    401000    재정자금 동행구매거래집계 개설
    'EXTFR0005071',    0710    0700    402000    재정자금 타행구매거래집계 개설 
     TLM_CHS_NO    String ( 8 )    전문추적번호
     TRN_OCC_DT    String ( 8 )    거래발생일자
     IST_CD    String ( 3 )    기관코드
    */

    //SPCLF_CD	전문종별코드
    const spclfCd = Number(key.substr(19, 4));
    let pkey = Number(key.substr(66, 13));
    let selectSql = "";
    if (spclfCd < 500) {
      pkey = key.substr(66, 13);
      //selectSql = `select INSERT(rdata, 67, 13, substr(?, 67, 13)) rdata from tloaddata where tcode like 'QTN%' and substr(sdata,67,13) = substr(?, 67, 13) and rlen > 10 limit 1`;
      selectSql = `select  rdata from tloaddata where tcode like 'QTN%' and substr(sdata,67,13) = substr(?, 67, 13) and rlen > 10 limit 1`;
    } else {
      //selectSql = `select INSERT(rdata, 67, 13, substr(?, 67, 13)) rdata from tloaddata where tcode like 'QTN%' and substr(sdata,80,20) = substr(?, 80, 20) and rlen > 10 limit 1`;
      selectSql = `select rdata from tloaddata where tcode like 'QTN%' and substr(sdata,50,20) = substr(?, 50, 20) and rlen > 10 limit 1`;
      pkey = key.substr(49, 20);
    }
    logger.info("spclfCd:" + spclfCd + ", pkey :" + pkey, logLabel);
    logger.info("executed sql : " + selectSql, logLabel);
    return await aqtdb.query(selectSql, [key, key]);
  },

  updateExtdata: async (rdata) => {
    try {
      let dedata = iconv.decode(rdata, 'euc-kr');
      //SPCLF_CD	전문종별코드
      let spclfCd = dedata.substr(19, 4);
      spclfCd = Number(spclfCd);
      let selCnt = "";
      logger.info("spclfCd: " + spclfCd, logLabel);
      if (spclfCd < 500) {
        logger.info("substr(?, 67, 13): ", logLabel);
        selCnt = await aqtdb.query(`select count(*) as cnt,pkey from ttcppacket where tcode like 'QSC%' and substr(sdata,67,13) = substr(?, 67, 13)   limit 1;`, [rdata]);
      } else {
        logger.info("substr(?, 50, 20): ", logLabel);
        selCnt = await aqtdb.query(`select count(*) as cnt,pkey from ttcppacket where tcode like 'QSC%' and substr(sdata,50,20) = substr(?, 50, 20)   limit 1;`, [rdata]);
      }
      logger.info("pkey: " + selCnt[0].pkey, logLabel);
      if (selCnt[0].cnt > 0) {
        const pkey = selCnt[0].pkey;
        await aqtdb.query(`update ttcppacket set rdata = ? , rtime = current_timestamp(6) where tcode like 'QSC%' and pkey = ? `, [rdata, pkey]);
      } else {
        logger.info("insert", logLabel);
        //await aqtdb.query(`insert into tasynrecv (org_glbl_id, intf_id, seqno, rdata) values ( ?, ?, ?, ? );commit;`, [rdata, rdata]);
        await aqtdb.query(`insert into tasynrecv (rdata) values ( ? );commit;`, [rdata]);
      }
    } catch (error) {
      console.log(error);
      throw error;
    }
  }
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
  /*logger.info("request info:" + JSON.stringify({
    method: req.method,
    query: rawQuery,
    body: rawBody,
    headers: req.headers,
    params: params,
    path: req.path
  }), logLabel);
  */

  return params;
}

export default tmockkftcsvrDao;




