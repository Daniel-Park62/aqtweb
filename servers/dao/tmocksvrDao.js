import aqtdb from '../db/dbconn.js';
import logger from '../lib/aqtLogger.js';

const logLabel = { label: 'tmocksvrDao' };

const tmocksvrDao = {
    one: async (pkey) => {
        try {
            return await aqtdb.query('SELECT a.* from tmocksvr a where pkey=?', [pkey]);
        } catch (e) {
            logger.error(`saveLogs error: ${e.message}`, logLabel);
            throw e.message;
        }
    },

    list: async () => {
        try {
            return await aqtdb.query('SELECT 0 chk, a.* from tmocksvr a');
        } catch (e) {
            logger.error(`saveLogs error: ${e.message}`, logLabel);
            throw e.message;
        }
    },

    listSts: async () => {
        try {
          return await aqtdb.query('SELECT pkey,status,procid from tmocksvr a');
        } catch (e) {
            logger.error(`saveLogs error: ${e.message}`, logLabel);
            throw e.message;
        }
    },

    update: async (parms) => {
        try {
            const qstr = `update tmocksvr set svrnm=?, svrkind=?,portno=?,allowip=?,srcnm=?
                            where pkey = ?`;
            const udata = parms.map(r => [r.svrnm, r.svrkind, r.portno, r.allowip, r.srcnm, r.pkey]);
            return await aqtdb.batch(qstr, udata);
        } catch (e) {
            logger.error(`saveLogs error: ${e.message}`, logLabel);
            throw e.message;
        }
    },

    insert: async (parms) => {
        try {
            const qstr = `insert into tmocksvr (svrnm, svrkind,portno, allowip,srcnm) values (?,?,?,?,?)`;
            const udata = parms.map(r => [r.svrnm, r.svrkind, r.portno, r.allowip, r.srcnm]);
            return await aqtdb.batch(qstr, udata);
        } catch (e) {
            logger.error(`saveLogs error: ${e.message}`, logLabel);
            throw e.message;
        }
    },

    delete: async (parms) => {
      const qstr = `delete from tmocksvr where pkey in (?)`;
      return await aqtdb.query(qstr, [parms]);
    
    },

    statusUpd: async (pkey, sts, pid = 0) => {
        try {
          await aqtdb.query('update tmocksvr set status = ?,procid=? where pkey = ? ;commit;', [sts, pid, pkey]);
          return await aqtdb.query('select status,procid,svrnm from tmocksvr where pkey = ?', [pkey]);
        } catch (error) {
            logger.error(`statusUpd error: pkey=${pkey}, sts=${sts}, pid=${pid}, error=${error.message}`, logLabel);
            throw error;
        }
    },

    sdataSearch: async (ORG_GLBL_ID, GLBL_ID_PRG_SRNO, TRN_SYN_DSCD) => {
        try {
            const qrystr = `SELECT CASE WHEN ? IN ('A', 'X')
                                  THEN CONCAT('00000694', SUBSTR(rdata, 9, 466), 'K', SUBSTR(rdata, 476, 225), '@@')
                                  ELSE rdata END AS rdata
                            FROM tloaddata
                            WHERE org_glbl_id = ? AND seqno = ?
                            LIMIT 1`;
            return await aqtdb.query(qrystr, [TRN_SYN_DSCD, ORG_GLBL_ID, GLBL_ID_PRG_SRNO]);
        } catch (error) {
            logger.error(`sdataSearch error: ${error.message}`, logLabel);
            throw error;
        }
    },

    rDataFind: async (ORG_GLBL_ID, GLBL_ID_PRG_SRNO, INTF_ID) => {
        try {
            const qrystr = `SELECT rdata AS rdata
                            FROM tloaddata
                            WHERE org_glbl_id = ? AND seqno = ? AND intf_id = ?
                            LIMIT 1`;

            logger.error(`qrystr : ${qrystr}`, logLabel);
            logger.error(`ORG_GLBL_ID : ${ORG_GLBL_ID}`, logLabel);
            logger.error(`GLBL_ID_PRG_SRNO : ${GLBL_ID_PRG_SRNO}`, logLabel);
            logger.error(`INTF_ID : ${INTF_ID}`, logLabel);

            return await aqtdb.query(qrystr, [ORG_GLBL_ID, GLBL_ID_PRG_SRNO, INTF_ID]);
        } catch (error) {
            logger.error(`rDataFind error: ${error.message}`, logLabel);
            throw error;
        }
    },

    rDataFind_a: async (ORG_GLBL_ID, GLBL_ID_PRG_SRNO) => {
        try {
            const qrystr = `SELECT CONCAT('00000694', SUBSTR(rdata, 9, 466), 'K', SUBSTR(rdata, 476, 225), '@@') AS rdata
                            FROM tloaddata
                            WHERE org_glbl_id = ? AND seqno = ?
                            LIMIT 1`;
            return await aqtdb.query(qrystr, [ORG_GLBL_ID, GLBL_ID_PRG_SRNO]);
        } catch (error) {
            logger.error(`rDataFind_a error: ${error.message}`, logLabel);
            throw error;
        }
    },

    getLogs: async (pkey) => {
      return await aqtdb.query('SELECT logs from tmocksvrlog a where pkey=?', [pkey]);
    },

    saveLogs: async (pkey,ldata) => {
        try {
            const row = await tmocksvrDao.getLogs(pkey);
            const logs = row.length ? row[0].logs.split("\n") : [] ;
            
            const cnt = logs.push(ldata.trimEnd()) ;
            if (cnt > 200) logs.splice(0, 1);
            const nlogs = logs.join("\n") ;
            return await aqtdb.query('insert into tmocksvrlog (pkey,logs) values (?,?) on duplicate key update logs=? ',[pkey,nlogs,nlogs]) ;
        } catch (e) {
            logger.error(`saveLogs error: ${e.message}`, logLabel);
            throw e.message;
        }
      }

};

export default tmocksvrDao;


