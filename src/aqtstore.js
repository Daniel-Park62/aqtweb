import  { readable, writable } from 'svelte/store'

let value = "";
let aqtpass = 'abcd';

export const isLogged = writable(0);
export const authApps = writable(".*");
export const userid = writable("") ;
export const rooturl = readable('') ;
export const pjtName = writable("중장기 IT인프라 최적화") ;
export const LOGLEVEL = {USER1:1,USER2:2,ADMIN:3 } ;
export const RSP_RST_DSCD = {N:"정상(N)", E:"오류(E)", C:"연결오류(C)", O:"타임아웃(O)", F:"시스템오류(F)","":"공란"}; // 응답결과구분코드
export const getCheckPass = async ( password ) => {
	if ( password === aqtpass )
		return 1
} ;

export const setCheckPass = async ( password ) => {
  aqtpass = password ;
}

const sortBy = { col: "", ascending: 1 };

export  function sortdata(e) {
      if (sortBy.col == e.target.id) {
        sortBy.direction = sortBy.direction * -1;
      } else {
        sortBy.col = e.target.id;
        sortBy.direction = 1;
        if (sortBy.old) sortBy.old.textContent = sortBy.old.textContent.replace(/ [△▽]/,'') ;
      }
      e.target.textContent = e.target.textContent.replace(/ [△▽]/,'') ;
      e.target.textContent += sortBy.direction == 1 ? ' △': ' ▽' ;
      sortBy.old = e.target ;
      let usort = (a, b) =>
        a[e.target.id] < b[e.target.id] 
          ? -1 * sortBy.direction
          : a[e.target.id] > b[e.target.id]
          ? 1 * sortBy.direction
          : 0;
      return usort ;
};

const STDLAYOUT = [
    // ["전체전문길이","ALL_TLM_LEN",8,0],
    // ["버전 ","VER",4,8],
    // ["전문암호화구분코드","TLM_ENCY_DSCD",1,12],
    ["원글로벌ID","ORG_GLBL_ID",32,13],
    ["글로벌ID","GLBL_ID",32,45],
    ["글로벌ID 진행일련번호","GLBL_ID_PRG_SRNO",4,77],
    ["채널코드","CHNL_CD",3,81],
    ["채널구분코드","CHNL_DSCD",3,84],
    ["클라이언트IP주소","CLNT_IPAD",39,87],
    ["클라이언트MAC","CLNT_MAC",12,126],
    ["환경정보구분코드","ENV_INF_DSCD",1,138],
    ["최초전송시스템코드","FST_TMS_SYS_CD",3,139],
    ["언어구분코드","LANG_DSCD",2,142],
    ["전송시스템코드","TMS_SYS_CD",3,144],
    ["매체종류코드","MD_KDCD",8,147],
    ["인터페이스 ID","INTF_ID",12,155],
    ["MCA 채널세션 ID","MCA_CHNL_SESS_ID",25,167],
    ["인터페이스시스템 노드번호","INTF_SYS_NODE_NO",5,192],
    ["요청시스템코드","REQ_SYS_CD",3,197],
    ["요청시스템노드ID","REQ_SYS_NODE_ID",3,200],
    ["거래동기화구분코드","TRN_SYN_DSCD",1,203],
    ["요청응답구분코드","REQ_RSP_DSCD",1,204],
    ["전문요청일시","TLM_REQ_DTM",17,205],
    ["TTL사용여부","TTL_USG_YN",1,222],
    ["최초시작시각","FST_STA_TM",6,223],
    ["유효시간","VLD_TIM",3,229],
    ["응답시스템코드","RSP_SYS_CD",3,232],
    ["전문응답일시","TLM_RSP_DTM",17,235],
    ["응답결과구분코드","RSP_RST_DSCD",1,252],
    ["메시지발생시스템코드","MSG_OCC_SYS_CD",3,253],
    ["메시지코드","MSG_CD",10,256],
    ["최종채널유형코드","LST_CHNL_TYCD",3,266],
    ["채널전문공통부 길이","CHNL_TLM_CMNP_LEN",4,269],
    ["거래헤더부","",0,1],
    ["거래단말번호","TRN_TRM_NO",12,406],
["취급점코드","DL_BRCD",6,418],
["조작자번호","OPR_NO",8,424],
["책임자 승인 구분코드","RLPE_APV_DSCD",1,432],
["승인자 응답 결과코드","AVLPE_RSP_RTCD",1,433],
["책임자 승인 차수","RLPE_APV_SQCN",1,434],
["화면ID","SCRN_ID",11,435],
["거래화면번호","TRN_SCRN_NO",5,446],
["거래코드","TRN_CD",9,451],
["서비스ID","SRVC_ID",11,460],
["기능 코드","FUNC_CD",2,471],
["취소거래구분코드","CAN_TRN_DSCD",1,473],
["입력전문유형코드","INP_TLM_TYCD",1,474],
["출력전문유형코드","OUP_TLM_TYCD",1,475],
["대량데이터처리구분","LQTY_DAT_PRC_DIS",1,476],
["전문연속일련번호","TLM_CTIN_SRNO",4,477],
["대량입력연속여부","LQTY_INP_CTIN_YN",1,481],
["다음페이지요구여부","NXT_PAGE_RQU_YN",1,482],
["시뮬레이션거래구분코드","SMLT_TRN_DSCD",1,483],
["계정모드구분코드","ACC_MOD_DSCD",1,484],
["취급개설구분코드","DL_OPNG_DSCD",1,485],
["거래로그키값","TRN_LOG_KEY_VAL",56,486],
["센터컷 온라인 상태 코드","CC_ONL_STCD",1,542],
["취급응답입력복원구분코드","DL_RSP_INP_RCOVR_DSCD",1,543],
["대외응답 출력대기 상태 코드","FROT_RSP_OUP_WAIT_STCD",1,544],
["대체 불일치 여부","TRF_NACRD_YN",1,545],
["결과수신거래코드","RST_RECP_TRN_CD",9,546],
["결과수신서비스ID","RST_RECP_SRVC_ID",11,555],
["유무통 구분코드","EXNK_DSCD",1,566],
["통장 일련번호","PBOK_SRNO",4,567],
["마스킹비대상거래여부","MSK_NTGT_TRN_YN",1,571],
["중계거래복호화여부","RLY_TRN_DSCG_YN",1,572],
["통합고객번호","ITCSNO",11,573],

  ];

  export async function getLayoutParse(data, odata) {
    const items = [];
    for (const layo of STDLAYOUT) {
      items.push([ layo[0] , data.slice(layo[3],layo[3]+layo[2]), odata.slice(layo[3],layo[3]+layo[2]) ]) ;
    }
    return items ;
  }
