import aqtdb from '../db/dbconn.js' ;

import { Worker } from 'worker_threads';

// const worker = new Worker(new URL('../lib/aqtWorker.js', import.meta.url));

function executeQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../lib/aqtWorker.js', import.meta.url));
    worker.postMessage({  sql, params });
    worker.on('message', (msg) => {
      if (msg.success) resolve(msg.result) ;
      else reject(new Error(msg.error)) ;
      worker.terminate();
    });
    worker.on('error', (err) => {
      console.error('Worker 에러:', err);
      worker.terminate();
    });

  });
}
 
export default {
  find : async (kind) => {
      const rows = await aqtdb.query(`	SELECT a.pkey, ppkey, jobkind, tcode, tdesc, tnum, dbskip, etc, in_file, limits,  tuser, tdir, tenv, 
                thost, tport,  reqstartDt reqstartDt2, left(date_format(reqstartDt,'%Y-%m-%dT%T'),16) reqstartDt,
                exectype, resultstat, reqnum, repnum,  startDt, endDt, msg , ifnull(b.tcnt,0) tcnt,ifnull(b.ccnt,0) ccnt,ifnull(b.ecnt,0) ecnt ,
                timediff(ifnull(endDt,now()),startdt) elapsed, jdata,jobg
           FROM texecjob a left join texecing b on(a.pkey = b.pkey) 
           WHERE a.jobkind = ?
           order by resultstat , startdt desc `,[kind]) ;
      if (kind === 9 ) return rows ;
      const nrows = [];
      for await (const r of rows ) { 
        const {jdata, ...nr} = r ;
        nrows.push({...nr,...jdata}) ;
      }
      return nrows ;
  },
  ing : async (kind) => {
      return await aqtdb.query(` select a.pkey, startDt,endDt, timediff(ifnull(endDt,now()),startdt) elapsed,
            ifnull(b.tcnt,0) tcnt,ifnull(b.ccnt,0) ccnt,b.qcnt , a.resultstat
        FROM texecjob a join texecing b on(a.pkey = b.pkey )  
        where a.jobkind = ? and a.resultstat > 0 `,[kind]);
  },
  insert: async (parms) => {
    const qstr = `INSERT INTO texecjob 
	              (jobkind, tcode, tdesc, tnum, dbskip, etc, in_file, reqstartDt, exectype, 
                 reqnum, repnum,limits,ppkey ,thost,tport, jobg ) 
               VALUES (?,?,?,?,?, ?,?,?,?,?, ?,?,? ,?,?,?) ` ;
    const result = await aqtdb.query(qstr, [ parms.jobkind, parms.tcode, parms.tdesc, parms.tnum, 
                                  parms.dbskip, parms.etc, parms.in_file, parms.reqstartDt,
                                  parms.exectype, parms.reqnum, parms.repnum,parms.limits,
                                  parms.ppkey, parms.thost ?? '', parms.tport ?? 0 , parms.jobg ?? '0' ]);
  },
  insertReal: async (parms) => {
    const {aqttype, ctype, ptype, dstf, immd, dstip, dstport, otherCond, otherOpt, norcv  } = parms ;
    const jdata = { aqttype, ctype, ptype, dstf, immd, dstip, dstport, otherCond, otherOpt, norcv } ;
    const qstr = `INSERT INTO texecjob 
	              (jobkind, tcode, tdesc, tnum, dbskip, etc, in_file, reqstartDt, exectype, 
                 reqnum, repnum,thost,tport,limits,ppkey,resultstat , jdata) 
               VALUES (?,?,?,?,?, ?,?,?,?,?, ?,?,?,?,? ,?,?) ` ;
    return await aqtdb.query(qstr, [ parms.jobkind, parms.tcode, parms.tdesc, parms.tnum, 
                                  parms.dbskip, parms.etc, parms.in_file, parms.reqstartDt,
                                  parms.exectype, parms.reqnum, parms.repnum,parms.thost, parms.tport, parms.limits,
                                  parms.ppkey,parms.resultstat, JSON.stringify(jdata)]);
  },
  async reqStop(jobid){
    // console.log("texecjobDao.reqStop:",jobid);
    return await aqtdb.query("UPDATE texecing SET reqkill='1' where pkey = ?",[jobid]) ;
  },
  async reRun (parms)  {

    const qstr = `UPDATE texecjob SET 
	              tcode=?, tdesc=?, jobkind=?, tnum=?, dbskip=?, etc=?, in_file=?, reqstartDt=if(? < now(),now(),?), exectype=?, 
                reqnum=?, repnum=? , startDt=null, endDt=null ,limits=?,ppkey=?, thost=?,tport=?,jobg=?
                WHERE pkey = ?`;
    if  (parms.resultstat === 1) {
      // let usql = `insert into texecdata (jobid, stime, pkey) select ${parms.pkey}, o_stime, pkey from ttcppacket where tcode in (select tc_id from aqt_scenariotestcase_tb where sio_id = ${parms.tcode})` ;
      let usql = `delete from texecdata where jobid =${parms.pkey};
                  insert into texecdata (jobid, ord, stime, pkey, proto) 
                     select ${parms.pkey}, SITC_ORD, o_stime, pkey,pro 
                       from vtcppacket t JOIN aqt_scenariotestcase_tb s ON (tcode = tc_id)
                      where sio_id = '${parms.tcode}'  ` ;
                    //  select ${parms.pkey}, SYSDATE(6), ROW_NUMBER() OVER() FROM information_schema.COLUMNS ` ;
      if (parms.etc > ' ') usql += ` and (${parms.etc})` ;
      if (parms.limits > ' ') usql += ` limit ${parms.limits}` ;
      executeQuery(usql).then(async (res) => {
        const trows = res.at(-1).affectedRows ;
        if (trows > 0 ) {
          await aqtdb.query(`update texecjob set resultstat=1,tcnt=${trows},msg=concat(now(),' ',format(${trows},0),' 건 준비됨\r\n',msg) where pkey = ${parms.pkey}; 
                       INSERT INTO texecing (pkey,tcnt) values (?,?) on duplicate key update tcnt=values(tcnt),ccnt=0,ecnt=0 `,
                      [parms.pkey, trows]);
        } else {
          await aqtdb.query(`update texecjob set msg=concat(now(),' 수행할 데이터가 없습니다.\r\n',msg) where pkey = ${parms.pkey}`) ;
        }
      })
      .catch(err => aqterr(err));
    }
    return await aqtdb.query(qstr, [   parms.tcode, parms.tdesc,parms.jobkind, parms.tnum, 
                parms.dbskip, parms.etc, parms.in_file, parms.reqstartDt,parms.reqstartDt,
                parms.exectype, parms.reqnum, parms.repnum,parms.limits,parms.ppkey,parms.thost, parms.tport,parms.jobg ?? '0',
                parms.pkey  ]) ;
  },
  async reRunO (parms)  {

    const qstr = `UPDATE texecjob SET 
	              tcode=?, tdesc=?, jobkind=?, tnum=?, dbskip=?, etc=?, in_file=?, reqstartDt=if(? < now(),now(),?), exectype=?, 
                resultstat=?, reqnum=?, repnum=? , startDt=null, endDt=null ,msg='',thost=?,tport=?,limits=?,ppkey=?
                WHERE pkey = ?`;
    return await aqtdb.query(qstr, [   parms.tcode, parms.tdesc,parms.jobkind, parms.tnum, 
                parms.dbskip, parms.etc, parms.in_file, parms.reqstartDt,parms.reqstartDt,parms.exectype, 
                parms.resultstat, parms.reqnum, parms.repnum,parms.thost, parms.tport,parms.limits,parms.ppkey,
                parms.pkey  ]) ;
  },
  async reRunReal (parms)  {
    const {aqttype, ctype, ptype, dstf, immd, dstip, dstport, otherCond, otherOpt, norcv } = parms ;
    const jdata = { aqttype, ctype, ptype, dstf, immd, dstip, dstport, otherCond, otherOpt, norcv } ;
    
    const qstr = `UPDATE texecjob SET 
	              tcode=?, tdesc=?, jobkind=?, tnum=?, dbskip=?, etc=?, in_file=?, reqstartDt=if(? < now(),now(),?), exectype=?, 
                resultstat=?, reqnum=?, repnum=? , startDt=null, endDt=null ,msg='',thost=?,tport=?,limits=?,jdata=?
                WHERE pkey = ?`;
    return await aqtdb.query(qstr, [   parms.tcode, parms.tdesc,parms.jobkind, parms.tnum, 
                parms.dbskip, parms.etc, parms.in_file, parms.reqstartDt,parms.reqstartDt,
                parms.exectype, parms.resultstat, parms.reqnum, parms.repnum,parms.thost, parms.tport,
                parms.limits,JSON.stringify(jdata),    parms.pkey  ]) ;
  },
  async delete(id) {
    return await aqtdb.query(`delete from texecjob where pkey = ?`, id) ;
  }
}


