/* tintfsum */
import aqtdb from '../db/dbconn.js';
import logger from '../lib/aqtLogger.js';

const logLabel = { label: 'tintfsumDao' };
/*
let aqtdb ;
(async () =>
  {aqtdb = await getPool({connectionLimit: 3}) ;}
)();
*/
// aqtdb.query("SET character_set_connection = 'euckr';");

export default {
  async sumbyjob() {
    const sqlval = `select * from ( SELECT jobid,  j.tcode sio_id, j.tdesc,j.startDt, j.endDt, jobg,
              count(DISTINCT intf_id) cnt, SUM(i.tcnt) tcnt, SUM(i.scnt) scnt, SUM(i.o_scnt) o_scnt
              FROM texecjob j JOIN tintfsum i ON (j.pkey = i.jobid) where jobg != 2
              GROUP BY  jobid
              union
            select 0, '', '건별 재전송테스트',null,NULL , 0,
				      count(DISTINCT intf_id) cnt, SUM(i.tcnt) tcnt, SUM(i.scnt) scnt, SUM(i.o_scnt) o_scnt
              FROM  tintfsum i WHERE i.jobid = 0) x order by endDt desc,jobid desc ` ;
    return await aqtdb.query(sqlval);
  },
  /** @param {*} parms */
  async intfList(parms) {
    let etcond = '';
    if (parms.intf > '') etcond += ` and (a.intf_id like ${aqtdb.escape(parms.intf + '%')}) `;
    if (parms.func > '') etcond += ` and (a.func_cd = ${parms.func}) `;
    if (parms.conds) etcond += ` and (${aqtdb.escape(parms.conds)}) `;

    // console.log(`[${parms}]`);
    const sqlval = `SELECT a.jobid, a.intf_id, i.interface_name intf_nm, a.func_cd, a.qcnt,
                         a.tcnt , a.scnt , a.ncnt, a.maxt, a.mint, a.avgt, a.stdv, a.qdcnt,
                         o_scnt ,o_ncnt,o_maxt , o_mint, o_avgt, o_stdv
            FROM tintfsum a LEFT JOIN tinterfaceinfo i ON (a.intf_id = i.intf_id)
            WHERE a.jobid = ?  ${etcond} `;
    logger.debug(`[${sqlval}]`, logLabel);
    return await aqtdb.query({
      dateStrings: true,
      sql: sqlval
    }, [parms.jobid]);
  },
  /** @param {*} parms */
  async packetList(parms) {
    logger.debug(`[${JSON.stringify(parms)}]`, logLabel);

    const sqlval = `SELECT a.pkey,a.tlabel, ifnull(b.tlabel,'LOG정보') o_tlabel,a.jobid,  a.intf_id, a.glbl_id, a.org_glbl_id, 
                    a.func_cd, a.stime, a.svctime, ifnull(a.col1,'X') col1, IFNULL(b.stime,a.o_stime) o_stime,a.errinfo,
						        IFNULL(b.svctime,a.o_svctime) o_svctime , cast(IFNULL(b.col1,a.o_col1) as char) o_col1,
                    a.sflag, ifnull(b.sflag, a.o_sflag) o_sflag,a.rlen, ifnull(b.rlen,a.o_rlen) o_rlen,
                    if(a.rcode<400 and a.col1 = ifnull(b.col1 ,a.o_col1) ,0,1) diffc, 
                    if(a.rlen != ifnull(b.rlen,a.o_rlen) or a.rdata7 != ifnull(b.rdata7,a.o_rdata7),1,0) diffc2
                    FROM vresult a LEFT JOIN vresult b 
                      ON (a.pkey = b.pkey AND b.jobid = (select if(ppkey=0,pkey,ppkey) from texecjob where pkey = a.jobid) 
                           AND EXISTS (SELECT 1 FROM thosts_asis WHERE b.tlabel = thost)  )
                    WHERE a.jobid = ? and a.intf_id = ? and a.func_cd = ? 
                          and NOT EXISTS (SELECT 1 FROM thosts_asis WHERE a.tlabel = thost)
                          order by a.stime desc` ;
    logger.debug(`[${sqlval}]`, logLabel);
    return await aqtdb.query({
      dateStrings: true,
      sql: sqlval
    }, [parms.jobid, parms.intf_id, parms.func_cd]);
  },
  /** @param {*} parms */
  async packetList2(parms) {
    aqtlog(`packetList2:parms->`,parms);
    let etcond = '';
    const limits = parms.psize ? `limit ${parms?.page || 0 * parms.psize}, ${+parms.psize}` : '';
    if (parms?.intf > '') etcond += ` and (a.intf_id like ${aqtdb.escape(parms.intf + '%')}) `;
    if (parms?.func > '') etcond += ` and (a.func_cd = ${parms.func}) `;
    if (parms?.gid > '') etcond += ` and (a.org_glbl_id like ${aqtdb.escape(parms.gid + '%')}) `;
    if (parms?.diff ) etcond += ` and a.rcode<400 and a.col1 != ifnull(b.col1 ,a.o_col1) `;
    if (parms?.diff2 ) etcond += ` and (a.rlen != ifnull(b.rlen,a.o_rlen) or a.rdata7 != ifnull(b.rdata7,a.o_rdata7)) `;
    if (parms.conds) etcond += ` and (${aqtdb.escape(parms.conds)}) `;
    const result = {
        cnt: 0, 
        rows: []
      } ;
    try {
      const row1 = await aqtdb.query(`select count(1) cnt from vresult a LEFT JOIN vresult b 
                        ON (a.pkey = b.pkey AND b.jobid = (select if(ppkey=0,pkey,ppkey) from texecjob where pkey = a.jobid) 
                            AND EXISTS (SELECT 1 FROM thosts_asis WHERE b.tlabel = thost)  )
                      WHERE a.jobid = ?  and NOT EXISTS (SELECT 1 FROM thosts_asis WHERE a.tlabel = thost)
                            ${etcond} `, [parms.jobid]) ;
      result.cnt = row1[0].cnt || 0 ;
      const sqlval = `SELECT a.pkey,a.tlabel, ifnull(b.tlabel,'LOG정보') o_tlabel,a.jobid,  a.intf_id, a.glbl_id, a.org_glbl_id, 
                      a.func_cd, a.stime, a.svctime, ifnull(a.col1,'X') col1, IFNULL(b.stime,a.o_stime) o_stime,a.errinfo,
                      IFNULL(b.svctime,a.o_svctime) o_svctime , cast(IFNULL(b.col1,a.o_col1) as char) o_col1,
                      a.sflag, ifnull(b.sflag, a.o_sflag) o_sflag,a.rlen, ifnull(b.rlen,a.o_rlen) o_rlen,substr(a.sdata,1,2000) sdata,
                      substr(a.rdata,701,1200) rdata, substr(ifnull(b.rdata,a.o_rdata),701,1200) o_rdata,
                      if(a.rcode<400 and a.col1 = ifnull(b.col1 ,a.o_col1) ,0,1) diffc, 
                      if(a.rlen != ifnull(b.rlen,a.o_rlen) or a.rdata7 != ifnull(b.rdata7,a.o_rdata7),1,0) diffc2
                      FROM vresult a LEFT JOIN vresult b 
                        ON (a.pkey = b.pkey AND b.jobid = (select if(ppkey=0,pkey,ppkey) from texecjob where pkey = a.jobid) 
                            AND EXISTS (SELECT 1 FROM thosts_asis WHERE b.tlabel = thost)  )
                      WHERE a.jobid = ? and NOT EXISTS (SELECT 1 FROM thosts_asis WHERE a.tlabel = thost)
                            ${etcond} order by a.stime ${limits}`;

      result.rows =  await aqtdb.query({ dateStrings: true, sql: sqlval }, [parms.jobid]);
      return result;
    } catch (e) {
      throw e ;
    }
  },

  /** @param {*} parms */
  async findById(parms) {
    // let conds = '';
    // if (parms.cmpid ) conds += `and cmpid = ${parms.cmpid}`;

    const rdata1 = await aqtdb.query({
      dateStrings: true,
      sql: `SELECT  a.pkey,a.cmpid, a.tcode, a.uri, ifnull(a.method,'') method, a.tpsvc,a.tlabel, a.func_cd,a.proto pro,
                    ifnull(b.tlabel,'LOG정보') o_tlabel,a.jobid,  a.intf_id, a.glbl_id, a.org_glbl_id, 
                     a.stime, a.svctime, ifnull(a.col1,'X') col1, IFNULL(b.stime,a.o_stime) o_stime,
                     a.rtime, ifnull(b.rtime,a.o_rtime) o_rtime, a.rhead, ifnull(b.rhead,a.o_rhead) o_rhead,
						        IFNULL(b.svctime,a.o_svctime) o_svctime , cast(IFNULL(b.col1,a.o_col1) as char) o_col1,
                    a.sflag, ifnull(b.sflag, a.o_sflag) o_sflag,a.rlen, ifnull(b.rlen,a.o_rlen) o_rlen,
                    a.slen, a.sdata,a.errinfo,ifnull(b.glbl_id, a.o_glbl_id) o_glbl_id, 
                    ifnull(a.rdata,'') rdata, ifnull(b.rdata,a.o_rdata) o_rdata,
                    if(a.rcode<400 and a.col1 = ifnull(b.col1 ,a.o_col1) ,0,1) diffc, 
                    if(a.rlen != ifnull(b.rlen,a.o_rlen) or a.rdata7 != ifnull(b.rdata7,a.o_rdata7) ,1,0) diffc2
                    FROM vresult a LEFT JOIN vresult b 
                      ON (a.pkey = b.pkey AND b.jobid = (select if(ppkey=0,pkey,ppkey) from texecjob where pkey = a.jobid)  
                           and a.tlabel != b.tlabel
                           AND EXISTS (SELECT 1 FROM thosts_asis WHERE b.tlabel = thost) )
                    WHERE a.pkey = ?  and a.jobid = ?  
                          and NOT EXISTS (SELECT 1 FROM thosts_asis WHERE a.tlabel = thost)`  }
      , [parms.pkey, parms.jobid]);
    return rdata1[0];
  },

}


