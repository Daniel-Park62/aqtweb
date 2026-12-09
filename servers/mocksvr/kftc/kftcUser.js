import express from 'express';
import { getYmd } from '../../lib/aqtComm.js';

const router = express.Router();

/* 사용자정보조회 API /v2.0/user/me */
router.get('/me', async function (req, res, next) {
  let rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "user_seq_no": "U123456789",
    "user_ci": "Dqz4/7Rp…...UjVj34XFJTV==",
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
        "transfer_agree_yn ": "Y",
        "transfer_agree_dtime": "20190910101921",
        "payer_num": "01234567890123456789"
      },
    ],
    "inquiry_card_cnt": "5",
    "inquiry_card_list": [
      {
        "bank_code_std": "097",
        "member_bank_code": "097",
        "inquiry_agree_dtime": "20190910101921"
      }],
    "inquiry_pay_cnt": "5",
    "inquiry_pay_list": [
      {
        "bank_code_std": "097",
        "inquiry_agree_dtime": "20190910101921"
      }
    ]
  };
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  rsps.inquiry_agree_dtime = toymd.substring(0, 14);
  rsps.user_seq_no = req.params.user_seq_no;
  rsps.api_tran_dtm = toymd.substring(0, 14);
  rsps.res_list[0].inquiry_agree_dtime = toymd.substring(0, 14);
  rsps.res_list[0].transfer_agree_dtime = toymd.substring(0, 14);
  rsps.inquiry_card_list[0].inquiry_agree_dtime = toymd.substring(0, 14);
  rsps.inquiry_pay_list[0].inquiry_agree_dtime = toymd.substring(0, 14);
  res.json(rsps);
});

/* 사용자로그인연결동의해제 API /v2.0/user/unlink */
router.post('/unlink', async function (req, res, next) {
  const rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "user_seq_no": "U123456789"
  };
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  rsps.user_seq_no = req.body.user_seq_no;
  res.json(rsps);
});



/* 사용자계좌등록 API (자체인증 이용기관용) /v2.0/user/register */
router.post('/register', async function (req, res, next) {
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
    "user_seq_no": "U123456789",
    "fintech_use_num": "123456789012345678901234",
    "payer_num": "16000101100000002570",
    "account_type": "1",
    "transfer_bank_tran_id": "F123456789U4BC34239Z",
    "transfer_bank_tran_date": "20190910"
  };
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  rsps.bank_tran_date = toymd.substring(0, 8);
  rsps.transfer_bank_tran_date = toymd.substring(0, 8);
  rsps.user_seq_no = req.body.user_seq_no;
  rsps.bank_tran_id = req.body.bank_tran_id;
  rsps.transfer_bank_tran_id = req.body.bank_tran_id;
  rsps.transfer_bank_tran_id = req.body.bank_tran_id;
  res.json(rsps);
});

/* 2.2.14. 선불사용자정보변경 API (자체인증 이용기관용) /v2.0/user/register_pay */
router.post('/register_pay', async function (req, res, next) {
  const rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": "",
    "bank_tran_id": "F123456789U4BC34239Z",
    "bank_tran_date": "20190910",
    "bank_code_std": "097",
    "bank_rsp_code": "000",
    "bank_rsp_message": "",
    "bank_name": "오픈핀테크",
    "user_seq_no": "U123456789"
  };
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  rsps.bank_tran_date = toymd.substring(0, 8);
  rsps.bank_tran_id = req.body.bank_tran_id;
  rsps.user_seq_no = req.body.user_seq_no;
  res.json(rsps);
});

/* 카드사용자등록 API (자체인증 이용기관용) /v2.0/user/register_card */
router.post('/register_card', async function (req, res, next) {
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
    "bank_name": "오픈카드",
    "user_seq_no": "U123456789"
  };
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  rsps.bank_tran_date = toymd.substring(0, 8);
  rsps.transfer_bank_tran_date = toymd.substring(0, 8);
  rsps.user_seq_no = req.body.user_seq_no;
  rsps.bank_tran_id = req.body.bank_tran_id;
  rsps.transfer_bank_tran_id = req.body.bank_tran_id;
  rsps.transfer_bank_tran_id = req.body.bank_tran_id;
  res.json(rsps);
});

/* 사용자탈퇴 API /v2.0/user/close */
router.post('/close', async function (req, res, next) {
  const rsps = {
    "api_tran_id": "2ffd133a-d17a-431d-a6a5",
    "api_tran_dtm": "20190910101921567",
    "rsp_code": "A0000",
    "rsp_message": ""
  };
  const toymd = getYmd(new Date());
  rsps.api_tran_dtm = toymd;
  rsps.user_seq_no = req.body.user_seq_no;
  res.json(rsps);
});


export default router;