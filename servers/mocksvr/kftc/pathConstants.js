export const GLBL_ID_PATHS = ["/api/mic", "/api/gdp", "/api/mis", "/api/sla", "/api/ubs", "/api/fam", "/api/fam/oauth2/token", "/sml/ubs/ubc/trnprtsinq/selectDpacTrnPrts", "/sml/ubs/ubc/rprsacnoinq/selectRprsAcno", "/api/dcp", "/sml/ubs/ubc/prdlmtirinfomng/updateMcbkPrdLmtIrInfo", "/sml/ubs/uib/wdractbalinq/selectWdrActBal",
  '/sml/ubs/ubc/affcmbinfamdrecp/updateMcbkMbinfAmdRecp',
  '/sml/ubs/ubc/rprsacnoinq/selectRprsAcno',
  '/sml/ubs/ubc/trnprtsinq/selectDpacTrnPrts'
];

export const GLBL_ID_PATH_VARIABLE = [
  /^\/ofep\/EXTOR0000052\/[^\/]+\/sml\/ubs\/ubc\/rprsacnoinq\/selectRprsAcno$/,
  /^\/ofep\/EXTOR0000053\/[^\/]+\/sml\/ubs\/ubc\/rprsacnoinq\/selectRprsAcno$/,
  /^\/ofep\/EXTOR0000066\/[^\/]+\/sml\/ubs\/ubc\/rprsacnoinq\/selectRprsAcno$/
]
  ;

export const LOWER_BOUND_PATHS = ["/v1/chain/get_table_rows"];

export const CUSCI_NO_PATHS = [
  "/api/univ/insu/pohd/iqy01", "/api/univ/insu/pohd/iqy02", "/api/univ/insu/pohd/iqy05",
  "/api/univ/insu/pohd/iqy06", "/api/univ/insu/pohd/iqy12", "/ONLWeb/api2/I014/UNIV/inqTrnPrts",
  "/v1/unbk/insu/insurances", "/v1/unbk/insu/insurances/basic", "/v1/unbk/insu/insurances/coverages",
  "/v1/unbk/insu/insurances/transactions", "/v1/unbk/insu/insured", "/v1/unbk/insu/loans/avblamount",
  "/api/univ/insu/asrd/iqy13", "/api/univ/insu/loan/iqy18"
];

export const INTL_CUSCI_PATHS =
  ["/api/INTL/wooribnk/accountTotalAsset"
    , "/api/v1/cards/stl-fcst-am/inquiry"
    , '/api/INTL/wooribnk/account-info'
    , '/api/INTL/wooribnk/accountTotal'
    , '/api/INTL/wooribnk/infN1133_1'
    , '/api/v1/cards/fncpd/inquiry'
    , '/api/v1/cards/hld-list/inquiry'
    , '/api/v1/cards/unv-mbr-ent-inf/process'
    , '/ONLWeb/api2/C001/UNIV/inqRprsAcno'
    , '/univ/if/ubs0102'
    , '/api/INTL/wooribnk/infN1113_1'
    , '/api/INTL/wooribnk/infN1131_1'
    , '/api/INTL/wooribnk/infN1132_1'
    , '/api/INTL/wooribnk/infN2201_1'
    , '/api/INTL/wooribnk/totalAssetSimple'
    , '/api/INTL/wooribnk/tradeHistory'
    , '/api/v1/cards/bnf-am/inquiry'
    , '/ONLWeb/api2/BB11/UNIV/inqRprsAcno'
    , '/ONLWeb/api2/BB12/UNIV/inqRprsAcno'
    , '/ONLWeb/api2/BB12/UNIV/inqTrnPrts'
    , '/ONLWeb/api2/S037/UNIV/inqActBal'
    , '/ONLWeb/api2/S037/UNIV/inqRprsAcno'
    , '/ONLWeb/api2/S037/UNIV/inqTrnPrts'
    , '/TA/unvsbk/recv-loan-act-info/v1'
    , '/TA/unvsbk/recv-loan-act-list/v1'
    , '/TA/unvsbk/recv-loan-act-tr-list/v1'
    , '/TA/unvsbk/recv-loan-asset-report/v1'
    , '/univ/if/ubs0063'
    , '/univ/if/ubs0064'
    , '/univ/if/ubs0066'
    , '/univ/if/ubs0067'
    , '/univ/if/ubs0105'
  ];

export const MBH_IDF_PATHS =
  ["/api/v1/members/hnmny/balance/inquiry"
    , "/api/v1/members/hnmny/isv-svc/process"
    , "/api/v1/members/mbr-inf/inquiry"
    , '/api/v1/members/buzz-tot-rwd/inquiry'
    , '/api/v1/members/hnmny/accrue/inquiry'
    , '/api/v1/members/hnmny/trhis/inquiry'
  ];

export const CI_NO_PATHS = ["/api/v1/members/join/process"];

export const TXN_ID_PATHS = ["/ONLWeb/api/bank/wing/cashoutNoti"];

export const ACCESS_ID_PATHS = ["/POPBILL_TEST/Token"];

export const TPY_ITM_PATHS = ["/TA/unvsbk/recv-ctf-rcar-list/v1", "/TA/unvsbk/recv-oil-price/v1"];

export const H_AUTH_TOKEN_PATHS = ["/v1/accter/idn/agree", "/v1/vc/list", "/v1/vc/sttus", "/v2/accter/idn/list", "/v2/accter/list", "/v1/los/rcept/relis"];

export const USER_CI_PATHS = ["/v1/wooribank/user/details", "/v1/wooribank/user/withdrawal"];

export const ENC_CIS = ['/v2/device/registered', '/v2/did/cakyccnd'];

export const CA_AUTH_NOS = ['/v2/stats/issue'];
export const SIGNED_CAS = ['/v2/caserver/authtoken'];
export const INTL_ENCDATA_PATHS =
  [
    '/api/dist/v2.0/proofs/distribution/present'
    , '/api/wallet/v2.0/address/person'
    , '/api/wallet/v2.0/address/person/put'
    , '/pxy/pid/api/dist/v2.0/proofs/distribution/present'
    , '/pxy/pid/api/wallet/v2.0/address/person'
    , '/pxy/pid/api/wallet/v2.0/address/person/put'
    , '/v1/sms/mdc/use'
    , '/api/appl/v2.0/apply'
    , '/api/dist/v2.0/proofs/distribution/package/put'
    , '/api/appl/v2.0/util/apply/url'
    , '/api/wallet/v2.0/address/person/delete'
    , '/pxy/pid/api/wallet/v2.0/address/person/delete'
    , '/pxy/pid/api/appl/v2.0/apply'
    , '/pxy/pid/api/dist/v2.0/proofs/distribution/package/put'
    , '/pxy/pid/api/appl/v2.0/util/apply/url'
  ];

export const INIT_CADNO_PATH = ['/api/v1/cards/rst-am/inquiry'];
export const INIT_AFLCAPVNO = ['/api/v1/members/hnmny/accrue/process'];
export const INIT_HMAC = ['/external/srvcWcpaTkn', '/pxy/das/external/srvcWcpaTkn'];

export const INIT_EMPTY = ['/RestServer/api/v2/remittance/noaccount/commit'];
export const INIT_EXT_TRANSACTION_ID = ['/RestServer/api/v2/remittance/noaccount/validate'];
export const INIT_NORES = ['/wooriconvdev/'];
export const INIT_JSONS = ['/univ/if/sms0003', '/api/INTL/wooribnk/infN1000_1'];
export const INIT_CLIENT_SECRET = ["/RestServer/oauth/token"];
export const INIT_CBSOR0000055 = [
  /^\/ofep\/CBSOR0000055\/[^\/]+\/mss\/spay\/schools\/student-ids\/detail$/
];
export const INIT_DCPOR0000005 = [
  /^\/ofep\/DCPOR0000005\/[^\/]+\/pcc\/kbsign\/api\/sign_request2$/
];
export const INIT_UBSOR0000077 = [/^\/ofep\/UBSOR0000077\/[^\/]+\/UNIV\/C001\/UBSOR0000077$/];
