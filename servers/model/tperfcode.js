import mondb from '../db/dbconn.js' ;

const tperfcode = {
    /**모니터링 종합 최신 성능 결과, 적재 Data 검증 최신 결과
     * 년월일, 테스트제목
     */
    find : async () => {
        let rows = await mondb.query(` select max(udate) as performdt from TPROGRESS
                                    ` ) ;                                               
        return(rows) ;
    },
    dashboard : async () => {
        let rows = await mondb.query(` SELECT
                                              APPID,
                                              COUNT(TRCODE) as TEST_TOT,
                                              SUM(if(TESTSTATUS = 9, 1, 0)) as TEST_COMPLETE,
                                              SUM(if(TESTSTATUS = 8, 1, 0)) as TEST_ERROR,
                                              COUNT(PGID) as TRANS_TOT,
                                              SUM(if(TRANSSTATUS = 9, 1, 0)) as TRANS_COMPLETE,
                                              SUM(if(TRANSSTATUS = 8, 1, 0)) as TRANS_ERROR
                                          FROM
                                              TPROGRESS
                                          GROUP BY APPID
                                    ` ) ;                
            aqtlog("dashboard");                               
        return(rows) ;
    },
    /**
     * 성능 좌측 list
     * 차수, ASIS 년월일, TOBE 년월일, 제목
     */
    tperflist : async () => {
      let rows = await mondb.query(` select tid					      as tid			-- 테스트코드
                                          , concat(seq,'차')  as seq			-- 수행차수
                                          , trim(tname)       as tname		-- 특이사항
                                          , gb					      as gb			  -- 테스트구분(3:성능테스트, 그외:주제테스트(통테, 단테등))
                                          , startdt				    as startdt	-- 시작일
                                          , asisDt				    as asisdt		-- asis수행일
                                          , lastDt 				    as tobedt		-- 종료일
                                      from tperfcode
                                      where gb = '3'
                                      order by gb asc, seq desc, lastDt desc
                                  ` ) ;                                               
      return(rows) ;
    },    
    /**
     * 성능 우측 상단
     * 제목, 년월일
     */
    tperftitle : async (args) => {
      // console.log("args.query.tid : " + args.query.tid);

      let rows = await mondb.query(` select tname       as tname
                                          , lastDt 			as tobedt
                                        from tperfcode
                                        where gb = '3'
                                        and tid = ?
                                        limit 1
                                    `, [args.query.tid] ) ;
      return(rows) ;
    },    
    /**
     * 테스트 좌측 list
     * 차수, ASIS 년월일, TOBE 년월일, 제목
     */
    ttestlist : async () => {
      let rows = await mondb.query(`select tid					      as tid			-- 테스트코드
                                          , concat(seq,'차')  as seq			-- 수행차수
                                          , trim(tname)       as tname		-- 특이사항
                                          , gb					      as gb			  -- 테스트구분(3:성능테스트, 그외:주제테스트(통테, 단테등))
                                          , startdt				    as startdt	-- 시작일
                                          , asisDt				    as asisdt		-- asis수행일
                                          , lastDt 				    as tobedt		-- 종료일
                                      from tperfcode
                                      where gb <> '3'
                                      order by gb asc, seq desc, lastDt desc
                                  ` ) ;                                               
      return(rows) ;
    },    
    /**
     * 테스트 우측 
     * 제목, 년월일
     */
    ttesttitle : async (args) => {
      // console.log("args.query.tid : " + args.query.tid);

      let rows = await mondb.query(` select trim(tname)   as tname
                                          , lastDt 				as tobedt
                                        from tperfcode
                                        where gb <> '3'
                                        and tid = ?
                                        limit 1
                                    `, [args.query.tid] ) ;
      return(rows) ;
    },       
}
 
export default tperfcode ;