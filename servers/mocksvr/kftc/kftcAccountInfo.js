import express from 'express';
import { getYmd } from '../../lib/aqtComm.js';

const router = express.Router();

/* 어카운트인포 서비스 /v2.0/accountinfo/identification */
router.post('/identification', async function (req, res, next) {
  const rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "0000",
    "rsp_message": "",
    "ainfo_rsp_code": "0000",
    "ainfo_rsp_message": ""
  };
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  res.json(rsps);
});

/* 계좌통합조회 API (자체인증 핀테크기업 이용기관용) /v2.0/accountinfo/list */
router.post('/list', async function (req, res, next) {
  const rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "ainfo_tran_id": "123456789012",
    "ainfo_tran_date": "20200930",
    "rsp_type": "0",
    "ainfo_rsp_code": "0000",
    "ainfo_rsp_message": "",
    "inquiry_bank_type": "1",
    "exclude_cnt": "2",
    "exclude_list": [
      {
        "exclude_bank_code": "050",
        "exclude_savings_bank_code": "097"
      },
    ],
    "org_ainfo_tran_id": "abc123def456",
    "trace_no": "1",
    "total_record_cnt": "50",
    "page_record_cnt": "30",
    "res_list": [
      {
        "bank_code_std": "097",
        "activity_type": "A",
        "account_type": "1",
        "account_num": "0001234567890123",
        "account_seq": "01",
        "account_local_code": "0970001",
        "account_issue_date": "20200918",
        "maturity_date": "20210917",
        "last_tran_date": "20200924",
        "product_name": "내맘대로통장",
        "product_sub_name": "부기명",
        "dormancy_yn": "N",
        "balance_amt": "1000000",
        "savings_bank_code": "097"
      },
    ]
  };

  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  rsps.inquiry_bank_type = req.query.inquiry_bank_type;
  rsps.org_ainfo_tran_id = req.query.org_ainfo_tran_id;
  rsps.trace_no = req.query.trace_no;
  res.json(rsps);
});


export default router;

