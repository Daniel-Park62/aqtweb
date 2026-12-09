import net from 'net';
import iconv from 'iconv-lite';
const port = process.argv[2] ?? 10002;
const host = process.argv[3] ?? '0.0.0.0';
// A데이터
const sdata = Buffer.from("000009383110120260625nwnap02t14530915a85F8njH20260625wcbsap3t14530920219300010004SBKPSB10.246.201.2                           00505686C2D6TIBSKRCBSMIBMPSBJCBSOR0000197                         M0205CBS   AS20260625145309151N145309000CBS                 N             FEP0000 SWnw0203                                                                                                                      020900020900D001  0209008MIBM001NN                 LCH098I01LCH098I0100  NNN 0000NNN0D0130209000900D001  20260625145309202193T00001848F8njH001 AW LCH098I0RLCH098I0R01N    N                                                                                                                                ETI0000190O054EMLO        120000    0100                      260625RO00031220                                                                                                                          DTI0000034YwDPkOOw7Ngnb27Wg63E1Q==        02@@");

// S데이터
//const sdata = Buffer.from("000010343110120260624nwnap01d17213503lDqT9UbH20260624nwnap01d17213503lDqT9UbH0002SBKPSB127.0.0.1                              000000000000TIBSKRIBSMIBMPSBIIBSOR0000040                              IBS   SS20260624172135034N172135000                                     0000 SWnw0101                                                                                                                      020900020900D001  0209008MIBM001NN                 SMLW1030SIBSOR0040I   NNN 0000NNN0D                                                                                N                                                                                                                                     ETI0000190E121VASP        NONE      0100                                                                                                                                                                DTI000013010027     wlQtHFY6GB4d4ZOaRWxh70Fg3ilFQHUllYpIMpi15d+63eLnaywnGrW1aE6P06WELEpxo1bGcYrF7e7XVCmMmL4E/Tm+H1arezGW6XGVk/OwM2r+wyEG8Q==@@");



const socket = net.createConnection({ port, host });
socket.on('connect', function () {
	console.log('connected to server!');

	// 1000ms의 간격으로 banana hong을 서버로 요청
	setImmediate(() => {
		// 8바이트 문자열 헤더 형식 (서버 호환)
		const msgLen = sdata.length - 8;
		sdata.write(msgLen.toString().padStart(8, '0'), 0, 'ascii');
		socket.write(sdata);
	}, 1000);

});

// 서버로부터 받은 데이터를 화면에 출력
socket.on('data', function (chunk) {
	console.log('recv:', chunk.toString());
	socket.end();
});
// 접속이 종료됬을때 메시지 출력
socket.on('end', function () {
	console.log('disconnected.');
});
// 에러가 발생할때 에러메시지 화면에 출력
socket.on('error', function (err) {
	console.log(err);
});
// connection에서 timeout이 발생하면 메시지 출력
socket.on('timeout', function () {
	console.log('connection timeout.');
});

process.on('SIGINT', () => socket.end((err) => {
	if (err) console.error('연결 종료 실패:', err);
	else console.log('연결이 종료되었습니다.');
}));