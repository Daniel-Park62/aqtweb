#include 	<usrinc/atmi.h>
#include 	<usrinc/svct.h>

#if defined (__cplusplus)
extern "C" {
#endif

int _tmax_cob_main(int argc, char *argv[]);
int _tmax_main(int argc, char *argv[]);

#if defined(_CBL_MODULE)
/* COBOL function declaration */
extern int common_svc1(void);

extern int common_svc1(void);

extern int common_svc1(void);

extern int common_svc1(void);

extern int common_svc1(void);

extern int common_svc1(void);

extern int common_svc1(void);

extern int common_svc2(void);

#else
/* C/C++ function declaration */
extern void common_svc1(TPSVCINFO *);

extern void common_svc1(TPSVCINFO *);

extern void common_svc1(TPSVCINFO *);

extern void common_svc1(TPSVCINFO *);

extern void common_svc1(TPSVCINFO *);

extern void common_svc1(TPSVCINFO *);

extern void common_svc1(TPSVCINFO *);

extern void common_svc2(TPSVCINFO *);

#endif

#if defined (__cplusplus)
}
#endif

_svc_t _svc_tab[] = {
	{"TNBSFINLGS", common_svc1, -100, -1, -1},
	{"SNBSFINFMS", common_svc1, -100, -1, -1},
	{"SNBSFINLGS", common_svc1, -100, -1, -1},
	{"SNBSFINUTS", common_svc1, -100, -1, -1},
	{"SNBSFINPTS", common_svc1, -100, -1, -1},
	{"SABSFINPTS", common_svc1, -100, -1, -1},
	{"SRBSFINPTS", common_svc1, -100, -1, -1},
	{"aqtcommon", common_svc2, -100, -1, -1},
	{"end of _svc_tab", NULL, 0, -1, -1}};
int _svc_tab_size = 8;

int
main(int argc, char *argv[])
{
#if defined(_CBL_MODULE)
	return _tmax_cob_main(argc, argv);
#else
	return _tmax_main(argc, argv);
#endif
}

