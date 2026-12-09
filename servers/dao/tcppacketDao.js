import aqtdb from '../db/dbconn.js';

let senc = 'charset utf8mb4';
let vcol = '' ;
async function vcolSet() {
  aqtdb.query("select upper(encval) encval, col1, col2 from tconfig limit 1")
    .then(rows => {
      if (rows[0].encval == 'MS949' || rows[0].encval == 'EUCKR') senc = 'charset euckr';
      if (rows[0].col1) vcol = ', col1';
      if (rows[0].col2) vcol += ',col2' ;
    });
}
aqtdb.query("SET collation_connection = 'utf8mb4_general_ci'");
aqtdb.query("SET NAMES 'utf8mb4' COLLATE 'utf8mb4_general_ci'");  
(async () => {
  await vcolSet() ;
}) () ;

async function condj(parms, etcond){
    if (parms.ogid) etcond += ` and (t.org_glbl_id like ${aqtdb.escape(parms.ogid+'%')}) `;
    if (parms.intf) etcond += ` and (t.intf_id like ${aqtdb.escape(parms.intf+'%')}) `;
    if (parms.trancd) etcond += ` and (t.tran_cd like ${aqtdb.escape(parms.trancd+'%')}) `;
    if (parms.rcode != null && parms.rcode !== ""  ) etcond += ` and (t.rcode = ${parms.rcode}) `;
    if (parms.apps) etcond += ` and (t.appid rlike '${parms.apps}' ) `;
    if (parms.uri) etcond += ` and (t.uri rlike ${aqtdb.escape(parms.uri.trim())} ) `;
    if (parms.cond) etcond += ` and (${parms.cond}) `;
    return etcond ;
}
// aqtdb.query("SET character_set_connection = 'euckr';");

export default {
  /** @param {*} parms */
  async find(parms) {
    let etcond = '';
    let sortby = '';
    let tcodes = parms.tcode.split(/,\s*/).map(i => "'"+ i + "'").join(',') ;
    if (parms.tcode === '%') {
      tcodes = 'true'
    } else {
      tcodes = `tcode in (${tcodes})` ;
    }
    if (!parms.sortby ) parms.sortby = 'o_stime';
    if (parms.sortby) sortby = ` order by ${parms.sortby}` ;
    etcond = await condj(parms,etcond) ;
    // console.log(`[${etcond}]`);
    const sqlval = `SELECT '' chk,t.pkey, cmpid id, tcode tid, o_stime, stime 송신시간, rtime, svctime 소요시간, method, uri, sflag, rcode status, 
                    if(tport=0,dstport,tport) dstport, t.appid ,params, headers, if(sflag='2',errinfo,
                    left( rdata ,300) ) 수신데이터 , intf_id, tran_cd, org_glbl_id,glbl_id,col1,col2,
                    ifnull(rlen,0) 수신크기, date_format(cdate,'%Y-%m-%d %T') cdate 
                    FROM vtcppacket t  
                         left join tservice s on (t.uri = s.svcid and t.appid = s.appid) 
                    where ${tcodes} ${etcond} ${sortby} limit ?, ? ` ;
    if (process.env.AQTDEBUG) console.log(`[${sqlval}]`) ;
    return await aqtdb.query({
      dateStrings: true,
      sql: sqlval
    }, [parms.page * parms.psize, +(parms.psize)]);
  },
  /** @param {number} id */
  async findById(id) {
    return await aqtdb.query({
      dateStrings: true,
      sql: `SELECT pkey, cmpid, tcode, o_stime, stime, rtime, svctime, elapsed, srcip, srcport, thost dstip, if(tport=0,dstport,tport) dstport, method,  
                  appid, uri, seqno, ackno, rcode, params, headers, errinfo,sflag, rhead, slen, ifnull(rlen,0) rlen, encval,
                  intf_id, tran_cd, org_glbl_id,glbl_id, sdata ,  ifnull(rdata,'') rdata ,rsp_sys_cd, proto,col1,col2,tpsvc,pro,
                  date_format(cdate,'%Y-%m-%d %T') cdate FROM vtcppacket t  where pkey  = ? `  }
      , [id]);
  },

  /** @param {any[String, Int ]} arr */
  async changeSdata(arr) {
    return await aqtdb.query("update ttcppacket set sdata = ? where pkey = ? ; commit ;", arr);
  },
  async changeParams(arr) {
    return await aqtdb.query("update ttcppacket set params = ? where pkey = ? ; commit ;", arr);
  },
  async changeHeaders(arr) {
    return await aqtdb.query("update ttcppacket set headers = ? where pkey = ? ; commit ;", arr);
  },
  /** @param {number[]} pkey */
  async redoSdata(pkey) {
    return await aqtdb.query(`update ttcppacket t, tloaddata o  SET t.sdata = o.sdata , t.params = o.params,t.headers=o.headers
                              WHERE t.pkey in (?) AND t.cmpid = o.pkey ; commit ;`, pkey);
  },
  /** @param {*} parms */
  async tcount(parms) {
    let etcond = '';
    let tcodes = parms.tcode.split(/,\s*/).map(i => "'"+ i + "'").join(',') ;
    if (parms.tcode === '%') {
      tcodes = 'true'
    } else {
      tcodes = `tcode in (${tcodes})` ;
    }
    etcond = await condj(parms,etcond) ;

    // console.log("enc:", senc);
    return await aqtdb.query(`select count(1) tcnt 
         FROM ttcppacket t 
         where ${tcodes} ${etcond}`) ;

  },

}


