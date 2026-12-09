import aqtdb from '../db/dbconn.js';
import path from 'path';

import mapper from 'mybatis-mapper';
mapper.createMapper(['servers/mappers/aqtdb.xml']);
const NSPACE = 'aqtdb';
aqtdb.query("SET collation_connection = 'utf8mb4_general_ci'");
aqtdb.query("SET NAMES 'utf8mb4' COLLATE 'utf8mb4_general_ci'");   

export default {
  tasksum: async () => {
    const sql = mapper.getStatement(NSPACE, 'tasksum_sel');
    return await aqtdb.query({dateStrings: true,sql:sql});
  },
  sumByService: async (parms) => {
    const sql = mapper.getStatement(NSPACE, 'vtr_SumByService', parms);
    return await aqtdb.query({dateStrings: true,sql:sql});
  },

  listVtrx: async (parms) => { 
    // const sql = mapper.getStatement(NSPACE, 'vtrxlist_sel',parms);
    let conds = 'where data_cnt != 0 ';
    if (parms.sio_id > '') conds += ` and tcode in (select tc_id from aqt_scenariotestcase_tb where sio_id = '${parms.sio_id}')`;
    if (parms.apps > '') conds += ` and appid rlike '${parms.apps}'`;
    const sql = `SELECT tcode, type, lvl, desc1, tdate, endDate, 
        tdir, tuser, thost, tport, encval, appid, svc_cnt, fsvc_cnt, 
        data_cnt, scnt, fcnt, spct, tot_svccnt 
    FROM vtrxlist  ${conds}  order by scnt desc, tdate desc`;
    return await aqtdb.query(sql);
  },
  summary: async () => {
    const result = {
        svccnt: 0, // 서비스 수
        rows: []
      } ;

    try {
      const sql = mapper.getStatement(NSPACE, 'tlevel_sel');
      result.rows = await aqtdb.query(sql) ;
      let row = await aqtdb.query('select count(1) as scnt from tservice') ;
      result.svccnt =  row[0].scnt || 0 ;
      return result ;
    } catch (e){
      throw e ;
    } ;
  },

  eraseTr: async (parms) => {
    const qstr = mapper.getStatement(NSPACE, 'ttcppacket_Erase', parms);
    console.log("eraseTr:" ,qstr);
    return await aqtdb.query(qstr);
  },
  async getTempDir() {
    aqtdb.query(`select variable_value from  information_schema.global_variables 
                      where variable_name = 'tmpdir'  limit 1`)
    .then(rows => {
      return rows[0].variable_value ;
    });
    
  },
  async findToFile(parms) {
    let senc = '' ;
    let db_tmpdir = '/DB/tmp' ;
  await aqtdb.query(`select case encval when 'euc-kr' then 'charset euckr' else '' end encval,
                           variable_value from vtcase, information_schema.global_variables 
                     where variable_name = 'tmpdir' AND tcode = ? limit 1`,[parms.tcode])
  .then(rows => {
    senc = rows[0].encval ;
    db_tmpdir = rows[0].variable_value ;
  })
  .catch( e => {throw e}) ;

  const tfile = 't' + Date.now().toString().slice(-6) + '.csv' ;
  const tfilenm =   path.join(db_tmpdir  , tfile) ; 
  let etcond = '';
  if (parms.uri) etcond = `and (t.uri = '${parms.uri}' ) ` ;
  if (parms.rcode) etcond += ` and (t.rcode = '${parms.rcode}') ` ;
  if (parms.cond) etcond += ` and (${parms.cond}) ` ;

  const str_qry = `SELECT t.tcode, t.uri URI, t.stime 송신시간, t.rtime 수신시간, t.svctime 소요시간, t.rcode 응답코드, 
        REGEXP_REPLACE(substr(t.sdata,1,700 ),'[\\0\\r\\n]',' ') 송신데이터, 
        REGEXP_REPLACE(substr(t.rdata ,1,700  ),'[\\0\\r\\n]',' ') 수신,   
        REGEXP_REPLACE(case encval when 'euc-kr' then convert( substr(b.rdata,1,700) using euckr) else convert(substr(b.rdata,1,200) using utf8mb4)  end,'[\0\r\n]',' ') 원수신  
        FROM vtcppacket t left JOIN tloaddata B ON (t.cmpid = B.pkey)  
        WHERE t.tcode = ? and t.appid rlike ? ${etcond}
         INTO OUTFILE ? 
          FIELDS TERMINATED BY '\\t'  
          LINES TERMINATED BY '\\n'  ` ;

  const fff = process.env.AQT_TMPDIR ? path.join(process.env.AQT_TMPDIR, tfile) : tfilenm;
  aqtlog("파일명:", fff, tfilenm);
  try {
    const rst = await aqtdb.query({dateStrings:true, 
                sql: str_qry  }, [ parms.tcode,parms.apps,  tfilenm ]);
    aqtlog("쿼리결과:", rst) ;
    if (rst.affectedRows === 0) {
      throw new Error("다운로드할 데이터가 없습니다.") ;
    } 
    // fs.copyFileSync(tfilenm, fff);
    // fs.unlinkSync(tfilenm);
    // setTimeout( () => fs.unlinkSync(fff), 5000) ;
    return fff;
  } catch (e){  throw (e)};

  }
}
