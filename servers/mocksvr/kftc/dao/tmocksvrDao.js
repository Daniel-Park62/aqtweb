import aqtdb from '../db/dbconn.js';
import logger from '../lib/aqtLogger.js';

const logLabel = { label: 'TCPDAO' };

const tmocksvrDao = {
    one: async (pkey) => {
        return await aqtdb.query('SELECT a.* FROM tmocksvr a WHERE pkey=?', [pkey]);
    },

    list: async () => {
        return await aqtdb.query('SELECT 0 chk, a.* FROM tmocksvr a');
    },

    update: async (parms) => {
        const qstr = `UPDATE tmocksvr SET svrnm=?, svrkind=?, portno=?, allowip=?, srcnm=? WHERE pkey = ?`;
        const udata = parms.map((r) => [r.svrnm, r.svrkind, r.portno, r.allowip, r.srcnm, r.pkey]);
        return await aqtdb.batch(qstr, udata);
    },

    insert: async (parms) => {
        const qstr = `INSERT INTO tmocksvr (svrnm, svrkind, portno, allowip, srcnm) VALUES (?,?,?,?,?)`;
        const udata = parms.map((r) => [r.svrnm, r.svrkind, r.portno, r.allowip, r.srcnm]);
        return await aqtdb.batch(qstr, udata);
    },

    delete: async (parms) => {
        const pkeys = Array.isArray(parms) ? parms : [parms];
        const placeholders = pkeys.map(() => '?').join(',');
        const qstr = `DELETE FROM tmocksvr WHERE pkey IN (${placeholders})`;
        return await aqtdb.query(qstr, pkeys);
    },

    statusUpd: async (pkey, sts, pid = 0) => {
        try {
            await aqtdb.query('UPDATE tmocksvr SET status = ?, procid = ? WHERE pkey = ?', [sts, pid, pkey]);
            return await aqtdb.query('SELECT status, procid, svrnm FROM tmocksvr WHERE pkey = ?', [pkey]);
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

    rDataFind: async (ORG_GLBL_ID, GLBL_ID_PRG_SRNO) => {
        try {
            const qrystr = `SELECT rdata AS rdata
                            FROM tloaddata
                            WHERE org_glbl_id = ? AND seqno = ?
                            LIMIT 1`;

            return await aqtdb.query(qrystr, [ORG_GLBL_ID, GLBL_ID_PRG_SRNO]);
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
        return await aqtdb.query('SELECT logs FROM tmocksvrlog a WHERE pkey=?', [pkey]);
    },

    saveLogs: async (pkey,ldata) => {
        const row = await tmocksvrDao.getLogs(pkey);
        const logs = row.length ? row[0].logs.split("\n") : [] ;
        
        const cnt = logs.push(ldata.trimEnd()) ;
        if (cnt > 200) logs.splice(0, 1);
        const nlogs = logs.join("\n") ;
        return await aqtdb.query('insert into tmocksvrlog (pkey,logs) values (?,?) on duplicate key update logs=? ',[pkey,nlogs,nlogs]) ;
      },

//    saveLogs: async (pkey, ldata) => {
//        try {
//            const trimmedData = ldata.trimEnd();
//
//            return await aqtdb.query(
//                'INSERT INTO tmocksvrlog (pkey, logs) VALUES (?, ?) ' +
//                'ON DUPLICATE KEY UPDATE logs = CONCAT(logs, \'\\n\', ?)',
//                [pkey, trimmedData, trimmedData]
//            );
//        } catch (error) {
//            logger.error(`saveLogs error: ${error.message}`, logLabel);
//            throw error;
//        }
//    },
};

export default tmocksvrDao;

