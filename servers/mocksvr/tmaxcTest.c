#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <usrinc/atmi.h>

main(int argc, char *argv[])
{
	char	*sndbuf, *rcvbuf;
	long	rcvlen, sndlen;
	char svcname[20] = "aqtcommon";
	int	ret;

	if (argc < 2) {
		printf("Usage: Send string\n");
		exit(1);
	}

	if ( (ret = tmaxreadenv( "tmax.env","TMAX" )) == -1 ){
		printf( "tmax read env failed\n" );
		exit(1);
	}

	if (tpstart((TPSTART_T *)NULL) == -1){
		printf("tpstart failed\n");
		exit(1);
	}

	if ((sndbuf = (char *)tpalloc("CARRAY", NULL, 0)) == NULL) {
		printf("sendbuf alloc failed !\n");
		tpend();
		exit(1);
	}

	if ((rcvbuf = (char *)tpalloc("CARRAY", NULL, 0)) == NULL) {
		printf("recvbuf alloc failed !\n");
		tpfree((char *)sndbuf);
		tpend();
		exit(1);
	}

	strcpy(sndbuf, argv[1]);
	sndlen = strlen(sndbuf);
	if (argc > 2) strcpy(svcname,argv[2]);
	if(tpcall("AQTCOMMON", sndbuf, sndlen, &rcvbuf, &rcvlen, 0)==-1){
		printf("Can't send request to service AQTCOMMON \n[tperrno(%d) : %s]\n", tperrno,tpstrerror(tperrno));
		tpfree((char *)sndbuf);
		tpfree((char *)rcvbuf);
		tpend();
		exit(1);
	}

	printf("send data: %s\n", sndbuf);
	printf("recv data: %s\n", rcvbuf);

	if(tpcall(svcname, sndbuf, sndlen, &rcvbuf, &rcvlen, 0)==-1){
		printf("Can't send request to service [%s] \n[tperrno(%d) : %s]\n", svcname, tperrno,tpstrerror(tperrno));
		tpfree((char *)sndbuf);
		tpfree((char *)rcvbuf);
		tpend();
		exit(1);
	}

	printf("[%s] send data: %s\n", svcname,sndbuf);
	printf("[%s] recv data: %s\n", svcname,rcvbuf);

	tpfree((char *)sndbuf);
	tpfree((char *)rcvbuf);
	tpend();
}
