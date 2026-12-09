import aqtdb from '../db/dbconn.js';
import logger from '../lib/aqtLogger.js';
const logLabel = {label:'tintfsumDao'};

// aqtdb.query("SET collation_connection = 'utf8mb4_general_ci'");
// aqtdb.query("SET NAMES 'utf8mb4' COLLATE 'utf8mb4_general_ci'");   

function makeCond(pcond) {
  if (!pcond.psize) {
    return "" ;
  }
  let etcond = '';
  if (pcond.tcode === '%') {
    etcond  = 'true '
  } else {
    etcond = `a.tcode = ${aqtdb.escape(pcond.tcode)} ` ;
  }
    if (pcond.ogid) etcond += ` and (a.org_glbl_id like ${aqtdb.escape(pcond.ogid+'%')}) `;
    if (pcond.intf) etcond += ` and (a.intf_id like ${aqtdb.escape(pcond.intf+'%')}) `;

  if (pcond.rcode != null && pcond.rcode != '' ) etcond += ` and (a.rcode = ${pcond.rcode}) `;
  if (pcond.cond) etcond += ' and (' + pcond.cond + ') ';
  if (pcond.valchk && pcond.valiance) etcond += ` and abs(a.svctime - b.svctime) > ${pcond.valiance} ` ;
  return etcond ;
}
async function condj(parms) {
    let etcond = '';
    if (parms.tcode === '%') {
      etcond  = 'true '
    } else {
      etcond = `t.tcode = ${aqtdb.escape(parms.tcode)} ` ;
    }

    if (parms.ogid) etcond += ` and (t.org_glbl_id like ${aqtdb.escape(parms.ogid+'%')}) `;
    if (parms.intf) etcond += ` and (t.intf_id like ${aqtdb.escape(parms.intf+'%')}) `;
    if (parms.trancd) etcond += ` and (t.tran_cd like ${aqtdb.escape(parms.trancd+'%')}) `;
    if (parms.rcode != null  && parms.rcode !== "" ) etcond += ` and (t.rcode = ${parms.rcode}) `;
    if (parms.uri) etcond += ` and (t.uri rlike ${aqtdb.escape(parms.uri.trim())} ) `;
    if (parms.cond) etcond += ` and (${parms.cond}) `;
    return etcond ;
}

export default {
  tcount: async (args) => {
    let etcond = await condj(args);
    return await aqtdb.query(`select count(*) tcnt 
        FROM tloaddata t left join vtcase m on (t.tcode = m.tcode) 
        where ${etcond}  `) ;

  },
  find: async (args) => {
    // console.log(args);
    if (!args.psize) {
      return [];
    }

    let etcond = await condj(args);
    let sortby = '';

    if (!args.sortby ) args.sortby = 'o_stime';
    sortby = ` order by ${args.sortby}` ;

    try {
      const rows = await aqtdb.query({
        dateStrings: true,
        sql: `	SELECT pkey,  t.tcode, o_stime, stime, rtime, svctime, elapsed, srcip, srcport, ifnull(dstip,'') dstip, dstport, ifnull(method,'') method,  
                 '' appid, uri, seqno, ackno, rcode,params, headers, errinfo, sflag, rhead, slen, rlen, 
                 case ifnull(encval,'euc-kr') when 'euc-kr' then convert( sdata using euckr) else cast(sdata as char) end sdata ,
                 case ifnull(encval,'euc-kr') when 'euc-kr' then convert( rdata using euckr) else cast(rdata as char) end rdata,
                 org_glbl_id, glbl_id,intf_id,rsp_sys_cd,tran_cd,col1,col2,tpsvc,pro,  cdate ,
                 (SELECT COUNT(1) FROM tresult WHERE cmpid = t.pkey) tcnt
                 FROM tloaddata t left join vtcase m on (t.tcode = m.tcode) 
                where ${etcond} ${sortby} limit ?, ?  `
        }        , [args.page * args.psize, +(args.psize)]);
      return (rows);
    } catch (e) {
      throw e.sqlMessage
    };
  },
  findById: async (id) => {
      return await aqtdb.query({
        dateStrings: true,
        sql: `SELECT pkey, pkey cmpid, t.tcode, o_stime, stime, rtime, svctime, elapsed, srcip, srcport, 
        ifnull(dstip,'') dstip, dstport, ifnull(method,'') method,'' appid, uri, seqno, ackno, rcode,params, headers, errinfo, sflag, rhead, slen, rlen, 
            case ifnull(encval,'euc-kr') when 'euc-kr' then convert( sdata using euckr) else cast(sdata as char) end sdata ,
            case ifnull(encval,'euc-kr') when 'euc-kr' then convert( rdata using euckr) else cast(rdata as char) end rdata,
          org_glbl_id, glbl_id,intf_id,rsp_sys_cd,tran_cd,col1,col2, tpsvc, pro,  cdate 
      FROM tloaddata t left join vtcase m on (t.tcode = m.tcode) where pkey  = ? limit 1`  }
        , [id]);

  },
  summary: async () => {
    return await aqtdb.query("SELECT SQL_CACHE tcode, date_format(min(o_stime),'%Y/%m/%d') stimef,date_format(max(o_stime),'%Y/%m/%d') stimet "
        + " ,format(count(1),0) cnt, format(count(distinct(uri)),0) scnt, date_format(max(cdate),'%Y/%m/%d %T') cdate FROM tloaddata GROUP BY tcode ");
  },
  getTcodes: async () => {
    return await aqtdb.query("	SELECT tcode, date_format(min(o_stime),'%Y/%m/%d') sdate FROM tloaddata GROUP BY tcode ");
  },
  compareTcnt: async (pcond) => {

    let etcond = makeCond(pcond) ;

    return await aqtdb.query({
        dateStrings: true,
        sql: `SELECT count(1) tcnt  
          FROM vtcppacket a JOIN tloaddata B ON (a.cmpid = B.pkey)  
          WHERE ${etcond} ` 
      });
  },

  compareData: async (pcond) => {
    if (!pcond.psize) {
      return;
    }
    let etcond = makeCond(pcond) ;
    let diffc = '0 diff';
    await aqtdb.query("select diffc from tconfig  limit 1")
      .then(rows => {
        if (rows[0]?.diffc ) diffc = `if (${rows[0].diffc},1,0) diff` ;
      });
    process.env.AQTDEBUG &&  console.log(etcond, pcond);
    
    return await aqtdb.query({
        dateStrings: true,
        sql: `SELECT '' chk, a.tcode, a.pkey, a.cmpid id, a.uri , a.stime 송신시간, a.rtime 수신시간, a.svctime 소요시간, a.rcode , 
          a.sdata 송신,   substr(a.rdata,701,2000) 수신,  a.org_glbl_id, a.glbl_id,a.intf_id,a.rsp_sys_cd,a.tran_cd,
          a.rlen 수신크기, b.svctime 원소요시간 , ${diffc} , 
          case encval when 'euc-kr' then convert( substr(b.rdata,701,2000) using euckr) else convert(substr(b.rdata,701,2000) using utf8mb4)  end 원수신  
          FROM vtcppacket a JOIN tloaddata B ON (a.cmpid = B.pkey)  
          where ${etcond} order by a.o_stime limit ?, ? `
      }, [pcond.page * pcond.psize, +(pcond.psize)]);
  },
  async testHistory(pid) {
    logger.debug(`[${JSON.stringify(pid)}]`,logLabel) ;
    const sqlval = `SELECT a.pkey,a.tlabel, a.jobid, a.tcode, a.intf_id, a.glbl_id, a.org_glbl_id, 
                     a.stime, rtime, a.svctime, cast(a.col1 as char) col1, rcode,
                    a.sflag, ifnull(rdata,'') rdata 
                    FROM vresult a 
                    WHERE a.cmpid = ? order by a.stime desc  ` ;
    logger.debug(`[${sqlval}]`,logLabel) ;
    return await aqtdb.query({
      dateStrings: true,
      sql: sqlval
    }, [pid]);
  },

}





