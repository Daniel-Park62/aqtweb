import {Router} from 'express';
import tperfcode from '../model/tperfcode.js';
import tperftest from '../model/tperftest.js';
import tdatatr from '../model/tdatatr.js';

const router = Router() ;

router.get('/', async function (req, res, next) {
    let rdata = await tperfcode.find();
    let dash =  await tperfcode.dashboard();

    let result = { data: rdata, dash: dash }; 
    aqtlog("result:" + JSON.stringify(result));
    res.json(result);

});

router.get('/perftest_list', async function (req, res, next) {
    const rdata = await tperftest.tperftest_find() ;
    res.json(rdata) ;
});

router.get('/perftest_checkres', async function (req, res, next) {
    const rdata = await tperftest.tperftest_result() ;
    res.json(rdata) ;
});

router.get('/perftest_list2', async function (req, res, next) {
    const rdata = await tperftest.tperftest_find2() ;
    res.json(rdata) ;
});

router.get('/perftest_checkres2', async function (req, res, next) {
    const rdata = await tperftest.tperftest_result2() ;
    res.json(rdata) ;
});
  
export default router;
