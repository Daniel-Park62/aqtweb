import express from 'express';
import { getYmd } from '../../lib/aqtComm.js';

const router = express.Router();

/* 2.5.4. 자금반환 청구 API /v2.0/return/claim */
router.post('/claim', async function (req, res, next) {
  let rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "dps_bank_code_std": "097",
    "bank_tran_id": "F123456789U4BC34239Z",
    "bank_tran_date": "20200110",
    "bank_code_tran": "097",
    "bank_rsp_code": "000",
    "bank_rsp_message": "",
    "wd_bank_code_std": "097",
    "wd_bank_code_sub": "1230001",
    "wd_bank_name": "오픈은행",
    "org_bank_tran_date": "20200101",
    "org_bank_tran_id": "F123456789U4BC312345",
    "org_dps_bank_code_std": "097",
    "org_dps_account_num": "221892175525",
    "org_dps_fintech_use_num": "",
    "org_tran_amt": "10000",
    "org_wd_bank_code_std": "097",
    "claim_code": "02",
    "claim_message": "착오송금",
    "total_return_yn": "Y",
    "return_account_num": "102482575881",
    "use_org_contact": "010-1234-5678",
    "use_org_email": "testbed@kftc.or.kr"
  };
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  rsps.bank_tran_id = req.body.bank_tran_id;
  rsps.org_bank_tran_date = req.body.org_bank_tran_date;
  rsps.org_bank_tran_id = req.body.org_bank_tran_id;
  rsps.org_dps_bank_code_std = req.body.org_dps_bank_code_std;
  rsps.org_dps_account_num = req.body.org_dps_account_num;
  rsps.org_tran_amt = req.body.org_tran_amt;
  rsps.org_wd_bank_code_std = req.body.org_wd_bank_code_std;
  rsps.claim_code = req.body.claim_code;
  rsps.claim_message = req.body.claim_message;
  rsps.total_return_yn = req.body.total_return_yn;
  rsps.return_account_num = req.body.return_account_num;
  rsps.use_org_contact = req.body.use_org_contact;
  rsps.use_org_email = req.body.use_org_email;
  res.json(rsps);
});


/* 2.5.5. 자금반환 결과조회 API /v2.0/return/result */
router.post('/result', async function (req, res, next) {
  let rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "claim_bank_tran_date": "20200110",
    "claim_bank_tran_id": "F123456789U4BC312345",
    "claim_normal_yn": "Y",
    "claim_bank_rsp_code": "000",
    "claim_bank_rsp_message": "",
    "return_yn": "Y",
    "return_fail_code": "",
    "return_fail_message": "",
    "total_return_yn": "Y",
    "return_amt": "10000",
    "return_date": "20200110"
  };
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  rsps.claim_bank_tran_date = toymd.substring(0, 8);
  rsps.claim_bank_tran_id = req.body.claim_bank_tran_id;
  res.json(rsps);
});

export default router;