import express from 'express';
import { getYmd } from '../../lib/aqtComm.js';

const router = express.Router();

/* 참가기관상태조회 API /v2.0/bank/status */
router.get('/bank/status', async function (req, res, next) {
  const rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "res_cnt": "16",
    "res_list": [
      {
        "bank_type": "1",
        "bank_code_std": "097",
        "bank_name": "오픈은행",
        "bank_status": "Y"
      }
    ]
  }
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  res.json(rsps);
});

/* 수수료조회 API /v2.0/manage/fee */
router.get('/manage/fee', async function (req, res, next) {
  const rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "res_cnt": "7",
    "res_list": [
      {
        "api_manage_id": "001",
        "use_org_fee": "10000000",
        "hdl_agt_fee": "5000000"
      }
    ]
  };
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  res.json(rsps);
});


/* 집계조회 API /v2.0/manage/count */
router.get('/manage/count', async function (req, res, next) {
  const rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "res_cnt": "7",
    "res_list": [
      {
        "api_manage_id": "001",
        "normal_count": "10000000",
        "normal_tran_amt": "0"
      }
    ]
  };
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  res.json(rsps);
});


/* 출금이체한도조회 API API /v2.0/manage/wd_limit */
router.get('/manage/wd_limit', async function (req, res, next) {
  const rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "res_cnt": "18",
    "res_list": [
      {
        "bank_code_std": "097",
        "day_wd_limit_amt": "1000000000",
        "day_wd_amt": "850000",
        "perc_wd_limit_amt": "2500000"
      }
    ]
  };
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  res.json(rsps);
});

export default router;

