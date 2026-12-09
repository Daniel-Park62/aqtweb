import express from 'express';
import { getYmd } from '../../lib/aqtComm.js';

const router = express.Router();

/* 잔액조회 /v2.0/account/balance/fin_num */
router.get('/balance/fin_num', async function (req, res, next) {
  const rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "bank_tran_id": "F123456789U4BC34239Z",
    "bank_tran_date": "20190910",
    "bank_code_tran": "097",
    "bank_rsp_code": "000",
    "bank_rsp_message": "",
    "bank_name": "오픈은행",
    "fintech_use_num": "123456789012345678901234",
    "balance_amt": "1000000",
    "available_amt": "1000000",
    "account_type": "2",
    "product_name": "알뜰살뜰적금",
    "account_issue_date": "20190110",
    "maturity_date": "20290109",
    "last_tran_date": "20191010",
  }
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  rsps.last_tran_date = toymd.substring(0, 8);
  rsps.fintech_use_num = req.params.fintech_use_num;
  res.json(rsps);
});

/* 거래내역 조회 */
router.get('/transaction_list/fin_num', async function (req, res, next) {
  const rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "bank_tran_id": "F123456789U4BC34239Z",
    "bank_tran_date": "20190910",
    "bank_code_tran": "097",
    "bank_rsp_code": "000",
    "bank_rsp_message": "",
    "bank_name": "오픈은행",
    "fintech_use_num": "123456789012345678901234",
    "balance_amt": "1000000",
    "page_record_cnt ": "25",
    "next_page_yn": "Y",
    "befor_inquiry_trace_info": "1T201806171",
    "res_list": [
      {
        "tran_date": "20190910",
        "tran_time": "113000",
        "inout_type": "입금",
        "tran_type": "현금",
        "printed_content": "통장인자내용",
        "tran_amt": "450000",
        "after_balance_amt": "1000000",
        "branch_name": "분당점"
      },
      {
        "tran_date": "20190910",
        "tran_time": "133000",
        "inout_type": "입금",
        "tran_type": "현금",
        "printed_content": "통장인자내용",
        "tran_amt": "950000",
        "after_balance_amt": "1950000",
        "branch_name": "분당점"
      },
    ]

  }
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  rsps.bank_tran_date = toymd.substring(0, 8);
  rsps.fintech_use_num = req.params.fintech_use_num;
  rsps.res_list[0].tran_date = req.params.from_date;
  rsps.res_list[1].tran_date = req.params.from_date;
  res.json(rsps);
});

/* 등록계좌조회 API */
router.get('/list', async function (req, res, next) {
  const rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "user_name": "홍길동",
    "res_cnt": "5",
    "res_list": [
      {
        "fintech_use_num": "123456789012345678901234",
        "account_alias": "급여계좌",
        "bank_code_std": "097",
        "bank_code_sub": "1230001",
        "bank_name": "오픈은행",
        "account_num_masked": "000-1230000-***",
        "account_holder_name": "홍길동",
        "account_holder_type": "P",
        "account_type": "1",
        "inquiry_agree_yn": "Y",
        "inquiry_agree_dtime": "20190910101921",
        "transfer_agree_yn": "Y",
        "transfer_agree_dtime": "20190910101921",
        "account_state": "01"
      }
    ]
  }
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd.substring(0, 14);
  rsps.res_list[0].inquiry_agree_dtime = toymd.substring(0, 14);
  rsps.res_list[0].transfer_agree_dtime = toymd.substring(0, 14);
  res.json(rsps);
});


router.post('/update_info', async function (req, res, next) {
  const rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "fintech_use_num": "123456789012345678901234",
    "account_alias": "보험료납부계좌"
  }
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  rsps.fintech_use_num = req.body.fintech_use_num;
  rsps.account_alias = req.body.account_alias;
  res.json(rsps);
});

/* 계좌정보변경 API (자체인증 이용기관용) */
router.post('/update', async function (req, res, next) {
  const rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "bank_tran_id": "F123456789U4BC34239Z",
    "bank_tran_date": "20190910",
    "bank_code_tran": "097",
    "bank_rsp_code": "000",
    "bank_rsp_message": "",
    "bank_name": "오픈은행",
    "user_seq_no": "1123456789",
    "account_num": "1001234567890123",
    "account_type": "1",
    "scope": "inquiry",
    "update_user_email": "testbed@kftc.or.kr"
  }
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  rsps.bank_tran_id = req.body.bank_tran_id;
  rsps.user_seq_no = req.body.user_seq_no;
  rsps.account_num = req.body.account_num;
  rsps.update_user_email = req.body.update_user_email;
  res.json(rsps);
});

/* 계좌정보조회 API (자체인증 이용기관용) */
router.post('/info', async function (req, res, next) {
  const rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "bank_tran_id": "F123456789U4BC34239Z",
    "bank_tran_date": "20190910",
    "bank_code_tran": "097",
    "bank_rsp_code": "000",
    "bank_rsp_message": "",
    "bank_name": "오픈은행",
    "user_seq_no": "1123456789",
    "account_num": "0001230000123",
    "account_type": "1",
    "scope": "inquiry",
    "fintech_use_num": "123456789012345678901234",
    "account_num_masked": "000-1230000-***",
    "payer_num": "01234567890123456789",
    "inquiry_agree_yn": "Y",
    "transfer_agree_yn": "Y",
    "user_email": "testbed@kftc.or.kr"
  }
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  rsps.bank_tran_id = req.body.bank_tran_id;
  rsps.user_seq_no = req.body.user_seq_no;
  rsps.account_num = req.body.account_num;
  rsps.bank_tran_date = toymd.substring(0, 8);
  res.json(rsps);
});


/* 계좌해지 API */
router.post('/cancel', async function (req, res, next) {
  const rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "bank_tran_id": "F123456789U4BC34239Z",
    "bank_tran_date": "20190910",
    "bank_code_tran": "097",
    "bank_rsp_code": "000",
    "bank_rsp_message": ""
  }
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  rsps.bank_tran_id = req.body.bank_tran_id;
  rsps.user_seq_no = req.body.user_seq_no;
  rsps.account_num = req.body.account_num;
  rsps.bank_tran_date = toymd.substring(0, 8);
  res.json(rsps);
});



/* 잔액조회 API : 계좌번호 사용 (자체인증 이용기관만 이용가능) /v2.0/account/balance/acnt_num */
router.post('/balance/acnt_num', async function (req, res, next) {
  const rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "bank_tran_id": "F123456789U4BC34239Z",
    "bank_tran_date": "20190910",
    "bank_code_tran": "097",
    "bank_rsp_code": "000",
    "bank_rsp_message": "",
    "bank_name": "오픈은행",
    "account_num": "1001234567890123",
    "balance_amt": "1000000",
    "available_amt": "1000000",
    "account_type": "2",
    "product_name": "알뜰살뜰적금",
    "account_issue_date": "20190110",
    "maturity_date": "20200109",
    "last_tran_date": "20191010"
  }
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  rsps.bank_tran_id = req.body.bank_tran_id;
  rsps.user_seq_no = req.body.user_seq_no;
  rsps.account_num = req.body.account_num;
  rsps.bank_tran_date = toymd.substring(0, 8);
  res.json(rsps);
});

/* 거래내역조회 API : 계좌번호 사용 (자체인증 이용기관만 이용가능) /v2.0/account/transaction_list/acnt_num */
router.post('/transaction_list/acnt_num', async function (req, res, next) {
  const rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "bank_tran_id": "F123456789U4BC34239Z",
    "bank_tran_date": "20190910",
    "bank_code_tran": "097",
    "bank_rsp_code": "000",
    "bank_rsp_message": "",
    "bank_name": "오픈은행",
    "account_num": "0001234567890123",
    "balance_amt": "1000000",
    "page_index_use_yn": "N",
    "page_index": "1",
    "page_record_cnt ": "25",
    "next_page_yn": "Y",
    "befor_inquiry_trace_info": "1T201806171",
    "list_tran_seqno": "0",
    "res_list": [
      {
        "tran_date": "20190910",
        "tran_time": "113000",
        "inout_type": "입금",
        "tran_type": "현금",
        "printed_content": "통장인자내용",
        "tran_amt": "450000",
        "after_balance_amt": "-1000000",
        "branch_name": "분당점"
      }
    ]
  };
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  rsps.bank_tran_id = req.body.bank_tran_id;
  rsps.user_seq_no = req.body.user_seq_no;
  rsps.account_num = req.body.account_num;
  rsps.bank_tran_date = toymd.substring(0, 8);
  rsps.res_list[0].tran_date = toymd.substring(0, 8);
  res.json(rsps);
});

export default router;

