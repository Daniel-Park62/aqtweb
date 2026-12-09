import express from 'express';
import fs, { writeFileSync } from 'fs' ;
import { utils, write } from "xlsx";
import path from 'path';
const router = express.Router();

import logger from '../lib/aqtLogger.js';
const logLabel = {label:'tresult'};

import trDao from '../dao/trDao.js' ;
import tintfsumDao from '../dao/tintfsumDao.js';

router.post('/', async function(req, res, next) {

  trDao.findToFile(req.body)
  .then( f => {
        aqtlog('result',f) ;
        res.download(f,(err) => {
          if (err) {
            aqtlog("다운로드 오류:", err);
            next(err) ;
          } else {
            // fs.unlinkSync(f); // 다운로드가 완료된 후 파일 삭제
          }
        }) ;
      })
  .catch(e => next(e)) ;

});

router.post('/excelOut', async function(req, res, next) {

      req.body.page = 0;
      req.body.psize = 100_000;
      aqtlog('excelOut:parms->',req.body, process.env.AQT_TMPDIR) ;
      try {
        const packlist = await tintfsumDao.packetList2(req.body);
        aqtlog(`count->${packlist.rows.length}`);
        const ws = utils.json_to_sheet(
          packlist.rows.map((row) => ({
            인터페이스: row.intf_id,
            기능: row.func_cd,
            GID: row.glbl_id,
            orgGID: row.org_glbl_id,
            송신: row.sdata,
            수신길이: row.rlen,
            원수신길이: row.o_rlen,
            TOBE수신: row.rdata,
            ASIS수신: row.o_rdata,
          })),
        );
        const wb = utils.book_new();
        utils.book_append_sheet(wb, ws, "테스트원본비교현황");
        // const fname = `../Result/${req.body.jobid}_cmpAsis.xlsx`;
        // aqtlog('file name:', fname);
        const buff = write(wb, { bookType: 'xlsx', type: 'buffer' });
        res.setHeader('Content-Length', buff.length);
        res.setHeader('Content-Disposition', `attachment; filename="${req.body.jobid}_cmpAsis.xlsx"`);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.send(buff);
        
      } catch (e) {
        aqtlog('down error:',e);
        next(e);
      }
});

router.get('/sumbyjob', async function (req, res, next) {
  try {
    const rdata = await tintfsumDao.sumbyjob();
    res.send(rdata);
  } catch (err) {
    logger.error(err,logLabel);
    next(err);
  }
});

router.post('/intfList', async function (req, res, next) {
  try {
    const rdata = await tintfsumDao.intfList(req.body);
    res.send(rdata);
  } catch (err) {
    logger.error(err,logLabel);
    next(err);
  }
});

router.post('/packetList', async function (req, res, next) {
  try {
    const rdata = await tintfsumDao.packetList(req.body);
    logger.debug(`${JSON.stringify(rdata)}`,logLabel);
    res.send(rdata);
  } catch (err) {
    logger.error(err,logLabel);
    next(err);
  }
});

router.post('/packetList2', async function (req, res, next) {
  try {
    const rdata = await tintfsumDao.packetList2(req.body);
    logger.debug(`${JSON.stringify(rdata)}`,logLabel);
    res.send(rdata);
  } catch (err) {
    logger.error(err,logLabel);
    next(err);
  }
});

router.post('/findById', async function (req, res, next) {
  try {
    const rdata = await tintfsumDao.findById(req.body);
    // console.log(`${rdata.col1}`,logLabel);
    res.send(rdata);
  } catch (err) {
    logger.error(err,logLabel);
    next(err);
  }
});

export default router;