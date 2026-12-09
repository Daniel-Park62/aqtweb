#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <mysql.h>
#include <usrinc/atmi.h>
#include "aqt2.h"

typedef struct {
    /*------------------------------------------------------------------------------------------------*/
    /* 시스템헤더부 */
    /*------------------------------------------------------------------------------------------------*/
    char    StdGramLen                            [      8];/*      0 *//* 전체전문길이                   */
    char    Ver                                   [      4];/*      8 *//* 버전                           */
    char    GramEncDvcd                           [      1];/*     12 *//* 전문암호화구분코드             */
    char    OrgGlblId                             [     32];/*     13 *//* 원글로벌ID                     */
    char    GblId                                 [     32];/*     45 *//* 글로벌ID                       */
    char    GblIdSeq                              [      4];/*     77 *//* 글로벌ID진행일련번호           */
    /*------------------------------------------------------------------------------------------------*/
    /* 최초전송시스템정보 */
    /*------------------------------------------------------------------------------------------------*/
    char    ChnlTpcd                              [      3];/*     81 *//* 채널코드                       */
    char    ChnlDscd                              [      3];/*     84 *//* 채널구분코드                   */
    char    CliTp                                 [     39];/*     87 *//* 클라이언트IP주소               */
    char    CliMac                                [     12];/*    126 *//* 클라이언트MAC                  */
    char    ConfInfoDvcd                          [      1];/*    138 *//* 환경정보구분코드               */
    char    FstTrsSysCd                           [      3];/*    139 *//* 최초전송시스템코드             */
    char    GramLangDvcd                          [      2];/*    142 *//* 언어구분코드                   */
    /*------------------------------------------------------------------------------------------------*/
    /* 전송정보 */
    /*------------------------------------------------------------------------------------------------*/
    char    TrsnSysCd                             [      3];/*    144 *//* 전송시스템코드                 */
    union
    {
        char    MdKdcd                            [      8];/*    147 *//* 매체종류코드                   */
        struct
        {
            char    IntfDscd                      [      1];/*    147 *//* 인터페이스구분코드             */
            char    MdTycd                        [      3];/*    148 *//* 매체유형코드                   */
            char    MdDtcd                        [      4];/*    151 *//* 매체상세코드                   */
        };
        struct
        {
            char    MdGdcd                        [      4];/*    147 *//* 매체그룹코드                   */
            char    MdDtcd1                       [      4];/*    151 *//* 매체상세코드1                  */
        };
    };
    /*------------------------------------------------------------------------------------------------*/
    /* 인터페이스정보 */
    /*------------------------------------------------------------------------------------------------*/
    char    IntfId                                [     12];/*    155 *//* 인터페이스ID                   */
    char    MciChnlSessId                         [     25];/*    167 *//* MAC채널세션ID                  */
    char    IntfSysNodeNo                         [      5];/*    192 *//* 인터페이스시스템노드번호       */
    /*------------------------------------------------------------------------------------------------*/
    /* 요청정보 */
    /*------------------------------------------------------------------------------------------------*/
    char    ReqSysCd                              [      3];/*    197 *//* 요청시스템코드                 */
    char    ReqSysNodeId                          [      3];/*    200 *//* 요청시스템노드ID               */
    char    TrnsSyncDvcd                          [      1];/*    203 *//* 거래동기화구분코드             */
    char    ReqRspcDscd                           [      1];/*    204 *//* 요청응답구분코드               */
    char    GramRqstDtti                          [     17];/*    205 *//* 전문요청일시                   */
    /*------------------------------------------------------------------------------------------------*/
    /* TTL정보 */
    /*------------------------------------------------------------------------------------------------*/
    char    TtlUseDvcd                            [      1];/*    222 *//* TTL사용여부                    */
    char    FstSti                                [      6];/*    223 *//* 최초시작시각                   */
    char    KeepHrSecCnt                          [      3];/*    229 *//* 유효시간                       */
    /*------------------------------------------------------------------------------------------------*/
    /* 응답정보 */
    /*------------------------------------------------------------------------------------------------*/
    char    RspSysCd                              [      3];/*    232 *//* 응답시스템코드                 */
    char    GramRspDtti                           [     17];/*    235 *//* 전문응답일시                   */
    char    RspRsltDscd                           [      1];/*    252 *//* 응답결과구분코드               */
    /*------------------------------------------------------------------------------------------------*/
    /* 오류정보 */
    /*------------------------------------------------------------------------------------------------*/
    char    PrbSysCd                              [      3];/*    253 *//* 메시지발생시스템코드           */
    char    StdGramErcd                           [     10];/*    256 *//* 메시지코드                     */
    /*------------------------------------------------------------------------------------------------*/
    /* 기타정보 */
    /*------------------------------------------------------------------------------------------------*/
    char    LtChnlTpcd                            [      3];/*    266 *//* 최종채널유형코드               */
    char    ChnlGramComprtLen                     [      4];/*    269 *//* 채널전문공통부길이             */
    /*------------------------------------------------------------------------------------------------*/
    /* 예비정보 */
    /*------------------------------------------------------------------------------------------------*/
    char    Spr                                   [    127];/*    273 *//* 예비                           */
} T_CHNSHDR;

#define ICHNSHDRLEN    sizeof(T_CHNSHDR)

static T_CHNSHDR *thdr ;
static MYSQL *conn;

// #define TACNT 3
// static char *sndbuf[TACNT];
// static int cur_p = -1;
static int getData(T_CHNSHDR *thdr, char **sbuf);
static int saveRdata(const T_CHNSHDR *thdr, long len) ;

void common_svc1(TPSVCINFO *msg)
{
	thdr = (T_CHNSHDR *)msg->data ;
	char *sndbuf ;
	char cTmp[21];
	char cReqDT[18] ;
	memset(cReqDT,0,18);
	int rt = 0;
	// LOGINFO("** 요청서비스=[%s]", msg->name);
	// LOGINFO("## INPUT len=[%ld]", msg->len );
	if (memcmp(msg->data+203,"AR",2) == 0 ) {
		rt = saveRdata(thdr, msg->len) ;
		if ( rt < 0 ) {
			tpreturn(TPFAIL,rt, (char *)NULL, 0, 0);
		} else if (rt == 0) {
			tpreturn(TPSUCCESS,rt, (char *)NULL, 0, 0);
		}
	}

	if ((sndbuf = (char *)tpalloc("CARRAY", NULL, 2e6)) == NULL)
	{
		LOGERROR("sendbuf alloc failed !");
		tpreturn(TPFAIL,rt, "tpalloc failed ", 0, 0);
	}
	if (msg->len > 225) memcpy(cReqDT,msg->data+205,17);
	rt = getData(thdr,&sndbuf ) ;
	// LOGINFO("@@ [%d]",rt);
	if ( rt < 0 ) {
		tpreturn(TPFAIL,rt, (char *)NULL, 0, 0);
	} else if (rt == 0) {
		strcpy(sndbuf," @@");
		tpreturn(TPSUCCESS,0, sndbuf, 3, 0);
	} else {
		getStrdate(cTmp,17);
		if (rt > 256 ) { 
			memcpy(sndbuf+235,cTmp,17);
			if (msg->len > 225) { 
				memcpy(sndbuf+205,cReqDT,17);
				memcpy(sndbuf+13,msg->data+13,64);
			}
		}
		tpreturn(TPSUCCESS, 0, sndbuf, rt, 0);
	}
}

void common_svc2(TPSVCINFO *msg)
{
	char *sndbuf;
	if ((sndbuf = (char *)tpalloc("CARRAY", NULL, 500)) == NULL)
	{
		printf("sendbuf alloc failed !\n");
		tpreturn(TPFAIL, -99, "tpalloc error", 13, 0);
	}

	printf("** 요청서비스2=[%s]\n", msg->name);

	printf("## INPUT2 len=[%ld] data=[%.*s]\n", msg->len, (int)msg->len, (char *)msg->data);
	memset(sndbuf, 0, 500);
	memcpy(sndbuf, msg->data, msg->len);
	strcat(sndbuf + msg->len, " ** 반갑습니다 **");
	printf("@@ OUTPUT2 len=[%ld] data=[%s]\n", strlen(sndbuf), sndbuf);

	tpreturn(TPSUCCESS, 0, sndbuf, strlen(sndbuf), 0);
}

int tpsvrinit([[maybe_unused]] int argc, [[maybe_unused]] char *argv[])
{
	LOGINFO("****************************");
	LOGINFO("*****  AP 가상 서버 기동 *****");
	conn = mysql_init(NULL);
	if (conn == NULL)
	{
		LOGERROR("DB init error");
		return (-1);
	}
	my_bool reconnect = 1; /* enable reconnect */
	mysql_optionsv(conn, MYSQL_OPT_RECONNECT, (void *)&reconnect);
	LOGINFO("DBCONTEST !![%s][%d][%s]", DBHOST, DBPORT, DBSOCKET);
	if ((mysql_real_connect(conn, DBHOST, DBUSER, DBPASS, DBNAME, DBPORT, DBSOCKET, 0)) == NULL)
	{
		LOGERROR("DB connect error : %s", mysql_error(conn));
		return (-1);
	}

	mysql_autocommit(conn, 1);

	LOGINFO("****************************");
	return (0);
}

void tpsvrdone()
{
	mysql_close(conn);
	LOGINFO("######  AP 가상서버 종료 ######");
}

static int getData(T_CHNSHDR *thdr, char **sbuf)
{
	char query[8000] = {0,};
	char org_glbl[32+1] ="" ;
	char intf_id[12+1] ="";
	char slen[10] ="";
	char rlen[10] = "";
	char seqno[6] ="";
	char cbuf[2000] = "";
	char *pi;
	int  rsz, isz ;

	MemCopy(seqno,thdr->GblIdSeq,4);
	MemCopy(slen,thdr->StdGramLen,8);
	MemCopy(org_glbl,thdr->OrgGlblId,32);
	MemCopy(intf_id,thdr->IntfId,12);
	LOGINFO("org_glbl_id[%s],intf_id[%s],slen[%s],seq[%s]",org_glbl, intf_id,slen,seqno);
	snprintf(query, 8000, "SELECT rlen, rdata "
							"FROM tloaddata where org_glbl_id = '%s' and intf_id = '%s' and seqno = 0%s " // and slen = (%s +8)"
							" limit 1 ", org_glbl, intf_id, seqno // , slen 
	);
	
	if (mysql_real_query(conn, query, strlen(query)))
	{
		LOGERROR("query error : %s", mysql_error(conn));
		return (-1);
	}
	MYSQL_RES *result = mysql_store_result(conn);

	if (result == NULL)
	{
		return (0);
	}

	if (mysql_num_rows(result) == 0) {
		if ( ( pi = strstr((char*)thdr, "HIBEPNKR")) ) {
			memset(slen,0,sizeof(slen));
			MemCopy(slen,pi+9,4);
			if (is_number(slen))
				isz = atoi(slen);
			else {
				LOGERROR("size error : %s",  pi);
				return (-1);
			}
			if (isz+4 > 100) isz = 96 ;
			memset(cbuf,0,sizeof(cbuf));
			MemCopy(cbuf,pi+9,isz);

			LOGINFO("%d:%s:%s",isz,slen,cbuf);
			// mysql_real_escape_string(conn, cbuf, pi, isz+13);
			snprintf(query, 8000, "SELECT rlen, rdata "
							"FROM tloaddata where tcode RLIKE '^[QR]' and POSITION('HIBEPNKR' IN sdata) > 910 " 
							" and extdat like '%-.100s%%' limit 1 ",cbuf);
			LOGINFO("Query: %s(%d)",query,isz) ;
			if (mysql_real_query(conn, query, strlen(query)))
			{
				LOGERROR("query error : %s", mysql_error(conn));
				return (-1);
			}
			result = mysql_store_result(conn);
			if (result == NULL) return(-1);
		}
	}

	MYSQL_ROW row = mysql_fetch_row(result) ;
	mysql_free_result(result);
	
	if (row == NULL || row[0] == NULL) return(0);
	if (strlen(row[0]) >= 8) 
		MemCopy(rlen,row[0],8);
	if (is_number(rlen))
		rsz = atoi(rlen) ;
	else
		rsz = strlen(row[1]) ;
		
	if (rsz > 0) {
		memcpy(*sbuf,row[1],rsz );
	}

	return rsz ;
}

static int saveRdata(const T_CHNSHDR *thdr, long len) {

	char query[MAXLN2M] = {0,};
	char cbuf[MAXLN2M] = {0,};
	char org_glbl[32+1] ;
	char intf_id[12+1] ;
	char rlen[10] = "";
	char seqno[6];
	int  rsz ;

	MemCopy(seqno,thdr->GblIdSeq,4);
	MemCopy(org_glbl,thdr->OrgGlblId,32);
	MemCopy(intf_id,thdr->IntfId,12);
	MemCopy(rlen,thdr->StdGramLen,8);
	if (is_number(rlen))
		rsz = atoi(rlen) + 8 ;
	else
		rsz = len ;
	
	mysql_real_escape_string(conn, cbuf,(char*)thdr, rsz);

	LOGINFO("recvdata : org_glbl_id[%s],intf_id[%s],seq[%s]",org_glbl, intf_id, seqno);
	snprintf(query, MAXLN2M, "insert into tasynrecv (rdata, org_glbl_id, intf_id, seqno) "
			"values('%s','%s','%s',0%s)", cbuf, org_glbl, intf_id, seqno );
	
	if (mysql_real_query(conn, query, strlen(query)))
	{
		LOGERROR("query error : %s", mysql_error(conn));
		return (-1);
	}

	return 0;
}
