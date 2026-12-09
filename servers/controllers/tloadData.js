import express from 'express';
import tloaddataDao from '../dao/tloaddataDao.js';
import logger from '../lib/aqtLogger.js' ;
const logLabel = {label:'tloadData'};
const router = express.Router();
router.get('/summary', async function (req, res, next) {
  try {
    const rdata = await tloaddataDao.summary();
    res.json(rdata);
  } catch (err) {
    next(err);
  }
});

router.get('/getcodes', async function (req, res, next) {
  try {
    const rdata = await tloaddataDao.getTcodes();
    res.send(rdata);
  } catch (err) {
    logger.error(err,logLabel);
    next(err);
  }
});

router.post('/', async function (req, res, next) {
  try {
    const rdata = await tloaddataDao.find(req.body);
    res.send(rdata);
  } catch (err) {
    logger.error(err,logLabel);
    next(err);
  }
});

router.post('/tcnt', async function (req, res, next) {
  try {
    const rdata = await tloaddataDao.tcount(req.body);
    res.send(rdata[0]);
  } catch (err) {
    // logger.error(err,logLabel);
    next(new Error(err.sqlMessage));
  }
});

router.post('/compareTcnt', async function (req, res, next) {
  try {
    const rdata = await tloaddataDao.compareTcnt(req.body);
    res.send(rdata[0]);
  } catch (err) {
    logger.error(err.sqlMessage,logLabel);
    next(err);
  }
});
router.post('/compareData', async function (req, res, next) {
  try {
    const rdata = await tloaddataDao.compareData(req.body);
    logger.debug(rdata[0]);
    res.send(rdata);
  } catch (err) {
    logger.error(err.sqlMessage);
    next(err);
  }
});

router.get('/:id', async function (req, res, next) {
  
  try {
    const rdata = await tloaddataDao.findById(req.params.id);
    res.send(rdata);
  } catch (err) {
    logger.error(err.sqlMessage);
    next(err);
  }
});

router.get('/testHistory/:id', async function (req, res, next) {
  
  try {
    const rdata = await tloaddataDao.testHistory(req.params.id);
    res.send(rdata);
  } catch (err) {
    logger.error(err.sqlMessage);
    next(err);
  }
});

export default router;
